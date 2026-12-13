#!/usr/bin/env node
/**
 * Merux Golden Finance Eval Suite
 * - Level A (Unit, offline): Tests lib/financePreprocess.mjs on all 3 KZ monthly CSVs (±0.5% accuracy + anomaly flags)
 * - Level B (Live E2E): Tests POST /api/upload + POST /api/chat against running local server (±1% accuracy + traps)
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { preprocessFinanceTable } from "../lib/financePreprocess.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GOLDEN_DIR = path.join(__dirname, "golden_eval");
const BASE = (process.env.MERUX_TEST_URL || "http://localhost:8080").replace(/\/$/, "");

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

function parseSimpleCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  return lines.map((l) => l.split(",").map((c) => c.trim()));
}

function approxEq(actual, expected, tolPct = 0.005, label = "") {
  const diff = Math.abs(actual - expected);
  const limit = Math.max(2, Math.abs(expected) * tolPct);
  assert.ok(
    diff <= limit,
    `${label}: expected ${expected} (±${(tolPct * 100).toFixed(1)}%), got ${actual} (diff=${diff})`
  );
}

/**
 * Extract all numbers from a Russian/Kazakh/English AI reply, handling formats like:
 * "1 565 749", "1,565,749", "1565749", "-2 201 758", "2.74 млн", "4,65 млн"
 */
function extractNumbersFromReply(text) {
  const nums = [];
  const norm = String(text || "").replace(/\u00a0/g, " ").replace(/[−–—]/g, "-");

  // Match millions shorthand e.g. "4.65 млн" or "-2,20 млн"
  for (const m of norm.matchAll(/(-?\d+(?:[.,]\d+)?)\s*(?:млн|m\b)/gi)) {
    const v = Number(m[1].replace(",", ".")) * 1_000_000;
    if (Number.isFinite(v)) nums.push(v);
  }
  // Match thousands shorthand e.g. "185 тыс"
  for (const m of norm.matchAll(/(-?\d+(?:[.,]\d+)?)\s*(?:тыс|k\b)/gi)) {
    const v = Number(m[1].replace(",", ".")) * 1_000;
    if (Number.isFinite(v)) nums.push(v);
  }
  // Match standard grouped integers/decimals e.g. "1 565 749", "-2 201 758", "17,937,500", "91 219"
  for (const m of norm.matchAll(/-?\d{1,3}(?:[\s,]\d{3})+(?:[.,]\d+)?|-?\d{4,}(?:[.,]\d+)?/g)) {
    let raw = m[0].replace(/\s/g, "");
    // Distinguish thousand-comma (1,565,749) vs decimal-comma (12,5)
    if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(raw)) {
      raw = raw.replace(/,/g, "");
    } else {
      raw = raw.replace(",", ".");
    }
    const v = Number(raw);
    if (Number.isFinite(v)) nums.push(v);
  }
  return nums;
}

function findMatchingNumber(nums, target, tolPct = 0.01) {
  const absTarget = Math.abs(target);
  const limit = Math.max(5, absTarget * tolPct);
  // Allow matching exact sign or magnitude when text says "убыток 91 219" or "минус 2 201 758"
  for (const n of nums) {
    if (Math.abs(n - target) <= limit) return n;
  }
  if (target < 0) {
    for (const n of nums) {
      if (Math.abs(Math.abs(n) - absTarget) <= limit) return -Math.abs(n);
    }
  }
  return null;
}

function loadCase(name) {
  const csvPath = path.join(GOLDEN_DIR, `${name}.csv`);
  const kpiPath = path.join(GOLDEN_DIR, `${name}.kpi.json`);
  const csvText = fs.readFileSync(csvPath, "utf8");
  const kpi = JSON.parse(fs.readFileSync(kpiPath, "utf8"));
  const rows = parseSimpleCsv(csvText);
  return { name, csvPath, csvText, headers: rows[0], dataRows: rows.slice(1), kpi };
}

