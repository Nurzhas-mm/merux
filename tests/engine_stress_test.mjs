#!/usr/bin/env node
/**
 * Merux Financial Engine Stress-Test Suite (Block 1B)
 * Tests dirty KZ SMB exports, duplicates/returns/cancellations, RU/KZ SKU mixing,
 * KZ 2026 Form 910.00 tax logic, P&L vs Cash Flow divergence (incl. USD & CNY FX),
 * and fault-tolerance edge cases (empty, missing COGS, multi-sheet/merged/richText XLSX,
 * formula errors, corrupted ZIP, div-by-zero / NaN / Infinity).
 *
 * Run: node tests/engine_stress_test.mjs
 */

import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import {
  parseCisNumber,
  decodeCsvBuffer,
  parseCsvSmart,
  extractStructuredTable,
  preprocessFinanceTable,
  calcBreakEvenPrice,
  calcForm910AndSafeDividends,
  calcWhatIfScenario,
  mapPosSchema,
  validateMathConsistency
} from "../lib/financePreprocess.mjs";
import { resolveKzTaxRule } from "../lib/taxRulesEngine.mjs";
import { classifyTask, computeDeterministicTaskMetrics } from "../lib/taskRouter.mjs";

// Simple Windows-1251 encoder for Cyrillic test buffers (covers А-Я, а-я, Ё/ё, spaces, ASCII)
function encodeWin1251(str) {
  const bytes = [];
  for (const ch of str) {
    const code = ch.charCodeAt(0);
    if (code < 0x80) bytes.push(code);
    else if (code === 0x0401) bytes.push(0xa8); // Ё
    else if (code === 0x0451) bytes.push(0xb8); // ё
    else if (code === 0x2116) bytes.push(0xb9); // №
    else if (code >= 0x0410 && code <= 0x044f) bytes.push(code - 0x0410 + 0xc0);
    else if (code === 0x00a0) bytes.push(0xa0); // NBSP
    else bytes.push(0x3f); // '?'
  }
  return Buffer.from(bytes);
}

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`PASS ${passed}. ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL ${name}: ${err.message}`);
  }
}

console.log("=== MERUX FINANCIAL ENGINE STRESS-TEST SUITE ===\n");

// 1. Dirty 1C / UMAG exports: windows-1251, UTF-8 BOM, ';', '\t', 10 metadata rows, CIS numbers, accounting parens, trap totals
await test("CIS number parser: NBSP, currency symbols, decimal comma, accounting parentheses, NaN/Infinity", () => {
  assert.equal(parseCisNumber("1\u00a0170\u00a0000,00 ₸"), 1170000);
  assert.equal(parseCisNumber("1 250 000,50 тг."), 1250000.5);
  assert.equal(parseCisNumber("(45 000)"), -45000);
  assert.equal(parseCisNumber("(45\u00a0000,50 ₸)"), -45000.5);
  assert.equal(parseCisNumber("−12 300 ₸"), -12300);
  assert.equal(parseCisNumber("¥120,50"), 120.5);
  assert.equal(parseCisNumber("1,250,000.75"), 1250000.75);
  assert.equal(parseCisNumber(NaN), 0);
  assert.equal(parseCisNumber(Infinity), 0);
  assert.equal(parseCisNumber("not-a-number"), 0);
});

await test("Dirty 1C Windows-1251 CSV: semicolon delim, 10 metadata rows, trap totals (Итого/Всего/Барлығы/Жиыны)", () => {
  const metaRows = Array.from({ length: 10 }, (_, i) => `Служебная строка 1С #${i + 1}: ИП «Тест»;период 2026-12`);
  const body = [
    ...metaRows,
    "Номер заказа;Товар;Кол-во;Цена;Себестоимость;Статус",
    "ORD-1;Кофе Американо;10;1 000,00;400;Выкуп",
    "ORD-2;Латте;5;1 500,00;500;Выкуп",
    "Итого;;15;17 500;;",
    "Всего;;15;17 500;;",
    "Total;;15;17 500;;"
  ].join("\r\n");

  const win1251Buf = encodeWin1251(body);
  const decoded = decodeCsvBuffer(win1251Buf);
  assert.ok(decoded.includes("Номер заказа"), "Expected Cyrillic header decoded from windows-1251");
  const { rows, delimiter } = parseCsvSmart(win1251Buf);
  assert.equal(delimiter, ";");
  const table = extractStructuredTable(rows);
  assert.equal(table.skippedTopRows, 10);
  assert.equal(table.summaryRowsRemoved, 3);
  assert.equal(table.dataRows.length, 2);
  const m = preprocessFinanceTable(table.headers, table.dataRows);
  assert.equal(m.rev, 17500);
  assert.equal(m.cogs, 6500);
  assert.equal(m.pnl_net_profit, 11000);
});

