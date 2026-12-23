/**
 * Merux 6-Task Deterministic Router, Task Pre-Calculators & Multitask Few-Shot RAG (Zero-Dependency ESM)
 * - Classifies queries into 6 task types:
 *     1) pnl_diagnosis
 *     2) schema_mapping
 *     3) unit_economics_pricing
 *     4) scenario_what_if
 *     5) cashflow_forecast_910
 *     6) missing_data_refusal
 * - Runs deterministic JS calculators for each task type BEFORE LLM invocation so neither
 *   Standard nor Pro ever relies on mental arithmetic
 * - Loads compact leakage-free `datasets/merux_pro_2500/fewshot_index.json` (verified 0 overlap with `val_250_ids.json`)
 * - Falls back gracefully to `lib/fewShotRetriever.mjs` if the 2,500-case index is absent
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  calcBreakEvenPrice,
  calcForm910AndSafeDividends,
  calcWhatIfScenario,
  computePnlFromInlineVerified,
  mapPosSchema
} from "./financePreprocess.mjs";
import { detectVerticalFromText } from "./businessProfile.mjs";
import { retrieveFewShots as legacyRetrieveFewShots } from "./fewShotRetriever.mjs";
import { resolveKzTaxRule } from "./taxRulesEngine.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const FEWSHOT_INDEX_PATH = path.join(ROOT, "datasets", "merux_pro_2500", "fewshot_index.json");
const VAL_250_IDS_PATH = path.join(ROOT, "datasets", "merux_pro_2500", "val_250_ids.json");

let cachedIndex = null;

function parseNum(raw) {
  const cleaned = String(raw || "")
    .replace(/\u00a0/g, " ")
    .replace(/[₸$€%\s+]/g, "")
    .replace(/−/g, "-")
    .replace(/,/g, ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function loadMultitaskIndex() {
  if (cachedIndex) return cachedIndex;
  if (!fs.existsSync(FEWSHOT_INDEX_PATH)) {
    cachedIndex = [];
    return cachedIndex;
  }
  const valSet = fs.existsSync(VAL_250_IDS_PATH)
    ? new Set(JSON.parse(fs.readFileSync(VAL_250_IDS_PATH, "utf8")))
    : new Set();

  const parsed = JSON.parse(fs.readFileSync(FEWSHOT_INDEX_PATH, "utf8"));
  const list = Array.isArray(parsed.examples) ? parsed.examples : [];
  for (const ex of list) {
    if (ex.id && valSet.has(ex.id)) {
      throw new Error(`DATA LEAKAGE BLOCKED: validation ID ${ex.id} found in fewshot_index.json!`);
    }
  }
  cachedIndex = list;
  return cachedIndex;
}

/**
 * Extract an inline `VERIFIED_METRICS_JSON: { ... }` block if present in user prompt text.
 */
function extractInlineVerifiedMetrics(text) {
  const s = String(text || "");
  const m = s.match(/VERIFIED_METRICS_JSON\s*:\s*(\{[\s\S]*?\})(?=\s*\n\s*\n|\s*\n\s*(?:Запрос|Клиент|Сұраныс|User|Request)|$)/i);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch (_) {
    // Try balanced brace extraction
    const startIdx = s.indexOf("{", m.index);
    if (startIdx === -1) return null;
    let depth = 0;
    for (let i = startIdx; i < s.length; i++) {
      if (s[i] === "{") depth++;
      else if (s[i] === "}") {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(s.slice(startIdx, i + 1));
          } catch (_) {
            return null;
          }
        }
      }
    }
    return null;
  }
}

function detectQueryLang(text, explicitLang = "RU") {
  const s = String(text || "");
  const kzChars = (s.match(/[әғқңөұүһі]/gi) || []).length;
  const ruWords = (s.match(/\b(?:выручк|прибыл|расход|себестоимост|налог|цена|комисси|таблиц|запрос|клиент|сколько)\w*/gi) || []).length;
  const kzWords = (s.match(/(?:түсім|пайда|шығын|салық|бағасы|комиссия|есепте|қанша|керек|жүйесінен|қаңтар|жартыжылдық)/gi) || []).length;
  const enWords = (s.match(/\b(?:revenue|profit|margin|expense|break-even|cash flow|tax|calculate|missing|mapping)\b/gi) || []).length;

  if (kzChars >= 3 && ruWords >= 2 && /запрос клиента|примечание парсера|мәселе:/i.test(s) === false) {
    return { lang: "mixed", replyLang: kzWords >= ruWords ? "KZ" : "RU" };
  }
  if (kzChars >= 3 || kzWords >= 2) {
    return { lang: "kz", replyLang: "KZ" };
  }
  if (enWords >= 3 && ruWords === 0 && kzChars === 0) {
    return { lang: "en", replyLang: "EN" };
  }
  if (String(explicitLang).toUpperCase() === "KZ") return { lang: "kz", replyLang: "KZ" };
  if (String(explicitLang).toUpperCase() === "EN") return { lang: "en", replyLang: "EN" };
  return { lang: "ru", replyLang: "RU" };
}

/**
 * Deterministic 6-task classifier.
 */
