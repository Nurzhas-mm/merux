#!/usr/bin/env node
/**
 * Merux Pilot Data Anonymizer (Zero-Dependency)
 * Usage:
 *   node scripts/anonymize_pilot.mjs input.csv [out.csv] [--salt=LOCAL_SECRET]
 *
 * - Without --salt: generates random 16-byte salt (irreversible, recommended for Golden Eval Set).
 * - With --salt=...: deterministic local re-id tokens (keep salt strictly local; NEVER upload to Supabase/LLM).
 * - Preserves financial integrity (verifies total amount before === after; exits 2 on mismatch).
 */

import fs from "node:fs";
import crypto from "node:crypto";

const IDENTITY = new Set([
  "customer", "client", "buyer", "name", "fio", "фио", "клиент", "покупатель",
  "получатель", "имя", "аты", "тегі", "аты-жөні", "тұтынушы", "phone",
  "телефон", "тел", "iin", "иин", "бин", "bin", "email", "почта",
  "address", "адрес", "мекенжай", "мекен-жайы"
]);

const PROTECTED = new Set([
  "date", "amount", "sum", "total", "qty", "quantity", "price",
  "цена", "сумма", "итого", "количество", "дата", "sku", "product",
  "товар", "категория", "category", "сома", "күні", "тауар", "саны"
]);

const PHONE = /(?:\+7|8)[\s\-().]*(?:\d[\s\-().]*){10}/g;
const EMAIL = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;
const IIN = /\b\d{12}\b/g;
const PAN = /\b(?:\d[ \-]?){13,19}\b/g;

function luhn(s) {
  const d = [...s].filter((c) => /\d/.test(c)).map(Number);
  if (d.length < 13 || d.length > 19) return false;
  let t = 0;
  d.reverse().forEach((x, i) => {
    if (i % 2) {
      x *= 2;
      if (x > 9) x -= 9;
    }
    t += x;
  });
  return t % 10 === 0;
}

function normPhone(s) {
  const d = s.replace(/\D/g, "");
  return d.length === 11 && d[0] === "8" ? "7" + d.slice(1) : d;
}

function tok(salt, v, prefix) {
  return prefix + "_" + crypto.createHash("sha256").update(salt + v).digest("hex").slice(0, 8);
}

function detectDelimiter(text) {
  const firstLine = (text.split(/\r?\n/)[0] || "");
  const commas = (firstLine.match(/,/g) || []).length;
  const semis = (firstLine.match(/;/g) || []).length;
  return semis > commas ? ";" : ",";
}

function parseCSV(rawText, delim) {
  const t = rawText.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          q = false;
        }
      } else {
        cur += c;
      }
    } else if (c === '"') {
      q = true;
    } else if (c === delim) {
      row.push(cur);
      cur = "";
    } else if (c === "\n") {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else if (c !== "\r") {
      cur += c;
    }
  }
  if (cur !== "" || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}

function toCSV(rows, delim) {
  const needQuote = new RegExp(`[${delim}"\\n]`);
  return rows
    .map((row) => row.map((c) => (needQuote.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join(delim))
    .join("\n");
}

const [, , inp, outArg, ...flags] = process.argv;
if (!inp) {
  console.error("Usage: node scripts/anonymize_pilot.mjs input.csv [out.csv] [--salt=LOCAL_SECRET]");
  process.exit(1);
}

const sf = flags.find((f) => f.startsWith("--salt="));
const salt = sf ? sf.slice(7) : crypto.randomBytes(16).toString("hex");
const out = outArg && !outArg.startsWith("--") ? outArg : inp.replace(/\.csv$/i, "") + ".anon.csv";

const rawText = fs.readFileSync(inp, "utf8");
const delim = detectDelimiter(rawText);
const grid = parseCSV(rawText, delim);
if (!grid.length) {
  console.error("Input CSV is empty.");
  process.exit(1);
}

const head = grid[0].map((h) => h.trim().toLowerCase());
const rep = { identity_cells: 0, phone: 0, email: 0, iin: 0, card: 0 };

const body = grid.slice(1).map((row) =>
  row.map((v, i) => {
    const h = head[i] || "";
    if (PROTECTED.has(h)) return v;
    if (IDENTITY.has(h)) {
      if (!v.trim()) return v;
      rep.identity_cells++;
      const base = h.includes("phone") || h.includes("тел") ? normPhone(v) : v.trim().toLowerCase();
      return tok(salt, base, "ID");
    }
    let s = v;
    s = s
      .replace(PHONE, () => { rep.phone++; return "[PHONE]"; })
      .replace(EMAIL, () => { rep.email++; return "[EMAIL]"; })
      .replace(PAN, (m) => (luhn(m) ? (rep.card++, "[CARD]") : m))
      .replace(IIN, () => { rep.iin++; return "[IIN]"; });
    return s;
  })
);

const amtIdx = head.findIndex((h) => ["amount", "sum", "total", "сумма", "итого", "сома"].includes(h));
const sumCol = (g) => (amtIdx === -1 ? 0 : g.slice(1).reduce((a, r) => a + (parseFloat(String(r[amtIdx] || "").replace(/[₸,\s]/g, "")) || 0), 0));
const before = Math.round(sumCol(grid) * 100) / 100;
const after = Math.round(sumCol([head, ...body]) * 100) / 100;

fs.writeFileSync(out, toCSV([grid[0], ...body], delim), "utf8");
fs.writeFileSync(
  out + ".report.json",
  JSON.stringify(
    {
      rows: body.length,
      delimiter: delim,
      report: rep,
      amount_before: before,
      amount_after: after,
      integrity: before === after,
      salt_stored: Boolean(sf)
    },
    null,
    2
  ),
  "utf8"
);

console.log(`rows=${body.length} integrity=${before === after} report=${JSON.stringify(rep)} -> ${out}`);
if (before !== after) {
  console.error("FINANCIAL INTEGRITY FAIL");
  process.exit(2);
}
