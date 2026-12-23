#!/usr/bin/env node
/**
 * Merux Full-Stack Security Regression Audit Suite (Block 3B)
 * Tests all 6 threat vectors offline + against http://localhost:8080:
 *   1) HTTP Headers, CSP & CORS (cross-origin mutations + OPTIONS blocked with 403)
 *   2) Auth, Stealth Admin RBAC & Supabase SQL/RLS Migration Hygiene
 *   3) File Upload & Export Security (enhanced formula injection, proto pollution, OLE2/traversal)
 *   4) Frontend DOM XSS Static & Encoding Hygiene
 *   5) AI Prompt-Injection Boundary & Concurrent SSE Stream Cap
 *   6) Privacy, Crash-Log Redaction & Zero-Secret Client Exposure
 *
 * Run: node tests/security_audit.mjs
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ExcelJS from "exceljs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const BASE = (process.env.MERUX_AUDIT_BASE || "http://localhost:8080").replace(/\/$/, "");

let passed = 0;
let failed = 0;

async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`PASS ${passed}. ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL ${name}: ${err.message}`);
  }
}

console.log(`=== MERUX SECURITY AUDIT SUITE (${BASE}) ===\n`);

// 1. Security Headers, CSP & Strict CORS
await check("Headers & CSP: object-src 'none', no unsafe-inline/unsafe-eval in script-src, HSTS, XFO, nosniff, PP", async () => {
  const res = await fetch(`${BASE}/site/`);
  assert.equal(res.status, 200);
  const csp = res.headers.get("content-security-policy") || "";
  assert.ok(csp.includes("object-src 'none'"), "missing object-src 'none'");
  assert.ok(csp.includes("frame-ancestors 'none'"), "missing frame-ancestors 'none'");
  assert.ok(csp.includes("base-uri 'none'"), "missing base-uri 'none'");
  const scriptSrc = (csp.match(/script-src\s+([^;]+)/i) || [])[1] || "";
  assert.ok(!scriptSrc.includes("unsafe-inline"), "unsafe-inline in script-src");
  assert.ok(!scriptSrc.includes("unsafe-eval"), "unsafe-eval in script-src");
  assert.ok((res.headers.get("strict-transport-security") || "").includes("max-age="));
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.equal(res.headers.get("x-frame-options"), "DENY");
  assert.ok((res.headers.get("permissions-policy") || "").includes("payment=()"));
  assert.ok((res.headers.get("permissions-policy") || "").includes("usb=()"));
});

await check("Strict CORS: cross-origin mutations & OPTIONS preflight rejected (403), never '*' with creds", async () => {
  for (const [method, ep] of [
    ["POST", "/api/chat"],
    ["POST", "/api/upload"],
    ["POST", "/api/export"],
    ["PUT", "/api/workspace"],
    ["OPTIONS", "/api/chat"]
  ]) {
    const res = await fetch(`${BASE}${ep}`, {
      method,
      headers: { Origin: "https://evil-attacker.example", "Content-Type": "application/json" },
      body: method === "OPTIONS" ? undefined : JSON.stringify({})
    });
    assert.equal(res.status, 403, `${method} ${ep} expected 403, got ${res.status}`);
    assert.notEqual(res.headers.get("access-control-allow-origin"), "*");
  }
});

// 2. Auth, Stealth Admin RBAC & Supabase RLS SQL Hygiene
await check("Auth & Stealth Admin RBAC: /api/admin/* returns stealth 404, no secrets in /api/config or /api/status", async () => {
  for (const ep of ["/api/admin/overview", "/api/admin/set-plan", "/api/admin/delete-user"]) {
    const res = await fetch(`${BASE}${ep}`, {
      method: ep.includes("overview") ? "GET" : "POST",
      headers: { "Content-Type": "application/json" },
      body: ep.includes("overview") ? undefined : JSON.stringify({ userId: "00000000-0000-0000-0000-000000000000", tier: "pro" })
    });
    assert.equal(res.status, 404, `${ep} should return stealth 404, got ${res.status}`);
  }
  const cfg = await (await fetch(`${BASE}/api/config`)).json();
  assert.ok(!("serviceRoleKey" in cfg) && !("geminiApiKey" in cfg) && !("adminKey" in cfg));
  const st = await (await fetch(`${BASE}/api/status`)).json();
  assert.deepEqual(Object.keys(st).sort(), ["ok", "ready"]);
});

await check("Supabase SQL migrations: RLS enabled on all tables, zero USING (true), search_path pinned, escalation trigger present", () => {
  const m1 = fs.readFileSync(path.join(ROOT, "supabase/migrations/0001_workspaces.sql"), "utf8");
  const m2 = fs.readFileSync(path.join(ROOT, "supabase/migrations/0002_usage_and_funnel.sql"), "utf8");
  const m3 = fs.readFileSync(path.join(ROOT, "supabase/migrations/0003_security_hardening.sql"), "utf8");
  const all = m1 + "\n" + m2 + "\n" + m3;
  assert.ok(/enable row level security/i.test(m1));
  assert.ok(/usage_counters enable row level security/i.test(m2));
  assert.ok(/funnel_events enable row level security/i.test(m2));
  assert.ok(!/using\s*\(\s*true\s*\)/i.test(all), "Found overly permissive USING (true) RLS policy!");
  assert.ok(/trg_prevent_client_plan_escalation/.test(m3));
  assert.ok(/set search_path = ''/.test(m3));
  assert.ok(/revoke insert, update, delete on public\.usage_counters/i.test(m3));
});

// 3. File Upload & Export Security
await check("Export security: Unicode/control formula-injection vectors neutralized in .xlsx, __proto__ rejected (400)", async () => {
  const badProto = await fetch(`${BASE}/api/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: '{"lang":"RU","data":{"__proto__":{"polluted":true}}}'
  });
  assert.equal(badProto.status, 400);

  const payloads = [
    "=CMD|' /C calc'!A0",
    "\u00a0=1+1",
    "\v=HYPERLINK(\"http://evil\")",
    "|calc",
    "@SUM(A1:A2)",
    "\r=2+2"
  ];
  const res = await fetch(`${BASE}/api/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      lang: "RU",
      data: {
        businessName: "=1+1",
        sales: payloads.map((p, idx) => ({ date: "2026-12-01", product: p, qty: 1, price: idx === 0 ? -1500 : 1000, discount: 0, fee: 0, method: "Cash", paid: true })),
        expenses: [],
        returns: [],
        inventory: []
      },
      metrics: {}
    })
  });
  assert.equal(res.status, 200);
  const buf = Buffer.from(await res.arrayBuffer());
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const wsSummary = wb.worksheets[0];
  const bizVal = String(wsSummary.getRow(3).getCell(2).value || "");
  assert.ok(bizVal.startsWith("'="), `Expected businessName formula neutralized, got: ${bizVal}`);
  const wsSales = wb.worksheets[1];
  for (let i = 0; i < payloads.length; i++) {
    const prodVal = String(wsSales.getRow(i + 2).getCell(2).value || "");
    assert.ok(prodVal.startsWith("'"), `Payload #${i} (${JSON.stringify(payloads[i])}) NOT neutralized: ${JSON.stringify(prodVal)}`);
  }
});

await check("Upload security: legacy .xls OLE2 & binary-as-CSV & path traversal blocked", async () => {
  const serverSrc = fs.readFileSync(path.join(ROOT, "server.mjs"), "utf8");
  assert.ok(/isOle2LegacyXls/.test(serverSrc));
  assert.ok(/Binary file disguised as CSV rejected/.test(serverSrc));
  assert.ok(/path\.basename\(filename/.test(serverSrc));
});

// 4. Frontend DOM XSS Hygiene
await check("Frontend DOM XSS: 0 inline scripts/handlers, esc() complete, drawer numbers coerced, AI actions sanitized", () => {
  const html = fs.readFileSync(path.join(ROOT, "site/index.html"), "utf8");
  const js = fs.readFileSync(path.join(ROOT, "site/app.js"), "utf8");
  assert.equal((html.match(/<script\b(?![^>]*\bsrc=)[^>]*>/gi) || []).length, 0);
  assert.equal((html.match(/\bon[a-z]+\s*=/gi) || []).length, 0);
  assert.ok(js.includes('.replaceAll("&", "&amp;")') && js.includes('.replaceAll("<", "&lt;")') && js.includes('.replaceAll("\'", "&#39;")'));
  assert.ok(/value="\$\{Number\(s\.qty\) \|\| 0\}"/.test(js), "renderDrawer s.qty not coerced");
  assert.ok(/value="\$\{Number\(p\.cost\) \|\| 0\}"/.test(js), "renderDrawer p.cost not coerced");
  assert.ok(/const fin = \(v, fallback = 0\)/.test(js), "applyAiActions missing finite guard");
  assert.ok(/id="btn-open-admin"[^>]*hidden/.test(html), "#btn-open-admin must be hidden");
  assert.equal((html.match(/uploadPiiHint/g) || []).length, 2, "uploadPiiHint HTML count must be 2");
});

// 5. AI Prompt-Injection Boundary & SSE Concurrency Cap
await check("AI prompt-injection boundary & SSE concurrency cap verified in server.mjs", () => {
  const src = fs.readFileSync(path.join(ROOT, "server.mjs"), "utf8");
  assert.ok(/MAX_CONCURRENT_SSE_PER_SUBJECT\s*=\s*4/.test(src));
  assert.ok(/MAX_CONCURRENT_SSE_GLOBAL\s*=\s*80/.test(src));
  assert.ok(/sanitizeExtractedActions\(/.test(src));
  assert.ok(/<UNTRUSTED_WORKSPACE_DATA>/.test(src));
  assert.ok(/<UNTRUSTED_FILE_\$\{nonce\}>/.test(src));
  assert.ok(/UNTRUSTED_\(\?:FILE\|WORKSPACE_DATA\)/.test(src));
});

// 6. Privacy, Malformed JSON & Crash-Log Hygiene
await check("Privacy & error hygiene: malformed JSON returns clean 400 without stack trace, no raw unhandledRejection dump", async () => {
  const res = await fetch(`${BASE}/api/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{not-valid-json"
  });
  assert.equal(res.status, 400);
  const txt = await res.text();
  assert.ok(!/at\s+[A-Za-z0-9_]+\s*\(|\/Users\/|node_modules/.test(txt), "Stack trace or internal path leaked!");

  const src = fs.readFileSync(path.join(ROOT, "server.mjs"), "utf8");
  assert.ok(/console\.error\("Unhandled rejection:", err\?\.message \|\| String\(err\)\)/.test(src));
});

console.log(`\n=== SECURITY AUDIT SUMMARY: ${passed} PASS / ${failed} FAIL ===`);
if (failed > 0) process.exit(1);