export function classifyTask({ message = "", history = [], verifiedMetrics = null, explicitLang = "RU", businessProfile = null } = {}) {
  const s = String(message || "");
  const histText = Array.isArray(history)
    ? history.slice(-6).map((h) => String(h?.content || "")).join("\n")
    : "";
  const combined = `${histText}\n${s}`;
  const inlineVm = extractInlineVerifiedMetrics(s);

  const { lang, replyLang } = detectQueryLang(s, explicitLang);
  const vertical = detectVerticalFromText(combined) || businessProfile?.vertical || "general";

  // 1. Missing Data Refusal (highest safety priority)
  const dqAlert = verifiedMetrics?.data_quality_alert || inlineVm?.data_quality_alert || null;
  if (
    dqAlert ||
    /data_quality_alert|колонка себестоимости.*пуста|не указаны курс usd|нет колонки статуса|личной карты владельца.*вперемешку|нет данных по аренде.*налоговому режиму/i.test(s)
  ) {
    return {
      task_type: "missing_data_refusal",
      sub_type: dqAlert || "missing_data",
      lang,
      replyLang,
      vertical,
      inlineVm
    };
  }

  // 2. If message explicitly includes VERIFIED_METRICS_JSON (and no data_quality_alert), it is always pnl_diagnosis!
  if (inlineVm && !inlineVm.data_quality_alert) {
    return {
      task_type: "pnl_diagnosis",
      sub_type: /кассе|кассада|shortage/i.test(s) ? "shortage_cashgap" : "general_pnl",
      lang,
      replyLang,
      vertical,
      inlineVm
    };
  }

  // 3. Schema Mapping
  if (
    /json-?маппинг|схему\s+колонок|бағандарын\s+анықта|column_mapping|detected_source|парсер\w*\s+merux|map\s+the\s+columns/i.test(s)
  ) {
    let subType = "Custom CSV/XLSX";
    for (const pos of ["Paloma365", "Kaspi Магазин", "iiko / R-Keeper", "1С:Бухгалтерия РК", "Wildberries / Ozon KZ", "МойСклад / Импорт", "UMAG POS"]) {
      if (s.toLowerCase().includes(pos.split(" ")[0].toLowerCase())) {
        subType = pos;
        break;
      }
    }
    return { task_type: "schema_mapping", sub_type: subType, lang, replyLang, vertical, inlineVm };
  }

  // 3. Cashflow Forecast & Form 910.00 Safe Dividends
  if (
    /910\.00|910\s+нысан|форм[уаы]\s*910|полугод\w*.*дивиденд|жартыжылдық.*дивиденд|сезонн\w+\s+спад|қаңтарда\s+сұраныс|безопасно\s+забрать\s+дивиденд|қауіпсіз\s+дивиденд|safe\s+dividend/i.test(s)
  ) {
    return { task_type: "cashflow_forecast_910", sub_type: "form_910", lang, replyLang, vertical, inlineVm };
  }

  // 4. Unit Economics & Pricing
  if (
    /юнит-?экономик|break-?even|безубыточн|цена\s+в\s+ноль|какую\s+цену\s+поставить|ең\s+төменгі\s+баға|шығынсыздық|minimum\s+price.*margin|target\s+margin/i.test(s)
  ) {
    const subType = /\$|курс|карго|usd|cargo/i.test(s) ? "fx_import" : "local_kzt";
    return { task_type: "unit_economics_pricing", sub_type: subType, lang, replyLang, vertical, inlineVm };
  }

  // 5. Scenario What-If (single-turn or multi-turn follow-up)
  if (
    /что\s+будет,\s*если|поднимем\s+цены|бизнес-?кредит|аннуитет|нанять\s+сотрудник|добавит\s*\+?\d|сколько\s+дополнительной\s+выручки|выгодно\s+ли\s+это|несие\s+\d|бағаны\s+\+?\d|қосымша\s+түсім|what\s+if|annuity|loan.*annual/i.test(combined) ||
    (/текущий\s+месяц.*валовая\s+прибыль.*переменные\s+расходы/i.test(combined) && /какая\s+сейчас\s+чистая\s+прибыль|сколько\s+чистыми/i.test(s))
  ) {
    let subType = "price_volume";
    if (/кредит|аннуитет|несие|loan/i.test(combined)) subType = "loan_annuity";
    else if (/нанять|сотрудник|постоянным\s+расход|дополнительной\s+выручк|қосымша\s+түсім|тұрақты\s+шығын.*қосыл|extra\s+opex|hire/i.test(combined)) subType = "extra_opex";
    return { task_type: "scenario_what_if", sub_type: subType, lang, replyLang, vertical, inlineVm };
  }

  // 6. Default: P&L & Cash Flow Diagnosis
  return {
    task_type: "pnl_diagnosis",
    sub_type: /кассе|кассада|shortage/i.test(s) ? "shortage_cashgap" : "general_pnl",
    lang,
    replyLang,
    vertical,
    inlineVm
  };
}

// ==================== DETERMINISTIC PRE-CALCULATORS BY TASK ====================

