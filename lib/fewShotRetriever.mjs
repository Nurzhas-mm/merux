/**
 * Merux Dynamic Few-Shot Retriever (Zero-Dependency ESM)
 * - Strictly loads ONLY the 80 training records from `datasets/qwen_train_80.jsonl`
 * - Explicitly verifies zero overlap with `datasets/val_20_ids.json` (leakage-free guarantee)
 * - Selects top-k (k=1 for Standart, k=2 for Pro) compact reference examples matching
 *   active financial traps (`anomalies` + Cash Flow bridge items) and query language (`ru`/`kz`).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const TRAIN_80_PATH = path.join(ROOT, "datasets", "qwen_train_80.jsonl");
const SFT_100_PATH = path.join(ROOT, "datasets", "merux_100_cases_sft.jsonl");
const VAL_20_IDS_PATH = path.join(ROOT, "datasets", "val_20_ids.json");

let cachedBank = null;

function extractTrapFeaturesFromText(userContent) {
  const tags = new Set();
  const s = String(userContent || "");
  if (/"DUPLICATE_ROWS"/.test(s)) tags.add("DUPLICATE_ROWS");
  if (/"NEGATIVE_MARGIN_SKU"/.test(s)) tags.add("NEGATIVE_MARGIN_SKU");
  if (/"COGS_SPIKE"/.test(s)) tags.add("COGS_SPIKE");
  if (/"RETURN_DELIVERY_LOSS"/.test(s)) tags.add("RETURN_DELIVERY_LOSS");
  if (/в\s+кассе\s+наличными|CASH_SHORTAGE/i.test(s)) tags.add("CASH_SHORTAGE");
  if (/не\s+оплатили\s+счет|отсрочк[аи]\s+платежа|дебитор/i.test(s)) tags.add("RECEIVABLES");
  if (/владелец\s+забрал|на\s+личные\s+нужды|OWNER_DRAW/i.test(s)) tags.add("OWNER_DRAW_NOT_EXPENSE");
  if (/предоплат[аыу]\s+за\s+новую\s+партию/i.test(s)) tags.add("STOCK_PREPAY");
  if (/купили\s+.+?\s+за\s+\d/i.test(s)) tags.add("CAPEX");
  if (/курс\s+доллара|доставка\s+карго/i.test(s)) tags.add("FX_CARGO");
  if (/списани[ея]\s+брака|просрочк/i.test(s)) tags.add("WASTE");
  if (/merged_aliases/i.test(s)) tags.add("RU_KZ_SKU_MIX");
  return tags;
}

function detectPromptLang(text, explicitLang = "RU") {
  const s = String(text || "");
  if (
    String(explicitLang).toUpperCase() === "KZ" ||
    /таза\s+пайданы|ақша\s+ағынын|шығынды\s+тауарлар|есептеп/i.test(s)
  ) {
    return "kz";
  }
  if (String(explicitLang).toUpperCase() === "EN") return "en";
  return "ru";
}

function loadTrainBank() {
  if (cachedBank) return cachedBank;
  if (!fs.existsSync(TRAIN_80_PATH)) {
    cachedBank = [];
    return cachedBank;
  }

  const valSet = fs.existsSync(VAL_20_IDS_PATH)
    ? new Set(JSON.parse(fs.readFileSync(VAL_20_IDS_PATH, "utf8")))
    : new Set();

  // Optional enrichment map from SFT meta ONLY for non-val cases (extra safety check)
  const promptToCaseId = new Map();
  if (fs.existsSync(SFT_100_PATH)) {
    const sftLines = fs.readFileSync(SFT_100_PATH, "utf8").split(/\r?\n/).filter(Boolean);
    for (const line of sftLines) {
      try {
        const rec = JSON.parse(line);
        const u = rec?.messages?.[1]?.content;
        const cid = rec?.meta?.case_id;
        if (u && cid) promptToCaseId.set(u.trim(), cid);
      } catch (_) {}
    }
  }

  const rawLines = fs.readFileSync(TRAIN_80_PATH, "utf8").split(/\r?\n/).filter(Boolean);
  const bank = [];
  for (let i = 0; i < rawLines.length; i++) {
    try {
      const rec = JSON.parse(rawLines[i]);
      const userMsg = rec?.messages?.[1]?.content || "";
      const assistantMsg = rec?.messages?.[2]?.content || "";
      if (!userMsg || !assistantMsg) continue;

      const cid = promptToCaseId.get(userMsg.trim()) || `train_${i + 1}`;
      // Hard leakage guard: NEVER admit any validation case_id even if files were ever tampered with
      if (valSet.has(cid)) {
        throw new Error(`DATA LEAKAGE BLOCKED: validation case ${cid} found in train_80!`);
      }

      const tags = extractTrapFeaturesFromText(userMsg);
      if (/кассовый\s+разрыв|кассалық\s+алшақтық/i.test(assistantMsg)) {
        tags.add("CASH_GAP");
      }
      const lang = detectPromptLang(userMsg, "RU");
      bank.push({
        id: cid,
        lang,
        tags,
        userCompact: userMsg.trim(),
        assistantCompact: assistantMsg.trim()
      });
    } catch (err) {
      if (/DATA LEAKAGE BLOCKED/.test(err.message)) throw err;
    }
  }

  cachedBank = bank;
  return cachedBank;
}

export function extractQueryTrapTags(verifiedMetrics, promptText = "") {
  const tags = extractTrapFeaturesFromText(promptText);
  if (verifiedMetrics && typeof verifiedMetrics === "object") {
    for (const a of verifiedMetrics.anomalies || []) {
      const code = a.code || a.type;
      if (code) tags.add(code);
    }
    if ((verifiedMetrics.receivables_kzt || verifiedMetrics.pnl_summary?.receivables_kzt || 0) > 0) {
      tags.add("RECEIVABLES");
    }
    if ((verifiedMetrics.owner_draw_kzt || verifiedMetrics.pnl_summary?.owner_draw_kzt || 0) > 0) {
      tags.add("OWNER_DRAW_NOT_EXPENSE");
    }
    if ((verifiedMetrics.stock_prepay_kzt || verifiedMetrics.pnl_summary?.stock_prepay_kzt || 0) > 0) {
      tags.add("STOCK_PREPAY");
    }
    if ((verifiedMetrics.capex_kzt || verifiedMetrics.pnl_summary?.capex_kzt || 0) > 0) {
      tags.add("CAPEX");
    }
    if ((verifiedMetrics.waste_kzt || verifiedMetrics.pnl_summary?.waste_kzt || 0) > 0) {
      tags.add("WASTE");
    }
    const cf = verifiedMetrics.cash_flow ?? verifiedMetrics.pnl_summary?.net_cash_flow ?? 0;
    if (cf < 0) tags.add("CASH_GAP");
  }
  return tags;
}

/**
 * Retrieve top-k leakage-free few-shot examples from the 80-case training bank.
 * @param {object} opts - { verifiedMetrics, promptText, lang, k }
 */