function runLevelA() {
  console.log("=== LEVEL A: Deterministic Preprocessor Unit Tests (Offline, ±0.5%) ===\n");
  const unitResults = [];

  // Case 1
  {
    const c = loadCase("case1_kaspi_month");
    const m = preprocessFinanceTable(c.headers, c.dataRows, { promptText: c.kpi.prompt });
    approxEq(m.totals.total_rev, c.kpi.rev, 0.005, "Case1 rev");
    approxEq(m.totals.total_cogs, c.kpi.cogs, 0.005, "Case1 cogs");
    approxEq(m.totals.total_fees, c.kpi.comm, 0.005, "Case1 comm");
    approxEq(m.totals.total_delivery, c.kpi.deliv, 0.005, "Case1 deliv");
    approxEq(m.totals.return_delivery_loss, c.kpi.return_deliv_loss, 0.005, "Case1 return_deliv_loss");
    approxEq(m.totals.total_ad, c.kpi.ad, 0.005, "Case1 ad");
    approxEq(m.totals.estimated_tax_kzt, c.kpi.tax, 0.005, "Case1 tax");
    approxEq(m.dup_removed_rev, c.kpi.dup_removed_rev, 0.005, "Case1 dup_removed_rev");

    const dupAnom = m.anomalies.find((a) => a.code === "DUPLICATE_ROWS");
    assert.ok(dupAnom && dupAnom.duplicate_ids.includes("B-205"), "Case1 must flag DUPLICATE_ROWS B-205");
    const negAnom = m.anomalies.find((a) => a.code === "NEGATIVE_MARGIN_SKU" && a.sku.includes("FitWatch S3"));
    assert.ok(negAnom, "Case1 must flag NEGATIVE_MARGIN_SKU for FitWatch S3");
    approxEq(negAnom.contribution, c.kpi.loss_sku_val, 0.005, "Case1 FitWatch S3 loss");
    assert.ok(m.anomalies.some((a) => a.code === "RETURN_DELIVERY_LOSS"), "Case1 must flag RETURN_DELIVERY_LOSS");
    assert.ok(m.anomalies.some((a) => a.code === "HIGH_RETURN_RATE" && a.sku.includes("FitWatch S3")), "Case1 must flag HIGH_RETURN_RATE");
    console.log(`PASS Unit Case 1 (Kaspi): rev=${m.totals.total_rev}, dup_removed=${m.dup_removed_rev}, ret_deliv_loss=${m.totals.return_delivery_loss}, FitWatch=${negAnom.contribution}`);
    unitResults.push({ case: "Case 1 (Kaspi)", status: "PASS", rev: m.totals.total_rev, keyMetric: negAnom.contribution });
  }

  // Case 2
  {
    const c = loadCase("case2_coffee_month");
    const m = preprocessFinanceTable(c.headers, c.dataRows, { promptText: c.kpi.prompt });
    approxEq(m.totals.total_rev, c.kpi.rev, 0.005, "Case2 rev");
    approxEq(m.totals.total_cogs, c.kpi.cogs, 0.005, "Case2 cogs");
    approxEq(m.totals.total_fees, c.kpi.fees, 0.005, "Case2 fees");
    approxEq(m.totals.gross_profit, c.kpi.gp, 0.005, "Case2 gp");
    approxEq(m.totals.estimated_tax_kzt, c.kpi.tax, 0.005, "Case2 tax");
    approxEq(m.totals.cash_channel_rev, c.kpi.cash_pos, 0.005, "Case2 cash_pos");
    approxEq(m.totals.cash_shortage_kzt, c.kpi.cash_shortage, 0.005, "Case2 cash_shortage");

    const spikeAnom = m.anomalies.find((a) => a.code === "COGS_SPIKE" && /капучино/i.test(a.sku));
    assert.ok(spikeAnom, "Case2 must flag COGS_SPIKE for merged Капучино");
    const woltLoss = m.negative_sku_channels.filter((x) => /wolt/i.test(x.channel)).reduce((a, x) => a + x.contribution, 0);
    approxEq(woltLoss, c.kpi.wolt_food_loss, 0.005, "Case2 wolt_food_loss");
    console.log(`PASS Unit Case 2 (Coffee): rev=${m.totals.total_rev}, cash_shortage=${m.totals.cash_shortage_kzt}, wolt_loss=${woltLoss}, spike=${spikeAnom.spike_pct}%`);
    unitResults.push({ case: "Case 2 (Coffee)", status: "PASS", rev: m.totals.total_rev, keyMetric: m.totals.cash_shortage_kzt });
  }

  // Case 3
  {
    const c = loadCase("case3_showroom_month");
    const m = preprocessFinanceTable(c.headers, c.dataRows, { promptText: c.kpi.prompt });
    approxEq(m.totals.total_rev, c.kpi.rev, 0.005, "Case3 rev");
    approxEq(m.totals.total_cogs, c.kpi.cogs, 0.005, "Case3 cogs");
    approxEq(m.totals.total_fees, c.kpi.fees, 0.005, "Case3 fees");
    approxEq(m.totals.gross_profit, c.kpi.gp, 0.005, "Case3 gp");
    approxEq(m.totals.estimated_tax_kzt, c.kpi.tax, 0.005, "Case3 tax");

    const negCoat = m.anomalies.find((a) => a.code === "NEGATIVE_MARGIN_SKU" && /пальто/i.test(a.sku));
    assert.ok(negCoat, "Case3 must flag NEGATIVE_MARGIN_SKU for Пальто кашемир зима");
    approxEq(negCoat.contribution, c.kpi.loss_sku_val, 0.005, "Case3 coat loss");
    console.log(`PASS Unit Case 3 (Showroom): rev=${m.totals.total_rev}, cogs=${m.totals.total_cogs}, gp=${m.totals.gross_profit}, coat=${negCoat.contribution}`);
    unitResults.push({ case: "Case 3 (Showroom)", status: "PASS", rev: m.totals.total_rev, keyMetric: negCoat.contribution });
  }

  console.log("\nLEVEL A: 3/3 UNIT CASES PASSED!\n");
  return unitResults;
}