function parseUnitEconomicsFromText(text) {
  const s = String(text || "").replace(/\u00a0/g, " ");
  let cogsUnit = 0, buyUsd = 0, usdRate = 0, weightKg = 0, cargoPerKg = 0;

  const cogsM = s.match(/(?:себестоимость|өзіндік\s+құн[а-яёәғқңөұүһі]*|cogs|unit\s+cost)\s*[:=—-]?\s*(\d[\d\s.,]*)\s*(?:₸|тг|kzt)?/i);
  if (cogsM) cogsUnit = parseNum(cogsM[1]) || 0;

  const usdM = s.match(/\$\s*(\d[\d\s.,]*)|(\d[\d\s.,]*)\s*(?:\$|usd\b)/i);
  if (usdM) buyUsd = parseNum(usdM[1] || usdM[2]) || 0;

  const rateM = s.match(/(?:по\s+курсу|курс[а-яё]*|бағам[а-яёәғқңөұүһі]*|rate)\s*[:=—-]?\s*(\d[\d\s.,]*)/i);
  if (rateM) usdRate = parseNum(rateM[1]) || 0;

  const weightM = s.match(/(?:вес|салмағ[а-яёәғқңөұүһі]*|weight)\s*[:=—-]?\s*(\d[\d\s.,]*)\s*(?:кг|kg)/i);
  if (weightM) weightKg = parseNum(weightM[1]) || 0;

  const cargoM = s.match(/(?:карго|cargo)\s*[:=—-]?\s*(\d[\d\s.,]*)/i);
  if (cargoM) cargoPerKg = parseNum(cargoM[1]) || 0;

  const feeM = s.match(/(?:комисси[а-яёәғқңөұүһі]*|commission|fee)\s*[:=—-]?\s*(\d+(?:[.,]\d+)?)\s*%/i);
  const feePct = feeM ? (parseNum(feeM[1]) || 0) : 0;

  const delivM = s.match(/(?:доставк[а-яё]*|жеткізу|delivery)\s*[:=—-]?\s*(\d[\d\s.,]*)\s*(?:₸|тг|kzt)/i);
  const delivFee = delivM ? (parseNum(delivM[1]) || 0) : 0;

  const taxM = s.match(/(?:налог[а-яё]*|салық[а-яёәғқңөұүһі]*|tax)\s*[:=—-]?\s*(\d+(?:[.,]\d+)?)\s*%/i);
  const taxPct = taxM ? (parseNum(taxM[1]) || 0) : 0;

  const adM = s.match(/(?:реклам[а-яё]*|жарнама[а-яёәғқңөұүһі]*|ads?|marketing)\s*[:=—-]?\s*(\d+(?:[.,]\d+)?)\s*%/i);
  const adPct = adM ? (parseNum(adM[1]) || 0) : 0;

  const marginM = s.match(/(?:марж[ауы]|margin)[^0-9%]{0,25}(\d+(?:[.,]\d+)?)\s*%/i)
    || s.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:таза\s+маржа|чист[а-яё]*\s+марж|net\s+margin)/i);
  const targetMarginPct = marginM ? (parseNum(marginM[1]) || 0) : 0;

  if (!cogsUnit && !(buyUsd && usdRate)) return null;
  return calcBreakEvenPrice({
    cogsUnit, buyUsd, usdRate, weightKg, cargoPerKg,
    delivFee, feePct, taxPct, adPct, targetMarginPct
  });
}

function parseForm910FromText(text) {
  const s = String(text || "").replace(/\u00a0/g, " ");
  const decM = s.match(/(?:декабрьск[а-яё]+\s+выручк[а-яё]*|желтоқсан\s+түсім[а-яёәғқңөұүһі]*|december\s+revenue)\s*[:=—-]?\s*(\d[\d\s]*)\s*(?:₸|тг|kzt)?/i);
  const halfM = s.match(/(?:оборот\s+за\s+полугодие|жартыжылдық\s+түсім[а-яёәғқңөұүһі]*|half-?year\s+rev[a-z]*)[^—–₸]{0,60}[—–-]\s*(\d[\d\s]{4,})\s*(?:₸|тг|kzt)?/i)
    || s.match(/(?:оборот\s+за\s+полугодие|жартыжылдық\s+түсім[а-яёәғқңөұүһі]*)[^0-9]{0,20}(\d[\d\s]{4,})\s*(?:₸|тг|kzt)/i);
  const taxM = s.match(/(?:910\.00|910)[^0-9%]{0,25}(\d+(?:[.,]\d+)?)\s*%/i) || s.match(/(?:налог|салық|tax)[^0-9%]{0,15}(\d+(?:[.,]\d+)?)\s*%/i);
  const dropM = s.match(/(?:спад|сұраныс|төмендейді|drop)[^0-9-]{0,15}-?(\d+(?:[.,]\d+)?)\s*%/i) || s.match(/-(\d+(?:[.,]\d+)?)\s*%/);
  const gpM = s.match(/(?:валов[а-яё]+\s+марж[а-яё]*|жалпы\s+маржа|gross\s+margin)\s*[:=—-]?\s*(\d+(?:[.,]\d+)?)\s*%/i);
  const opexM = s.match(/(?:фиксированн[а-яё]+\s+opex|opex|тұрақты\s+шығын[а-яёәғқңөұүһі]*|fixed\s+opex)\s*[:=—-]?\s*(\d[\d\s]{3,})\s*(?:₸|тг|kzt)?/i);
  const cashM = s.match(/(?:на\s+сч[её]те[^0-9]{0,20}|қазір\s+шотта[^0-9]{0,10}|шотта[^0-9]{0,10}|cash\s+on\s+hand[^0-9]{0,10})(\d[\d\s]{3,})\s*(?:₸|тг|kzt)?/i);
  const bufM = s.match(/(?:подушк[а-яё]+\s+безопасност[а-яё]*|қауіпсіздік\s+қоры|safety\s+buffer)[^0-9]{0,15}(\d[\d\s]{3,})\s*(?:₸|тг|kzt)?/i);

  if (!halfM || !cashM) return null;
  const explicitRate = taxM ? parseNum(taxM[1]) : null;
  const taxRule = resolveKzTaxRule({ promptText: s, explicitRatePct: explicitRate });
  return {
    ...calcForm910AndSafeDividends({
      decRev: decM ? parseNum(decM[1]) : 0,
      halfYearRev: parseNum(halfM[1]) || 0,
      taxRate: taxRule.appliedRatePct,
      janDropPct: dropM ? parseNum(dropM[1]) : 0,
      gpPct: gpM ? parseNum(gpM[1]) : 40,
      janOpex: opexM ? parseNum(opexM[1]) : 0,
      cashOnHand: parseNum(cashM[1]) || 0,
      safetyBuffer: bufM ? parseNum(bufM[1]) : 0
    }),
    tax_rule: {
      ruleId: taxRule.ruleId,
      region: taxRule.region,
      appliedRatePct: taxRule.appliedRatePct,
      rateSource: taxRule.rateSource,
      taxBase: taxRule.taxBase,
      needsVerification: taxRule.needsVerification,
      disclaimer: taxRule.disclaimer
    }
  };
}

