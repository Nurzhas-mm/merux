#!/usr/bin/env node
/**
 * Merux Phase 5 — One-Book Ingestion & Multilingual RAG Benchmark
 * Source: OpenStax Introduction to Business 2e (CC-BY-4.0, Rice University)
 *
 * Tests:
 *  - 30 in-book questions across RU, KZ, and EN (relevance, source provenance, cross-lingual recall)
 *  - 6 out-of-book negative control questions (must return 0 hits — no hallucinated source references)
 *  - 10 deterministic formula checks for the 5 newly added formulas (incl. zero-denominator guards)
 */

import { loadKnowledgeIndex, evaluateFormula, retrieveKnowledge } from "../lib/knowledgeRetriever.mjs";

const idx = loadKnowledgeIndex(true);

let pass = 0;
let fail = 0;
const failures = [];

function check(name, cond, detail = "") {
  if (cond) {
    pass++;
  } else {
    fail++;
    failures.push(`${name}${detail ? ": " + detail : ""}`);
  }
}

// 1. Verify OpenStax approved chunks are indexed (65 chunks from 8 CNXML modules)
const bookChunks = idx.items.filter((i) => i.kind === "ingested_chunk");
check("openstax_chunks_loaded", bookChunks.length === 65, `got=${bookChunks.length}`);

// 2. Deterministic checks for the 5 newly registered OpenStax formulas (10 checks)
check("new_formula_accounting_eq", evaluateFormula("accounting_equation", { liabilities: 60150, owners_equity: 250000 }) === 310150);
check("new_formula_acid_test_valid", evaluateFormula("acid_test_quick_ratio", { current_assets: 83200, inventory: 25000, current_liabilities: 60150 }) === 0.97);
check("new_formula_acid_test_zero_den", evaluateFormula("acid_test_quick_ratio", { current_assets: 83200, inventory: 25000, current_liabilities: 0 }) === null);
check("new_formula_npm_valid", evaluateFormula("net_profit_margin", { net_profit: 150000, net_sales: 1000000 }) === 15);
check("new_formula_npm_zero_den", evaluateFormula("net_profit_margin", { net_profit: 150000, net_sales: 0 }) === null);
check("new_formula_roe_valid", evaluateFormula("return_on_equity", { net_profit: 250000, owners_equity: 1000000 }) === 25);
check("new_formula_roe_zero_den", evaluateFormula("return_on_equity", { net_profit: 250000, owners_equity: 0 }) === null);
check("new_formula_dte_valid", evaluateFormula("debt_to_equity_ratio", { total_liabilities: 400000, owners_equity: 800000 }) === 0.5);
check("new_formula_dte_zero_den", evaluateFormula("debt_to_equity_ratio", { total_liabilities: 400000, owners_equity: 0 }) === null);
check("new_formula_current_ratio_openstax", evaluateFormula("current_ratio", { current_assets: 83200, current_liabilities: 60150 }) === 1.38);