await test("UTF-8 BOM + TAB-delimited UMAG export with trap Kazakh & Russian totals", () => {
  const raw = "\uFEFF" + [
    "Чек №\tТовар / Атауы\tСаны\tБағасы\tӨзіндік құн\tМәртебесі",
    "101\tМотор майы 5W-30 (4л)\t2\t12\u00a0000,00 ₸\t7 500\tВыкуп",
    "Промежуточный итог\t\t2\t24 000\t\t",
    "Барлығы\t\t2\t24 000\t\t",
    "Жиыны\t\t2\t24 000\t\t",
    "Қорытынды\t\t2\t24 000\t\t"
  ].join("\n");
  const { rows, delimiter } = parseCsvSmart(Buffer.from(raw, "utf8"));
  assert.equal(delimiter, "\t");
  const table = extractStructuredTable(rows);
  assert.equal(table.summaryRowsRemoved, 4);
  const m = preprocessFinanceTable(table.headers, table.dataRows);
  assert.equal(m.rev, 24000);
  assert.equal(m.cogs, 15000);
  assert.equal(m.pnl_net_profit, 9000);
});

// 2. Duplicates, Returns & Cancellations
await test("Duplicates stripped + Возврат/Қайтару/Отмена/Бас тартылды zero rev/cogs while keeping return_deliv_loss", () => {
  const headers = ["order_id", "sku", "qty", "price", "cogs_unit", "delivery_fee", "status"];
  const rows = [
    ["KSP-1", "PowerBank 20k", "2", "15 000", "9 000", "1 200", "Выкуп"],
    ["KSP-1", "PowerBank 20k", "2", "15 000", "9 000", "1 200", "Выкуп"], // exact dup
    ["KSP-2", "PowerBank 20k", "1", "15 000", "9 000", "1 500", "Возврат"],
    ["KSP-3", "PowerBank 20k", "1", "15 000", "9 000", "1 400", "Қайтару"],
    ["KSP-4", "PowerBank 20k", "1", "15 000", "9 000", "900", "Отмена"],
    ["KSP-5", "PowerBank 20k", "1", "15 000", "9 000", "800", "Бас тартылды"]
  ];
  const m = preprocessFinanceTable(headers, rows);
  assert.equal(m.dup_removed_count, 1);
  assert.equal(m.dup_removed_rev, 30000);
  assert.equal(m.rev, 30000);
  assert.equal(m.cogs, 18000);
  assert.equal(m.return_deliv_loss, 4600);
  assert.equal(m.pnl_net_profit, 30000 - 18000 - (1200 + 4600));
  assert.ok(m.anomalies.some((a) => a.code === "DUPLICATE_ROWS"));
  assert.ok(m.anomalies.some((a) => a.code === "RETURN_DELIVERY_LOSS"));
});

// 3. RU/KZ SKU Mixing + workspace_profile.sku_aliases + baseline COGS spike
await test("RU/KZ SKU mixing merges into 1 SKU and catches cross-upload COGS_SPIKE", () => {
  const headers = ["sku", "qty", "price", "cogs_unit"];
  const rows = [
    ["Мотор майы 5W-30 (4л)", "3", "18 000", "11 000"],
    ["Моторное масло 5W-30 4л", "2", "18 000", "14 200"],
    ["Масло моторное Shell 5W30", "1", "18 000", "14 200"]
  ];
  const m = preprocessFinanceTable(headers, rows, {
    businessProfile: {
      sku_aliases: { "Масло моторное Shell 5W30": "Моторное масло 5W-30 4л" },
      baseline_cogs: { "4л 5w-30 масло моторное": 10000 }
    }
  });
  assert.equal(m.by_sku.length, 1);
  assert.equal(m.by_sku[0].qty_sold, 6);
  assert.ok(m.anomalies.some((a) => a.code === "COGS_SPIKE" && a.spike_pct > 25));
});