function parseWhatIfFromText(combinedText, currentMessage, subType) {
  const s = String(combinedText || "").replace(/\u00a0/g, " ");
  const cur = String(currentMessage || "").replace(/\u00a0/g, " ");

  if (subType === "loan_annuity") {
    const loanM = cur.match(/(?:кредит|несие|loan)\s*[:=—-]?\s*(\d[\d\s]{4,})\s*(?:₸|тг|kzt)?/i)
      || s.match(/(?:кредит|несие|loan)\s*[:=—-]?\s*(\d[\d\s]{4,})\s*(?:₸|тг|kzt)?/i);
    const monthsM = cur.match(/(?:на\s+|үшін\s+|for\s+)?(\d{1,2})\s*(?:месяц|мес|ай|month)/i)
      || s.match(/(?:на\s+|үшін\s+|for\s+)?(\d{1,2})\s*(?:месяц|мес|ай|month)/i);
    const rateM = cur.match(/(?:под\s+|жылдық\s+)?(\d+(?:[.,]\d+)?)\s*%\s*(?:годов|жылдық|annual|apr)?/i)
      || s.match(/(?:под\s+|жылдық\s+)(\d+(?:[.,]\d+)?)\s*%/i);
    const curProfM = s.match(/(?:чистая\s+прибыль[^0-9]{0,45}|таза\s+пайда[^0-9]{0,45}|current\s+net\s+profit[^0-9]{0,25})(\d[\d\s]{3,})\s*(?:₸|тг|kzt)?/i);
    if (!loanM || !rateM) return null;
    return calcWhatIfScenario({
      kind: "loan_annuity",
      principal: parseNum(loanM[1]),
      months: monthsM ? parseNum(monthsM[1]) : 12,
      annualRatePct: parseNum(rateM[1]),
      currentProfit: curProfM ? parseNum(curProfM[1]) : 0
    });
  }

  if (subType === "extra_opex") {
    const revM = s.match(/(?:выручк[а-яё]*|түсім[а-яёәғқңөұүһі]*|revenue)\s*[:=—-]?\s*(\d[\d\s]{4,})\s*(?:₸|тг|kzt)?/i);
    const gmM = s.match(/(?:валов[а-яё]+\s+марж[а-яё]*|жалпы\s+маржа|gross\s+margin)\s*[:=—-]?\s*(\d+(?:[.,]\d+)?)\s*%/i);
    const opexM = s.match(/(?:opex|тұрақты\s+шығын[а-яёәғқңөұүһі]*)\s*[:=—-]?\s*(\d[\d\s]{3,})\s*(?:₸|тг|kzt)?/i);
    const taxM = s.match(/(?:налог[а-яё]*|салық[а-яёәғқңөұүһі]*|tax)\s*[:=—-]?\s*(\d+(?:[.,]\d+)?)\s*%/i);
    const addM = cur.match(/(?:добавит|қосады|add[a-z]*|\+)\s*\+?\s*(\d[\d\s]{3,})\s*(?:₸|тг|kzt)?/i);
    if (!gmM) return null;
    return calcWhatIfScenario({
      kind: "extra_opex",
      rev: revM ? parseNum(revM[1]) : 0,
      grossMarginPct: parseNum(gmM[1]),
      opex: opexM ? parseNum(opexM[1]) : 0,
      taxPct: resolveKzTaxRule({ promptText: s, explicitRatePct: taxM ? parseNum(taxM[1]) : null }).appliedRatePct,
      extraOpex: addM ? parseNum(addM[1]) : 0
    });
  }

  // price_volume
  const revM = s.match(/(?:выручк[а-яё]*|түсім[а-яёәғқңөұүһі]*|revenue)\s*[:=—-]?\s*(\d[\d\s]{4,})\s*(?:₸|тг|kzt)?/i);
  const gpM = s.match(/(?:валов[а-яё]+\s+прибыл[а-яё]*|жалпы\s+пайда|gross\s+profit)\s*[:=—-]?\s*(\d[\d\s]{4,})\s*(?:₸|тг|kzt)?/i);
  const varM = s.match(/(?:переменн[а-яё]+\s+расход[а-яё]*|айнымалы\s+шығын[а-яёәғқңөұүһі]*|variable\s+cost[a-z]*)\s*[:=—-]?\s*(\d[\d\s]{4,})\s*(?:₸|тг|kzt)?/i);
  const cogsShareM = s.match(/(\d+(?:[.,]\d+)?)\s*%\s*[—–-]?\s*(?:закуп|сатып\s+алу|cogs)/i);
  const feeShareM = s.match(/(\d+(?:[.,]\d+)?)\s*%\s*[—–-]?\s*(?:комисси|fee)/i);
  const opexM = s.match(/(?:opex|тұрақты\s+шығын[а-яёәғқңөұүһі]*)\s*[:=—-]?\s*(\d[\d\s]{3,})\s*(?:₸|тг|kzt)?/i);
  const taxM = s.match(/(?:налог[а-яё]*|салық[а-яёәғқңөұүһі]*|tax)\s*[:=—-]?\s*(\d+(?:[.,]\d+)?)\s*%/i);
  const priceDeltaM = cur.match(/(?:поднимем\s+цены|цены\s+на|бағаны|raise\s+prices)[^0-9+-]{0,20}\+?(\d+(?:[.,]\d+)?)\s*%/i);
  const volDeltaM = cur.match(/(?:потеряем|объ[её]м[а-яё]*|көлем[а-яёәғқңөұүһі]*|lose)[^0-9-]{0,20}-?(\d+(?:[.,]\d+)?)\s*%/i);

  if (!revM || !gpM) return null;
  if (!priceDeltaM && !volDeltaM) {
    // Turn 1 only: current net profit
    const rev = parseNum(revM[1]);
    const gp = parseNum(gpM[1]);
    const opex = opexM ? parseNum(opexM[1]) : 0;
    const taxPct = resolveKzTaxRule({ promptText: s, explicitRatePct: taxM ? parseNum(taxM[1]) : null }).appliedRatePct;
    const tax = Math.round(rev * (taxPct / 100));
    const pnl = Math.round(gp - opex - tax);
    return {
      kind: "current_profit_baseline",
      rev,
      gp,
      opex_kzt: opex,
      tax_kzt: tax,
      pnl_net_profit: pnl,
      pnl_margin_pct: rev > 0 ? Math.round((pnl / rev) * 1000) / 10 : 0
    };
  }
  return calcWhatIfScenario({
    kind: "price_volume",
    rev: parseNum(revM[1]),
    gp: parseNum(gpM[1]),
    varTotal: varM ? parseNum(varM[1]) : (parseNum(revM[1]) - parseNum(gpM[1])),
    cogsSharePct: cogsShareM ? parseNum(cogsShareM[1]) : 85,
    feeSharePct: feeShareM ? parseNum(feeShareM[1]) : 15,
    opex: opexM ? parseNum(opexM[1]) : 0,
    taxPct: resolveKzTaxRule({ promptText: s, explicitRatePct: taxM ? parseNum(taxM[1]) : null }).appliedRatePct,
    priceDeltaPct: priceDeltaM ? parseNum(priceDeltaM[1]) : 0,
    volDeltaPct: volDeltaM ? -Math.abs(parseNum(volDeltaM[1])) : 0
  });
}

