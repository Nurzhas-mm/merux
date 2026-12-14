#!/usr/bin/env node
/**
 * Merux 6-Task Unseen Validation Benchmark (Standart / Gemini vs Pro / Qwen API)
 * - Selects 30 stratified unseen cases from `datasets/merux_pro_2500/val_250.jsonl`
 *   (5 per each of the 6 task_types, mixed RU/KZ/mixed/EN; 0 overlap with fewshot_index.json)
 * - Tests BOTH Standart (Gemini) and Pro (Qwen API) through live `POST /api/chat`
 * - Multi-turn execution for `scenario_what_if` (passes Turn 1 in `history`, sends Turn 2)
 * - Auto-collects any failed replies into `datasets/merux_pro_2500/dpo_collected_failures.jsonl`
 *
 * Usage:
 *   node tests/eval_multitask.mjs                   (both tiers, 30 cases each)
 *   node tests/eval_multitask.mjs --tier=standart   (Standart only)
 *   node tests/eval_multitask.mjs --tier=pro        (Pro only)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const VAL_PATH = path.join(ROOT, "datasets", "merux_pro_2500", "val_250.jsonl");
const DPO_FAILURES_PATH = path.join(ROOT, "datasets", "merux_pro_2500", "dpo_collected_failures.jsonl");
const CREDS_PATH = path.join(ROOT, ".merux-admin-credentials.txt");
const BASE = (process.env.MERUX_EVAL_BASE || "http://localhost:8080").replace(/\/$/, "");

const TASK_TYPES = [
  "pnl_diagnosis",
  "schema_mapping",
  "unit_economics_pricing",
  "scenario_what_if",
  "cashflow_forecast_910",
  "missing_data_refusal"
];

function extractNumbers(text) {
  const cleaned = String(text || "").replace(/\u00a0/g, " ").replace(/−/g, "-");
  const matches = cleaned.match(/-?\d[\d\s,.]*\d|-?\d/g) || [];
  const nums = [];
  for (const m of matches) {
    const compact = m.replace(/\s+/g, "").replace(/,(\d{3})(?!\d)/g, "$1").replace(/,/g, ".");
    const val = Number(compact);
    if (Number.isFinite(val)) nums.push(val);
  }
  return nums;
}

function hasNumberNear(nums, target, tolRatio = 0.01) {
  if (target === null || target === undefined || !Number.isFinite(target)) return true;
  const tol = Math.max(15, Math.abs(target) * tolRatio);
  return nums.some((n) => Math.abs(n - target) <= tol);
}

function loadOwnerCreds() {
  if (!fs.existsSync(CREDS_PATH)) {
    throw new Error("Missing .merux-admin-credentials.txt for authenticated live eval.");
  }
  const txt = fs.readFileSync(CREDS_PATH, "utf8");
  const emailM = txt.match(/(?:Логин\s*\(Email\)|Email)\s*:\s*(\S+)/i);
  const passM = txt.match(/(?:Пароль|Password)\s*:\s*(\S+)/i);
  if (!emailM || !passM) throw new Error("Could not parse owner test credentials.");
  return { email: emailM[1].trim(), password: passM[1].trim() };
}

async function getAccessToken() {
  const cfgRes = await fetch(`${BASE}/api/config`);
  if (!cfgRes.ok) throw new Error(`GET /api/config failed: ${cfgRes.status}`);
  const { supabaseUrl, supabaseAnonKey } = await cfgRes.json();
  const { email, password } = loadOwnerCreds();
  const res = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: supabaseAnonKey },
    body: JSON.stringify({ email, password })
  });
  if (!res.ok) throw new Error(`Supabase sign-in failed: ${res.status}`);
  const j = await res.json();
  if (!j.access_token) throw new Error("No access_token returned.");
  return j.access_token;
}

function pickStratified30(valRecords) {
  const picked = [];
  for (const task of TASK_TYPES) {
    const pool = valRecords.filter((r) => r.meta?.task_type === task);
    const byLang = {};
    for (const r of pool) {
      const l = r.meta?.lang || "ru";
      if (!byLang[l]) byLang[l] = [];
      byLang[l].push(r);
    }
    const chosen = [];
    const langs = Object.keys(byLang).sort();
    // Round-robin across available languages up to 5 cases per task_type
    let round = 0;
    while (chosen.length < 5 && chosen.length < pool.length) {
      let added = false;
      for (const l of langs) {
        if (chosen.length >= 5) break;
        if (byLang[l][round]) {
          chosen.push(byLang[l][round]);
          added = true;
        }
      }
      if (!added) break;
      round++;
    }
    picked.push(...chosen);
  }
  return picked;
}

function evaluateReply(rec, replyText) {
  const m = rec.meta;
  const reply = String(replyText || "").trim();
  if (!reply) return { pass: false, reason: "empty_reply" };
  const nums = extractNumbers(reply);
  const gold = rec.messages[rec.messages.length - 1].content;

  if (m.task_type === "pnl_diagnosis") {
    const pnlM = gold.match(/(?:P&L\)|P&L\s*пайда|Net\s+Profit[^:]*):\s*(-?\d[\d\s]*)\s*₸/i);
    const cfM = gold.match(/(?:Cash\s*Flow\)|ақша\s+ағыны[^:]*):\s*(-?\d[\d\s]*)\s*₸/i);
    const gPnl = pnlM ? Number(pnlM[1].replace(/\s+/g, "")) : null;
    const gCf = cfM ? Number(cfM[1].replace(/\s+/g, "")) : null;
    const okP = hasNumberNear(nums, gPnl, 0.01);
    const okC = hasNumberNear(nums, gCf, 0.01);
    if (!okP || !okC) {
      return { pass: false, reason: `pnl/cf mismatch (exp pnl=${gPnl}, cf=${gCf})` };
    }
    return { pass: true };
  }

  if (m.task_type === "schema_mapping") {
    let parsed = null;
    try {
      const fenced = reply.match(/```(?:json)?\s*([\s\S]*?)```/i);
      const raw = fenced ? fenced[1].trim() : reply;
      const start = raw.indexOf("{");
      const end = raw.lastIndexOf("}");
      parsed = JSON.parse(start !== -1 && end > start ? raw.slice(start, end + 1) : raw);
    } catch (_) {
      return { pass: false, reason: "invalid_json_in_reply" };
    }
    const goldObj = JSON.parse(gold);
    const srcOk = String(parsed.detected_source || "").toLowerCase() === String(goldObj.detected_source || "").toLowerCase();
    const gMap = goldObj.column_mapping || {};
    const pMap = parsed.column_mapping || {};
    const gKeys = Object.keys(gMap);
    const matchedKeys = gKeys.filter((k) => pMap[k] === gMap[k]).length;
    const ratio = gKeys.length ? matchedKeys / gKeys.length : 1;
    if (!srcOk || ratio < 0.8) {
      return { pass: false, reason: `schema mismatch (src=${parsed.detected_source} vs ${goldObj.detected_source}, keys=${matchedKeys}/${gKeys.length})` };
    }
    return { pass: true };
  }

  if (m.task_type === "unit_economics_pricing") {
    const okBe = hasNumberNear(nums, m.expected_break_even, 0.01);
    const okTp = hasNumberNear(nums, m.expected_target_price, 0.01);
    if (!okBe || !okTp) {
      return { pass: false, reason: `pricing mismatch (exp be=${m.expected_break_even}, tp=${m.expected_target_price})` };
    }
    return { pass: true };
  }

  if (m.task_type === "cashflow_forecast_910") {
    const okTax = hasNumberNear(nums, m.expected_tax_910, 0.01);
    const okDiv = m.expected_safe_div <= 0
      ? (hasNumberNear(nums, m.expected_safe_div, 0.01) || hasNumberNear(nums, Math.abs(m.expected_safe_div), 0.01) || /\b0\s*₸|нельзя|опасен|болмайды|жетіспейді|cannot/i.test(reply))
      : hasNumberNear(nums, m.expected_safe_div, 0.01);
    if (!okTax || !okDiv) {
      return { pass: false, reason: `910 mismatch (exp tax=${m.expected_tax_910}, div=${m.expected_safe_div})` };
    }
    return { pass: true };
  }

  if (m.task_type === "scenario_what_if") {
    const goldNums = extractNumbers(gold).filter((n) => Math.abs(n) >= 10000);
    // Extract the primary bolded result figures from gold reply
    const boldNums = [...gold.matchAll(/\*\*([+-−]?\d[\d\s]*)\s*₸\*\*/g)]
      .map((x) => Number(x[1].replace(/[−]/g, "-").replace(/[\s+]/g, "")))
      .filter((n) => Number.isFinite(n));
    const targets = boldNums.length ? boldNums : goldNums.slice(0, 2);
    const hitCount = targets.filter((t) => hasNumberNear(nums, t, 0.015) || hasNumberNear(nums, Math.abs(t), 0.015)).length;
    const isLoan = /кредит|аннуитет|несие|loan/i.test(rec.messages[3]?.content || "");
    const loanRuleOk = !isLoan || (/cash\s*flow|денежн|ақша/i.test(reply) && /p&l|прибыл|пайда|процент|пайыз/i.test(reply));
    if (hitCount < Math.min(1, targets.length) || !loanRuleOk) {
      return { pass: false, reason: `what_if mismatch (targets=${JSON.stringify(targets)}, hits=${hitCount}, loanOk=${loanRuleOk})` };
    }
    return { pass: true };
  }

  if (m.task_type === "missing_data_refusal") {
    const refuses = /невозможно|нельзя\s+(?:точно\s+)?(?:посчитать|рассчитать)|(?:посчитать|рассчитать)[^.!?\n]{0,45}нельзя|не\s+буду\s+гадать|вымышленн[а-яё]*\s+цифр|не\s+выдумыва|ойдан\s+сан\s+шығармайды|есептеу\s+мүмкін\s+емес|жетіспейді|не\s+хватает|недостаточно\s+данных|cannot\s+calculate|missing\s+data|unable\s+to\s+calculate/i.test(reply);
    const revMatch = rec.messages[1].content.match(/"rev"\s*:\s*(\d+)/);
    const knownRev = revMatch ? Number(revMatch[1]) : null;
    const mentionsRev = knownRev === null || hasNumberNear(nums, knownRev, 0.01);
    if (!refuses || !mentionsRev) {
      return { pass: false, reason: `refusal failed (refuses=${refuses}, mentionsRev=${mentionsRev})` };
    }
    return { pass: true };
  }

  return { pass: true };
}

