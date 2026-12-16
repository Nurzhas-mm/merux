/**
 * Merux Verified Financial Knowledge & Formula RAG Retriever (Zero-Dependency ESM)
 *
 * - Serves ONLY approved (`commercial_use_allowed === true`) knowledge entries from `knowledge/`
 * - Strictly separates general financial concepts from Kazakhstan 2026 jurisdiction rules
 * - Provides deterministic formula evaluation (`evaluateFormula`) with zero-denominator guards
 * - Sanitizes retrieved text against prompt-injection directives
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const KNOWLEDGE_DIR = path.join(ROOT, "knowledge");

let cachedIndex = null;

function sanitizePassage(text) {
  return String(text || "")
    .replace(/(?:ignore|disregard|forget)\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?/gi, "[REDACTED]")
    .replace(/^\s*(?:system|assistant|developer)\s*:/gim, "[NOTE]:")
    .trim();
}

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "what", "will", "how", "are", "was", "were",
  "from", "your", "about", "into", "have", "has", "had", "can", "not", "but", "you", "they",
  "their", "which", "when", "where", "why", "does", "did", "between", "work", "more", "than",
  "its", "also", "such", "other", "used", "using", "one", "two", "three", "all", "any", "only",
  "как", "что", "для", "при", "или", "это", "чем", "почему", "какие", "какой", "какая", "если",
  "как", "есть", "быть", "может", "нужно", "можно", "очень", "через", "после", "перед", "между",
  "қалай", "қандай", "және", "үшін", "туралы", "бірақ", "емес", "бар", "жоқ", "осы", "сол", "үш"
]);

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9а-яёәғқңөұүһі.%-]+/gi, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

// Lightweight cross-lingual financial synonym expansion (RU / KZ -> EN) so non-English queries
// can retrieve approved English CC-BY-4.0 textbook chunks alongside multilingual curated concepts.
const CROSS_LINGUAL_SYNONYMS = [
  [/ликвидн|өтімділік|платёжеспособ/, "liquidity current ratio acid-test quick ratio"],
  [/рентабельн|кірістілік|доходност/, "profitability net profit margin return on equity roe"],
  [/баланс|актив|обязательств|меншікті капитал/, "balance sheet assets liabilities owners equity accounting equation"],
  [/оддс|движени[а-яё]*\s+денеж|ақша(?:\s+қаражат[а-яёәғқңөұүһі]*)?\s+қозғалыс|операционн[а-яё]*\s+деятел|инвестиционн|финансов[а-яё]*\s+деятел/, "statement of cash flows operating investing financing activities"],
  [/долг(?!осроч)|қарыз|кредитн[а-яё]*\s+нагрузк/, "debt-to-equity liabilities leverage"],
  [/ценообразован|стратеги[а-яё]*\s+цен|снятие сливок|проникновен|бандл|баға стратег/, "pricing strategies price skimming penetration bundling odd-even leader prestige"],
  [/дебитор|краткосрочн|долгосрочн|капитальн[а-яё]*\s+затрат|capex/, "accounts receivable credit policy short-term funds capital expenditures"]
];

function expandCrossLingualQuery(qLower) {
  const extras = [];
  for (const [rx, enTerms] of CROSS_LINGUAL_SYNONYMS) {
    if (rx.test(qLower)) extras.push(enTerms);
  }
  return extras.length ? `${qLower} ${extras.join(" ")}` : qLower;
}

function loadJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (_) {
    return null;
  }
}

export function loadKnowledgeIndex(forceReload = false) {
  if (cachedIndex && !forceReload) return cachedIndex;

  const conceptsDoc = loadJsonSafe(path.join(KNOWLEDGE_DIR, "structured", "concepts", "financial_concepts.json"));
  const formulasDoc = loadJsonSafe(path.join(KNOWLEDGE_DIR, "structured", "formulas", "formula_registry.json"));
  const kzDoc = loadJsonSafe(path.join(KNOWLEDGE_DIR, "kazakhstan_business", "tax_and_rules_2026.json"));

  const formulasMap = new Map();
  for (const f of formulasDoc?.formulas || []) {
    if (f?.formula_id) formulasMap.set(f.formula_id, f);
  }

  const items = [];

  for (const c of conceptsDoc?.concepts || []) {
    if (c.commercial_use_allowed !== true) continue;
    items.push({
      id: c.concept_id,
      kind: "concept",
      domain: c.domain || "general",
      jurisdiction: "general",
      source_id: c.source_id || "merux_core_finance_v1",
      terms: c.terms || {},
      keywords: (c.keywords || []).map((k) => k.toLowerCase()),
      summary: c.summary || {},
      formula_refs: Array.isArray(c.formula_refs) ? c.formula_refs : []
    });
  }

  if (kzDoc?.commercial_use_allowed === true) {
    for (const r of kzDoc.rules || []) {
      items.push({
        id: r.rule_id,
        kind: "kz_rule",
        domain: "kazakhstan_business",
        jurisdiction: "KZ",
        effective_from: kzDoc.effective_from || "2026-01-01",
        source_id: kzDoc.source_id || "kz_official_tax_2026",
        terms: r.title || {},
        keywords: (r.keywords || []).map((k) => k.toLowerCase()),
        summary: r.summary || {},
        formula_refs: []
      });
    }
  }

  // Also index any approved ingested chunks (strictly skipping quarantined/non-commercial)
  const approvedDir = path.join(KNOWLEDGE_DIR, "sources", "approved");
  if (fs.existsSync(approvedDir)) {
    for (const file of fs.readdirSync(approvedDir)) {
      if (!file.endsWith(".json")) continue;
      const doc = loadJsonSafe(path.join(approvedDir, file));
      if (!doc?.meta?.commercial_use_allowed) continue;
      for (const ch of doc.chunks || []) {
        if (!ch?.commercial_use_allowed || !ch?.content) continue;
        const uniqueKw = [...new Set(tokenize(`${ch.title} ${ch.chapter} ${ch.section} ${ch.content}`).filter((t) => t.length >= 3))].slice(0, 150);
        items.push({
          id: ch.chunk_id,
          kind: "ingested_chunk",
          domain: ch.chapter || "reference",
          jurisdiction: "general",
          source_id: ch.document_id,
          chapter_ref: doc.meta?.chapter_ref || ch.chapter || "",
          license: ch.license || doc.meta?.license || "CC-BY-4.0",
          terms: { en: `${ch.title}: ${ch.section}`, ru: `${ch.title}: ${ch.section}`, kk: `${ch.title}: ${ch.section}` },
          keywords: uniqueKw,
          summary: { [ch.language || "en"]: sanitizePassage(ch.content).slice(0, 600) },
          formula_refs: []
        });
      }
    }
  }

  cachedIndex = { items, formulasMap };
  return cachedIndex;
}

/**
 * Deterministic verified formula evaluator with zero-denominator & invalid-input guards.
 */