function parseSchemaMappingFromText(text) {
  const lines = String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  // Find first CSV header line (at least 4 comma-separated tokens, no colon prefix)
  const headerIdx = lines.findIndex((l) => l.split(",").length >= 5 && !/:\s*$/.test(l));
  if (headerIdx === -1) return null;
  const headers = lines[headerIdx].split(",").map((h) => h.trim());
  const sampleRows = lines.slice(headerIdx + 1, headerIdx + 6)
    .filter((l) => l.includes(","))
    .map((l) => l.split(",").map((c) => c.trim()));
  return mapPosSchema(headers, sampleRows);
}

/**
 * Run deterministic code calculators for the classified task BEFORE calling any LLM.
 */
export function computeDeterministicTaskMetrics({ taskInfo, message = "", history = [], verifiedMetrics = null } = {}) {
  const taskType = taskInfo?.task_type || "pnl_diagnosis";

  if (taskType === "missing_data_refusal") {
    const base = verifiedMetrics || taskInfo?.inlineVm || {};
    return {
      ...base,
      data_quality_alert: base.data_quality_alert || taskInfo?.sub_type || "missing_data",
      pnl_net_profit: null,
      pnl_margin_pct: null,
      cash_flow: null
    };
  }

  if (taskType === "schema_mapping") {
    const mapped = parseSchemaMappingFromText(message);
    return mapped ? { task_type: "schema_mapping", deterministic_mapping: mapped } : null;
  }

  if (taskType === "unit_economics_pricing") {
    const calc = parseUnitEconomicsFromText(message);
    return calc ? { task_type: "unit_economics_pricing", ...calc } : null;
  }

  if (taskType === "cashflow_forecast_910") {
    const calc = parseForm910FromText(message);
    return calc ? { task_type: "cashflow_forecast_910", ...calc } : null;
  }

  if (taskType === "scenario_what_if") {
    const histText = Array.isArray(history)
      ? history.slice(-6).map((h) => String(h?.content || "")).join("\n")
      : "";
    const calc = parseWhatIfFromText(`${histText}\n${message}`, message, taskInfo?.sub_type);
    return calc ? { task_type: "scenario_what_if", ...calc } : null;
  }

  // pnl_diagnosis: if caller passed verifiedMetrics from /api/upload use it; else compute from inline VERIFIED_METRICS_JSON + prompt params
  if (verifiedMetrics) return verifiedMetrics;
  if (taskInfo?.inlineVm) {
    return computePnlFromInlineVerified(taskInfo.inlineVm, message);
  }
  return null;
}

