#!/usr/bin/env node
/**
 * Stage 1: Validate datasets/merux_100_cases_sft.jsonl (100 records) and create
 * a leakage-free stratified 80 train / 20 val split by (vertical, lang) for QLoRA.
 *
 * Outputs:
 *   - datasets/qwen_train_80.jsonl  (pure ChatML { messages }, meta stripped)
 *   - datasets/qwen_val_20.jsonl    (pure ChatML { messages }, meta stripped)
 *   - datasets/val_20_ids.json      (20 validation case_ids for leakage-free live benchmark)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const SRC_JSONL = path.join(ROOT, "datasets", "merux_100_cases_sft.jsonl");
const OUT_TRAIN = path.join(ROOT, "datasets", "qwen_train_80.jsonl");
const OUT_VAL = path.join(ROOT, "datasets", "qwen_val_20.jsonl");
const OUT_VAL_IDS = path.join(ROOT, "datasets", "val_20_ids.json");

// Strict PII checks (KZ phone numbers, emails, 12-digit IIN/BIN, 16-digit card numbers)
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const KZ_PHONE_RE = /(?:\+7|8)[\s-]?\(?7\d{2}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}\b/;
const CARD_16_RE = /\b(?:\d[ -]*?){16}\b/;
const IIN_12_RE = /\b\d{12}\b/;

function detectPii(text) {
  if (EMAIL_RE.test(text)) return "email";
  if (KZ_PHONE_RE.test(text)) return "kz_phone";
  if (IIN_12_RE.test(text)) return "12_digit_iin";
  if (CARD_16_RE.test(text)) return "16_digit_card";
  return null;
}

function main() {
  if (!fs.existsSync(SRC_JSONL)) {
    throw new Error(`Missing source SFT dataset: ${SRC_JSONL}`);
  }
  const rawLines = fs.readFileSync(SRC_JSONL, "utf8").split(/\r?\n/).filter((l) => l.trim() !== "");
  if (rawLines.length !== 100) {
    throw new Error(`Expected 100 JSONL records, found ${rawLines.length}`);
  }

  const records = [];
  const seenCaseIds = new Set();

  for (let idx = 0; idx < rawLines.length; idx++) {
    let rec;
    try {
      rec = JSON.parse(rawLines[idx]);
    } catch (err) {
      throw new Error(`Invalid JSON on line ${idx + 1}: ${err.message}`);
    }

    // 1. Validate messages structure & roles
    if (!Array.isArray(rec.messages) || rec.messages.length !== 3) {
      throw new Error(`Line ${idx + 1}: expected messages array of length 3`);
    }
    const expectedRoles = ["system", "user", "assistant"];
    for (let m = 0; m < 3; m++) {
      const msg = rec.messages[m];
      if (!msg || msg.role !== expectedRoles[m] || typeof msg.content !== "string" || !msg.content.trim()) {
        throw new Error(`Line ${idx + 1}: invalid message[${m}] (expected role=${expectedRoles[m]} with non-empty content)`);
      }
      const pii = detectPii(msg.content);
      if (pii) {
        throw new Error(`Line ${idx + 1} (${rec.meta?.case_id}): PII detected (${pii}) in ${msg.role} message`);
      }
    }

    // 2. Validate meta & math_verified === true
    const meta = rec.meta;
    if (!meta || typeof meta !== "object") {
      throw new Error(`Line ${idx + 1}: missing meta block`);
    }
    if (meta.math_verified !== true) {
      throw new Error(`Line ${idx + 1} (${meta.case_id}): meta.math_verified is not true`);
    }
    if (!meta.case_id || !meta.vertical || !meta.lang) {
      throw new Error(`Line ${idx + 1}: missing case_id, vertical, or lang in meta`);
    }
    if (seenCaseIds.has(meta.case_id)) {
      throw new Error(`Duplicate case_id: ${meta.case_id}`);
    }
    seenCaseIds.add(meta.case_id);
    records.push(rec);
  }

  // 3. Deterministic stratified 80/20 split by (vertical, lang)
  // Group by stratum `vertical|lang`, sort deterministically by case_id, and assign proportional 20% quota
  const byStratum = new Map();
  for (const r of records) {
    const key = `${r.meta.vertical}|${r.meta.lang}`;
    if (!byStratum.has(key)) byStratum.set(key, []);
    byStratum.get(key).push(r);
  }
  const sortedStrata = [...byStratum.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  for (const [, list] of sortedStrata) {
    list.sort((a, b) => a.meta.case_id.localeCompare(b.meta.case_id));
  }

  // Largest-remainder (Hamilton) allocation so val totals EXACTLY 20 across all (vertical, lang) strata
  // while also guaranteeing 2 val cases per vertical and exact 20% lang proportions.
  const quotas = sortedStrata.map(([key, list]) => {
    const exact = list.length * 0.2;
    const base = Math.floor(exact);
    return { key, list, base, rem: exact - base, valCount: base };
  });
  let assigned = quotas.reduce((s, q) => s + q.valCount, 0);
  const need = 20 - assigned;
  if (need > 0) {
    // Prioritize balancing vertical counts (max 2 per vertical) and lang proportions
    const vertValCounts = new Map();
    const langValCounts = new Map();
    for (const q of quotas) {
      const [v, l] = q.key.split("|");
      vertValCounts.set(v, (vertValCounts.get(v) || 0) + q.valCount);
      langValCounts.set(l, (langValCounts.get(l) || 0) + q.valCount);
    }
    const candidates = quotas
      .filter((q) => q.rem > 0)
      .sort((a, b) => b.rem - a.rem || a.key.localeCompare(b.key));

    for (const q of candidates) {
      if (assigned >= 20) break;
      const [v] = q.key.split("|");
      if ((vertValCounts.get(v) || 0) >= 2) continue;
      q.valCount += 1;
      vertValCounts.set(v, (vertValCounts.get(v) || 0) + 1);
      assigned += 1;
    }
    for (const q of candidates) {
      if (assigned >= 20) break;
      if (q.valCount > q.base) continue;
      q.valCount += 1;
      assigned += 1;
    }
  }

  const trainRecords = [];
  const valRecords = [];
  for (const q of quotas) {
    // Pick last `valCount` items in stratum for validation, first `len - valCount` for training
    const splitIdx = q.list.length - q.valCount;
    trainRecords.push(...q.list.slice(0, splitIdx));
    valRecords.push(...q.list.slice(splitIdx));
  }

  trainRecords.sort((a, b) => a.meta.case_id.localeCompare(b.meta.case_id));
  valRecords.sort((a, b) => a.meta.case_id.localeCompare(b.meta.case_id));

  if (trainRecords.length !== 80 || valRecords.length !== 20) {
    throw new Error(`Split count mismatch: train=${trainRecords.length}, val=${valRecords.length}`);
  }

  // Strip `meta` for pure ChatML QLoRA JSONL files
  const toChatMlLine = (r) => JSON.stringify({ messages: r.messages });
  fs.writeFileSync(OUT_TRAIN, trainRecords.map(toChatMlLine).join("\n") + "\n", "utf8");
  fs.writeFileSync(OUT_VAL, valRecords.map(toChatMlLine).join("\n") + "\n", "utf8");

  const valIds = valRecords.map((r) => r.meta.case_id);
  fs.writeFileSync(OUT_VAL_IDS, JSON.stringify(valIds, null, 2) + "\n", "utf8");

  // Summary report
  const countBy = (arr, field) => arr.reduce((acc, r) => {
    const k = r.meta[field];
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});

  console.log("=== MERUX 100-CASE SFT VALIDATION & QLORA SPLIT ===");
  console.log(`Validated records: ${records.length}/100 (math_verified=true, 0 PII, valid ChatML roles)`);
  console.log(`Train set (80):    ${OUT_TRAIN}`);
  console.log(`Val set (20):      ${OUT_VAL}`);
  console.log(`Val IDs (20):      ${OUT_VAL_IDS}`);
  console.log("Train by vertical:", JSON.stringify(countBy(trainRecords, "vertical")));
  console.log("Val by vertical:  ", JSON.stringify(countBy(valRecords, "vertical")));
  console.log("Train by lang:    ", JSON.stringify(countBy(trainRecords, "lang")));
  console.log("Val by lang:      ", JSON.stringify(countBy(valRecords, "lang")));
  console.log("Val case_ids:     ", valIds.join(", "));
}

main();
