#!/usr/bin/env node
/**
 * Zero-API-quota test suite for pre-pilot KZ dirty-file hardening & Telegram ops alerts:
 *  1. windows-1251 CSV decoding + UTF-8 BOM stripping
 *  2. CSV auto-delimiter detection (';', ',', '\t') with CIS decimal commas
 *  3. Dirty 1C/Kaspi report: 6 service rows at top + 'Итого:' summary row at bottom (no revenue/COGS doubling)
 *  4. CIS number normalization ('1 250 000,50 ₸', '1\u00A0250\u00A0000,50', '"45 000"', '-12 500 тг')
 *  5. Summary row filter across RU/KZ/EN ('Итого', 'Всего', 'Барлығы', 'Жиыны', 'Total', 'Grand Total')
 *  6. Legacy .xls (OLE2 D0 CF 11 E0) -> 415 localized friendly message (tested against local server when running)
 *  7. lib/alerts.mjs no-op when unconfigured, 5-min anti-spam throttling, PII redaction, and timeout safety
 */

import assert from "node:assert/strict";
import {
  decodeCsvBuffer,
  detectCsvDelimiter,
  parseCsvSmart,
  extractStructuredTable,
  isSummaryRow,
  parseCisNumber,
  preprocessFinanceTable
} from "../lib/financePreprocess.mjs";
import { sendOpsAlert, resetAlertThrottleForTest } from "../lib/alerts.mjs";

// Minimal UTF-8 -> Windows-1251 encoder for test fixtures (ASCII + Cyrillic А-Я / а-я / Ё / ё)
function encodeWin1251(str) {
  const bytes = [];
  for (const ch of str) {
    const code = ch.charCodeAt(0);
    if (code < 0x80) bytes.push(code);
    else if (code === 0x0401) bytes.push(0xa8); // Ё
    else if (code === 0x0451) bytes.push(0xb8); // ё
    else if (code >= 0x0410 && code <= 0x044f) bytes.push(code - 0x0410 + 0xc0);
    else bytes.push(0x3f);
  }
  return Buffer.from(bytes);
}

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log(`PASS ${name}`);
}

await test("1. Windows-1251 CSV decoding + semicolon delimiter + UTF-8 BOM strip", async () => {
  const src = "Товар;Количество;Цена;Себестоимость\r\nКофе Латте;2;1 500,50;600\r\nКруассан;3;900,00;350\r\n";
  const win1251Buf = encodeWin1251(src);
  const decoded = decodeCsvBuffer(win1251Buf);
  assert.ok(decoded.includes("Товар;Количество;Цена;Себестоимость"), `Decoded mismatch: ${decoded}`);
  assert.ok(decoded.includes("Кофе Латте"), "Cyrillic product name must decode cleanly");

  const parsed = parseCsvSmart(win1251Buf);
  assert.equal(parsed.delimiter, ";");
  assert.equal(parsed.rows.length, 3);
  assert.equal(parsed.rows[1][0], "Кофе Латте");
  assert.equal(parsed.rows[1][2], "1 500,50");

  // UTF-8 BOM check
  const bomBuf = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from("sku,qty,price\nTea,5,1000\n", "utf8")]);
  assert.equal(decodeCsvBuffer(bomBuf).startsWith("sku,qty,price"), true);
});

await test("2. Auto-delimiter detection for ';', ',', and '\\t'", async () => {
  assert.equal(detectCsvDelimiter("Товар;Кол-во;Цена\nЧай;2;1 200,50\nКофе;3;2 500,00"), ";");
  assert.equal(detectCsvDelimiter("sku,qty,price\nA,2,1000\nB,3,2000"), ",");
  assert.equal(detectCsvDelimiter("Товар\tКол-во\tЦена\nЧай\t2\t1200\nКофе\t3\t2500"), "\t");
});

await test("3. Dirty 1C/Kaspi report: 6 top service rows skipped + 'Итого:' bottom row excluded", async () => {
  const dirtyCsv = [
    "ИП Алатау Трейд",
    "Отчёт по продажам из 1С:Бухгалтерия РК",
    "Период: 01.11.2026 - 30.11.2026",
    "Склад: Основной (Алматы)",
    "Валюта: KZT",
    "",
    "Номенклатура;Количество;Цена продажи;Себестоимость",
    "Кроссовки RunPro;2;45 000,00 ₸;20 000 ₸",
    "Куртка Winter;1;1\u00A0250\u00A0000,50 ₸;600 000,00 ₸",
    "Итого:;3;1\u00A0340\u00A0000,50 ₸;640 000,00 ₸",
    "Всего по отчёту;3;1\u00A0340\u00A0000,50 ₸;640 000,00 ₸"
  ].join("\n");

  const { rows, delimiter } = parseCsvSmart(dirtyCsv);
  assert.equal(delimiter, ";");

  const structured = extractStructuredTable(rows);
  assert.equal(structured.headerRowIndex, 6);
  assert.equal(structured.skippedTopRows, 6);
  assert.equal(structured.summaryRowsRemoved, 2);
  assert.equal(structured.headers[0], "Номенклатура");
  assert.equal(structured.dataRows.length, 2);

  // Verify exact deterministic math (no doubling from Итого/Всего!)
  const vm = preprocessFinanceTable(structured.headers, structured.dataRows);
  // 2 * 45000 + 1 * 1250000.50 = 1340000.50 -> rounded KZT 1340001
  assert.equal(vm.rev, 1340001);
  // 2 * 20000 + 1 * 600000 = 640000
  assert.equal(vm.cogs, 640000);
});

