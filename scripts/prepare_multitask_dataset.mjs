#!/usr/bin/env node
/**
 * Merux Stage 1: Multitask Dataset Audit, Stratified 90/10 Split & Few-Shot Index Builder
 * - Validates all 2,500 SFT records (merux_2500_multitask_sft.jsonl) and 50 DPO pairs (merux_50_dpo_pairs.jsonl)
 * - Checks schema, math_verified === true, non-empty turns, and zero PII leaks
 * - Splits 2,500 records deterministically (90% train / 10% val) stratified by (task_type, lang)
 * - Outputs:
 *     datasets/merux_pro_2500/train_2250.jsonl     (2,250 clean ChatML { messages } for SFT/QLoRA)
 *     datasets/merux_pro_2500/val_250.jsonl        (250 isolated validation records with { messages, meta })
 *     datasets/merux_pro_2500/val_250_ids.json     (250 val IDs for leakage-free runtime guard)
 *     datasets/merux_pro_2500/fewshot_index.json   (compact leakage-free Few-Shot RAG index from train only)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const PACK_DIR = path.join(ROOT, "datasets", "merux_pro_2500");

const SFT_PATH = fs.existsSync(path.join(ROOT, "datasets", "merux_2500_multitask_sft.jsonl"))
  ? path.join(ROOT, "datasets", "merux_2500_multitask_sft.jsonl")
  : path.join(PACK_DIR, "merux_2500_multitask_sft.jsonl");
const DPO_PATH = fs.existsSync(path.join(ROOT, "datasets", "merux_50_dpo_pairs.jsonl"))
  ? path.join(ROOT, "datasets", "merux_50_dpo_pairs.jsonl")
  : path.join(PACK_DIR, "merux_50_dpo_pairs.jsonl");
const CATALOG_PATH = path.join(ROOT, "datasets", "verified_open_datasets_catalog.json");
const TRAIN_OUT = path.join(PACK_DIR, "train_2250.jsonl");
const VAL_OUT = path.join(PACK_DIR, "val_250.jsonl");
const VAL_IDS_OUT = path.join(PACK_DIR, "val_250_ids.json");
const FEWSHOT_OUT = path.join(PACK_DIR, "fewshot_index.json");

const EXPECTED_TASKS = new Set([
  "pnl_diagnosis",
  "schema_mapping",
  "unit_economics_pricing",
  "scenario_what_if",
  "cashflow_forecast_910",
  "missing_data_refusal"
]);

// Deterministic PRNG (Mulberry32) so split is 100% reproducible
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleDeterministic(arr, seed = 20261214) {
  const copy = [...arr];
  const rand = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function scanPii(text) {
  const s = String(text || "");
  // Kazakh phone numbers (+7 7XX..., 870X...)
  if (/(?:\+7|8)[\s(-]*7\d{2}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}/.test(s)) return "phone";
  // Real email addresses
  if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(s)) return "email";
  // 12-digit IIN/BIN prefixed with ИИН/БИН/IIN
  if (/(?:иин|бин|iin|bin)[\s:№#-]*\d{12}\b/i.test(s)) return "iin_bin";
  // 16-digit bank card numbers
  if (/\b(?:4\d{3}|5[1-5]\d{2})[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(s)) return "card";
  return null;
}

function validateMessages(messages, idxLabel) {
  if (!Array.isArray(messages) || messages.length < 3 || messages.length % 2 === 0) {
    throw new Error(`${idxLabel}: invalid messages array length (${messages?.length})`);
  }
  if (messages[0].role !== "system" || !String(messages[0].content || "").trim()) {
    throw new Error(`${idxLabel}: message[0] must be non-empty system`);
  }
  for (let i = 1; i < messages.length; i++) {
    const expectedRole = i % 2 === 1 ? "user" : "assistant";
    if (messages[i].role !== expectedRole) {
      throw new Error(`${idxLabel}: message[${i}] expected role ${expectedRole}, got ${messages[i].role}`);
    }
    const content = String(messages[i].content || "").trim();
    if (!content) {
      throw new Error(`${idxLabel}: message[${i}] has empty content`);
    }
    const pii = scanPii(content);
    if (pii) {
      throw new Error(`${idxLabel}: PII detected (${pii}) in message[${i}]`);
    }
  }
}

function main() {
  if (!fs.existsSync(SFT_PATH)) throw new Error(`Missing ${SFT_PATH}`);
  if (!fs.existsSync(DPO_PATH)) throw new Error(`Missing ${DPO_PATH}`);

  // License safety audit on verified_open_datasets_catalog.json (ensure NC datasets stay blocked)
  if (fs.existsSync(CATALOG_PATH)) {
    const cat = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
    const ncItems = (cat.datasets || []).filter((d) => !d.commercial_safe || /NC/i.test(String(d.license || "")));
    for (const bad of ncItems) {
      if (bad.recommended_sample > 0 || bad.hf_load_id) {
        throw new Error(`LICENSE VIOLATION: Non-commercial dataset ${bad.id} (${bad.license}) has active sample/hf_load_id!`);
      }
    }
    console.log(`License audit PASS: ${(cat.datasets || []).length - ncItems.length} commercial-safe entries, ${ncItems.length} NC blocked (${ncItems.map((x) => x.id).join(", ")})`);
  }

  // 1. Validate 2,500 SFT records
  const sftRawLines = fs.readFileSync(SFT_PATH, "utf8").split(/\r?\n/).filter(Boolean);
  const sftRecords = [];
  const seenIds = new Set();

  for (let i = 0; i < sftRawLines.length; i++) {
    const rec = JSON.parse(sftRawLines[i]);
    const meta = rec.meta || {};
    const label = `SFT[${i + 1}:${meta.id || "no-id"}]`;
    validateMessages(rec.messages, label);

    if (meta.math_verified !== true) {
      throw new Error(`${label}: meta.math_verified is not true (${meta.math_verified})`);
    }
    if (!EXPECTED_TASKS.has(meta.task_type)) {
      throw new Error(`${label}: unexpected task_type=${meta.task_type}`);
    }
    if (!meta.id || seenIds.has(meta.id)) {
      throw new Error(`${label}: missing or duplicate meta.id`);
    }
    seenIds.add(meta.id);
    sftRecords.push(rec);
  }

  // 2. Validate 50 DPO pairs
  const dpoRawLines = fs.readFileSync(DPO_PATH, "utf8").split(/\r?\n/).filter(Boolean);
  for (let i = 0; i < dpoRawLines.length; i++) {
    const rec = JSON.parse(dpoRawLines[i]);
    const label = `DPO[${i + 1}]`;
    if (!Array.isArray(rec.prompt) || rec.prompt.length < 2) {
      throw new Error(`${label}: invalid prompt array`);
    }
    const chosen = typeof rec.chosen === "string"
      ? rec.chosen.trim()
      : Array.isArray(rec.chosen)
      ? rec.chosen.map((m) => m.content || "").join("\n").trim()
      : "";
    const rejected = typeof rec.rejected === "string"
      ? rec.rejected.trim()
      : Array.isArray(rec.rejected)
      ? rec.rejected.map((m) => m.content || "").join("\n").trim()
      : "";
    if (!chosen || !rejected) {
      throw new Error(`${label}: empty chosen or rejected`);
    }
    if (chosen === rejected) {
      throw new Error(`${label}: chosen equals rejected`);
    }
    const pii = scanPii(chosen) || scanPii(rejected);
    if (pii) {
      throw new Error(`${label}: PII detected (${pii})`);
    }
  }

  // 3. Stratified 90/10 split by (task_type, lang) targeting exact 2,250 train / 250 val
  const strata = new Map();
  for (const rec of sftRecords) {
    const key = `${rec.meta.task_type}||${rec.meta.lang}`;
    if (!strata.has(key)) strata.set(key, []);
    strata.get(key).push(rec);
  }

  const targetValTotal = Math.round(sftRecords.length * 0.1); // 250
  const strataEntries = [...strata.entries()].sort((a, b) => a[0].localeCompare(b[0]));

  // Largest-remainder apportionment so every stratum gets exact proportional 10% and sum == 250
  const allocations = strataEntries.map(([key, items]) => {
    const exact = items.length * 0.1;
    const floorVal = Math.floor(exact);
    return { key, items, valCount: floorVal, rem: exact - floorVal };
  });
  let currentValSum = allocations.reduce((s, a) => s + a.valCount, 0);
  const byRem = [...allocations].sort((a, b) => b.rem - a.rem || a.key.localeCompare(b.key));
  for (let i = 0; currentValSum < targetValTotal && i < byRem.length; i++) {
    byRem[i].valCount += 1;
    currentValSum += 1;
  }

  const trainRecords = [];
  const valRecords = [];
  const splitSummary = {};

  for (const alloc of allocations) {
    const shuffled = shuffleDeterministic(alloc.items, 20261214 + alloc.key.length * 131);
    const valSlice = shuffled.slice(0, alloc.valCount);
    const trainSlice = shuffled.slice(alloc.valCount);
    valRecords.push(...valSlice);
    trainRecords.push(...trainSlice);
    const [task] = alloc.key.split("||");
    if (!splitSummary[task]) splitSummary[task] = { train: 0, val: 0 };
    splitSummary[task].train += trainSlice.length;
    splitSummary[task].val += valSlice.length;
  }

  const valIdSet = new Set(valRecords.map((r) => r.meta.id));
  const trainIdSet = new Set(trainRecords.map((r) => r.meta.id));
  for (const id of valIdSet) {
    if (trainIdSet.has(id)) throw new Error(`LEAKAGE: ${id} in both train and val`);
  }

  // Write train_2250.jsonl (clean ChatML without meta)
  const trainOutShuffled = shuffleDeterministic(trainRecords, 90210);
  fs.writeFileSync(
    TRAIN_OUT,
    trainOutShuffled.map((r) => JSON.stringify({ messages: r.messages })).join("\n") + "\n",
    "utf8"
  );

  // Write val_250.jsonl (keeps meta for evaluation harness)
  fs.writeFileSync(
    VAL_OUT,
    valRecords.map((r) => JSON.stringify({ messages: r.messages, meta: r.meta })).join("\n") + "\n",
    "utf8"
  );

  // Write val_250_ids.json
  const valIdsSorted = [...valIdSet].sort();
  fs.writeFileSync(VAL_IDS_OUT, JSON.stringify(valIdsSorted, null, 2) + "\n", "utf8");

  // 4. Build compact leakage-free fewshot_index.json strictly from trainRecords
  // Pick 2-3 most informative, compact examples per (task_type, lang) with diverse verticals & sub-types
  const byTaskLang = new Map();
  for (const rec of trainRecords) {
    const k = `${rec.meta.task_type}||${rec.meta.lang}`;
    if (!byTaskLang.has(k)) byTaskLang.set(k, []);
    byTaskLang.get(k).push(rec);
  }

  const fewshotItems = [];
  for (const [key, pool] of [...byTaskLang.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const [taskType, lang] = key.split("||");
    // Score candidates: prefer rich traps/diversity while keeping prompt+reply concise for fast RAG/TPM budget
    const scored = pool.map((rec) => {
      const m = rec.meta;
      const turns = rec.messages.slice(1); // omit system
      const totalChars = turns.reduce((s, t) => s + t.content.length, 0);
      let subType = m.source_pos || m.missing_reason || "general";
      if (taskType === "scenario_what_if") {
        const u2 = turns[2]?.content || "";
        if (/кредит|аннуитет|несие|loan/i.test(u2)) subType = "loan_annuity";
        else if (/сотрудник|постоянн|opex|расшир|қызметкер|hire|fixed/i.test(u2)) subType = "extra_opex";
        else subType = "price_volume";
      } else if (taskType === "unit_economics_pricing") {
        const u1 = turns[0]?.content || "";
        subType = /\$|курс|карго|usd|cargo/i.test(u1) ? "fx_import" : "local_kzt";
      } else if (taskType === "pnl_diagnosis") {
        subType = (m.traps || []).includes("cash_shortage") ? "shortage_cashgap" : "general_pnl";
      }
      const trapCount = Array.isArray(m.traps) ? m.traps.length : 0;
      // Favor compact (<1600 chars) + high trap richness
      const sizePenalty = totalChars > 1600 ? (totalChars - 1600) / 300 : 0;
      return { rec, subType, totalChars, score: trapCount * 1.5 - sizePenalty };
    });

    scored.sort((a, b) => b.score - a.score || a.totalChars - b.totalChars || a.rec.meta.id.localeCompare(b.rec.meta.id));

    const maxPerGroup = lang === "en" ? 2 : 3;
    const picked = [];
    const seenSub = new Set();
    const seenVert = new Set();

    // Pass 1: maximize subType & vertical diversity
    for (const c of scored) {
      if (picked.length >= maxPerGroup) break;
      if (seenSub.has(c.subType) && seenSub.size < maxPerGroup) continue;
      if (seenVert.has(c.rec.meta.vertical)) continue;
      picked.push(c);
      seenSub.add(c.subType);
      seenVert.add(c.rec.meta.vertical);
    }
    // Pass 2: fill up to maxPerGroup
    for (const c of scored) {
      if (picked.length >= maxPerGroup) break;
      if (picked.includes(c)) continue;
      picked.push(c);
    }

    for (const c of picked) {
      const m = c.rec.meta;
      if (valIdSet.has(m.id)) {
        throw new Error(`CRITICAL LEAKAGE: ${m.id} entered fewshot_index.json!`);
      }
      const turns = c.rec.messages.slice(1).map((msg) => ({
        role: msg.role,
        content: msg.content.trim()
      }));
      fewshotItems.push({
        id: m.id,
        task_type: taskType,
        lang,
        vertical: m.vertical || "general",
        sub_type: c.subType,
        traps: Array.isArray(m.traps) ? m.traps : [],
        source_pos: m.source_pos || null,
        missing_reason: m.missing_reason || null,
        turns
      });
    }
  }

  const indexPayload = {
    version: "merux_pro_2500_v1",
    generated_at: new Date().toISOString(),
    train_count: trainRecords.length,
    val_count: valRecords.length,
    leakage_verified: true,
    examples_count: fewshotItems.length,
    examples: fewshotItems
  };
  fs.writeFileSync(FEWSHOT_OUT, JSON.stringify(indexPayload, null, 2) + "\n", "utf8");

  const idxSizeKb = (fs.statSync(FEWSHOT_OUT).size / 1024).toFixed(1);
  console.log("=== Merux Multitask Dataset Audit & Split ===");
  console.log(`SFT validated: ${sftRecords.length}/2500 (math_verified=true, 0 PII)`);
  console.log(`DPO validated: ${dpoRawLines.length}/50 (non-empty pairs, 0 PII)`);
  console.log(`Stratified split: train=${trainRecords.length} (90%), val=${valRecords.length} (10%), overlap=0`);
  console.table(splitSummary);
  console.log(`Few-Shot RAG index: ${fewshotItems.length} curated examples (${idxSizeKb} KB) -> ${path.relative(ROOT, FEWSHOT_OUT)}`);
}

main();