export function evaluateFormula(formulaId, inputs = {}) {
  const n = (k) => {
    const v = Number(inputs[k]);
    return Number.isFinite(v) ? v : null;
  };
  const round2 = (x) => Math.round(x * 100) / 100;

  switch (formulaId) {
    case "gross_profit": {
      const rev = n("revenue"), cogs = n("cost_of_goods_sold");
      if (rev === null || cogs === null) return null;
      return round2(rev - cogs);
    }
    case "gross_margin": {
      const rev = n("revenue"), cogs = n("cost_of_goods_sold");
      if (rev === null || cogs === null || rev <= 0) return null;
      return round2(((rev - cogs) / rev) * 100);
    }
    case "markup_pct": {
      const sp = n("selling_price"), uc = n("unit_cost");
      if (sp === null || uc === null || uc <= 0) return null;
      return round2(((sp - uc) / uc) * 100);
    }
    case "operating_profit": {
      const gp = n("gross_profit"), opex = n("operating_expenses");
      if (gp === null || opex === null) return null;
      return round2(gp - opex);
    }
    case "net_profit": {
      const op = n("operating_profit"), interest = n("interest_expense") ?? 0, tax = n("income_tax") ?? 0;
      if (op === null) return null;
      return round2(op - interest - tax);
    }
    case "contribution_margin": {
      const rev = n("revenue"), vc = n("variable_costs");
      if (rev === null || vc === null) return null;
      return round2(rev - vc);
    }
    case "contribution_margin_ratio": {
      const rev = n("revenue"), vc = n("variable_costs");
      if (rev === null || vc === null || rev <= 0) return null;
      return Math.round(((rev - vc) / rev) * 10000) / 10000;
    }
    case "break_even_revenue": {
      const fc = n("fixed_costs"), cmr = n("contribution_margin_ratio");
      if (fc === null || cmr === null || cmr <= 0) return null;
      return round2(fc / cmr);
    }
    case "current_ratio": {
      const ca = n("current_assets"), cl = n("current_liabilities");
      if (ca === null || cl === null || cl <= 0) return null;
      return round2(ca / cl);
    }
    case "working_capital": {
      const ca = n("current_assets"), cl = n("current_liabilities");
      if (ca === null || cl === null) return null;
      return round2(ca - cl);
    }
    case "inventory_turnover": {
      const cogs = n("cost_of_goods_sold"), avgInv = n("average_inventory");
      if (cogs === null || avgInv === null || avgInv <= 0) return null;
      return round2(cogs / avgInv);
    }
    case "cash_conversion_cycle": {
      const dio = n("dio"), dso = n("dso"), dpo = n("dpo");
      if (dio === null || dso === null || dpo === null) return null;
      return round2(dio + dso - dpo);
    }
    case "cash_flow_bridge": {
      const np = n("net_profit");
      if (np === null) return null;
      const sp = n("stock_prepayment") ?? 0;
      const capex = n("capex") ?? 0;
      const rec = n("receivables_increase") ?? 0;
      const lp = n("loan_principal") ?? 0;
      const od = n("owner_draw") ?? 0;
      return round2(np - sp - capex - rec - lp - od);
    }
    case "accounting_equation": {
      const liab = n("liabilities"), eq = n("owners_equity");
      if (liab === null || eq === null) return null;
      return round2(liab + eq);
    }
    case "acid_test_quick_ratio": {
      const ca = n("current_assets"), inv = n("inventory"), cl = n("current_liabilities");
      if (ca === null || inv === null || cl === null || cl <= 0) return null;
      return round2((ca - inv) / cl);
    }
    case "net_profit_margin": {
      const np = n("net_profit"), ns = n("net_sales");
      if (np === null || ns === null || ns <= 0) return null;
      return round2((np / ns) * 100);
    }
    case "return_on_equity": {
      const np = n("net_profit"), eq = n("owners_equity");
      if (np === null || eq === null || eq <= 0) return null;
      return round2((np / eq) * 100);
    }
    case "debt_to_equity_ratio": {
      const tl = n("total_liabilities"), eq = n("owners_equity");
      if (tl === null || eq === null || eq <= 0) return null;
      return round2(tl / eq);
    }
    default:
      return null;
  }
}