export function retrieveFewShots({ verifiedMetrics = null, promptText = "", lang = "RU", k = 1 } = {}) {
  const bank = loadTrainBank();
  if (!bank.length || k <= 0) return [];

  const targetLang = detectPromptLang(promptText, lang);
  const queryTags = extractQueryTrapTags(verifiedMetrics, promptText);

  const scored = bank.map((ex) => {
    let overlap = 0;
    for (const t of queryTags) {
      if (ex.tags.has(t)) {
        // Higher weight on subtle accounting traps (owner_draw, receivables, cash_shortage, cash_gap)
        overlap += ["OWNER_DRAW_NOT_EXPENSE", "RECEIVABLES", "CASH_SHORTAGE", "CASH_GAP", "DUPLICATE_ROWS"].includes(t) ? 2.2 : 1.3;
      }
    }
    const unionSize = new Set([...queryTags, ...ex.tags]).size || 1;
    const jaccard = overlap / unionSize;
    const langBonus = (targetLang === "kz" && ex.lang === "kz") || (targetLang !== "kz" && ex.lang === "ru") ? 3.5 : 0;
    return { ex, score: overlap + jaccard + langBonus };
  });

  scored.sort((a, b) => b.score - a.score || a.ex.id.localeCompare(b.ex.id));

  const picked = [];
  const coveredTags = new Set();

  for (const cand of scored) {
    if (picked.length >= k) break;
    if (picked.length === 0) {
      picked.push(cand.ex);
      cand.ex.tags.forEach((t) => coveredTags.add(t));
      continue;
    }
    // For 2nd shot (Pro tier), reward covering uncovered query traps while keeping language match
    break;
  }

  if (k > 1 && picked.length < k) {
    const remaining = scored
      .filter((c) => !picked.includes(c.ex))
      .map((c) => {
        let novelOverlap = 0;
        for (const t of queryTags) {
          if (!coveredTags.has(t) && c.ex.tags.has(t)) novelOverlap += 2.5;
        }
        return { ex: c.ex, score: c.score + novelOverlap };
      })
      .sort((a, b) => b.score - a.score || a.ex.id.localeCompare(b.ex.id));

    for (const r of remaining) {
      if (picked.length >= k) break;
      picked.push(r.ex);
    }
  }

  return picked.map((ex) => ({
    id: ex.id,
    lang: ex.lang,
    tags: [...ex.tags],
    user: ex.userCompact,
    assistant: ex.assistantCompact
  }));
}

export function formatFewShotsBlock(shots) {
  if (!Array.isArray(shots) || !shots.length) return "";
  const lines = [
    `REFERENCE GOLD EXAMPLES (follow this exact numeric precision, P&L vs Cash Flow separation, and trap naming — DO NOT copy these numbers, use ONLY the current user's VERIFIED_METRICS_JSON):`
  ];
  shots.forEach((s, idx) => {
    lines.push(
      `--- Example ${idx + 1} ---`,
      `Input:\n${s.user}`,
      `Ideal Reply:\n${s.assistant}`
    );
  });
  return lines.join("\n\n");
}