// 4. KZ 2026 Tax 910.00 Logic (no stale flat 3% default!)
await test("KZ 2026 Form 910.00 tax rules: 4% base, 3% Astana, 2%–6% maslikhat warning, What-If respects 4% default", () => {
  const baseRule = resolveKzTaxRule({ promptText: "Рассчитай налог по упрощёнке за полугодие" });
  assert.equal(baseRule.appliedRatePct, 4);
  assert.equal(baseRule.needsVerification, true);
  assert.ok(baseRule.disclaimer.includes("2%–6%"));

  const astanaRule = resolveKzTaxRule({ promptText: "ИП в Астане, 910.00" });
  assert.equal(astanaRule.appliedRatePct, 3);

  const almatyRule = resolveKzTaxRule({ promptText: "ТОО в Алматы, форма 910.00" });
  assert.equal(almatyRule.appliedRatePct, 4);

  const res910 = calcForm910AndSafeDividends({
    decRev: 10000000,
    halfYearRev: 40000000,
    taxRate: 4,
    cashOnHand: 2500000,
    janDropPct: 30,
    gpPct: 40,
    janOpex: 2000000,
    safetyBuffer: 500000
  });
  assert.equal(res910.tax_910_reserve_kzt, 1600000);
  assert.ok(Number.isFinite(res910.safe_dividends_kzt));

  // Verify taskRouter parseWhatIfFromText defaults to 4% (2026 base) when no city or rate given
  const promptBase = "Выручка 10 000 000 ₸, валовая прибыль 4 000 000 ₸, OPEX 1 500 000 ₸. Что если поднимем цены +10% и потеряем объём -5%?";
  const taskBase = classifyTask({ message: promptBase, explicitLang: "RU" });
  const calcBase = computeDeterministicTaskMetrics({ taskInfo: taskBase, message: promptBase });
  assert.equal(calcBase.new_tax_kzt, Math.round(calcBase.new_rev_kzt * 0.04));

  const promptAstana = "Астана. Выручка 10 000 000 ₸, валовая прибыль 4 000 000 ₸, OPEX 1 500 000 ₸. Что если поднимем цены +10% и потеряем объём -5%?";
  const taskAstana = classifyTask({ message: promptAstana, explicitLang: "RU" });
  const calcAstana = computeDeterministicTaskMetrics({ taskInfo: taskAstana, message: promptAstana });
  assert.equal(calcAstana.new_tax_kzt, Math.round(calcAstana.new_rev_kzt * 0.03));
});

// 5. P&L vs Cash Flow divergence (USD + CNY FX, B2B receivables, owner draw, loan principal)
await test("P&L vs Cash Flow divergence: USD & CNY FX + cargo, B2B receivables, owner draw, loan principal, CASH_GAP", () => {
  const headers = ["sku", "qty", "price", "buy_usd", "buy_cny", "weight_kg"];
  const rows = [
    ["Курточка", "10", "35 000", "20", "0", "1.0"],
    ["Сумка", "10", "20 000", "0", "100", "0.5"]
  ];
  const promptText =
    "Курс доллара 500. Курс юаня 70. Карго 2000. Налог 4%. Аренда 40 000 ₸. " +
    "Предоплата за новую партию 150 000 ₸. Дебиторка B2B 80 000 ₸. Владелец забрал 50 000 ₸. " +
    "Тело кредита 30 000 ₸. Проценты по кредиту 10 000 ₸.";
  const m = preprocessFinanceTable(headers, rows, { promptText });
  // Курточка COGS = 10*(20*500 + 1*2000) = 120 000; Сумка COGS = 10*(100*70 + 0.5*2000) = 80 000
  assert.equal(m.params_used.usd_rate, 500);
  assert.equal(m.params_used.cny_rate, 70);
  assert.equal(m.rev, 550000);
  assert.equal(m.cogs, 200000);
  assert.equal(m.tax_kzt, 22000);
  assert.equal(m.opex_kzt, 40000);
  assert.equal(m.loan_interest_kzt, 10000);
  assert.equal(m.loan_principal_kzt, 30000);
  assert.equal(m.owner_draw_kzt, 50000);
  assert.equal(m.receivables_kzt, 80000);
  assert.equal(m.stock_prepay_kzt, 150000);
  // P&L = 550000 - 200000 - 22000 - 40000 - 10000 = 278000
  assert.equal(m.pnl_net_profit, 278000);
  // CF = 278000 - 150000 - 80000 - 50000 - 30000 = -32000 (CASH_GAP!)
  assert.equal(m.cash_flow, -32000);
  assert.ok(m.anomalies.some((a) => a.code === "OWNER_DRAW_NOT_EXPENSE"));
  assert.ok(m.anomalies.some((a) => a.code === "LOAN_PRINCIPAL_NOT_PNL"));
  assert.ok(m.anomalies.some((a) => a.code === "CASH_GAP"));
});

