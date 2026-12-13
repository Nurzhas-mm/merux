#!/usr/bin/env node
/**
 * Merux P0 Security & Deterministic Eval Smoke Suite
 * Run against a running local Merux server:
 *   node tests/eval_smoke.mjs
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ExcelJS from "exceljs";
import { createClient } from "@supabase/supabase-js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.MERUX_TEST_URL || "http://localhost:8080";

async function resolveTestAuthHeaders() {
  const vaultPath = path.join(__dirname, "..", ".merux-admin-credentials.txt");
  if (!fs.existsSync(vaultPath)) return {};
  try {
    const vault = fs.readFileSync(vaultPath, "utf8");
    const email = (vault.match(/Логин \(Email\):\s+(\S+)/) || [])[1];
    const pass = (vault.match(/Пароль:\s+(\S+)/) || [])[1];
    const cfg = await (await fetch(`${BASE}/api/config`)).json();
    if (!cfg?.supabaseUrl || !cfg?.supabaseAnonKey || !email || !pass) return {};
    const sb = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: false } });
    const { data } = await sb.auth.signInWithPassword({ email, password: pass });
    return data?.session?.access_token ? { Authorization: `Bearer ${data.session.access_token}` } : {};
  } catch (_) {
    return {};
  }
}

function makeFakePngWithDims(width, height) {
  const buf = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  buf.write("IHDR", 12, "ascii");
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}

function makeFakeJpegWithDims(width, height) {
  // Minimal JPEG SOI + SOF0 segment with custom dimensions
  const buf = Buffer.alloc(13);
  buf[0] = 0xff; buf[1] = 0xd8; // SOI
  buf[2] = 0xff; buf[3] = 0xc0; // SOF0
  buf.writeUInt16BE(9, 4);      // segment length
  buf[6] = 8;                   // precision
  buf.writeUInt16BE(height, 7);
  buf.writeUInt16BE(width, 9);
  buf[11] = 0xff; buf[12] = 0xd9; // EOI
  return buf;
}

async function main() {
  console.log(`Running Merux P0 Security & Eval Suite against ${BASE}...\n`);
  const authHdr = await resolveTestAuthHeaders();

  // 1. Health & Security Headers (CSP, base-uri 'none', form-action 'self', connect-src Supabase, no unsafe-inline script)
  const hRes = await fetch(`${BASE}/api/health`);
  const hJson = await hRes.json();
  assert.equal(hRes.status, 200);
  assert.equal(hJson.ok, true);
  assert.equal(hRes.headers.get("x-content-type-options"), "nosniff");
  assert.equal(hRes.headers.get("x-frame-options"), "DENY");
  assert.equal(hRes.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  const csp = hRes.headers.get("content-security-policy") || "";
  assert.ok(csp.includes("default-src 'self'"));
  assert.ok(csp.includes("connect-src 'self' https://*.supabase.co"));
  assert.ok(csp.includes("base-uri 'none'"));
  assert.ok(csp.includes("form-action 'self'"));
  assert.ok(!/script-src[^;]*'unsafe-inline'/.test(csp), "script-src must not allow unsafe-inline");
  console.log("PASS 1: /api/health + tightened CSP (Supabase connect-src, base-uri 'none', form-action 'self')");

  // 2. Path traversal & .env protection
  const envRes = await fetch(`${BASE}/.env`);
  assert.ok([403, 404].includes(envRes.status));
  const travRes = await fetch(`${BASE}/site/..%2f.env`);
  assert.ok([403, 404].includes(travRes.status));
  console.log("PASS 2: .env & path traversal blocked");

  // 3. Protected /api/workspace returns 401 without valid JWT
  const wRes = await fetch(`${BASE}/api/workspace`);
  assert.equal(wRes.status, 401);
  console.log("PASS 3: GET /api/workspace rejects unauthenticated requests (401)");

  // 4. Magic-bytes check: spoofed .png -> 415
  const spoofPngRes = await fetch(`${BASE}/api/upload`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": "198.51.100.11", ...authHdr },
    body: JSON.stringify({
      filename: "fake_receipt.png",
      mimeType: "image/png",
      dataBase64: Buffer.from("NOT_A_REAL_PNG_FILE").toString("base64")
    })
  });
  assert.equal(spoofPngRes.status, 415);
  console.log("PASS 4: Spoofed .png rejected by magic-bytes check (415)");

  // 5. Non-XLSX ZIP archive disguised as .xlsx -> 415
  const fakeZip = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("word/document.xml_fake_docx")]);
  const spoofXlsxRes = await fetch(`${BASE}/api/upload`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": "198.51.100.13", ...authHdr },
    body: JSON.stringify({
      filename: "renamed_docx.xlsx",
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      dataBase64: fakeZip.toString("base64")
    })
  });
  assert.equal(spoofXlsxRes.status, 415);
  console.log("PASS 5: Non-XLSX ZIP archive disguised as .xlsx rejected (415)");

  // 6. PNG decompression bomb (30000x30000 IHDR) -> 413
  const bombPng = makeFakePngWithDims(30000, 30000);
  const bombPngRes = await fetch(`${BASE}/api/upload`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": "198.51.100.14", ...authHdr },
    body: JSON.stringify({
      filename: "bomb.png",
      mimeType: "image/png",
      dataBase64: bombPng.toString("base64")
    })
  });
  assert.equal(bombPngRes.status, 413);
  console.log("PASS 6: Oversize PNG pixel decompression bomb rejected (413)");

  // 7. JPEG decompression bomb (20000x20000 SOF0) -> 413
  const bombJpg = makeFakeJpegWithDims(20000, 20000);
  const bombJpgRes = await fetch(`${BASE}/api/upload`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": "198.51.100.15", ...authHdr },
    body: JSON.stringify({
      filename: "bomb.jpg",
      mimeType: "image/jpeg",
      dataBase64: bombJpg.toString("base64")
    })
  });
  assert.equal(bombJpgRes.status, 413);
  console.log("PASS 7: Oversize JPEG SOF0 pixel decompression bomb rejected (413)");

  // 8. Multipart parts/fields flood (>10 parts) -> 413
  const floodFd = new FormData();
  for (let i = 0; i < 15; i++) floodFd.append(`f${i}`, "v");
  const floodRes = await fetch(`${BASE}/api/upload`, {
    method: "POST",
    headers: { "X-Forwarded-For": "198.51.100.16", ...authHdr },
    body: floodFd
  });
  assert.equal(floodRes.status, 413);
  console.log("PASS 8: Multipart field-flood DoS rejected by busboy limits (413)");

  // 9. Excel Formula Injection neutralization WITHOUT corrupting negative numbers
  const evilPayload = {
    lang: "RU",
    data: {
      businessName: "=HYPERLINK(\"http://evil.example\",\"Click\")",
      inventory: [{ sku: "MB-1", name: "-1500", open: 10, stockIn: 0, adj: -2, reorder: 2, cost: 1000 }],
      sales: [{ date: "2026-11-29", product: "\t=SUM(1,2)", qty: 1, price: 5000, discount: 0, fee: 50, paid: true, method: "@cmd" }],
      expenses: [{ date: "2026-11-29", cat: "-2+3", amount: -1500, paid: true }],
      returns: []
    },
    metrics: { grossRev: 5000, refunds: 0, netRev: 5000, netCogs: 1000, grossProfit: 4000, grossMarginPct: "80.0", paidExp: -1500, fees: 50, opResult: -1500, pendingRev: 0, stockVal: 9000, lowStock: [] }
  };
  const expRes = await fetch(`${BASE}/api/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": "198.51.100.12" },
    body: JSON.stringify(evilPayload)
  });
  assert.equal(expRes.status, 200);
  const xlsxArrayBuf = await expRes.arrayBuffer();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.from(xlsxArrayBuf));
  const bizCell = wb.worksheets[0].getCell("B3").value;
  const opResultCell = wb.worksheets[0].getCell("B13").value;
  const tabFormulaCell = wb.worksheets[1].getCell("B2").value;
  const expCatCell = wb.worksheets[2].getCell("C2").value;
  const expAmtCell = wb.worksheets[2].getCell("E2").value;
  const negStrCell = wb.worksheets[3].getCell("B2").value;

  assert.ok(String(bizCell).startsWith("'="), `Expected escaped business name, got: ${bizCell}`);
  assert.ok(String(tabFormulaCell).startsWith("'\t="), `Expected escaped tab-prefixed formula, got: ${tabFormulaCell}`);
  assert.ok(String(expCatCell).startsWith("'-2+3"), `Expected escaped -2+3 formula, got: ${expCatCell}`);
  assert.equal(negStrCell, "-1500", `Legitimate signed number string '-1500' must NOT be corrupted, got: ${negStrCell}`);
  assert.equal(typeof expAmtCell, "number", "Numeric amount cell must remain a real number");
  assert.equal(expAmtCell, -1500);
  assert.equal(opResultCell, -1500);
  console.log("PASS 9: Excel formula injection (incl. \\t= bypass) escaped while negative numbers (-1500) stay intact");

  // 10. Real .xlsx multipart upload -> passes ZIP Central Directory check & streaming WorkbookReader
  const mpFd = new FormData();
  mpFd.append("lang", "RU");
  mpFd.append("file", new Blob([xlsxArrayBuf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), "valid_export.xlsx");
  const mpRes = await fetch(`${BASE}/api/upload`, {
    method: "POST",
    headers: { "X-Forwarded-For": "198.51.100.17", ...authHdr },
    body: mpFd
  });
  assert.equal(mpRes.status, 200);
  const mpJson = await mpRes.json();
  assert.equal(mpJson.ok, true);
  assert.ok(mpJson.stats && mpJson.stats.cleanRows > 0, "Expected yauzl pre-pass + ExcelJS to parse rows");
  console.log("PASS 10: Real .xlsx multipart upload passed yauzl real-inflate pre-pass + ExcelJS");

  // 11. Sparse-row bomb (.xlsx with row r="1048576") -> rejected with 413 BEFORE wb.xlsx.load()
  const sparseWb = new ExcelJS.Workbook();
  const sparseWs = sparseWb.addWorksheet("Bomb");
  sparseWs.getCell("A1").value = "Product";
  sparseWs.getCell("A1048576").value = "Boom";
  const sparseBuf = await sparseWb.xlsx.writeBuffer();
  const sparseFd = new FormData();
  sparseFd.append("lang", "RU");
  sparseFd.append("file", new Blob([sparseBuf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), "sparse_bomb.xlsx");
  const sparseRes = await fetch(`${BASE}/api/upload`, {
    method: "POST",
    headers: { "X-Forwarded-For": "198.51.100.18", ...authHdr },
    body: sparseFd
  });
  assert.equal(sparseRes.status, 413);
  console.log("PASS 11: Sparse-row XLSX bomb (<row r=\"1048576\">) rejected BEFORE wb.xlsx.load (413)");

  // 12. Rate limiting (429 + Retry-After header) on synthetic IP
  let status429 = 0;
  let retryAfter = null;
  for (let i = 1; i <= 11; i++) {
    const r = await fetch(`${BASE}/api/upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Forwarded-For": "198.51.100.99" },
      body: JSON.stringify({ filename: "x.png", mimeType: "image/png", dataBase64: "YWJj" })
    });
    if (i === 11) {
      status429 = r.status;
      retryAfter = r.headers.get("retry-after");
    }
  }
  assert.equal(status429, 429);
  assert.ok(Number(retryAfter) >= 1, `Expected Retry-After header >= 1, got: ${retryAfter}`);
  console.log("PASS 12: Per-IP rate limiting enforced (429 + Retry-After header)");

  console.log("\nALL 12 MERUX P0 SECURITY & EVAL CHECKS PASSED!");
}

main().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
