#!/usr/bin/env node
/**
 * Merux 100-Case Benchmark & DPO Failure Collector
 *
 * Modes:
 *   node tests/eval_100.mjs --unit   -> Offline deterministic check on all 100 CSVs (±0.5% + 12 traps)
 *   node tests/eval_100.mjs --live   -> Leakage-free live E2E benchmark on 20 val cases (Standart vs Pro, ±1%, auto-DPO capture)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { preprocessFinanceTable } from "../lib/financePreprocess.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const EVAL_DIR = path.join(__dirname, "golden_eval_100");
const VAL_IDS_PATH = path.join(ROOT, "datasets", "val_20_ids.json");
const SFT_PATH = path.join(ROOT, "datasets", "merux_100_cases_sft.jsonl");
const DPO_OUT_PATH = path.join(ROOT, "datasets", "dpo_failures.jsonl");
const BASE = (process.env.MERUX_TEST_URL || "http://localhost:8080").replace(/\/$/, "");

function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  return lines.map((l) => l.split(",").map((c) => c.trim()));
}

function withinTol(actual, expected, tolPct) {
  const limit = Math.max(3, Math.abs(expected) * tolPct);
  return Math.abs(actual - expected) <= limit;
}

function extractNumbersFromReply(text) {
  const nums = [];
  const norm = String(text || "").replace(/\u00a0/g, " ").replace(/[−–—]/g, "-");

  for (const m of norm.matchAll(/(-?\d+(?:[.,]\d+)?)\s*(?:млн|миллион\w*|m\b)/gi)) {
    const v = Number(m[1].replace(",", ".")) * 1_000_000;
    if (Number.isFinite(v)) nums.push(v);
  }
  for (const m of norm.matchAll(/(-?\d+(?:[.,]\d+)?)\s*(?:тыс|мың|k\b)/gi)) {
    const v = Number(m[1].replace(",", ".")) * 1_000;
    if (Number.isFinite(v)) nums.push(v);
  }
  for (const m of norm.matchAll(/-?\d{1,3}(?:[\s,]\d{3})+(?:[.,]\d+)?|-?\d{4,}(?:[.,]\d+)?/g)) {
    let raw = m[0].replace(/\s/g, "");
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

function hasNumberMatch(nums, target, tolPct = 0.01) {
  const absTarget = Math.abs(target);
  const limit = Math.max(10, absTarget * tolPct);
  for (const n of nums) {
    if (Math.abs(n - target) <= limit) return true;
  }
  if (target < 0) {
    for (const n of nums) {
      if (Math.abs(Math.abs(n) - absTarget) <= limit) return true;
    }
  }
  return false;
}

function loadCase100(caseId) {
  const kpiPath = path.join(EVAL_DIR, "kpi", `${caseId}.kpi.json`);
  const csvPath = path.join(EVAL_DIR, "cases", `${caseId}.csv`);
  const kpi = JSON.parse(fs.readFileSync(kpiPath, "utf8"));
  const rows = parseCsv(fs.readFileSync(csvPath, "utf8"));
  return { caseId, kpi, headers: rows[0], dataRows: rows.slice(1) };
}

function runUnit100() {
  console.log("=== MERUX EVAL-100: UNIT MODE (100 CSVs, 0 API tokens, ±0.5%) ===\n");
  const kpiFiles = fs.readdirSync(path.join(EVAL_DIR, "kpi")).filter((f) => f.endsWith(".kpi.json")).sort();
  let pass = 0;
  let fail = 0;
  const byVertical = {};

  for (const kf of kpiFiles) {
    const caseId = kf.replace(".kpi.json", "");
    const c = loadCase100(caseId);
    const m = preprocessFinanceTable(c.headers, c.dataRows, { promptText: c.kpi.prompt });
    const exp = c.kpi.expected;
    const errs = [];

    if (!withinTol(m.rev, exp.rev, 0.005)) errs.push(`rev: got ${m.rev}, exp ${exp.rev}`);
    if (!withinTol(m.cogs, exp.cogs, 0.005)) errs.push(`cogs: got ${m.cogs}, exp ${exp.cogs}`);
    if (!withinTol(m.fees, exp.fees, 0.005)) errs.push(`fees: got ${m.fees}, exp ${exp.fees}`);
    if (!withinTol(m.pnl_net_profit, exp.pnl_net_profit, 0.005)) errs.push(`pnl_net_profit: got ${m.pnl_net_profit}, exp ${exp.pnl_net_profit}`);
    if (!withinTol(m.cash_flow, exp.cash_flow, 0.005)) errs.push(`cash_flow: got ${m.cash_flow}, exp ${exp.cash_flow}`);

    const codes = new Set(m.anomalies.map((a) => a.code));
    const traps = new Set(c.kpi.traps || []);
    if (traps.has("duplicate_row") && !codes.has("DUPLICATE_ROWS")) errs.push("missing DUPLICATE_ROWS");
    if (traps.has("negative_margin_sku") && !codes.has("NEGATIVE_MARGIN_SKU")) errs.push("missing NEGATIVE_MARGIN_SKU");
    if (traps.has("cogs_spike") && !codes.has("COGS_SPIKE")) errs.push("missing COGS_SPIKE");
    if (traps.has("return_delivery_loss") && !codes.has("RETURN_DELIVERY_LOSS")) errs.push("missing RETURN_DELIVERY_LOSS");
    if (traps.has("cash_shortage") && !codes.has("CASH_SHORTAGE")) errs.push("missing CASH_SHORTAGE");
    if (traps.has("owner_draw_confusion") && !codes.has("OWNER_DRAW_NOT_EXPENSE")) errs.push("missing OWNER_DRAW_NOT_EXPENSE");
    if (exp.cash_flow < 0 && !codes.has("CASH_GAP")) errs.push("missing CASH_GAP");

    const v = c.kpi.vertical;
    if (!byVertical[v]) byVertical[v] = { pass: 0, total: 0 };
    byVertical[v].total++;

    if (errs.length === 0) {
      pass++;
      byVertical[v].pass++;
    } else {
      fail++;
      console.log(`FAIL ${caseId} (${v}): ${errs.join(" | ")}`);
    }
  }

  for (const [v, st] of Object.entries(byVertical)) {
    console.log(`  [${st.pass === st.total ? "PASS" : "FAIL"}] ${v.padEnd(24)} ${st.pass}/${st.total}`);
  }
  console.log(`\nUNIT SUMMARY: ${pass}/${kpiFiles.length} PASS (${fail} FAIL)\n`);
  if (fail > 0) process.exit(1);
}

async function resolveOwnerBearer() {
  if (process.env.SMOKE_BEARER_TOKEN) return process.env.SMOKE_BEARER_TOKEN;
  const vaultPath = path.join(ROOT, ".merux-admin-credentials.txt");
  if (!fs.existsSync(vaultPath)) return null;
  const vault = fs.readFileSync(vaultPath, "utf8");
  const email = (vault.match(/Логин \(Email\):\s+(\S+)/) || [])[1];
  const pass = (vault.match(/Пароль:\s+(\S+)/) || [])[1];
  if (!email || !pass) return null;
  const cfg = await (await fetch(`${BASE}/api/config`)).json();
  if (!cfg?.supabaseUrl || !cfg?.supabaseAnonKey) return null;
  const sb = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: false } });
  const { data } = await sb.auth.signInWithPassword({ email, password: pass });
  return data?.session?.access_token || null;
}

function loadGoldSftMap() {
  const map = new Map();
  if (!fs.existsSync(SFT_PATH)) return map;
  const lines = fs.readFileSync(SFT_PATH, "utf8").split(/\r?\n/).filter(Boolean);
  for (const l of lines) {
    try {
      const r = JSON.parse(l);
      if (r?.meta?.case_id) {
        map.set(r.meta.case_id, {
          prompt: r.messages?.[1]?.content || "",
          chosen: r.messages?.[2]?.content || ""
        });
      }
    } catch (_) {}
  }
  return map;
}

function evaluateLiveReply(reply, kpi) {
  const reasons = [];
  const nums = extractNumbersFromReply(reply);
  const exp = kpi.expected;
  const lower = String(reply || "").toLowerCase();

  if (!hasNumberMatch(nums, exp.pnl_net_profit, 0.01)) {
    reasons.push(`missing_pnl_net_profit(exp=${exp.pnl_net_profit})`);
  }
  if (!hasNumberMatch(nums, exp.cash_flow, 0.01)) {
    reasons.push(`missing_cash_flow(exp=${exp.cash_flow})`);
  }

  const traps = new Set(kpi.traps || []);
  if (traps.has("negative_margin_sku")) {
    const negSkus = Object.keys(exp.negative_skus || {});
    const skuTokens = negSkus
      .flatMap((s) => s.toLowerCase().replace(/[()]/g, " ").split(/\s+/))
      .filter((w) => w.length >= 4 && !/акция/.test(w));
    const mentionedSku = skuTokens.some((tok) => lower.includes(tok)) || /убыточ|шығынды|теріс\s+маржа|минус/i.test(reply);
    if (!mentionedSku) reasons.push("missing_negative_sku_mention");
  }
  if (traps.has("duplicate_row")) {
    if (!/дубл|задвоен|қайталан|[a-z]-\d{3}/i.test(reply)) {
      reasons.push("missing_duplicate_mention");
    }
  }
  if (exp.cash_flow < 0) {
    if (!/разрыв|алшақтық|тапшылық|отток|минус|теріс|cash\s*gap/i.test(reply)) {
      reasons.push("missing_cash_gap_mention");
    }
  }
  if (traps.has("owner_draw_confusion")) {
    if (!/личн|дивиденд|жеке|собственник|владел|иесі|не\s+расход|шығын\s+емес|p&l/i.test(reply)) {
      reasons.push("missing_owner_draw_explanation");
    }
  }

  return { ok: reasons.length === 0, reasons };
}

async function callTierChat(c, tier, bearer) {
  const reqLang = c.kpi.lang === "kz" ? "KZ" : "RU";
  const headers = {
    "Content-Type": "application/json",
    "X-Merux-Eval-Tier": tier
  };
  if (bearer) headers.Authorization = `Bearer ${bearer}`;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(`${BASE}/api/chat`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        lang: reqLang,
        message: c.kpi.prompt,
        data: { businessName: c.kpi.business_name, inventory: [], sales: [] },
        table: { headers: c.headers, rows: c.dataRows },
        history: []
      })
    });
    if (res.status === 200) {
      const j = await res.json();
      return j.reply || "";
    }
    if ((res.status === 429 || res.status === 503) && attempt < 3) {
      await new Promise((r) => setTimeout(r, 2500 * attempt));
      continue;
    }
    const errTxt = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${errTxt.slice(0, 140)}`);
  }
  return "";
}

async function runLive20() {
  console.log(`=== MERUX EVAL-100: LIVE 20-VAL BENCHMARK (${BASE}, Zero-Leakage) ===\n`);
  const valIds = JSON.parse(fs.readFileSync(VAL_IDS_PATH, "utf8"));
  const goldMap = loadGoldSftMap();
  const bearer = await resolveOwnerBearer();
  if (!bearer) {
    throw new Error("Could not obtain Owner JWT for authenticated /api/chat benchmark.");
  }

  const dpoFailures = [];
  const stats = {
    standart: { pass: 0, total: 0, pnlOk: 0, cfOk: 0, trapsOk: 0 },
    pro: { pass: 0, total: 0, pnlOk: 0, cfOk: 0, trapsOk: 0 }
  };

  for (let batchStart = 0; batchStart < valIds.length; batchStart += 2) {
    const batch = valIds.slice(batchStart, batchStart + 2);
    const batchResults = await Promise.all(
      batch.map(async (cid, offset) => {
        const c = loadCase100(cid);
        const [stdReply, proReply] = await Promise.all([
          callTierChat(c, "standart", bearer),
          callTierChat(c, "pro", bearer)
        ]);
        return { idx: batchStart + offset, cid, c, stdReply, proReply };
      })
    );

    for (const { idx, cid, c, stdReply, proReply } of batchResults) {
      for (const [tier, reply] of [["standart", stdReply], ["pro", proReply]]) {
        const ev = evaluateLiveReply(reply, c.kpi);
        const st = stats[tier];
        st.total++;
        if (!ev.reasons.some((r) => r.startsWith("missing_pnl_net_profit"))) st.pnlOk++;
        if (!ev.reasons.some((r) => r.startsWith("missing_cash_flow"))) st.cfOk++;
        if (!ev.reasons.some((r) => !r.startsWith("missing_pnl_net_profit") && !r.startsWith("missing_cash_flow"))) st.trapsOk++;

        if (ev.ok) {
          st.pass++;
        } else {
          const gold = goldMap.get(cid) || { prompt: c.kpi.prompt, chosen: "" };
          dpoFailures.push({
            prompt: gold.prompt,
            chosen: gold.chosen,
            rejected: reply,
            tier,
            case_id: cid,
            reasons: ev.reasons
          });
        }
      }

      const sOk = evaluateLiveReply(stdReply, c.kpi);
      const pOk = evaluateLiveReply(proReply, c.kpi);
      console.log(
        `[${String(idx + 1).padStart(2, "0")}/20] ${cid} (${c.kpi.vertical}, ${c.kpi.lang}) -> ` +
        `Standart: ${sOk.ok ? "PASS" : "FAIL(" + sOk.reasons.join(",") + ")"} | ` +
        `Pro: ${pOk.ok ? "PASS" : "FAIL(" + pOk.reasons.join(",") + ")"}`
      );
    }
    if (batchStart + 2 < valIds.length) {
      await new Promise((r) => setTimeout(r, 800));
    }
  }

  fs.writeFileSync(
    DPO_OUT_PATH,
    dpoFailures.map((d) => JSON.stringify(d)).join("\n") + (dpoFailures.length ? "\n" : ""),
    "utf8"
  );

  const pct = (n, d) => `${((n / Math.max(1, d)) * 100).toFixed(1)}%`;
  console.log("\n=== LIVE 20-VAL COMPARATIVE RESULTS ===");
  console.log(`Standart : ${stats.standart.pass}/${stats.standart.total} (${pct(stats.standart.pass, stats.standart.total)}) | P&L=${stats.standart.pnlOk}/20 | CF=${stats.standart.cfOk}/20 | Traps=${stats.standart.trapsOk}/20`);
  console.log(`Pro      : ${stats.pro.pass}/${stats.pro.total} (${pct(stats.pro.pass, stats.pro.total)}) | P&L=${stats.pro.pnlOk}/20 | CF=${stats.pro.cfOk}/20 | Traps=${stats.pro.trapsOk}/20`);
  console.log(`DPO failures saved to ${DPO_OUT_PATH}: ${dpoFailures.length} record(s)`);

  if (stats.standart.pass < 18 || stats.pro.pass < 18) {
    console.error(`Live accuracy below 90% threshold (18/20). Inspect ${DPO_OUT_PATH}.`);
    process.exit(1);
  }
}

const mode = process.argv[2] || "--unit";
if (mode === "--unit") {
  runUnit100();
} else if (mode === "--live") {
  runLive20().catch((err) => {
    console.error("LIVE EVAL ERROR:", err.message);
    process.exit(1);
  });
} else {
  console.error("Usage: node tests/eval_100.mjs [--unit | --live]");
  process.exit(1);
}