await test("4. CIS number normalization (NBSP, currency symbols, decimal comma, quotes, negatives)", async () => {
  assert.equal(parseCisNumber("1 250 000,50 ₸"), 1250000.5);
  assert.equal(parseCisNumber("1\u00A0250\u00A0000,50"), 1250000.5);
  assert.equal(parseCisNumber("1\u202F250\u202F000,50 KZT"), 1250000.5);
  assert.equal(parseCisNumber('"45 000"'), 45000);
  assert.equal(parseCisNumber("-12 500 тг"), -12500);
  assert.equal(parseCisNumber("−8 750 тенге"), -8750);
  assert.equal(parseCisNumber("1,250,000.50"), 1250000.5);
});

await test("5. Summary row detection across RU / KZ / EN", async () => {
  for (const label of ["Итого", "Итого:", "Всего", "Итог по периоду", "Барлығы:", "Жиыны", "Total", "Grand Total", "Subtotal"]) {
    assert.equal(isSummaryRow([label, "10", "50000"]), true, `Expected summary row for: ${label}`);
  }
  assert.equal(isSummaryRow(["Кофе Латте", "2", "3000"]), false);
});

await test("6. Telegram alerts: no-op unconfigured, PII redaction, 5-min throttling, timeout safety", async () => {
  const prevTok = process.env.ALERT_TG_BOT_TOKEN;
  const prevChat = process.env.ALERT_TG_CHAT_ID;
  try {
    delete process.env.ALERT_TG_BOT_TOKEN;
    delete process.env.ALERT_TG_CHAT_ID;
    resetAlertThrottleForTest();

    // Unconfigured -> silent no-op
    const noop = await sendOpsAlert({ code: "api_500_error", route: "/api/upload", status: "500" });
    assert.equal(noop.sent, false);
    assert.equal(noop.reason, "unconfigured");

    // Configured -> sends once, throttles duplicate within 5 min, redacts accidental PII
    process.env.ALERT_TG_BOT_TOKEN = "123456:TEST_TOKEN";
    process.env.ALERT_TG_CHAT_ID = "-100999";
    const sentPayloads = [];
    const mockFetch = async (_url, opts) => {
      sentPayloads.push(JSON.parse(opts.body));
      return { ok: true, status: 200 };
    };

    const t0 = 1_700_000_000_000;
    const r1 = await sendOpsAlert(
      { code: "upload_parse_error", route: "/api/upload", ext: ".csv", status: "422", reason: "client@mail.kz 990101300123" },
      { fetchImpl: mockFetch, nowMs: t0 }
    );
    assert.equal(r1.sent, true);
    assert.equal(sentPayloads.length, 1);
    assert.ok(!sentPayloads[0].text.includes("client@mail.kz"), "Email must be redacted");
    assert.ok(!sentPayloads[0].text.includes("990101300123"), "12-digit IIN must be redacted");

    // Duplicate within 5 minutes -> throttled
    const r2 = await sendOpsAlert(
      { code: "upload_parse_error", route: "/api/upload", ext: ".csv", status: "422", reason: "repeat" },
      { fetchImpl: mockFetch, nowMs: t0 + 60_000 }
    );
    assert.equal(r2.sent, false);
    assert.equal(r2.reason, "throttled");
    assert.equal(sentPayloads.length, 1);

    // After 5 minutes -> allowed again
    const r3 = await sendOpsAlert(
      { code: "upload_parse_error", route: "/api/upload", ext: ".csv", status: "422", reason: "after_window" },
      { fetchImpl: mockFetch, nowMs: t0 + 5 * 60_000 + 1000 }
    );
    assert.equal(r3.sent, true);
    assert.equal(sentPayloads.length, 2);

    // Network failure -> never throws
    const r4 = await sendOpsAlert(
      { code: "llm_config_fault_404", route: "/llm/pro", status: "404" },
      { fetchImpl: async () => { throw new Error("network down"); }, nowMs: t0 }
    );
    assert.equal(r4.sent, false);
    assert.equal(r4.reason, "network_or_timeout");
  } finally {
    if (prevTok === undefined) delete process.env.ALERT_TG_BOT_TOKEN;
    else process.env.ALERT_TG_BOT_TOKEN = prevTok;
    if (prevChat === undefined) delete process.env.ALERT_TG_CHAT_ID;
    else process.env.ALERT_TG_CHAT_ID = prevChat;
    resetAlertThrottleForTest();
  }
});

// Optional live check for .xls OLE2 415 against local server if MERUX_BASE_URL is provided
if (process.env.MERUX_BASE_URL) {
  await test("7. Live POST /api/upload rejects .xls OLE2 (D0 CF 11 E0) with 415 localized message", async () => {
    const ole2Buf = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0x00, 0x00]);
    const res = await fetch(`${process.env.MERUX_BASE_URL}/api/upload`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.MERUX_TEST_TOKEN ? { Authorization: `Bearer ${process.env.MERUX_TEST_TOKEN}` } : {})
      },
      body: JSON.stringify({
        filename: "report_1c.xls",
        lang: "RU",
        dataBase64: ole2Buf.toString("base64")
      })
    });
    assert.equal(res.status, 415);
    const body = await res.json();
    assert.match(body.error || "", /Excel 97–2003|\.xlsx|\.csv/i);
  });
}

console.log(`\nALL ${passed} DIRTY KZ FILE & ALERT TESTS PASSED!`);