// ==================== MULTITASK FEW-SHOT RAG RETRIEVER ====================

export function retrieveMultitaskFewShots({ taskInfo, verifiedMetrics = null, promptText = "", k = 1, compact = false } = {}) {
  const index = loadMultitaskIndex();
  if (!index.length) {
    return legacyRetrieveFewShots({
      verifiedMetrics,
      promptText,
      lang: taskInfo?.replyLang || "RU",
      k
    });
  }

  const targetTask = taskInfo?.task_type || "pnl_diagnosis";
  const targetLang = taskInfo?.lang || "ru";
  const targetSub = taskInfo?.sub_type || "";
  const targetVert = taskInfo?.vertical || "";

  const scored = index
    .filter((ex) => ex.task_type === targetTask)
    .map((ex) => {
      let score = 10;
      if (ex.lang === targetLang) score += 5;
      else if (targetLang === "mixed" && (ex.lang === "ru" || ex.lang === "kz")) score += 2.5;
      else if (ex.lang === "ru") score += 1;

      if (targetSub && ex.sub_type && ex.sub_type.toLowerCase() === targetSub.toLowerCase()) score += 4.5;
      if (targetVert && ex.vertical === targetVert) score += 2;
      return { ex, score };
    });

  scored.sort((a, b) => b.score - a.score || a.ex.id.localeCompare(b.ex.id));

  const picked = scored.slice(0, Math.max(1, k)).map((s) => s.ex);
  return picked.map((ex) => {
    const turnsText = (ex.turns || [])
      .map((t) => `${t.role === "user" ? "User" : "Ideal Reply"}:\n${compact ? t.content.slice(0, 620) : t.content.slice(0, 950)}`)
      .join("\n");
    return {
      id: ex.id,
      task_type: ex.task_type,
      lang: ex.lang,
      vertical: ex.vertical,
      sub_type: ex.sub_type,
      formatted: turnsText
    };
  });
}

export function formatMultitaskFewShotsBlock(shots) {
  if (!Array.isArray(shots) || !shots.length) return "";
  const lines = [
    `TASK-SPECIFIC GOLD FEW-SHOT EXAMPLES (follow this exact format, logic & strict honesty — NEVER copy example numbers, use ONLY the current user's data and VERIFIED_METRICS_JSON):`
  ];
  shots.forEach((s, idx) => {
    lines.push(`--- Gold Example ${idx + 1} (${s.task_type} / ${s.lang}) ---`, s.formatted || `Input:\n${s.user}\nIdeal Reply:\n${s.assistant}`);
  });
  return lines.join("\n\n");
}

/**
 * Task-specific prompt rules injected into both Standart (Gemini) and Pro (Qwen).
 */
export function getTaskRulesBlock(taskType, isPro = false) {
  if (taskType === "missing_data_refusal") {
    return [
      `TASK MODE: MISSING DATA REFUSAL (STRICT ANTI-HALLUCINATION GATE — MANDATORY):`,
      `- Critical accounting data is missing (see data_quality_alert / missing_required_inputs).`,
      `- YOU MUST REFUSE to calculate or guess Net Profit, margin %, or COGS! Explicitly state that Merux does not invent numbers.`,
      `- State ONLY the exact verified known figure (e.g. revenue from VERIFIED_METRICS_JSON).`,
      `- Clearly list the exact missing data points the owner must provide so you can compute an accurate P&L.`
    ].join("\n");
  }

  if (taskType === "schema_mapping") {
    return [
      `TASK MODE: POS / ACCOUNTING SCHEMA MAPPING:`,
      `- Put ONLY a valid JSON string inside the "reply" field matching: {"detected_source":"...","column_mapping":{...},"ignored_columns":[...],"sku_alias_warning":...,"missing_required_inputs":[...]}.`,
      `- Use the exact pre-verified mapping from VERIFIED_METRICS_JSON.deterministic_mapping verbatim with zero hallucinated columns.`
    ].join("\n");
  }

  if (taskType === "unit_economics_pricing") {
    return [
      `TASK MODE: UNIT ECONOMICS & PRICING:`,
      `- Quote the exact code-verified break_even_price, target_price, total_var_pct, fixed_per_order_kzt, and cogs_unit_kzt from VERIFIED_METRICS_JSON verbatim.`,
      `- Explain the formula clearly and give a sharp floor-price rule so the business never sells at a loss during marketplace promos.`
    ].join("\n");
  }

  if (taskType === "cashflow_forecast_910") {
    return [
      `TASK MODE: FORM 910.00 TAX RESERVE & SAFE DIVIDENDS FORECAST:`,
      `- Quote exact tax_910_reserve_kzt, jan_forecast_rev_kzt, jan_net_result_kzt, safety_buffer_kzt, raw_free_cash_kzt, and safe_dividends_kzt from VERIFIED_METRICS_JSON verbatim.`,
      `- If raw_free_cash_kzt <= 0, state safe dividends = 0 ₸ and strongly warn NOT to withdraw cash right now; recommend isolating the 910.00 tax reserve on a separate sub-account.`
    ].join("\n");
  }

  if (taskType === "scenario_what_if") {
    return [
      `TASK MODE: WHAT-IF SCENARIO & LOAN P&L/CF MODELING:`,
      `- Quote exact pre-verified scenario numbers from VERIFIED_METRICS_JSON verbatim.`,
      `- LOAN RULE (CRITICAL): For business loans/annuities, the full monthly annuity payment hits CASH FLOW, while ONLY the interest portion (month1_interest_pnl_kzt) enters P&L! Loan principal (month1_principal_cf_only_kzt) is NEVER a P&L expense (LOAN_PRINCIPAL_NOT_PNL).`,
      `- For price/volume or extra-OpEx scenarios, state a clear executive verdict (ВЫГОДНО / НЕВЫГОДНО or KZ/EN equivalent) and exact profit delta or required incremental revenue.`
    ].join("\n");
  }

  // pnl_diagnosis
  return isPro
    ? `TASK MODE: PRO P&L & CASH FLOW DIAGNOSIS — Quote exact pnl_net_profit, pnl_margin_pct, and cash_flow from VERIFIED_METRICS_JSON verbatim, show the full Cash Flow Bridge (stock_prepay, capex, receivables, owner_draw, loan_principal), and name every anomaly.`
    : `TASK MODE: P&L & CASH FLOW DIAGNOSIS — Quote exact pnl_net_profit, pnl_margin_pct, and cash_flow from VERIFIED_METRICS_JSON verbatim and name every anomaly.`;
}