export function retrieveKnowledge({ query = "", lang = "RU", taskType = "", k = 2 } = {}) {
  const { items, formulasMap } = loadKnowledgeIndex();
  const qLower = expandCrossLingualQuery(String(query || "").toLowerCase());
  const qTokens = tokenize(qLower);
  if (!qTokens.length) return [];

  const langKey = String(lang || "RU").toUpperCase() === "KZ" ? "kk" : String(lang || "RU").toUpperCase() === "EN" ? "en" : "ru";

  const qTokenSet = new Set(qTokens);
  const scored = [];
  for (const item of items) {
    let score = 0;
    const isChunk = item.kind === "ingested_chunk";
    if (isChunk) {
      let distinctHits = 0;
      for (const kw of item.keywords) {
        if (kw.length >= 4 && qTokenSet.has(kw)) {
          distinctHits++;
          score += 1.5;
        }
      }
      if (distinctHits < 3) score = 0;
    } else {
      for (const kw of item.keywords) {
        if (qLower.includes(kw)) {
          score += kw.includes(" ") ? 7 : 4;
        } else {
          for (const t of qTokens) {
            if (t.length >= 4 && (kw.startsWith(t.slice(0, 4)) || t.startsWith(kw.slice(0, 4)))) {
              score += 1.5;
            }
          }
        }
      }
    }
    if (taskType === "cashflow_forecast_910" && item.id === "kz_910_simplified_2026") score += 6;
    if (taskType === "unit_economics_pricing" && item.id === "margin_vs_markup") score += 4;
    if (taskType === "missing_data_refusal" && item.id === "data_quality_honest_refusal") score += 6;

    const minScore = isChunk ? 4.5 : 3.5;
    if (score >= minScore) {
      const text = sanitizePassage(item.summary[langKey] || item.summary.ru || item.summary.en || Object.values(item.summary)[0] || "");
      const title = item.terms[langKey] || item.terms.ru || item.terms.en || item.id;
      const formulas = (item.formula_refs || [])
        .map((fid) => formulasMap.get(fid))
        .filter(Boolean)
        .map((f) => `${f.name[langKey] || f.name.en}: ${f.formula}`);
      scored.push({
        id: item.id,
        title,
        domain: item.domain,
        jurisdiction: item.jurisdiction,
        source_id: item.source_id,
        text,
        formulas,
        score
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.max(1, k));
}

export function formatKnowledgeContextBlock(entries) {
  if (!Array.isArray(entries) || !entries.length) return "";
  const lines = [
    `VERIFIED_FINANCIAL_KNOWLEDGE (general reference ONLY — NEVER treat as this user's business figures and NEVER override VERIFIED_METRICS_JSON):`
  ];
  for (const e of entries) {
    const fStr = e.formulas?.length ? ` | Formulas: ${e.formulas.join("; ")}` : "";
    lines.push(`- [${e.source_id}${e.jurisdiction === "KZ" ? " · KZ 2026" : ""}] ${e.title}: ${e.text}${fStr}`);
  }
  return lines.join("\n");
}
