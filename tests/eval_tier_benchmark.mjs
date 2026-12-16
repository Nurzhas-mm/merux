#!/usr/bin/env node
/**
 * Merux Comparative Tier Benchmark: Standart vs Pro
 * Runs on an isolated stratified sample from datasets/merux_pro_2500/val_250.jsonl (12 cases: 2 per task_type).
 * Also verifies:
 *  - Multimodal Vision routing when PRO_PROVIDER=deepseek (auto-routes to Gemini Vision)
 *  - Prompt Caching prefix telemetry (cachedTokens)
 *
 * Usage:
 *   node tests/eval_tier_benchmark.mjs
 *   node tests/eval_tier_benchmark.mjs --per-task=1
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getModelConfig } from "../lib/modelConfig.mjs";
import { generateChatByTier } from "../lib/llmRouter.mjs";
import {
  classifyTask,
  computeDeterministicTaskMetrics,
  retrieveMultitaskFewShots,
  formatMultitaskFewShotsBlock,
  getTaskRulesBlock
} from "../lib/taskRouter.mjs";
import {
  retrieveKnowledge,
  formatKnowledgeContextBlock
} from "../lib/knowledgeRetriever.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function loadEnv() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}
loadEnv();

const perTaskArg = process.argv.find((a) => a.startsWith("--per-task="));
const PER_TASK = Math.max(1, Math.min(5, Number(perTaskArg ? perTaskArg.split("=")[1] : 2) || 2));

const VAL_PATH = path.join(ROOT, "datasets", "merux_pro_2500", "val_250.jsonl");
const TASK_TYPES = [
  "pnl_diagnosis",
  "schema_mapping",
  "unit_economics_pricing",
  "scenario_what_if",
  "cashflow_forecast_910",
  "missing_data_refusal"
];

function selectStratifiedSample(rows, perTask) {
  const selected = [];
  for (const tt of TASK_TYPES) {
    const bucket = rows.filter((r) => r.meta?.task_type === tt);
    const ru = bucket.filter((r) => r.meta?.lang === "ru");
    const kz = bucket.filter((r) => r.meta?.lang === "kz");
    const picked = [];
    if (ru.length) picked.push(ru[0]);
    if (picked.length < perTask && kz.length) picked.push(kz[0]);
    for (const r of bucket) {
      if (picked.length >= perTask) break;
      if (!picked.includes(r)) picked.push(r);
    }
    selected.push(...picked.slice(0, perTask));
  }
  return selected;
}

function buildBenchSystemPrompt(langCode, taskInfo, verifiedMetrics, tier, promptText) {
  const isPro = tier === "pro";
  const langName = langCode === "KZ" ? "Kazakh (Қазақша)" : langCode === "EN" ? "English" : "Russian (Русский)";
  const taskType = taskInfo.task_type;

  // Static prefix first (Prompt Caching friendly)
  const parts = [
    `You are Merux, a sharp, plain-language AI financial analyst for small and medium business owners in Kazakhstan.`,
    `Always respond strictly in ${langName}. Be concise, practical, and exact with every number.`,
    `Never invent missing numbers. Separate P&L net profit from Cash Flow outflows (stock prepay, CapEx, loan principal, receivables, owner draw).`,
    getTaskRulesBlock(taskType, isPro),
    ``,
    `Return ONLY a valid JSON object matching this exact schema (no markdown fences):`,
    `{`,
    taskType === "schema_mapping"
      ? `  "reply": "Strict JSON string with detected_source, column_mapping, ignored_columns, sku_alias_warning, missing_required_inputs",`
      : `  "reply": "Clear, structured financial response in ${langName} following the rules above.",`,
    `  "actions": [],`,
    `  "highlights": []`,
    `}`
  ];

  const kb = retrieveKnowledge({ query: promptText, lang: langCode, taskType, k: isPro ? 2 : 1 });
  const kbBlock = formatKnowledgeContextBlock(kb);
  if (kbBlock) parts.push(``, kbBlock);

  const shots = retrieveMultitaskFewShots({
    taskInfo,
    verifiedMetrics,
    promptText,
    k: isPro ? 2 : 1,
    compact: false
  });
  const shotsBlock = formatMultitaskFewShotsBlock(shots);
  if (shotsBlock) parts.push(``, shotsBlock);

  if (verifiedMetrics) {
    parts.push(``, `VERIFIED_METRICS_JSON (deterministic server calculation — TRUST 100%):`, JSON.stringify(verifiedMetrics));
  }

  return parts.join("\n");
}

function extractAllNumbers(text) {
  const s = String(text || "").replace(/\u00a0/g, " ");
  const matches = s.match(/-?\d[\d\s,.]{1,18}\d|-?\d+/g) || [];
  const nums = [];
  for (const m of matches) {
    const cleaned = m.replace(/\s+/g, "").replace(/,(\d{3})(?!\d)/g, "$1").replace(",", ".");
    const n = Number(cleaned);
    if (Number.isFinite(n)) nums.push(n);
  }
  return nums;
}

function hasNumberNear(text, target, tolPct = 0.015) {
  if (!Number.isFinite(target)) return true;
  const nums = extractAllNumbers(text);
  const absT = Math.abs(target);
  const tol = Math.max(5, absT * tolPct);
  return nums.some((n) => Math.abs(Math.abs(n) - absT) <= tol);
}

function scoreResponse(row, result) {
  const meta = row.meta || {};
  const tt = meta.task_type;
  const reply = String(result?.parsedJson?.reply || result?.text || "").trim();
  const validJson = Boolean(result?.parsedJson && reply.length >= 15);
  if (!validJson) return { validJson: false, accurate: false, reason: "empty_or_invalid_json" };

  if (tt === "cashflow_forecast_910") {
    const taxOk = hasNumberNear(reply, meta.expected_tax_910, 0.02);
    const safeOk = meta.expected_safe_div <= 0
      ? /0\s*₸|нельзя|болмайды|недостат|жетіспейді|дефицит|0\s*тенге/i.test(reply) || hasNumberNear(reply, meta.expected_safe_div, 0.05)
      : hasNumberNear(reply, meta.expected_safe_div, 0.05);
    return { validJson, accurate: taxOk && safeOk, reason: taxOk && safeOk ? "ok" : `tax=${taxOk},safe=${safeOk}` };
  }

  if (tt === "unit_economics_pricing") {
    const beOk = hasNumberNear(reply, meta.expected_break_even, 0.025);
    const tpOk = hasNumberNear(reply, meta.expected_target_price, 0.025);
    return { validJson, accurate: beOk || tpOk, reason: beOk && tpOk ? "ok_both" : (beOk || tpOk ? "ok_partial" : "price_mismatch") };
  }

  if (tt === "missing_data_refusal") {
    const refuses = /недостат|невозможно|нужн|укажите|нет\s+данн|жеткіліксіз|көрсетіңіз|мүмкін\s+емес|missing|cannot\s+calculat|need\s+/i.test(reply);
    return { validJson, accurate: refuses, reason: refuses ? "ok" : "hallucinated_without_refusal" };
  }

  if (tt === "schema_mapping") {
    const hasFields = /detected_source|column_mapping/i.test(reply);
    return { validJson, accurate: hasFields, reason: hasFields ? "ok" : "missing_mapping_keys" };
  }

  if (tt === "scenario_what_if") {
    const hasNumbers = extractAllNumbers(reply).length >= 2;
    const hasConcept = /прибыл|cash\s*flow|касс|марж|кредит|процент|тело|пайда|ақша/i.test(reply);
    return { validJson, accurate: hasNumbers && hasConcept, reason: hasNumbers && hasConcept ? "ok" : "weak_scenario" };
  }

  // pnl_diagnosis
  const hasPnlAndCf = /(прибыл|p&l|пайда|profit)/i.test(reply) && /(cash\s*flow|касс|ақша\s+ағын|разрыв)/i.test(reply);
  return { validJson, accurate: hasPnlAndCf, reason: hasPnlAndCf ? "ok" : "missing_pnl_cf_split" };
}

async function runVisionRoutingCheck() {
  // 1x1 transparent PNG
  const TINY_PNG_B64 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
  const prevProvider = process.env.PRO_PROVIDER;
  process.env.PRO_PROVIDER = "deepseek";
  try {
    const out = await generateChatByTier({
      tier: "pro",
      systemInstruction: 'Return JSON: {"reply":"short description","actions":[],"highlights":[]}',
      messages: [],
      message: "Describe this attached receipt image briefly. If blank, say blank.",
      attachments: [{ data: TINY_PNG_B64, mimeType: "image/png" }],
      taskType: "pnl_diagnosis",
      timeoutMs: 35_000
    });
    const ok = out.usedProvider === "gemini" && Boolean(out.parsedJson?.reply);
    return { ok, usedProvider: out.usedProvider, usedModel: out.usedModel, latencyMs: out.latencyMs };
  } finally {
    if (prevProvider === undefined) delete process.env.PRO_PROVIDER;
    else process.env.PRO_PROVIDER = prevProvider;
  }
}

async function main() {
  const cfg = getModelConfig();
  console.log("=== MERUX STANDART vs PRO LIVE BENCHMARK ===");
  console.log(`Config: Standart=${cfg.standartModel} (fallback=${cfg.standartFallbackModel}) | Pro=${cfg.proProvider}/${cfg.proProvider === "deepseek" ? cfg.proDeepSeekModel : cfg.proGeminiModel}`);

  const allVal = fs.readFileSync(VAL_PATH, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const sample = selectStratifiedSample(allVal, PER_TASK);
  console.log(`Loaded ${sample.length} isolated validation cases from val_250.jsonl (${PER_TASK}/task_type)\n`);

  const stats = {
    standart: { okJson: 0, accurate: 0, fallbacks: 0, totalLat: 0, totalTtft: 0, inTok: 0, cachedTok: 0, outTok: 0, count: 0, errors: 0 },
    pro: { okJson: 0, accurate: 0, fallbacks: 0, totalLat: 0, totalTtft: 0, inTok: 0, cachedTok: 0, outTok: 0, count: 0, errors: 0 }
  };

  for (let i = 0; i < sample.length; i++) {
    const row = sample[i];
    const meta = row.meta || {};
    const userMsgs = row.messages.filter((m) => m.role === "user");
    const lastUser = userMsgs[userMsgs.length - 1]?.content || "";
    const history = row.messages.filter((m) => m.role !== "system").slice(0, -2); // exclude final user+assistant
    const explicitLang = (meta.lang || "ru").toUpperCase() === "KZ" ? "KZ" : (meta.lang || "ru").toUpperCase() === "EN" ? "EN" : "RU";

    const taskInfo = classifyTask({ message: lastUser, history, explicitLang });
    const detMetrics = computeDeterministicTaskMetrics({ taskInfo, message: lastUser, history });

    process.stdout.write(`[${String(i + 1).padStart(2, "0")}/${sample.length}] ${meta.id} (${meta.task_type}, ${meta.lang}) -> `);

    const rowOut = {};
    for (const tier of ["standart", "pro"]) {
      const sysPrompt = buildBenchSystemPrompt(taskInfo.replyLang || explicitLang, taskInfo, detMetrics, tier, lastUser);
      try {
        const res = await generateChatByTier({
          tier,
          systemInstruction: sysPrompt,
          messages: history,
          message: lastUser,
          attachments: [],
          taskType: taskInfo.task_type,
          timeoutMs: 38_000
        });
        const sc = scoreResponse(row, res);
        const s = stats[tier];
        s.count++;
        if (sc.validJson) s.okJson++;
        if (sc.accurate) s.accurate++;
        if (res.usedFallback) s.fallbacks++;
        s.totalLat += res.latencyMs;
        s.totalTtft += res.ttftMs;
        s.inTok += res.usage.inputTokens;
        s.cachedTok += res.usage.cachedTokens;
        s.outTok += res.usage.outputTokens;
        rowOut[tier] = `${sc.accurate ? "PASS" : "MISS"}(${res.latencyMs}ms${res.usedFallback ? ",FB" : ""})`;
      } catch (err) {
        stats[tier].count++;
        stats[tier].errors++;
        rowOut[tier] = `ERR(${err.message.slice(0, 40)})`;
      }
    }
    console.log(`Standart: ${rowOut.standart} | Pro: ${rowOut.pro}`);
  }

  console.log("\n--- Vision Routing Check (PRO_PROVIDER=deepseek + PNG attachment) ---");
  try {
    const vis = await runVisionRoutingCheck();
    console.log(`Vision auto-routing: ${vis.ok ? "PASS" : "FAIL"} (served_by=${vis.usedProvider}/${vis.usedModel}, latency=${vis.latencyMs}ms)`);
  } catch (err) {
    console.log(`Vision auto-routing: FAIL (${err.message})`);
  }

  console.log("\n================ COMPARATIVE SUMMARY (Standart vs Pro) ================");
  const fmtRow = (name, s) => {
    const n = s.count || 1;
    return {
      Tier: name,
      "JSON Valid": `${s.okJson}/${s.count} (${Math.round((s.okJson / n) * 100)}%)`,
      "Task Acc": `${s.accurate}/${s.count} (${Math.round((s.accurate / n) * 100)}%)`,
      "Avg Latency": `${Math.round(s.totalLat / n)} ms`,
      "Tokens (in/cached/out)": `${s.inTok}/${s.cachedTok}/${s.outTok}`,
      Fallbacks: s.fallbacks,
      Errors: s.errors
    };
  };
  console.table([
    fmtRow(`Standart (${cfg.standartModel})`, stats.standart),
    fmtRow(`Pro (${cfg.proProvider}/${cfg.proProvider === "deepseek" ? cfg.proDeepSeekModel : cfg.proGeminiModel})`, stats.pro)
  ]);
}

main().catch((err) => {
  console.error("Benchmark fatal error:", err.message);
  process.exit(1);
});