// ==================== LAYER 1 BUSINESS-ONLY SCOPE GUARDRAIL ====================

const GREETING_OR_INTRO_RX =
  /^(?:привет|здравствуй(?:те)?|добр(?:ый|ое|ого)\s+(?:день|утро|вечер|времени)|сәлем(?:етсіз\s+бе)?|салем|ассалаумағалейкум|hi|hello|hey|ping|тест|test|спасибо|рахмет|thanks?|кто\s+ты|что\s+ты\s+умеешь|представься|о\s+себе|сен\s+кімсің|не\s+істей\s+аласың|өзің\s+туралы|who\s+are\s+you|what\s+can\s+you\s+do|introduce\s+yourself)\b|(?:\bmerux\b|\bмерукс\b)/i;

const BUSINESS_SIGNAL_RX =
  /(?:прибыл|выручк|оборот|расход|доход|затрат|марж|наценк|рентабельност|себестоимост|cogs|p&l|pnl|ebitda|roi|cac|ltv|roas|cash\s*flow|кэш\s*флоу|касс|денег|деньг|баланс|бухгалтер|уч[её]т|проводк|аудит|налог|910|ндс|снр|ип\b|тоо\b|маслихат|патент|дивиденд|кредит|займ|аннуитет|ставк|дебитор|кредитор|отсрочк|аванс|предоплат|актив|капитал|лизинг|инвестиц|точк[ауы]\s+безубыточност|runway|breakeven|break-even|юнит|kpi|тариф|продаж|сделк|чек\b|заказ|возврат|доставк|логистик|карго|комисси|kaspi|каспи|wolt|волт|glovo|яндекс\s*еда|1с\b|1c\b|umag|юмаг|paloma|палома|iiko|r-keeper|pos\b|эквайринг|склад|остатк|товар|sku|артикул|поставщик|закуп|цен[аыуе]|ценообразован|скидк|акци|клиент|покупател|аренд|фот\b|зарплат|сотрудник|персонал|маркетинг|реклам|таргет|воронк|конверси|средний\s+чек|бизнес|предпринимател|компан|магазин|кафе|ресторан|кофейн|салон|клиник|аптек|стартап|торговл|опт|розниц|импорт|экспорт|курс|доллар|юан|тенге|kzt|usd|cny|₸|\$|csv|xlsx|excel|xls|pdf|таблиц|выгрузк|отч[её]т|финанс|пайда|түсім|шығын|салық|табыс|қаржы|тауар|баға|сатылым|клиенттер|қор|бизнес|есеп|кәсіп|несие|дивиденд|қарыз|айналым|қойма|жеткізуші|profit|revenue|turnover|expense|cost|margin|markup|pricing|discount|accounting|bookkeeping|finance|financial|tax|vat|invoice|receivable|payable|inventory|stock|supplier|wholesale|retail|business|company|startup|commerce|sales|order|refund|return|fee|commission|payroll|rent|loan|equity|budget|forecast|report|spreadsheet|currency|cafe|shop|store|clinic|salon|restaurant)/i;