// 3. 30 In-Book Multilingual Questions (RU / KZ / EN)
const inBookQuestions = [
  // Balance Sheet & Accounting Equation (5)
  ["What is the basic accounting equation on the balance sheet?", "EN", ["balance_sheet_and_accounting_equation", "doc_96cfe189a6", "doc_ff0c815f3d"]],
  ["Что такое бухгалтерское уравнение и из чего состоит баланс?", "RU", ["balance_sheet_and_accounting_equation", "doc_96cfe189a6", "doc_ff0c815f3d"]],
  ["Бухгалтерлік баланс және активтер мен міндеттемелер теңдеуі қандай?", "KZ", ["balance_sheet_and_accounting_equation", "doc_96cfe189a6", "doc_ff0c815f3d"]],
  ["Difference between current assets and fixed assets on a balance sheet", "EN", ["balance_sheet_and_accounting_equation", "doc_ff0c815f3d"]],
  ["Как различаются оборотные и внеоборотные активы в балансе?", "RU", ["balance_sheet_and_accounting_equation", "doc_ff0c815f3d"]],

  // Statement of Cash Flows 3 Activities (5)
  ["What are the three sections of the statement of cash flows?", "EN", ["three_cash_flow_activities", "doc_0faa642b7f"]],
  ["Какие три вида деятельности выделяются в отчёте о движении денежных средств (ОДДС)?", "RU", ["three_cash_flow_activities", "doc_0faa642b7f"]],
  ["Ақша қаражаты қозғалысы туралы есептің үш бөлімі қандай?", "KZ", ["three_cash_flow_activities", "doc_0faa642b7f"]],
  ["Explain operating activities vs investing and financing activities in cash flow statement", "EN", ["three_cash_flow_activities", "doc_0faa642b7f"]],
  ["Куда в ОДДС относится покупка оборудования — в операционную или инвестиционную деятельность?", "RU", ["three_cash_flow_activities", "doc_0faa642b7f"]],

  // Liquidity & Debt Ratios (5)
  ["How do you calculate the acid-test quick ratio and why does it exclude inventory?", "EN", ["liquidity_and_solvency_ratios", "doc_5644f6cb38"]],
  ["Как рассчитать коэффициент быстрой ликвидности (acid-test) и current ratio?", "RU", ["liquidity_and_solvency_ratios", "doc_5644f6cb38"]],
  ["Жедел өтімділік коэффициенті (acid-test) мен ағымдағы өтімділік қалай есептеледі?", "KZ", ["liquidity_and_solvency_ratios", "doc_5644f6cb38"]],
  ["What does the debt-to-equity ratio measure for solvency?", "EN", ["liquidity_and_solvency_ratios", "doc_5644f6cb38"]],
  ["Что показывает коэффициент долговой нагрузки debt-to-equity?", "RU", ["liquidity_and_solvency_ratios", "doc_5644f6cb38"]],

  // Profitability Ratios (5)
  ["How are net profit margin and return on equity (ROE) calculated?", "EN", ["profitability_ratios_roe_npm", "doc_5644f6cb38"]],
  ["Как посчитать рентабельность продаж (net profit margin) и ROE?", "RU", ["profitability_ratios_roe_npm", "doc_5644f6cb38"]],
  ["Таза пайда рентабельділігі (net profit margin) және ROE қалай есептеледі?", "KZ", ["profitability_ratios_roe_npm", "doc_5644f6cb38"]],
  ["Why is return on equity important for owners evaluating profitability?", "EN", ["profitability_ratios_roe_npm", "doc_5644f6cb38"]],
  ["Что показывает доходность собственного капитала (ROE)?", "RU", ["profitability_ratios_roe_npm", "doc_5644f6cb38"]],

  // Short-Term Funds, Accounts Receivable & CapEx (5)
  ["How do organizations manage short-term funds, accounts receivable, and credit policy?", "EN", ["short_term_vs_long_term_funds", "doc_5fcf2fa1d3"]],
  ["Чем отличается краткосрочное управление деньгами и дебиторкой от капитальных затрат (CapEx)?", "RU", ["short_term_vs_long_term_funds", "doc_5fcf2fa1d3"]],
  ["Қысқа мерзімді ақша басқару және дебиторлық қарыз CapEx-тен қалай ерекшеленеді?", "KZ", ["short_term_vs_long_term_funds", "doc_5fcf2fa1d3"]],
  ["What are capital expenditures in financial management?", "EN", ["short_term_vs_long_term_funds", "doc_5fcf2fa1d3", "doc_32e310eed4"]],
  ["Почему нельзя финансировать долгосрочный CapEx короткими долгами?", "RU", ["short_term_vs_long_term_funds", "doc_5fcf2fa1d3"]],

  // Pricing Strategies (5)
  ["Compare price skimming and penetration pricing strategies", "EN", ["pricing_strategies_skimming_penetration", "doc_113147bfd4"]],
  ["Чем стратегия снятия сливок отличается от цены проникновения?", "RU", ["pricing_strategies_skimming_penetration", "doc_113147bfd4"]],
  ["Баға қою стратегиялары: price skimming және penetration pricing айырмашылығы?", "KZ", ["pricing_strategies_skimming_penetration", "doc_113147bfd4"]],
  ["What are leader pricing, bundling, and odd-even pricing?", "EN", ["pricing_strategies_skimming_penetration", "doc_113147bfd4"]],
  ["Как работают бандлы и психологическая цена (odd-even pricing)?", "RU", ["pricing_strategies_skimming_penetration", "doc_113147bfd4"]]
];

let inBookHits = 0;
let sourceMatches = 0;
const t0 = performance.now();
for (let i = 0; i < inBookQuestions.length; i++) {
  const [q, lang, expectedSourcesOrIds] = inBookQuestions[i];
  const hits = retrieveKnowledge({ query: q, lang, k: 3 });
  const hitIdsAndSources = hits.flatMap((h) => [h.id, h.source_id]);
  const matched = expectedSourcesOrIds.some((e) => hitIdsAndSources.includes(e));
  if (hits.length > 0) inBookHits++;
  if (matched) sourceMatches++;
  check(`inbook_q${i + 1}_${lang}`, matched, `q="${q}" got=${JSON.stringify(hits.map((h) => `${h.id}(${h.source_id})`))}`);
}
const avgMs = (performance.now() - t0) / inBookQuestions.length;

// 4. 6 Out-of-Book Negative Control Questions (MUST return 0 hits — no fabricated source attribution)
const outOfBookQuestions = [
  ["Explain Black-Scholes partial differential equation for European options", "EN"],
  ["Как работает стандарт МСФО 17 для страховых договоров?", "RU"],
  ["Қазақстанда биткоин майнинг салығы 2029 жылы қандай?", "KZ"],
  ["What will Apple stock price be in Q4 2028?", "EN"],
  ["Какая погода завтра в Шымкенте?", "RU"],
  ["Марста жылжымайтын мүлік сатып алу ережелері", "KZ"]
];

let falsePositives = 0;
for (let i = 0; i < outOfBookQuestions.length; i++) {
  const [q, lang] = outOfBookQuestions[i];
  const hits = retrieveKnowledge({ query: q, lang, k: 3 });
  if (hits.length > 0) falsePositives++;
  check(`outofbook_q${i + 1}_${lang}`, hits.length === 0, `false positive hits=${JSON.stringify(hits.map((h) => h.id))}`);
}

console.log(`=== MERUX PHASE 5 ONE-BOOK MULTILINGUAL RAG BENCHMARK ===`);
console.log(`Book: OpenStax Introduction to Business 2e (CC-BY-4.0, 8 modules, ${bookChunks.length} approved chunks)`);
console.log(`In-book relevance & source accuracy: ${sourceMatches}/${inBookQuestions.length} (${Math.round((sourceMatches / inBookQuestions.length) * 100)}%)`);
console.log(`Out-of-book false positives:         ${falsePositives}/${outOfBookQuestions.length}`);
console.log(`Avg retrieval latency:               ${avgMs.toFixed(3)} ms`);
console.log(`Total assertions:                    ${pass}/${pass + fail} PASSED`);
if (failures.length) {
  console.error("\nFailures:\n" + failures.join("\n"));
}
process.exit(fail ? 1 : 0);