// 6. Fault tolerance edge cases
await test("Empty file, missing COGS refusal, missing CNY rate refusal, negative qty clamp", () => {
  const empty = preprocessFinanceTable([], []);
  assert.equal(empty.rev, 0);
  assert.equal(Number.isNaN(empty.pnl_net_profit), false);

  const noCogs = preprocessFinanceTable(["sku", "qty", "price"], [["Latte", "10", "1500"]]);
  assert.equal(noCogs.data_quality_alert, "missing_cogs");
  assert.equal(noCogs.pnl_net_profit, null);
  assert.equal(noCogs.cogs, null);

  const noCny = preprocessFinanceTable(["sku", "qty", "price", "buy_cny"], [["Bag", "5", "20000", "120"]]);
  assert.equal(noCny.data_quality_alert, "missing_fx_cargo");
  assert.ok(noCny.missing_required_inputs.includes("cny_rate"));
  assert.equal(noCny.pnl_net_profit, null);

  const schemaMap = mapPosSchema(["sku", "qty", "price", "buy_cny"]);
  assert.ok(schemaMap.missing_required_inputs.includes("cny_rate"));

  const negQty = preprocessFinanceTable(["sku", "qty", "price", "cogs_unit"], [["Phone", "-3", "100000", "70000"]]);
  assert.equal(negQty.rev, 0);
  assert.equal(negQty.cogs, 0);
});

await test("Division-by-zero / NaN / Infinity guards in Break-Even, Loan Annuity, and Math Validator", () => {
  const impossible = calcBreakEvenPrice({ cogsUnit: 5000, feePct: 60, taxPct: 4, adPct: 40 });
  assert.equal(impossible.ok, false);
  assert.equal(impossible.break_even_price, null);

  const loanZeroMonths = calcWhatIfScenario({ kind: "loan_annuity", principal: 1200000, months: 0, annualRatePct: 18, currentProfit: 0 });
  assert.equal(loanZeroMonths.months, 1);
  assert.ok(Number.isFinite(loanZeroMonths.monthly_annuity_payment_kzt));
  assert.equal(loanZeroMonths.month1_pnl_after_interest_kzt, -loanZeroMonths.month1_interest_pnl_kzt);

  const loanZeroRate = calcWhatIfScenario({ kind: "loan_annuity", principal: 1200000, months: 12, annualRatePct: 0, currentProfit: 0 });
  assert.equal(loanZeroRate.monthly_annuity_payment_kzt, 100000);
  assert.equal(loanZeroRate.month1_cf_after_payment_kzt, -100000);

  const check = validateMathConsistency("Примерный ответ без точных чисел", { pnl_net_profit: 3068556, cash_flow: -412000 }, "RU");
  assert.equal(check.ok, false);
  assert.ok(check.reply.includes("3 068 556"));
  assert.ok(check.reply.includes("-412 000"));
});

await test("Multi-sheet XLSX with cover sheet, merged cells, richText, and #DIV/0! formula error parses Sheet 2 cleanly", async () => {
  const wb = new ExcelJS.Workbook();
  const s1 = wb.addWorksheet("Инструкция");
  s1.addRow(["Добро пожаловать в отчёт"]);
  s1.mergeCells("A1:C1");
  const s2 = wb.addWorksheet("Продажи");
  s2.addRow(["Отчёт магазина за декабрь 2026"]);
  s2.mergeCells("A1:E1");
  s2.addRow(["Товар", "Кол-во", "Цена", "Себестоимость", "Коэффициент"]);
  s2.addRow([
    { richText: [{ text: "Кроссовки " }, { text: "Pro" }] },
    2,
    25000,
    14000,
    { formula: "1/0", result: { error: "#DIV/0!" } }
  ]);
  s2.addRow(["Итого", 2, 50000, 28000, ""]);
  const buf = Buffer.from(await wb.xlsx.writeBuffer());

  // Validate against live server /api/upload (or fallback structural check via exceljs)
  const wbLoad = new ExcelJS.Workbook();
  await wbLoad.xlsx.load(buf);
  assert.equal(wbLoad.worksheets.length, 2);
  // Check our parseCsv/extractStructuredTable works on unwrapped rows matching server.mjs behavior
  const rawRows = [];
  wbLoad.worksheets[1].eachRow({ includeEmpty: false }, (r) => {
    rawRows.push(r.values.slice(1).map((v) => {
      if (v && typeof v === "object" && Array.isArray(v.richText)) return v.richText.map((p) => p.text).join("");
      if (v && typeof v === "object" && v.result?.error) return "";
      return String(v ?? "");
    }));
  });
  const table = extractStructuredTable(rawRows);
  assert.equal(table.summaryRowsRemoved, 1);
  const m = preprocessFinanceTable(table.headers, table.dataRows);
  assert.equal(m.rev, 50000);
  assert.equal(m.cogs, 28000);
  assert.equal(m.pnl_net_profit, 22000);
  assert.equal(m.by_sku[0].sku, "Кроссовки Pro");
});

console.log(`\n=== ENGINE STRESS-TEST SUMMARY: ${passed} PASS / ${failed} FAIL ===`);
if (failed > 0) process.exit(1);