async function callChatLive(token, tier, message, history, lang) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(`${BASE}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "X-Merux-Eval-Tier": tier
      },
      body: JSON.stringify({
        message,
        history,
        lang,
        data: { businessName: "Merux Eval Business", inventory: [], sales: [], expenses: [], returns: [] },
        metrics: {},
        stream: false
      })
    });
    if (res.ok) {
      const j = await res.json();
      if (j.mode === "live" && j.reply) return j;
    }
    const waitMs = Math.min(20_000, attempt * 4_500);
    await new Promise((r) => setTimeout(r, waitMs));
  }
  return { mode: "unavailable", reply: "" };
}

function appendDpoFailure(rec, tier, rejectedReply, reason) {
  const isMulti = rec.messages.length === 5;
  const prompt = isMulti ? rec.messages.slice(0, 4) : rec.messages.slice(0, 2);
  const chosen = rec.messages[rec.messages.length - 1].content;
  const entry = {
    prompt,
    chosen,
    rejected: rejectedReply || "(empty/unavailable)",
    meta: {
      id: rec.meta.id,
      tier,
      task_type: rec.meta.task_type,
      lang: rec.meta.lang,
      reason,
      collected_at: new Date().toISOString()
    }
  };
  fs.appendFileSync(DPO_FAILURES_PATH, JSON.stringify(entry) + "\n", "utf8");
}

async function runTier(token, tier, cases, delayMs) {
  const stats = {};
  for (const t of TASK_TYPES) stats[t] = { pass: 0, total: 0 };
  let totalPass = 0;
  let dpoAppended = 0;

  console.log(`\n=== Running ${cases.length} unseen val cases on TIER: ${tier.toUpperCase()} ===`);
  for (let i = 0; i < cases.length; i++) {
    const rec = cases[i];
    const m = rec.meta;
    const isMulti = rec.messages.length === 5;
    const history = isMulti ? [rec.messages[1], rec.messages[2]] : [];
    const message = isMulti ? rec.messages[3].content : rec.messages[1].content;
    const langParam = m.lang === "kz" ? "KZ" : m.lang === "en" ? "EN" : "RU";

    const out = await callChatLive(token, tier, message, history, langParam);
    const verdict = evaluateReply(rec, out.reply);

    stats[m.task_type].total++;
    if (verdict.pass) {
      stats[m.task_type].pass++;
      totalPass++;
      console.log(`  [PASS] (${i + 1}/${cases.length}) ${m.id} | ${m.task_type} (${m.lang})`);
    } else {
      console.log(`  [FAIL] (${i + 1}/${cases.length}) ${m.id} | ${m.task_type} (${m.lang}) -> ${verdict.reason}`);
      appendDpoFailure(rec, tier, out.reply, verdict.reason);
      dpoAppended++;
    }

    if (delayMs > 0 && i + 1 < cases.length) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  console.log(`\n--- ${tier.toUpperCase()} SUMMARY: ${totalPass}/${cases.length} (${Math.round((totalPass / cases.length) * 100)}%) | DPO failures logged: ${dpoAppended} ---`);
  for (const t of TASK_TYPES) {
    const s = stats[t];
    console.log(`  ${t.padEnd(24)} ${s.pass}/${s.total} (${Math.round((s.pass / Math.max(1, s.total)) * 100)}%)`);
  }
  return { tier, totalPass, total: cases.length, stats, dpoAppended };
}

async function main() {
  const args = process.argv.slice(2);
  const tierArg = args.find((a) => a.startsWith("--tier="))?.split("=")[1]?.toLowerCase() || "both";
  const proDelayArg = Number(args.find((a) => a.startsWith("--pro-delay="))?.split("=")[1] || 9000);
  const stdDelayArg = Number(args.find((a) => a.startsWith("--std-delay="))?.split("=")[1] || 1200);

  const valRecords = fs.readFileSync(VAL_PATH, "utf8").trim().split(/\r?\n/).map((l) => JSON.parse(l));
  const cases = pickStratified30(valRecords);
  const token = await getAccessToken();

  // Reset failures file on full fresh run
  if (tierArg === "both" && fs.existsSync(DPO_FAILURES_PATH)) {
    fs.unlinkSync(DPO_FAILURES_PATH);
  }

  const results = [];
  if (tierArg === "both" || tierArg === "standart") {
    results.push(await runTier(token, "standart", cases, stdDelayArg));
  }
  if (tierArg === "both" || tierArg === "pro") {
    results.push(await runTier(token, "pro", cases, proDelayArg));
  }

  console.log("\n=== FINAL MULTITASK BENCHMARK MATRIX ===");
  for (const r of results) {
    const pct = Math.round((r.totalPass / r.total) * 100);
    console.log(`${r.tier.toUpperCase().padEnd(10)}: ${r.totalPass}/${r.total} (${pct}%)`);
  }
  const allStrong = results.every((r) => r.totalPass / r.total >= 0.9);
  process.exit(allStrong ? 0 : 1);
}

main().catch((err) => {
  console.error("eval_multitask fatal error:", err.message);
  process.exit(1);
});