const OFF_TOPIC_PATTERNS = [
  { tag: "cooking", rx: /(?:рецепт\s+(?:борщ|плов|торт|суп|пицц|блин|салат|пирог|котлет|шашлык|бешбармак|мант|лагман|паст|десерт|кекс|хлеб|суши|ролл|омлет)|как\s+приготовить\s+(?!отч[её]т|презентац|коммерческ|договор|прайс|расч[её]т|финанс)|дай\s+рецепт|қалай\s+пісір|рецептін\s+бер|how\s+to\s+cook|recipe\s+for)/i },
  { tag: "weather", rx: /(?:погода\s+в\b|прогноз\s+погоды|какая\s+(?:сейчас\s+)?погода|ауа\s+райы|weather\s+(?:in|forecast)|what(?:'s| is)\s+the\s+weather)/i },
  { tag: "entertainment", rx: /(?:посоветуй\s+(?:[а-яё]+\s+)?(?:фильм|сериал|аниме|игру|книгу\s+по\s+фантаст|музык|трек|дораму)|лучши[ей]\s+(?:фильм|сериал|аниме|игр)|кто\s+выиграл\s+(?:матч|чемпионат|лигу|кубок|турнир|бой)|сч[её]т\s+матча|recommend\s+(?:a\s+)?(?:[a-z]+\s+)?(?:movie|film|series|anime|game|song|music)|who\s+won\s+the\s+(?:match|game|cup|championship|league|fight)|(?:dota|cs2|cs:go|minecraft|valorant|pubg|gta|fifa)\b|фильм\s+ұсын|аниме\s+ұсын)/i },
  { tag: "creative_fun", rx: /(?:расскажи\s+(?:анекдот|шутку|сказку|историю)|напиши\s+(?:стих|стихотворение|песню|рэп|сказку|рассказ|поэму|поздравление|тост|валентинку|фанфик)|гороскоп|астролог|на\s+таро|знак\s+зодиака|tell\s+(?:me\s+)?a\s+joke|write\s+(?:a\s+)?(?:poem|story|song|rap|fairy\s*tale|toast)|horoscope|zodiac|әзіл\s+айт|өлең\s+жаз|жұлдыз\s+жорамал)/i },
  { tag: "health_dating", rx: /(?:как\s+похудеть|помоги\s+с\s+диетой|составь\s+диету|болит\s+(?:голова|живот|зуб|спина|горло|сердце)|симптомы\s+(?:простуд|грипп|болезн)|какие\s+таблетки|как\s+познакомиться\s+с\s+(?:девушк|парн)|признание\s+в\s+любви|how\s+to\s+lose\s+weight|medical\s+advice|symptoms\s+of|dating\s+advice|қалай\s+арықтау|басым\s+ауырып)/i },
  { tag: "trivia_homework", rx: /(?:столица\s+(?:франци|итали|япони|испани|германи|бразили|канады|австрали|инди|египт|турци|китая|кореи|англии|сша|россии|казахстана|узбекистана)|кто\s+изобр[её]л|когда\s+родился|сколько\s+планет|расстояние\s+до\s+(?:лун|солнц|марс)|таблица\s+менделеева|реши\s+(?:уравнение|интеграл|задачу\s+по\s+(?:физик|хими|геометри|алгебр|биолог))|capital\s+of\s+(?:france|italy|japan|spain|germany|brazil|canada|australia|india|egypt|turkey|china|korea|england|russia|kazakhstan)|who\s+won\s+(?:world\s+war|ww2|ww1)|solve\s+(?:this\s+)?(?:integral|differential\s+equation|physics\s+problem|chemistry\s+problem)|(?:астанасы\s+қай\s+қала|менделеев\s+кестесі))/i },
  { tag: "non_business_code", rx: /(?:напиши\s+(?:игру|змейку|тетрис|сортировку\s+пузырьком|скрипт\s+на\s+python|код\s+на\s+(?:python|javascript|c\+\+|java|rust|go|swift|php)|телеграм[\s-]?бота)|write\s+(?:a\s+)?(?:python|javascript|c\+\+|java|rust|go|swift)\s+(?:script|program|code|game|bot)|bubble\s+sort|binary\s+search\s+tree|leetcode)/i }
];

export function detectOffTopicQuery({ message = "", verifiedMetrics = null } = {}) {
  if (verifiedMetrics) return { isOffTopic: false, tag: null };
  const text = String(message || "").trim();
  if (text.length < 4) return { isOffTopic: false, tag: null };
  if (GREETING_OR_INTRO_RX.test(text)) return { isOffTopic: false, tag: null };
  if (BUSINESS_SIGNAL_RX.test(text)) return { isOffTopic: false, tag: null };

  for (const pat of OFF_TOPIC_PATTERNS) {
    if (pat.rx.test(text)) {
      return { isOffTopic: true, tag: pat.tag };
    }
  }
  return { isOffTopic: false, tag: null };
}

export function buildOffTopicRefusal(lang = "RU") {
  const l = String(lang || "RU").toUpperCase();
  if (l === "KZ") {
    return "Мен тек бизнес, қаржы, есеп жүргізу, салық (910.00) және сатылым талдауы бойынша сұрақтарға жауап беремін. Кесте/чек жүктеңіз немесе бизнесіңіздің таза пайдасы, Cash Flow, маржасы не бағасы туралы сұраңыз.";
  }
  if (l === "EN") {
    return "I only handle questions about business, financial analytics, accounting, taxes (Form 910.00), and sales operations. Upload a spreadsheet or receipt, or ask about net profit, Cash Flow, margins, pricing, or marketplace fees.";
  }
  return "Я отвечаю только на вопросы по бизнесу, финансовой аналитике, учёту, налогам (форма 910.00) и продажам. Загрузите таблицу/чек или спросите про чистую прибыль, Cash Flow, маржу, цены или комиссии.";
}