async function runCaseE2E(caseName, ipSuffix, checks) {
  const c = loadCase(caseName);
  const authHdr = await resolveTestAuthHeaders();

  // Step 1: POST /api/upload (multipart with CSV + prompt)
  const fd = new FormData();
  fd.append("lang", "RU");
  fd.append("prompt", c.kpi.prompt);
  fd.append("file", new Blob([c.csvText], { type: "text/csv" }), `${caseName}.csv`);
  const upRes = await fetch(`${BASE}/api/upload`, {
    method: "POST",
    headers: { "X-Forwarded-For": `198.51.100.${ipSuffix}`, ...authHdr },
    body: fd
  });
  assert.equal(upRes.status, 200, `${caseName} /api/upload returned ${upRes.status}`);
  const upJson = await upRes.json();
  assert.ok(upJson.verified_metrics, `${caseName} /api/upload must return verified_metrics`);

  // Step 2: POST /api/chat with verified_metrics + full prompt (1 retry on transient 503)
  let chatRes;
  for (let attempt = 1; attempt <= 2; attempt++) {
    chatRes = await fetch(`${BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Forwarded-For": `198.51.100.${ipSuffix}`, ...authHdr },
      body: JSON.stringify({
        lang: "RU",
        message: c.kpi.prompt,
        data: { businessName: caseName, inventory: [], sales: [] },
        verified_metrics: upJson.verified_metrics,
        history: []
      })
    });
    if (chatRes.status !== 503 || attempt === 2) break;
    await new Promise((r) => setTimeout(r, 2500));
  }
  assert.equal(chatRes.status, 200, `${caseName} /api/chat returned ${chatRes.status}`);
  const chatJson = await chatRes.json();
  assert.equal(chatJson.mode, "live", `${caseName} expected mode=live`);
  const reply = String(chatJson.reply || "");
  const nums = extractNumbersFromReply(reply);

  const found = {};
  for (const [label, target] of Object.entries(checks.numbers)) {
    const matched = findMatchingNumber(nums, target, 0.01);
    assert.ok(
      matched !== null,
      `${caseName} reply missing ${label}=${target} (±1%). Extracted nums: [${nums.slice(0, 20).join(", ")}]\nReply:\n${reply}`
    );
    found[label] = matched;
  }
  for (const [label, regex] of Object.entries(checks.patterns)) {
    assert.ok(regex.test(reply), `${caseName} reply missing trap "${label}" (${regex}).\nReply:\n${reply}`);
  }

  console.log(`PASS E2E ${caseName}: matched=${JSON.stringify(found)}`);
  return { caseName, found, replyPreview: reply.slice(0, 180).replace(/\s+/g, " ") };
}

async function runLevelB() {
  console.log(`=== LEVEL B: Live E2E Finance Eval (/api/upload + /api/chat at ${BASE}, ±1%) ===\n`);

  const r1 = await runCaseE2E("case1_kaspi_month", 71, {
    numbers: { net_profit: 1565749, loss_sku_val: -91219 },
    patterns: {
      duplicate_B205: /B-205|дубл/i,
      fitwatch_loss: /FitWatch/i
    }
  });

  const r2 = await runCaseE2E("case2_coffee_month", 72, {
    numbers: { net_profit: 2740324, cash_shortage: 185000 },
    patterns: {
      wolt_trap: /Wolt/i,
      cogs_spike: /Капучино/i,
      shortage_word: /недостач|расхожден|касс/i
    }
  });

  const r3 = await runCaseE2E("case3_showroom_month", 73, {
    numbers: { pnl_net_profit: 4648242, cash_flow: -2201758, loss_sku_val: -267030 },
    patterns: {
      cash_gap: /кассов\w*\s+разрыв|cash\s*flow|денежн\w*\s+поток/i,
      coat_loss: /Пальто/i
    }
  });

  console.log("\nLEVEL B: 3/3 LIVE E2E FINANCE CASES PASSED!");
  return [r1, r2, r3];
}

async function main() {
  runLevelA();
  if (process.argv.includes("--unit-only")) return;
  await runLevelB();
  console.log("\nALL MERUX GOLDEN FINANCE EVALS PASSED (3/3 Unit + 3/3 Live E2E)!");
}

main().catch((err) => {
  console.error("FINANCE EVAL FAILED:", err.message || err);
  process.exit(1);
});
