/**
 * Merux Deterministic Finance Preprocessor & Calculators (Zero-Dependency ESM)
 * - Exact integer tiyn (x100) arithmetic to prevent IEEE-754 floating-point drift
 * - Universal KZ POS/export column normalization (Kaspi Магазин, Kaspi Pay, UMAG, Paloma365,
 *   1С:Бухгалтерия РК, iiko/R-Keeper, МойСклад/Импорт, Wildberries/Ozon KZ — RU/KZ/EN)
 * - Deduplicates rows by order_id / batch_id and logs DUPLICATE_ROWS
 * - Merges SKU synonyms using workspace `business_profile.sku_aliases` first, then RU/KZ canonicalization
 * - Cross-upload COGS spike detection via `business_profile.baseline_cogs`
 * - Strict P&L vs Cash Flow separation (including loan_interest in P&L vs loan_principal in Cash Flow,
 *   stock_prepay, capex, receivables, owner_draw)
 * - Anti-hallucination `data_quality_alert` gate (`missing_cogs`, `missing_fx_cargo`, `missing_status`)
 * - Deterministic calculators: `calcBreakEvenPrice`, `calcForm910AndSafeDividends`, `calcWhatIfScenario`,
 *   `computePnlFromInlineVerified`, and `validateMathConsistency` post-check
 */

const COL_ALIASES = {
  id: [
    "order_id", "batch_id", "id", "номер заказа", "номер партии", "тапсырыс",
    "№ заказа", "чек №", "id_чека", "номер документа", "ordernum", "артикул", "srid"
  ],
  date: [
    "date", "period", "дата", "период", "күні", "кезең",
    "күні / дата", "уақыты", "дата смены", "opendate", "дата выкупа"
  ],
  sku: [
    "sku", "item", "product", "product / service", "товар", "позиция", "наименование", "тауар",
    "наименование товара", "товар / атауы", "позиция меню", "номенклатура", "dishname",
    "тауар аты", "предмет / sku"
  ],
  channel: [
    "channel", "pay_method", "payment method", "method", "канал", "способ оплаты", "төлем әдісі",
    "төлем түрі", "источник (зал/wolt)", "контрагент/канал", "paytypes", "оплата"
  ],
  status: [
    "status", "payment status", "статус", "мәртебесі",
    "статус заказа", "статус (выкуп/возврат)"
  ],
  qty: [
    "qty", "qty_sold", "quantity", "кол-во", "количество", "саны",
    "шт", "шт.", "кол.", "dishamount", "сатылды (дана)"
  ],
  price: [
    "price", "price_kzt", "unit price", "unit_price", "list_price_kzt", "list_price", "цена", "бағасы",
    "цена продажи", "цена продажи (₸)", "цена с ндс", "прайс", "прайс ₸", "цена розн."
  ],
  rev_total: [
    "rev_kzt", "revenue", "amount", "сумма", "сумма со скидкой", "dishsumint", "итого", "түсім"
  ],
  discount_pct: ["discount_pct", "disc_pct", "скидка %", "скидка_pct"],
  discount_kzt: ["discount", "discount_kzt", "скидка", "скидка (₸)", "жеңілдік"],
  cogs_unit: [
    "cogs_unit_kzt", "cogs_unit", "unit_cost", "unit cost", "cost", "себестоимость", "өзіндік құн",
    "закуп (себест.)", "себестоимость ед."
  ],
  cogs_total: [
    "cogs_total_kzt", "cogs_total", "себестоимость списания", "productcostbase", "итого себестоимость"
  ],
  buy_usd: ["buy_usd", "cost_usd", "purchase_usd", "закуп_usd", "закуп usd"],
  buy_cny: ["buy_cny", "cost_cny", "purchase_cny", "закуп_cny", "закуп cny", "закуп юань", "цена в юанях"],
  weight_kg: ["weight_kg", "weight", "вес", "вес_кг", "салмағы", "вес брутто (кг)"],
  comm_pct: ["comm_pct", "fee_pct", "commission_pct", "комиссия %", "комиссия_pct", "комиссия kaspi %", "комиссия мп %"],
  fee_kzt: ["fee", "fee_kzt", "commission_kzt", "комиссия", "комиссия (₸)"],
  deliv_unit: ["deliv_unit_kzt", "deliv_unit", "delivery_unit_kzt", "доставка_ед"],
  orders_cnt: ["orders_cnt", "orders", "order_count", "заказов"],
  delivery_fee: ["delivery_fee_kzt", "delivery_fee", "delivery_kzt", "доставка", "доставка kaspi", "логистика", "логистика ₸"],
  ad_spend: ["ad_spend_kzt", "ad_spend", "ads_kzt", "реклама", "таргет", "рк затраты"]
};

// Bilingual KZ -> RU canonical retail dictionary for deterministic RU/KZ SKU unification
const KZ_TO_RU_PHRASES = [
  [/шаш\s+қию/gi, "стрижка"],
  [/шаш\s+бояу/gi, "окрашивание"],
  [/сиыр\s+еті/gi, "говядина мякоть"],
  [/қой\s+еті/gi, "баранина"],
  [/тауық\s+еті/gi, "курица"],
  [/дәнді\s+кофе/gi, "кофе в зернах"],
  [/паллет\s+сақтау/gi, "хранение паллеты"],
  [/муцин\s+кремі/gi, "крем с муцином"]
];

const KZ_TO_RU_TOKENS = new Map([
  ["шаңсорғыш", "пылесос"],
  ["майы", "масло"],
  ["май", "масло"],
  ["мотор", "моторное"],
  ["моторный", "моторное"],
  ["жүн", "шерстяной"],
  ["шерстяная", "шерстяной"],
  ["шерстяное", "шерстяной"],
  ["сәндеу", "укладка"],
  ["раушаны", "роз"],
  ["раушан", "роз"],
  ["арба", "коляска"],
  ["бұрағыш", "шуруповёрт"],
  ["шуруповерт", "шуруповёрт"],
  ["дәрумені", "витамин"],
  ["дәрумен", "витамин"],
  ["сарысуы", "сыворотка"],
  ["сарысу", "сыворотка"],
  ["сүтті", ""],
  ["букет", ""]
]);

// CIS-safe number parser: handles "1 250 000,50 ₸", "1\u00A0250\u00A0000,50", "\"45 000\"", "-12 500 тг"
export function parseCisNumber(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  let s = String(v ?? "")
    .trim()
    .replace(/^["'«»]+|["'«»]+$/g, "")
    .replace(/[\u00a0\u202f\u2009]/g, " ")
    .replace(/−/g, "-")
    .replace(/(?:kzt|usd|eur|rub|cny|тг\.?|тенге|теңге|юан[яей])/gi, "")
    .replace(/[₸$€₽¥%]/g, "")
    .replace(/\s+/g, "");
  if (!s) return 0;
  // Accounting negative format: "(45000)" or "(45000,50)" -> -45000 / -45000.5
  let isAccountingNeg = false;
  const parenMatch = s.match(/^\(([^()]+)\)$/);
  if (parenMatch) {
    isAccountingNeg = true;
    s = parenMatch[1];
  }
  // Distinguish decimal comma ("1250000,50") from US thousands commas ("1,250,000.50")
  if (s.includes(",") && s.includes(".")) {
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      s = s.replace(/,/g, "");
    }
  } else if (s.includes(",")) {
    const parts = s.split(",");
    if (parts.length === 2 && parts[1].length <= 2) {
      s = `${parts[0]}.${parts[1]}`;
    } else if (parts.length > 2) {
      s = parts.join("");
    } else {
      s = s.replace(",", ".");
    }
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return 0;
  return isAccountingNeg ? -Math.abs(n) : n;
}

// Integer tiyn (x100) helpers for drift-free financial math
function toNum(v) {
  return parseCisNumber(v);
}

const HEADER_KEYWORDS = [
  "товар", "наименование", "номенклатура", "тауар", "sku", "кол", "qty", "quantity",
  "цена", "баға", "price", "сумма", "выручка", "түсім", "revenue", "amount",
  "статус", "status", "канал", "channel", "pay_method", "оплата", "төлем",
  "себестоимость", "өзіндік", "закуп", "cost", "cogs", "комиссия", "fee", "comm",
  "доставка", "логистика", "delivery", "реклама", "ad_spend", "скидка", "discount",
  "дата", "date", "күні", "order_id", "batch_id", "item", "product", "buy_usd", "weight"
];

const SUMMARY_ROW_RE = /^(?:итого|промежуточный\s+итог|всего|итог|барлығы|жиыны|қорытынды|total|grand\s+total|subtotal)(?=$|[\s:.\-—/()])/i;

export function decodeCsvBuffer(buf) {
  if (typeof buf === "string") return buf.replace(/^\uFEFF/, "");
  const bytes = buf instanceof Uint8Array ? buf : Buffer.from(buf || "");
  const utf8 = new TextDecoder("utf-8", { fatal: false }).decode(bytes).replace(/^\uFEFF/, "");
  const hasReplacement = utf8.includes("\uFFFD");
  let hasHighBytes = false;
  for (let i = 0; i < Math.min(bytes.length, 4096); i++) {
    if (bytes[i] >= 0xc0) { hasHighBytes = true; break; }
  }
  const hasLetters = /[\u0400-\u04FFA-Za-z]/.test(utf8);
  if (hasReplacement || (hasHighBytes && !hasLetters)) {
    try {
      return new TextDecoder("windows-1251").decode(bytes).replace(/^\uFEFF/, "");
    } catch (_) {
      return utf8;
    }
  }
  return utf8;
}

export function detectCsvDelimiter(csvText) {
  const lines = String(csvText || "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 25);
  if (!lines.length) return ",";

  const candidates = [";", ",", "\t"];
  let bestDelim = ",";
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = [];
    for (const line of lines) {
      let inQuotes = false;
      let count = 0;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') i++;
          else inQuotes = !inQuotes;
        } else if (!inQuotes && ch === delim) {
          count++;
        }
      }
      if (count > 0) counts.push(count);
    }
    if (!counts.length) continue;
    // Measure modal frequency stability * lines with delimiter
    const freq = new Map();
    for (const c of counts) freq.set(c, (freq.get(c) || 0) + 1);
    let modeCount = 0;
    let modeLines = 0;
    for (const [c, f] of freq.entries()) {
      if (f > modeLines || (f === modeLines && c > modeCount)) {
        modeLines = f;
        modeCount = c;
      }
    }
    const score = modeLines * 100 + modeCount * 5 + counts.length;
    if (score > bestScore) {
      bestScore = score;
      bestDelim = delim;
    }
  }
  return bestDelim;
}

export function parseCsvSmart(csvInput) {
  const text = Buffer.isBuffer(csvInput) || csvInput instanceof Uint8Array
    ? decodeCsvBuffer(csvInput)
    : String(csvInput || "").replace(/^\uFEFF/, "");
  const delim = detectCsvDelimiter(text);
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && next === "\n") i++;
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length || row.length) {
    row.push(field.trim());
    rows.push(row);
  }
  return { rows, delimiter: delim };
}

export function findHeaderRowIndex(rawRows, maxScan = 25) {
  if (!Array.isArray(rawRows) || !rawRows.length) return 0;
  const limit = Math.min(maxScan, rawRows.length);
  let bestIdx = -1;
  let bestScore = 0;

  for (let i = 0; i < limit; i++) {
    const r = rawRows[i];
    if (!Array.isArray(r)) continue;
    const nonEmptyCells = r.map((c) => String(c ?? "").trim()).filter(Boolean);
    if (nonEmptyCells.length < 2) continue;

    let score = 0;
    for (const cell of nonEmptyCells) {
      const low = cell.toLowerCase();
      if (HEADER_KEYWORDS.some((kw) => low.includes(kw))) {
        score += 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  if (bestIdx !== -1 && bestScore >= 2) return bestIdx;
  // Fallback to first non-empty row
  const firstNonEmpty = rawRows.findIndex((r) => Array.isArray(r) && r.some((c) => String(c ?? "").trim() !== ""));
  return firstNonEmpty >= 0 ? firstNonEmpty : 0;
}

export function isSummaryRow(row) {
  if (!Array.isArray(row)) return false;
  let checked = 0;
  for (const cell of row) {
    const s = String(cell ?? "").trim();
    if (!s) continue;
    checked++;
    if (SUMMARY_ROW_RE.test(s)) return true;
    if (checked >= 3) break;
  }
  return false;
}

export function extractStructuredTable(rawRows) {
  if (!Array.isArray(rawRows) || !rawRows.length) {
    return { headers: [], dataRows: [], headerRowIndex: 0, skippedTopRows: 0, summaryRowsRemoved: 0 };
  }
  const headerRowIndex = findHeaderRowIndex(rawRows, 25);
  const rawHeader = rawRows[headerRowIndex] || [];
  const headers = rawHeader.map((h, i) => String(h ?? "").trim() || `Col_${i + 1}`);
  let summaryRowsRemoved = 0;
  const dataRows = [];

  for (let i = headerRowIndex + 1; i < rawRows.length; i++) {
    const r = rawRows[i];
    if (!Array.isArray(r) || !r.some((c) => String(c ?? "").trim() !== "")) continue;
    if (isSummaryRow(r)) {
      summaryRowsRemoved++;
      continue;
    }
    dataRows.push(r);
  }
  return {
    headers,
    dataRows,
    headerRowIndex,
    skippedTopRows: headerRowIndex,
    summaryRowsRemoved
  };
}

function toTiyn(v) {
  return Math.round((Number(v) || 0) * 100);
}

function fromTiyn0(t) {
  return Math.round((Number(t) || 0) / 100);
}

function fromTiyn2(t) {
  return Math.round(Number(t) || 0) / 100;
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function round0(n) {
  return Math.round(Number(n) || 0);
}

/**
 * Normalize SKU for grouping:
 * - Preserves promo parentheticals like "(Акция 0-0-24)"
 * - Unwraps unit parentheticals like "(4л)" or "(кг)" so "4л" == "(4л)"
 * - Strips pure language notes like "(сүтті)"
 * - Maps KZ retail synonyms to canonical RU stems and sorts tokens order-independently
 */
export function normalizeSkuName(raw) {
  let s = String(raw || "").trim().toLowerCase().replace(/ё/g, "е");
  const promoTags = [];

  s = s.replace(/\(([^)]*)\)/g, (_full, inner) => {
    const cleanInner = inner.trim();
    if (/акция|0-0-|promo/i.test(cleanInner)) {
      promoTags.push(`(${cleanInner})`);
      return " ";
    }
    if (/^(\d+\s*)?(мл|л|г|гр|кг|шт|ml|g|kg|l)$/i.test(cleanInner)) {
      return ` ${cleanInner} `;
    }
    return " ";
  });

  s = s.replace(/(\d+)\s+(мл|л|г|гр|кг|шт|ml|g|kg|mah|w|v)\b/gi, "$1$2");
  s = s.replace(/([а-яәғқңөұүһіa-z])-([а-яәғқңөұүһіa-z])/gi, "$1 $2");

  for (const [re, repl] of KZ_TO_RU_PHRASES) {
    s = s.replace(re, repl);
  }

  const rawTokens = s
    .replace(/[,+]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const mapped = [];
  for (const tok of rawTokens) {
    const normTok = KZ_TO_RU_TOKENS.has(tok) ? KZ_TO_RU_TOKENS.get(tok) : tok;
    if (normTok) {
      for (const sub of normTok.split(/\s+/)) {
        if (sub) mapped.push(sub.replace(/ё/g, "е"));
      }
    }
  }

  const sortedBase = [...new Set(mapped)].sort().join(" ");
  return promoTags.length ? `${sortedBase} ${promoTags.join(" ")}`.trim() : sortedBase;
}

function extractSpecTokens(raw) {
  const s = String(raw || "").toLowerCase().replace(/(\d+)\s+(мл|л|г|гр|кг|ml|g|kg|v|w)\b/gi, "$1$2");
  const matches = s.match(/\b(?:[a-z]+\d+[a-z0-9-]*|\d+[a-zа-я]+\d*[a-z0-9-]*|brushless)\b/gi) || [];
  return new Set(matches.map((m) => m.toLowerCase()));
}

export function detectColumns(headers) {
  const norm = (headers || []).map((h) => String(h || "").trim().toLowerCase().replace(/\s*\(₸\)\s*/g, "").trim());
  const rawLower = (headers || []).map((h) => String(h || "").trim().toLowerCase());
  const map = {};
  for (const [key, aliases] of Object.entries(COL_ALIASES)) {
    const idx = norm.findIndex((h, i) => aliases.includes(h) || aliases.includes(rawLower[i]));
    if (idx !== -1) map[key] = idx;
  }
  return map;
}

/**
 * Identify Kazakhstan POS / Accounting / Marketplace export source from raw headers.
 */
export function detectPosSource(headers) {
  const joined = (headers || []).map((h) => String(h || "").trim().toLowerCase()).join(" | ");
  if (/ordernum|dishname|dishamount|dishsumint|productcostbase|paytypes/.test(joined)) return "iiko / R-Keeper";
  if (/id_чека|позиция меню|сумма со скидкой|источник \(зал\/wolt\)/.test(joined)) return "Paloma365";
  if (/srid|дата выкупа|предмет \/ sku|комиссия мп %|рк затраты/.test(joined)) return "Wildberries / Ozon KZ";
  if (/комиссия kaspi|доставка kaspi|№ заказа.*наименование товара/.test(joined)) return "Kaspi Магазин";
  if (/номер документа|номенклатура|себестоимость списания|контрагент\/канал/.test(joined)) return "1С:Бухгалтерия РК";
  if (/чек №|товар \/ атауы|закуп \(себест\.\)|төлем түрі/.test(joined)) return "UMAG POS";
  if (/закуп usd|вес брутто \(кг\)|сатылды \(дана\)/.test(joined)) return "МойСклад / Импорт";
  if (/buy_usd|weight_kg/.test(joined)) return "FX / Import CSV";
  if (/kaspi/.test(joined)) return "Kaspi Pay / Магазин";
  return "Custom CSV/XLSX";
}

/**
 * Deterministically produce the strict Merux parser JSON column mapping for schema_mapping tasks.
 */
export function mapPosSchema(headers, sampleRows = []) {
  const cols = detectColumns(headers);
  const detectedSource = detectPosSource(headers);
  const keyNames = {
    id: "order_id",
    date: "date",
    sku: "sku",
    qty: "qty",
    price: cols.discount_pct !== undefined || cols.buy_usd !== undefined ? "list_price_kzt" : "price_kzt",
    rev_total: "rev_kzt",
    discount_pct: "discount_pct",
    discount_kzt: "discount_kzt",
    cogs_unit: "cogs_unit_kzt",
    cogs_total: "cogs_total_kzt",
    buy_usd: "buy_usd",
    buy_cny: "buy_cny",
    weight_kg: "weight_kg",
    status: "status",
    comm_pct: "fee_pct",
    fee_kzt: "fee_kzt",
    delivery_fee: "delivery_fee_kzt",
    deliv_unit: "deliv_unit_kzt",
    channel: "channel",
    ad_spend: "ad_spend_kzt"
  };

  const columnMapping = {};
  const mappedIndices = new Set();
  for (const [k, outName] of Object.entries(keyNames)) {
    if (cols[k] !== undefined) {
      columnMapping[outName] = headers[cols[k]];
      mappedIndices.add(cols[k]);
    }
  }

  const ignoredColumns = (headers || []).filter((_, i) => !mappedIndices.has(i));
  const missingRequired = [];
  if (cols.cogs_unit === undefined && cols.cogs_total === undefined && cols.buy_usd === undefined && cols.buy_cny === undefined) {
    missingRequired.push("cogs_unit_kzt");
  }
  if (cols.buy_usd !== undefined) missingRequired.push("usd_rate");
  if (cols.buy_cny !== undefined) missingRequired.push("cny_rate");
  if (cols.weight_kg !== undefined) missingRequired.push("cargo_per_kg");

  // Detect RU/KZ SKU synonym mix in sample rows
  let skuAliasWarning = null;
  if (cols.sku !== undefined && Array.isArray(sampleRows) && sampleRows.length >= 2) {
    const names = [...new Set(sampleRows.map((r) => String(r[cols.sku] || "").trim()).filter(Boolean))];
    const hasKz = names.some((n) => /[әғқңөұүһі]/i.test(n));
    const hasRu = names.some((n) => /[а-яё]/i.test(n) && !/[әғқңөұүһі]/i.test(n));
    if (hasKz && hasRu) {
      skuAliasWarning = `Обнаружен микс RU/KZ в названиях товаров («${names[0]}» / «${names[1]}») — требуется нормализация.`;
    }
  }

  return {
    detected_source: detectedSource,
    column_mapping: columnMapping,
    ignored_columns: ignoredColumns,
    sku_alias_warning: skuAliasWarning,
    missing_required_inputs: missingRequired
  };
}

/**
 * Extract prompt-level financial parameters deterministically:
 * - tax_pct (3% / 4%)
 * - usd_rate, cargo_per_kg, extra_ad_usd, extra_ad_kzt
 * - opex_kzt (rent, payroll/ФОТ, utilities/consumables)
 * - waste_kzt (spoilage / write-offs)
 * - actual_cash_kzt (physical cash count in register)
 * - stock_prepay_kzt, capex_kzt, receivables_kzt, owner_draw_kzt
 * - loan_interest_kzt (P&L) & loan_principal_kzt (Cash Flow only!)
 */
export function extractPromptFinanceParams(text) {
  const s = String(text || "").replace(/\u00a0/g, " ");
  const out = {};

  // 1. USD exchange rate
  const usdM = s.match(/(?:курс(?:\s+доллара|\s+usd|\s+\$)?|usd[\s_-]*rate|доллар\s+бағамы)\s*[:=—-]?\s*(\d[\d\s.,]*)/i);
  if (usdM) {
    const val = toNum(usdM[1]);
    if (val >= 100 && val <= 2000) out.usd_rate = val;
  }

  // 1b. CNY (Yuan) exchange rate
  const cnyM = s.match(/(?:курс\s+(?:юан[яей]|cny|¥)|cny[\s_-]*rate|юань\s+бағамы)\s*[:=—-]?\s*(\d[\d\s.,]*)/i);
  if (cnyM) {
    const val = toNum(cnyM[1]);
    if (val >= 10 && val <= 300) out.cny_rate = val;
  }

  // 2. Cargo rate per kg
  const cargoM = s.match(/(?:карго|cargo(?:\s+per\s+kg)?)\s*[:=—-]?\s*(\d[\d\s.,]*)/i);
  if (cargoM) {
    const val = toNum(cargoM[1]);
    if (val > 0 && val <= 50000) out.cargo_per_kg = val;
  }

  // 3. Physical cash in register (RU / KZ / EN)
  const cashM = s.match(/(?:в\s+кассе(?:\s+наличными)?(?:\s+лежит|\s+фактически)?|наличными\s+в\s+кассе|фактический\s+остаток\s+наличных|кассадағы\s+нақты\s+қолма-қол\s+ақша|кассада\s+(?:нақты\s+)?(?:қолма-қол\s+)?(?:бар|қалғаны|тұрғ[а-яәғқңөұүһі]+)?|кассадағы\s+қолма-қол|actual\s+(?:counted\s+)?cash\s+in\s+register|cash\s+in\s+register|physical\s+cash(?:\s+count)?)\s*[:=—-]?\s*(\d[\d\s]*)/i);
  if (cashM) {
    const val = toNum(cashM[1]);
    if (val > 0) out.actual_cash_kzt = val;
  }
  if (!out.actual_cash_kzt) {
    const cashKzAlt = s.match(/кассада[^0-9]{0,25}(\d[\d\s]{2,})\s*(?:₸|тг|тенге)/i);
    if (cashKzAlt) {
      const val = toNum(cashKzAlt[1]);
      if (val > 0) out.actual_cash_kzt = val;
    }
  }

  // 4. Tax % (RU / KZ / EN)
  const taxM = s.match(/(?:налог|салық|упрощ[её]нк[а-яё]*|оңайлатылған|ип\s*(?:упрощ[её]нк[а-яё]*)?|тоо|tax)[^0-9%]{0,30}(\d+(?:[.,]\d+)?)\s*%/i);
  if (taxM) {
    const val = toNum(taxM[1]);
    if (val > 0 && val <= 50) out.tax_pct = val;
  }

  // Split prompt into atomic clauses (keep existing priority intact!)
  const clauses = s
    .split(/[.!?;,\n]+|\s+и\s+(?=\d|\$)/i)
    .map((x) => x.trim())
    .filter(Boolean);

  let opexT = 0;
  let wasteT = 0;
  let extraAdUsd = 0;
  let extraAdKztT = 0;
  let stockPrepayT = 0;
  let capexT = 0;
  let receivablesT = 0;
  let ownerDrawT = 0;
  let loanInterestT = 0;
  let loanPrincipalT = 0;

  for (const clause of clauses) {
    if (/курс|карго|cargo|налог|салық|tax|в\s+кассе|кассада|оборот|выручк|түсім|cash\s+in\s+register/i.test(clause)) continue;

    const usdAmtM = clause.match(/\$\s*(\d[\d\s]*)|(\d[\d\s]*)\s*(?:\$|usd\b)/i);
    if (usdAmtM) {
      const usdVal = toNum(usdAmtM[1] || usdAmtM[2]);
      if (usdVal > 0 && /таргет|реклам|instagram|ads|маркет|жарнама/i.test(clause)) {
        extraAdUsd += usdVal;
        continue;
      }
    }

    const kztM = clause.match(/(\d[\d\s]{2,})\s*(?:₸|тг|тенге|kzt)/i);
    if (!kztM) continue;
    const val = toNum(kztM[1]);
    if (val <= 0) continue;
    const valT = toTiyn(val);

    if (/владелец\s+забрал|собственник\s+забрал|на\s+личные\s+нужды|личные\s+расходы\s+владельца|дивиденд|иесі\s+(?:өзіне|жеке\s+қажет[а-яёәғқңөұүһі]*|жеке)|owner\s+(?:draw|withdrew|took)|personal\s+withdrawal/i.test(clause)) {
      ownerDrawT += valT;
    } else if (/тело\s+(?:бизнес-?)?кредита|погашение\s+основного\s+долга|несие[а-яёәғқңөұүһі]*\s+негізгі\s+(?:борыш|қарыз)|loan\s+principal/i.test(clause)) {
      loanPrincipalT += valT;
    } else if (/проценты\s+по\s+кредиту|процент[а-я]*\s+банку|несие\s+пайызы|loan\s+interest/i.test(clause)) {
      loanInterestT += valT;
    } else if (/не\s+оплатили|отсрочк[а-яё]*|дебитор[а-яёәғқңөұүһі]*|клиенты-юрлица|төлеген\s+жоқ|кейінге\s+қалдыр|төлемді\s+кешіктір|receivable|unpaid\s+b2b|deferred/i.test(clause)) {
      receivablesT += valT;
    } else if (/предоплат|аванс[а-яё]*\s+за\s+нов|закуп\s+парти|новую\s+партию|весенн[а-яё]+\s+парти|парти[юяи]\s+товара|алдын\s+ала\s+төлем|жаңа\s+партия|жаңа\s+тауарға|stock\s+prepay|prepaid\s+(?:new\s+)?(?:inventory|stock|supplier)|advance\s+for\s+new/i.test(clause)) {
      stockPrepayT += valT;
    } else if (/(?:^|\s)купили\s+|capex|капитальн|оборудован|свет\s+и\s+касс|ремонт|стеллаж|кофемолк|аппарат|витрин|камер|стенд|подъ[её]мник|рохл|терминал|ларь|шкаф|отпаривател|жабдық|құрал-жабдық|equipment/i.test(clause)) {
      capexT += valT;
    } else if (/списан|просроч|порч|брак|waste|spoilage|write-?off|есептен\s+шығар|жарамсыз/i.test(clause)) {
      wasteT += valT;
    } else if (/таргет|реклам|instagram|ads|жарнама/i.test(clause)) {
      extraAdKztT += valT;
    } else if (/склад|аренд|фот|менеджер|бариста|админ|стилист|smm|зарплат|упаков|съёмк|съемк|коммунал|стакан|расход|жалдау|жалақы|тұрақты|басқа|прочее|opex|rent|payroll|utilities|other/i.test(clause)) {
      opexT += valT;
    }
  }

  if (opexT > 0) out.opex_kzt = fromTiyn0(opexT);
  if (wasteT > 0) out.waste_kzt = fromTiyn0(wasteT);
  if (extraAdUsd > 0) out.extra_ad_usd = extraAdUsd;
  if (extraAdKztT > 0) out.extra_ad_kzt = fromTiyn0(extraAdKztT);
  if (stockPrepayT > 0) out.stock_prepay_kzt = fromTiyn0(stockPrepayT);
  if (capexT > 0) out.capex_kzt = fromTiyn0(capexT);
  if (receivablesT > 0) out.receivables_kzt = fromTiyn0(receivablesT);
  if (ownerDrawT > 0) out.owner_draw_kzt = fromTiyn0(ownerDrawT);
  if (loanInterestT > 0) out.loan_interest_kzt = fromTiyn0(loanInterestT);
  if (loanPrincipalT > 0) out.loan_principal_kzt = fromTiyn0(loanPrincipalT);
  const totalNonPnl = fromTiyn0(stockPrepayT + capexT);
  if (totalNonPnl > 0) out.prepay_capex_kzt = totalNonPnl;

  return out;
}

function isReturnStatus(statusStr) {
  return /возврат|қайтару|қайтарыл|отмен|бас\s*тарт|күші\s*жойыл|return|refund|cancel/i.test(String(statusStr || ""));
}

function isCashChannel(channelStr) {
  return /налич|cash|қолма-қол/i.test(String(channelStr || ""));
}

function pushAnomaly(list, code, fields) {
  list.push({ code, type: code, ...fields });
}

/**
 * Deterministic Unit Economics / Break-Even & Target Margin Price Calculator.
 */
export function calcBreakEvenPrice({
  cogsUnit = 0,
  buyUsd = 0,
  usdRate = 0,
  weightKg = 0,
  cargoPerKg = 0,
  delivFee = 0,
  feePct = 0,
  taxPct = 0,
  adPct = 0,
  targetMarginPct = 0
} = {}) {
  const effectiveCogs = cogsUnit > 0
    ? round0(cogsUnit)
    : round0((Number(buyUsd) || 0) * (Number(usdRate) || 0) + (Number(weightKg) || 0) * (Number(cargoPerKg) || 0));
  const fixedPerOrder = effectiveCogs + (Number(delivFee) || 0);
  const totalVarPct = round2((Number(feePct) || 0) + (Number(taxPct) || 0) + (Number(adPct) || 0));
  const beDenom = 1 - totalVarPct / 100;
  const targetDenom = 1 - (totalVarPct + (Number(targetMarginPct) || 0)) / 100;

  if (beDenom <= 0) {
    return {
      ok: false,
      error: "Variable percentages >= 100% — break-even price is mathematically impossible.",
      cogs_unit_kzt: effectiveCogs,
      fixed_per_order_kzt: fixedPerOrder,
      total_var_pct: totalVarPct,
      break_even_price: null,
      target_price: null
    };
  }

  const breakEvenPrice = round0(fixedPerOrder / beDenom);
  const targetPrice = targetDenom > 0 && targetMarginPct > 0 ? round0(fixedPerOrder / targetDenom) : null;
  const targetUnitProfit = targetPrice !== null ? round0(targetPrice * (targetMarginPct / 100)) : null;

  return {
    ok: true,
    cogs_unit_kzt: effectiveCogs,
    deliv_fee_kzt: round0(delivFee),
    fixed_per_order_kzt: round0(fixedPerOrder),
    fee_pct: Number(feePct) || 0,
    tax_pct: Number(taxPct) || 0,
    ad_pct: Number(adPct) || 0,
    total_var_pct: totalVarPct,
    target_margin_pct: Number(targetMarginPct) || 0,
    break_even_price: breakEvenPrice,
    target_price: targetPrice,
    target_unit_profit_kzt: targetUnitProfit
  };
}

/**
 * Deterministic Kazakhstan Form 910.00 Tax Reserve, Seasonal Stress Test & Safe Dividends Calculator.
 */
export function calcForm910AndSafeDividends({
  decRev = 0,
  halfYearRev = 0,
  taxRate = 4,
  cashOnHand = 0,
  janDropPct = 0,
  gpPct = 40,
  janOpex = 0,
  safetyBuffer = 0
} = {}) {
  const tax910Reserve = round0((Number(halfYearRev) || 0) * ((Number(taxRate) || 0) / 100));
  const dropAbs = Math.abs(Number(janDropPct) || 0);
  const janRev = round0((Number(decRev) || 0) * (1 - dropAbs / 100));
  const janGrossProfit = round0(janRev * ((Number(gpPct) || 0) / 100));
  const janTax = round0(janRev * ((Number(taxRate) || 0) / 100));
  const janResult = round0(janGrossProfit - (Number(janOpex) || 0) - janTax);
  const janDeficitReserve = janResult < 0 ? Math.abs(janResult) : 0;
  const totalRequiredReserve = round0(tax910Reserve + janDeficitReserve + (Number(safetyBuffer) || 0));
  const rawFreeCash = round0((Number(cashOnHand) || 0) - totalRequiredReserve);
  const safeDividends = Math.max(0, rawFreeCash);

  return {
    tax_910_reserve_kzt: tax910Reserve,
    jan_forecast_rev_kzt: janRev,
    jan_gross_profit_kzt: janGrossProfit,
    jan_opex_kzt: round0(janOpex),
    jan_tax_kzt: janTax,
    jan_net_result_kzt: janResult,
    jan_deficit_reserve_kzt: janDeficitReserve,
    safety_buffer_kzt: round0(safetyBuffer),
    total_required_reserve_kzt: totalRequiredReserve,
    cash_on_hand_kzt: round0(cashOnHand),
    raw_free_cash_kzt: rawFreeCash,
    safe_dividends_kzt: safeDividends,
    dividends_allowed: rawFreeCash > 0
  };
}

/**
 * Deterministic What-If Scenario Calculator (Price/Volume elasticity, Annuity Loan P&L vs CF, Extra OpEx break-even).
 */
export function calcWhatIfScenario(params = {}) {
  if (params.kind === "price_volume") {
    const rev = Number(params.rev) || 0;
    const gp = Number(params.gp) || 0;
    const varTotal = Number(params.varTotal) || Math.max(0, rev - gp);
    const cogsShare = (Number(params.cogsSharePct) || 85) / 100;
    const feeShare = (Number(params.feeSharePct) || 15) / 100;
    const opex = Number(params.opex) || 0;
    const taxPct = (Number(params.taxPct) || 0) / 100;
    const priceDelta = (Number(params.priceDeltaPct) || 0) / 100;
    const volDelta = (Number(params.volDeltaPct) || 0) / 100; // negative e.g. -5%

    const curTax = round0(rev * taxPct);
    const curProfit = round0(gp - opex - curTax);

    const oldCogs = varTotal * cogsShare;
    const oldFees = varTotal * feeShare;
    const newRev = round0(rev * (1 + priceDelta) * (1 + volDelta));
    const newCogs = round0(oldCogs * (1 + volDelta));
    const newFees = round0(rev > 0 ? oldFees * (newRev / rev) : 0);
    const newGp = round0(newRev - newCogs - newFees);
    const newTax = round0(newRev * taxPct);
    const newProfit = round0(newGp - opex - newTax);
    const profitDelta = round0(newProfit - curProfit);

    return {
      kind: "price_volume",
      current_profit_kzt: curProfit,
      new_rev_kzt: newRev,
      new_cogs_kzt: newCogs,
      new_fees_kzt: newFees,
      new_gp_kzt: newGp,
      new_tax_kzt: newTax,
      new_profit_kzt: newProfit,
      profit_delta_kzt: profitDelta,
      verdict: profitDelta > 0 ? "PROFITABLE" : "UNPROFITABLE"
    };
  }

  if (params.kind === "loan_annuity") {
    const principal = Number(params.principal) || 0;
    const rawMonths = params.months !== undefined && params.months !== null && params.months !== "" ? Number(params.months) : 12;
    const months = Number.isFinite(rawMonths) ? Math.max(1, Math.round(rawMonths)) : 12;
    const annualRate = (Number(params.annualRatePct) || 0) / 100;
    const r = annualRate / 12;
    const annuity = r > 0
      ? round0((principal * (r * Math.pow(1 + r, months))) / (Math.pow(1 + r, months) - 1))
      : round0(principal / months);
    const month1Interest = round0(principal * r);
    const month1Principal = round0(annuity - month1Interest);
    const hasCurProfit =
      params.currentProfit !== undefined &&
      params.currentProfit !== null &&
      params.currentProfit !== "" &&
      Number.isFinite(Number(params.currentProfit));
    const curProfit = hasCurProfit ? Number(params.currentProfit) : null;
    return {
      kind: "loan_annuity",
      principal_kzt: round0(principal),
      months,
      annual_rate_pct: Number(params.annualRatePct) || 0,
      monthly_annuity_payment_kzt: annuity,
      month1_interest_pnl_kzt: month1Interest,
      month1_principal_cf_only_kzt: month1Principal,
      month1_pnl_after_interest_kzt: hasCurProfit ? round0(curProfit - month1Interest) : null,
      month1_cf_after_payment_kzt: hasCurProfit ? round0(curProfit - annuity) : null,
      flag: "LOAN_PRINCIPAL_NOT_PNL"
    };
  }

  if (params.kind === "extra_opex") {
    const rev = Number(params.rev) || 0;
    const gmPct = Number(params.grossMarginPct) || 0;
    const opex = Number(params.opex) || 0;
    const taxPct = Number(params.taxPct) || 0;
    const extraOpex = Number(params.extraOpex) || 0;
    const netMarginPerTengePct = round2(gmPct - taxPct);
    const curProfit = rev > 0 ? round0(rev * (gmPct / 100) - opex - rev * (taxPct / 100)) : null;
    const neededRev = netMarginPerTengePct > 0 ? round0(extraOpex / (netMarginPerTengePct / 100)) : null;
    const neededRevPct = neededRev !== null && rev > 0 ? round2((neededRev / rev) * 100) : null;
    return {
      kind: "extra_opex",
      current_profit_kzt: curProfit,
      extra_opex_kzt: round0(extraOpex),
      contribution_margin_after_tax_pct: netMarginPerTengePct,
      extra_rev_needed_kzt: neededRev,
      extra_rev_needed_pct: neededRevPct
    };
  }

  return null;
}

/**
 * Deterministically enrich an inline VERIFIED_METRICS_JSON (from chat message) with prompt-level
 * OpEx, tax, actual cash shortage, waste, stock prepay, CapEx, receivables, owner draw, and loan terms.
 */
export function computePnlFromInlineVerified(inlineMetrics, promptText = "") {
  if (!inlineMetrics || typeof inlineMetrics !== "object") return null;
  if (inlineMetrics.data_quality_alert) {
    return {
      ...inlineMetrics,
      pnl_net_profit: null,
      pnl_margin_pct: null,
      cash_flow: null
    };
  }
  const params = extractPromptFinanceParams(promptText);
  const revT = toTiyn(inlineMetrics.rev || 0);
  const cogsT = toTiyn(inlineMetrics.cogs || 0);
  const feesT = toTiyn(inlineMetrics.fees || 0);
  const delivT = toTiyn(inlineMetrics.deliv || 0);
  const adT = toTiyn(inlineMetrics.ad_kzt || 0) + toTiyn(params.extra_ad_kzt || 0);
  const taxPct = params.tax_pct ?? null;
  const taxT = taxPct !== null ? Math.round(revT * (taxPct / 100)) : 0;
  const opexT = toTiyn(params.opex_kzt || 0);
  const wasteT = toTiyn(params.waste_kzt || 0);
  const loanInterestT = toTiyn(params.loan_interest_kzt || 0);

  const cashPosT = toTiyn(inlineMetrics.cash_pos || 0);
  const actualCashT = params.actual_cash_kzt != null ? toTiyn(params.actual_cash_kzt) : null;
  const cashShortageT = actualCashT !== null && cashPosT > actualCashT ? (cashPosT - actualCashT) : 0;

  const pnlT = revT - cogsT - feesT - delivT - adT - taxT - opexT - wasteT - cashShortageT - loanInterestT;
  const stockPrepayT = toTiyn(params.stock_prepay_kzt || 0);
  const capexT = toTiyn(params.capex_kzt || 0);
  const receivablesT = toTiyn(params.receivables_kzt || 0);
  const ownerDrawT = toTiyn(params.owner_draw_kzt || 0);
  const loanPrincipalT = toTiyn(params.loan_principal_kzt || 0);
  const cfT = pnlT - stockPrepayT - capexT - receivablesT - ownerDrawT - loanPrincipalT;

  const anomalies = Array.isArray(inlineMetrics.anomalies) ? [...inlineMetrics.anomalies] : [];
  if (cashShortageT > 0 && !anomalies.some((a) => (a.code || a.type) === "CASH_SHORTAGE")) {
    pushAnomaly(anomalies, "CASH_SHORTAGE", {
      expected_cash_kzt: fromTiyn0(cashPosT),
      actual_cash_kzt: fromTiyn0(actualCashT),
      shortage_kzt: fromTiyn0(cashShortageT),
      note: `Cash shortage: expected ${fromTiyn0(cashPosT)} KZT vs actual ${fromTiyn0(actualCashT)} KZT (-${fromTiyn0(cashShortageT)} KZT).`
    });
  }
  if (ownerDrawT > 0 && !anomalies.some((a) => (a.code || a.type) === "OWNER_DRAW_NOT_EXPENSE")) {
    pushAnomaly(anomalies, "OWNER_DRAW_NOT_EXPENSE", {
      alias_code: "OWNER_DRAW_NOT_PNL",
      amount_kzt: fromTiyn0(ownerDrawT),
      note: `Owner draw (${fromTiyn0(ownerDrawT)} KZT) is NOT a P&L expense — deducted only from Cash Flow.`
    });
  }
  if (loanPrincipalT > 0 && !anomalies.some((a) => (a.code || a.type) === "LOAN_PRINCIPAL_NOT_PNL")) {
    pushAnomaly(anomalies, "LOAN_PRINCIPAL_NOT_PNL", {
      amount_kzt: fromTiyn0(loanPrincipalT),
      note: `Loan principal (${fromTiyn0(loanPrincipalT)} KZT) reduces Cash Flow only, NOT P&L.`
    });
  }
  if (cfT < 0 && !anomalies.some((a) => (a.code || a.type) === "CASH_GAP")) {
    pushAnomaly(anomalies, "CASH_GAP", {
      pnl_net_profit: fromTiyn0(pnlT),
      cash_flow: fromTiyn0(cfT),
      note: `Cash gap detected: Cash Flow is ${fromTiyn0(cfT)} KZT vs P&L ${fromTiyn0(pnlT)} KZT.`
    });
  }

  const rev = fromTiyn0(revT);
  const pnl = fromTiyn0(pnlT);
  const cf = fromTiyn0(cfT);

  return {
    ...inlineMetrics,
    rev,
    cogs: fromTiyn0(cogsT),
    fees: fromTiyn0(feesT),
    deliv: fromTiyn0(delivT),
    ad_kzt: fromTiyn0(adT),
    tax_pct: taxPct,
    tax_kzt: fromTiyn0(taxT),
    opex_kzt: fromTiyn0(opexT),
    waste_kzt: fromTiyn0(wasteT),
    cash_shortage_kzt: fromTiyn0(cashShortageT),
    loan_interest_kzt: fromTiyn0(loanInterestT),
    loan_principal_kzt: fromTiyn0(loanPrincipalT),
    stock_prepay_kzt: fromTiyn0(stockPrepayT),
    capex_kzt: fromTiyn0(capexT),
    receivables_kzt: fromTiyn0(receivablesT),
    owner_draw_kzt: fromTiyn0(ownerDrawT),
    pnl_net_profit: pnl,
    pnl_margin_pct: rev > 0 ? round2((pnl / rev) * 100) : 0,
    cash_flow: cf,
    pnl_summary: {
      tax_kzt: fromTiyn0(taxT),
      opex_kzt: fromTiyn0(opexT),
      waste_kzt: fromTiyn0(wasteT),
      cash_shortage_kzt: fromTiyn0(cashShortageT),
      net_profit_pnl: pnl,
      pnl_net_profit: pnl,
      pnl_margin_pct: rev > 0 ? round2((pnl / rev) * 100) : 0,
      stock_prepay_kzt: fromTiyn0(stockPrepayT),
      capex_kzt: fromTiyn0(capexT),
      receivables_kzt: fromTiyn0(receivablesT),
      owner_draw_kzt: fromTiyn0(ownerDrawT),
      loan_principal_kzt: fromTiyn0(loanPrincipalT),
      net_cash_flow: cf,
      cash_flow: cf,
      cash_gap_detected: cf < 0
    },
    anomalies
  };
}

/**
 * Main deterministic financial preprocessor (exact integer tiyn arithmetic).
 */
export function preprocessFinanceTable(headers, rows, options = {}) {
  const profile = options.businessProfile && typeof options.businessProfile === "object"
    ? options.businessProfile
    : null;
  const promptParams = options.promptText ? extractPromptFinanceParams(options.promptText) : {};

  const usdRate = options.usd_rate ?? promptParams.usd_rate ?? profile?.fx_defaults?.usd_rate ?? null;
  const cnyRate = options.cny_rate ?? promptParams.cny_rate ?? profile?.fx_defaults?.cny_rate ?? null;
  const cargoPerKg = options.cargo_per_kg ?? promptParams.cargo_per_kg ?? profile?.fx_defaults?.cargo_per_kg ?? null;
  const actualCashKzt = options.actual_cash_kzt ?? promptParams.actual_cash_kzt ?? null;
  const taxPct = options.tax_pct ?? promptParams.tax_pct ?? null;

  const cols = detectColumns(headers);
  const detectedPosSource = detectPosSource(headers);
  const anomalies = [];

  // 1. Filter empty rows & summary/total rows ("Итого", "Всего", "Барлығы", "Total") & deduplicate by ID
  const nonEmpty = (rows || []).filter(
    (r) => Array.isArray(r) && r.some((c) => String(c ?? "").trim() !== "") && !isSummaryRow(r)
  );
  const seenIds = new Set();
  const seenFull = new Set();
  const dedupedRows = [];
  let dupRemovedCount = 0;
  let dupRemovedRevT = 0;
  const dupIds = [];

  for (const r of nonEmpty) {
    const rowId = cols.id !== undefined ? String(r[cols.id] ?? "").trim() : "";
    const fullSig = r.map((c) => String(c ?? "").trim()).join("||");

    let isDup = false;
    if (rowId) {
      if (seenIds.has(rowId)) isDup = true;
      else seenIds.add(rowId);
    } else if (seenFull.has(fullSig)) {
      isDup = true;
    }
    seenFull.add(fullSig);

    if (isDup) {
      dupRemovedCount++;
      const status = cols.status !== undefined ? String(r[cols.status] ?? "") : "";
      if (!isReturnStatus(status)) {
        if (cols.rev_total !== undefined) {
          dupRemovedRevT += Math.max(0, toTiyn(toNum(r[cols.rev_total])));
        } else {
          const qty = cols.qty !== undefined ? toNum(r[cols.qty]) : 1;
          const listPrice = cols.price !== undefined ? toNum(r[cols.price]) : 0;
          const discPct = cols.discount_pct !== undefined ? toNum(r[cols.discount_pct]) : 0;
          const discKzt = cols.discount_kzt !== undefined ? toNum(r[cols.discount_kzt]) : 0;
          const salePrice = listPrice * (1 - discPct / 100);
          dupRemovedRevT += Math.max(0, toTiyn(qty * salePrice - discKzt));
        }
      }
      if (rowId) dupIds.push(rowId);
      continue;
    }
    dedupedRows.push(r);
  }

  if (dupRemovedCount > 0) {
    pushAnomaly(anomalies, "DUPLICATE_ROWS", {
      count: dupRemovedCount,
      duplicate_ids: [...new Set(dupIds)],
      dup_removed_rev: fromTiyn0(dupRemovedRevT),
      note: `Removed ${dupRemovedCount} duplicate row(s) (${[...new Set(dupIds)].join(", ") || "exact match"}), preventing ${fromTiyn0(dupRemovedRevT)} KZT fake revenue.`
    });
  }

  const hasFxCols = cols.buy_usd !== undefined || cols.buy_cny !== undefined || cols.weight_kg !== undefined;
  const hasCogsCol = cols.cogs_unit !== undefined || cols.cogs_total !== undefined || cols.buy_usd !== undefined || cols.buy_cny !== undefined;
  const missingParams = [];
  if (cols.buy_usd !== undefined && !usdRate) missingParams.push("usd_rate");
  if (cols.buy_cny !== undefined && !cnyRate) missingParams.push("cny_rate");
  if (cols.weight_kg !== undefined && cargoPerKg === null) missingParams.push("cargo_per_kg");

  // Anti-hallucination quality alert checks
  let dataQualityAlert = null;
  if (!hasCogsCol && dedupedRows.length > 0 && (cols.price !== undefined || cols.rev_total !== undefined)) {
    dataQualityAlert = "missing_cogs";
    missingParams.push("cogs_unit_kzt");
  } else if (hasFxCols && (missingParams.includes("usd_rate") || missingParams.includes("cny_rate") || missingParams.includes("cargo_per_kg"))) {
    dataQualityAlert = "missing_fx_cargo";
  } else if (
    (detectedPosSource === "Kaspi Магазин" || detectedPosSource === "Wildberries / Ozon KZ") &&
    cols.status === undefined &&
    dedupedRows.length > 0
  ) {
    dataQualityAlert = "missing_status";
    missingParams.push("status");
  }

  // Build lookup map from business_profile.sku_aliases (applied FIRST before generic normalization)
  const profileAliasMap = new Map();
  if (profile && profile.sku_aliases && typeof profile.sku_aliases === "object") {
    for (const [aliasRaw, canonicalRaw] of Object.entries(profile.sku_aliases)) {
      const k = String(aliasRaw || "").trim().toLowerCase();
      const v = String(canonicalRaw || "").trim();
      if (k && v) profileAliasMap.set(k, v);
    }
  }

  // Pre-build SKU alias merge map
  const rawSkuMeta = new Map();
  for (const r of dedupedRows) {
    const rawSku = cols.sku !== undefined ? String(r[cols.sku] ?? "").trim() : "Unknown";
    const profileMapped = profileAliasMap.get(rawSku.toLowerCase()) || rawSku;
    const listPrice = cols.price !== undefined ? toNum(r[cols.price]) : 0;
    if (!rawSkuMeta.has(rawSku)) {
      rawSkuMeta.set(rawSku, {
        rawSku,
        profileMapped,
        norm: normalizeSkuName(profileMapped),
        specs: extractSpecTokens(profileMapped),
        price: listPrice
      });
    }
  }
  const metaList = [...rawSkuMeta.values()];
  const rawToGroupKey = new Map();
  for (let i = 0; i < metaList.length; i++) {
    const cur = metaList[i];
    let assigned = cur.norm;
    for (let j = 0; j < i; j++) {
      const prev = metaList[j];
      const prevKey = rawToGroupKey.get(prev.rawSku);
      if (prev.norm === cur.norm) {
        assigned = prevKey;
        break;
      }
      if (cur.price > 0 && cur.price === prev.price && cur.specs.size > 0 && prev.specs.size > 0) {
        const sharesSpec = [...cur.specs].some((tok) => prev.specs.has(tok));
        if (sharesSpec) {
          assigned = prevKey;
          break;
        }
      }
    }
    rawToGroupKey.set(cur.rawSku, assigned);
  }

  // 2. Deterministic row-by-row aggregation in exact integer tiyns
  let totalRevT = 0;
  let totalCogsT = 0;
  let totalFeesT = 0;
  let totalDeliveryT = 0;
  let returnDeliveryLossT = 0;
  let csvAdSpendT = 0;

  const bySku = new Map();
  const bySkuChannel = new Map();
  const byChannel = new Map();

  for (const r of dedupedRows) {
    const rawSku = cols.sku !== undefined ? String(r[cols.sku] ?? "").trim() : "Unknown";
    const normSku = rawToGroupKey.get(rawSku) || normalizeSkuName(rawSku);
    const channel = cols.channel !== undefined ? String(r[cols.channel] ?? "").trim() || "Default" : "Default";
    const status = cols.status !== undefined ? String(r[cols.status] ?? "").trim() : "";
    const isRet = isReturnStatus(status);

    const qty = cols.qty !== undefined ? Math.max(0, toNum(r[cols.qty])) : 1;
    const listPrice = cols.price !== undefined ? toNum(r[cols.price]) : 0;
    const discPct = cols.discount_pct !== undefined ? toNum(r[cols.discount_pct]) : 0;
    const discKzt = cols.discount_kzt !== undefined ? toNum(r[cols.discount_kzt]) : 0;
    const salePrice = listPrice * (1 - discPct / 100);

    let cogsUnit = 0;
    let cogsRowTotal = null;
    let buyUsdVal = 0;
    let buyCnyVal = 0;
    if (cols.cogs_unit !== undefined) {
      cogsUnit = toNum(r[cols.cogs_unit]);
    } else if (cols.cogs_total !== undefined) {
      cogsRowTotal = toNum(r[cols.cogs_total]);
      cogsUnit = qty > 0 ? cogsRowTotal / qty : cogsRowTotal;
    } else if (hasFxCols) {
      buyUsdVal = cols.buy_usd !== undefined ? toNum(r[cols.buy_usd]) : 0;
      buyCnyVal = cols.buy_cny !== undefined ? toNum(r[cols.buy_cny]) : 0;
      const weightKg = cols.weight_kg !== undefined ? toNum(r[cols.weight_kg]) : 0;
      cogsUnit = (usdRate ? buyUsdVal * usdRate : 0) + (cnyRate ? buyCnyVal * cnyRate : 0) + (cargoPerKg !== null ? weightKg * cargoPerKg : 0);
    }

    let deliveryT = 0;
    if (cols.delivery_fee !== undefined) {
      deliveryT = toTiyn(toNum(r[cols.delivery_fee]));
    } else if (cols.deliv_unit !== undefined) {
      const ordersCnt = cols.orders_cnt !== undefined ? toNum(r[cols.orders_cnt]) : qty;
      deliveryT = toTiyn(ordersCnt * toNum(r[cols.deliv_unit]));
    }
    const adSpendT = cols.ad_spend !== undefined ? toTiyn(toNum(r[cols.ad_spend])) : 0;

    let revT = 0;
    let cogsT = 0;
    let feeT = 0;
    if (!isRet) {
      if (cols.rev_total !== undefined) {
        revT = Math.max(0, toTiyn(toNum(r[cols.rev_total])));
      } else {
        revT = Math.max(0, toTiyn(qty * salePrice - discKzt));
      }
      cogsT = cogsRowTotal !== null ? toTiyn(cogsRowTotal) : toTiyn(qty * cogsUnit);
      if (cols.fee_kzt !== undefined) {
        feeT = toTiyn(toNum(r[cols.fee_kzt]));
      } else if (cols.comm_pct !== undefined) {
        feeT = Math.round(revT * (toNum(r[cols.comm_pct]) / 100));
      }
    } else {
      returnDeliveryLossT += deliveryT;
    }

    const contributionT = revT - cogsT - feeT - deliveryT - adSpendT;

    totalRevT += revT;
    totalCogsT += cogsT;
    totalFeesT += feeT;
    totalDeliveryT += deliveryT;
    csvAdSpendT += adSpendT;

    if (!bySku.has(normSku)) {
      bySku.set(normSku, {
        norm_sku: normSku,
        display_name: rawSku,
        merged_aliases: new Set([rawSku]),
        qty_sold: 0,
        qty_returned: 0,
        revT: 0,
        cogsT: 0,
        feesT: 0,
        deliveryT: 0,
        returnDeliveryLossT: 0,
        adSpendT: 0,
        contributionT: 0,
        cogs_units: [],
        buy_usds: []
      });
    }
    const skuRec = bySku.get(normSku);
    skuRec.merged_aliases.add(rawSku);
    if (isRet) {
      skuRec.qty_returned += qty;
      skuRec.returnDeliveryLossT += deliveryT;
    } else {
      skuRec.qty_sold += qty;
    }
    skuRec.revT += revT;
    skuRec.cogsT += cogsT;
    skuRec.feesT += feeT;
    skuRec.deliveryT += deliveryT;
    skuRec.adSpendT += adSpendT;
    skuRec.contributionT += contributionT;
    if (cogsUnit > 0) skuRec.cogs_units.push(cogsUnit);
    if (buyUsdVal > 0) skuRec.buy_usds.push(buyUsdVal);

    const scKey = `${normSku}||${channel}`;
    if (!bySkuChannel.has(scKey)) {
      bySkuChannel.set(scKey, {
        sku: skuRec.display_name,
        norm_sku: normSku,
        channel,
        qty_sold: 0,
        revT: 0,
        cogsT: 0,
        feesT: 0,
        deliveryT: 0,
        adSpendT: 0,
        contributionT: 0
      });
    }
    const sc = bySkuChannel.get(scKey);
    if (!isRet) sc.qty_sold += qty;
    sc.revT += revT;
    sc.cogsT += cogsT;
    sc.feesT += feeT;
    sc.deliveryT += deliveryT;
    sc.adSpendT += adSpendT;
    sc.contributionT += contributionT;

    if (!byChannel.has(channel)) {
      byChannel.set(channel, {
        channel,
        revT: 0,
        cogsT: 0,
        feesT: 0,
        deliveryT: 0,
        adSpendT: 0,
        contributionT: 0,
        is_cash: isCashChannel(channel)
      });
    }
    const ch = byChannel.get(channel);
    ch.revT += revT;
    ch.cogsT += cogsT;
    ch.feesT += feeT;
    ch.deliveryT += deliveryT;
    ch.adSpendT += adSpendT;
    ch.contributionT += contributionT;
  }

  // If table had a COGS column header but every single row had 0/empty COGS while revenue > 0
  if (!dataQualityAlert && totalRevT > 0 && totalCogsT === 0 && !options.allowZeroCogs) {
    dataQualityAlert = "missing_cogs";
    if (!missingParams.includes("cogs_unit_kzt")) missingParams.push("cogs_unit_kzt");
  }

  // 3. Finalize SKU summaries, discovered aliases, baseline_cogs check & anomaly flags
  const skuSummary = [];
  const discoveredSkuAliases = {};
  const skuUnitCogs = {};
  const baselineCogs = profile?.baseline_cogs && typeof profile.baseline_cogs === "object"
    ? profile.baseline_cogs
    : {};

  for (const s of bySku.values()) {
    const totalUnits = s.qty_sold + s.qty_returned;
    const returnRatePct = totalUnits > 0 ? round2((s.qty_returned / totalUnits) * 100) : 0;
    const minCogs = s.cogs_units.length ? Math.min(...s.cogs_units) : 0;
    const maxCogs = s.cogs_units.length ? Math.max(...s.cogs_units) : 0;
    const cogsKztSpikePct = minCogs > 0 ? round2(((maxCogs - minCogs) / minCogs) * 100) : 0;

    // Cross-upload baseline COGS comparison
    const prevBaseline = Number(baselineCogs[s.norm_sku] || baselineCogs[s.display_name] || 0);
    const crossUploadSpikePct = prevBaseline > 0 && maxCogs > prevBaseline
      ? round2(((maxCogs - prevBaseline) / prevBaseline) * 100)
      : 0;

    const minUsd = s.buy_usds.length ? Math.min(...s.buy_usds) : 0;
    const maxUsd = s.buy_usds.length ? Math.max(...s.buy_usds) : 0;
    const usdSpikePct = minUsd > 0 ? round2(((maxUsd - minUsd) / minUsd) * 100) : 0;
    const effectiveSpikePct = Math.max(cogsKztSpikePct, usdSpikePct, crossUploadSpikePct);

    const aliasesArr = [...s.merged_aliases];
    if (aliasesArr.length > 1) {
      for (const a of aliasesArr) {
        if (a !== s.display_name) discoveredSkuAliases[a] = s.display_name;
      }
    }
    if (maxCogs > 0) skuUnitCogs[s.norm_sku] = round2(minCogs || maxCogs);

    const item = {
      sku: s.display_name,
      norm_sku: s.norm_sku,
      merged_aliases: aliasesArr,
      qty_sold: s.qty_sold,
      qty_returned: s.qty_returned,
      return_rate_pct: returnRatePct,
      rev: fromTiyn0(s.revT),
      cogs: fromTiyn0(s.cogsT),
      fees: fromTiyn0(s.feesT),
      delivery: fromTiyn0(s.deliveryT),
      return_delivery_loss: fromTiyn0(s.returnDeliveryLossT),
      ad_spend: fromTiyn0(s.adSpendT),
      contribution: fromTiyn0(s.contributionT)
    };
    skuSummary.push(item);

    if (!dataQualityAlert && item.contribution < 0) {
      pushAnomaly(anomalies, "NEGATIVE_MARGIN_SKU", {
        sku: item.sku,
        channel: "ALL",
        contribution: item.contribution,
        note: `SKU "${item.sku}" has negative contribution: ${item.contribution} KZT.`
      });
    }
    if (effectiveSpikePct > 15) {
      const fromCogs = crossUploadSpikePct > cogsKztSpikePct && prevBaseline > 0 ? prevBaseline : minCogs;
      pushAnomaly(anomalies, "COGS_SPIKE", {
        sku: item.sku,
        norm_sku: item.norm_sku,
        min_cogs: round2(fromCogs),
        max_cogs: round2(maxCogs),
        ...(minUsd > 0 ? { from_usd: round2(minUsd), to_usd: round2(maxUsd) } : {}),
        ...(crossUploadSpikePct > cogsKztSpikePct ? { source: "baseline_cogs" } : {}),
        spike_pct: effectiveSpikePct,
        merged_aliases: aliasesArr,
        note: minUsd > 0 && usdSpikePct >= Math.max(cogsKztSpikePct, crossUploadSpikePct)
          ? `Purchase USD price for "${item.sku}" spiked +${round0(usdSpikePct)}% ($${minUsd} -> $${maxUsd}; aliases: ${aliasesArr.join(" / ")}).`
          : `COGS for "${item.sku}" spiked +${round0(Math.max(cogsKztSpikePct, crossUploadSpikePct))}% (${round0(fromCogs)} -> ${round0(maxCogs)} KZT; aliases: ${aliasesArr.join(" / ")}).`
      });
    }
    if (returnRatePct > 20) {
      pushAnomaly(anomalies, "HIGH_RETURN_RATE", {
        sku: item.sku,
        return_rate_pct: returnRatePct,
        qty_returned: s.qty_returned,
        qty_sold: s.qty_sold,
        note: `SKU "${item.sku}" has high return rate: ${returnRatePct}%.`
      });
    }
  }

  const negativeSkuChannels = [];
  if (!dataQualityAlert) {
    for (const sc of bySkuChannel.values()) {
      const contrib = fromTiyn0(sc.contributionT);
      if (contrib < 0) {
        negativeSkuChannels.push({ sku: sc.sku, channel: sc.channel, contribution: contrib });
        const wholeSkuAnom = anomalies.find((a) => a.code === "NEGATIVE_MARGIN_SKU" && a.sku === sc.sku && a.channel === "ALL");
        if (wholeSkuAnom) {
          wholeSkuAnom.channel = sc.channel;
          wholeSkuAnom.note = `SKU "${sc.sku}" via "${sc.channel}" has negative contribution: ${wholeSkuAnom.contribution} KZT.`;
        } else {
          pushAnomaly(anomalies, "NEGATIVE_MARGIN_SKU", {
            sku: sc.sku,
            channel: sc.channel,
            contribution: contrib,
            note: `"${sc.sku}" via "${sc.channel}" has negative contribution: ${contrib} KZT.`
          });
        }
      }
    }
  }

  if (returnDeliveryLossT > 0) {
    pushAnomaly(anomalies, "RETURN_DELIVERY_LOSS", {
      amount: fromTiyn0(returnDeliveryLossT),
      note: `Non-refundable delivery loss on returned orders: ${fromTiyn0(returnDeliveryLossT)} KZT.`
    });
  }

  const channels = [...byChannel.values()].map((c) => ({
    channel: c.channel,
    is_cash: c.is_cash,
    rev: fromTiyn0(c.revT),
    cogs: fromTiyn0(c.cogsT),
    fees: fromTiyn0(c.feesT),
    delivery: fromTiyn0(c.deliveryT),
    ad_spend: fromTiyn0(c.adSpendT),
    contribution: fromTiyn0(c.contributionT)
  }));

  const cashChannelRevT = [...byChannel.values()].filter((c) => c.is_cash).reduce((a, c) => a + c.revT, 0);
  const actualCashT = actualCashKzt !== null ? toTiyn(actualCashKzt) : null;
  const cashShortageT = actualCashT !== null && cashChannelRevT > 0 ? cashChannelRevT - actualCashT : null;
  const cashShortageLossT = cashShortageT !== null && cashShortageT > 0 ? cashShortageT : 0;

  if (cashShortageLossT > 0) {
    pushAnomaly(anomalies, "CASH_SHORTAGE", {
      expected_cash_kzt: fromTiyn0(cashChannelRevT),
      actual_cash_kzt: fromTiyn0(actualCashT),
      shortage_kzt: fromTiyn0(cashShortageLossT),
      note: `Cash register shortage: expected ${fromTiyn0(cashChannelRevT)} KZT vs physical ${fromTiyn0(actualCashT)} KZT (-${fromTiyn0(cashShortageLossT)} KZT).`
    });
  }

  // 4. P&L vs Cash Flow separation in integer tiyns
  const extraAdUsd = options.extra_ad_usd ?? promptParams.extra_ad_usd ?? 0;
  const extraAdKztT = toTiyn(options.extra_ad_kzt ?? promptParams.extra_ad_kzt ?? 0) + (extraAdUsd && usdRate ? toTiyn(extraAdUsd * usdRate) : 0);
  const totalAdCombinedT = csvAdSpendT + extraAdKztT;

  const grossProfitT = totalRevT - totalCogsT - totalFeesT;
  const operatingBeforeOpexT = totalRevT - totalCogsT - totalFeesT - totalDeliveryT - csvAdSpendT;
  const estimatedTaxT = taxPct !== null ? Math.round(totalRevT * (taxPct / 100)) : 0;
  const opexT = toTiyn(options.opex_kzt ?? promptParams.opex_kzt ?? 0);
  const wasteT = toTiyn(options.waste_kzt ?? promptParams.waste_kzt ?? 0);
  const loanInterestT = toTiyn(options.loan_interest_kzt ?? promptParams.loan_interest_kzt ?? 0);

  const stockPrepayT = toTiyn(options.stock_prepay_kzt ?? promptParams.stock_prepay_kzt ?? 0);
  const capexT = toTiyn(options.capex_kzt ?? promptParams.capex_kzt ?? 0);
  const legacyPrepayCapexT = toTiyn(options.prepay_capex_kzt ?? promptParams.prepay_capex_kzt ?? 0);
  const effectiveStockAndCapexT = (stockPrepayT + capexT) > 0 ? (stockPrepayT + capexT) : legacyPrepayCapexT;
  const receivablesT = toTiyn(options.receivables_kzt ?? promptParams.receivables_kzt ?? 0);
  const ownerDrawT = toTiyn(options.owner_draw_kzt ?? promptParams.owner_draw_kzt ?? 0);
  const loanPrincipalT = toTiyn(options.loan_principal_kzt ?? promptParams.loan_principal_kzt ?? 0);

  // P&L Net Profit (null if data_quality_alert blocks honest calculation!)
  const pnlNetProfit = dataQualityAlert
    ? null
    : fromTiyn0(operatingBeforeOpexT - extraAdKztT - estimatedTaxT - opexT - wasteT - cashShortageLossT - loanInterestT);
  const totalRev = fromTiyn0(totalRevT);
  const pnlMarginPct = dataQualityAlert
    ? null
    : (totalRev > 0 ? round2((pnlNetProfit / totalRev) * 100) : 0);

  const cashFlow = dataQualityAlert
    ? null
    : fromTiyn0(
        toTiyn(pnlNetProfit) - effectiveStockAndCapexT - receivablesT - ownerDrawT - loanPrincipalT
      );

  if (ownerDrawT > 0) {
    pushAnomaly(anomalies, "OWNER_DRAW_NOT_EXPENSE", {
      alias_code: "OWNER_DRAW_NOT_PNL",
      amount_kzt: fromTiyn0(ownerDrawT),
      note: `Owner personal withdrawal (${fromTiyn0(ownerDrawT)} KZT) is dividends/equity draw — excluded from P&L expenses and deducted only from Cash Flow.`
    });
  }

  if (loanPrincipalT > 0) {
    pushAnomaly(anomalies, "LOAN_PRINCIPAL_NOT_PNL", {
      amount_kzt: fromTiyn0(loanPrincipalT),
      note: `Loan principal repayment (${fromTiyn0(loanPrincipalT)} KZT) reduces Cash Flow only and is NOT an operating P&L expense.`
    });
  }

  if (!dataQualityAlert && cashFlow < 0) {
    pushAnomaly(anomalies, "CASH_GAP", {
      pnl_net_profit: pnlNetProfit,
      cash_flow: cashFlow,
      stock_prepay_kzt: fromTiyn0(stockPrepayT),
      capex_kzt: fromTiyn0(capexT),
      receivables_kzt: fromTiyn0(receivablesT),
      owner_draw_kzt: fromTiyn0(ownerDrawT),
      loan_principal_kzt: fromTiyn0(loanPrincipalT),
      note: `Cash gap detected: Cash Flow is ${cashFlow} KZT despite P&L result of ${pnlNetProfit} KZT.`
    });
  }

  if (dataQualityAlert) {
    pushAnomaly(anomalies, "DATA_QUALITY_ALERT", {
      alert: dataQualityAlert,
      missing_required_inputs: [...new Set(missingParams)],
      note: `Cannot compute reliable Net Profit (${dataQualityAlert}). Missing inputs: ${[...new Set(missingParams)].join(", ")}.`
    });
  }

  return {
    rows_input: nonEmpty.length,
    rows_deduped: dedupedRows.length,
    dup_removed_count: dupRemovedCount,
    dup_removed_rev: fromTiyn0(dupRemovedRevT),
    detected_pos_source: detectedPosSource,
    data_quality_alert: dataQualityAlert,
    missing_required_inputs: [...new Set(missingParams)],
    discovered_sku_aliases: discoveredSkuAliases,
    sku_unit_cogs: skuUnitCogs,
    rev: totalRev,
    cogs: dataQualityAlert === "missing_cogs" || dataQualityAlert === "missing_fx_cargo" ? null : fromTiyn0(totalCogsT),
    fees: fromTiyn0(totalFeesT),
    deliv: fromTiyn0(totalDeliveryT),
    return_deliv_loss: fromTiyn0(returnDeliveryLossT),
    ad_kzt: fromTiyn0(totalAdCombinedT),
    tax_kzt: fromTiyn0(estimatedTaxT),
    opex_kzt: fromTiyn0(opexT),
    waste_kzt: fromTiyn0(wasteT),
    cash_shortage_kzt: fromTiyn0(cashShortageLossT),
    loan_interest_kzt: fromTiyn0(loanInterestT),
    loan_principal_kzt: fromTiyn0(loanPrincipalT),
    pnl_net_profit: pnlNetProfit,
    pnl_margin_pct: pnlMarginPct,
    stock_prepay_kzt: fromTiyn0(stockPrepayT),
    capex_kzt: fromTiyn0(capexT),
    receivables_kzt: fromTiyn0(receivablesT),
    owner_draw_kzt: fromTiyn0(ownerDrawT),
    cash_flow: cashFlow,
    params_used: {
      usd_rate: usdRate,
      cny_rate: cnyRate,
      cargo_per_kg: cargoPerKg,
      tax_pct: taxPct,
      actual_cash_kzt: actualCashKzt,
      missing_params: [...new Set(missingParams)]
    },
    totals: {
      total_rev: totalRev,
      total_cogs: dataQualityAlert === "missing_cogs" || dataQualityAlert === "missing_fx_cargo" ? null : fromTiyn0(totalCogsT),
      total_fees: fromTiyn0(totalFeesT),
      total_delivery: fromTiyn0(totalDeliveryT),
      return_delivery_loss: fromTiyn0(returnDeliveryLossT),
      total_ad: fromTiyn0(csvAdSpendT),
      total_ad_with_external: fromTiyn0(totalAdCombinedT),
      gross_profit: dataQualityAlert ? null : fromTiyn0(grossProfitT),
      contribution_after_delivery_ad: dataQualityAlert ? null : fromTiyn0(operatingBeforeOpexT),
      estimated_tax_kzt: taxPct !== null ? fromTiyn0(estimatedTaxT) : null,
      cash_channel_rev: fromTiyn0(cashChannelRevT),
      cash_shortage_kzt: cashShortageT !== null ? fromTiyn0(cashShortageT) : null
    },
    pnl_summary: {
      contribution_after_delivery_ad: dataQualityAlert ? null : fromTiyn0(operatingBeforeOpexT),
      opex_kzt: fromTiyn0(opexT),
      waste_kzt: fromTiyn0(wasteT),
      extra_ad_kzt: fromTiyn0(extraAdKztT),
      cash_shortage_kzt: fromTiyn0(cashShortageLossT),
      loan_interest_kzt: fromTiyn0(loanInterestT),
      tax_kzt: fromTiyn0(estimatedTaxT),
      net_profit_pnl: pnlNetProfit,
      pnl_net_profit: pnlNetProfit,
      pnl_margin_pct: pnlMarginPct,
      stock_prepay_kzt: fromTiyn0(stockPrepayT),
      capex_kzt: fromTiyn0(capexT),
      prepayments_and_capex_kzt: fromTiyn0(effectiveStockAndCapexT),
      receivables_kzt: fromTiyn0(receivablesT),
      owner_draw_kzt: fromTiyn0(ownerDrawT),
      loan_principal_kzt: fromTiyn0(loanPrincipalT),
      net_cash_flow: cashFlow,
      cash_flow: cashFlow,
      cash_gap_detected: cashFlow !== null && cashFlow < 0
    },
    by_sku: skuSummary.sort((a, b) => b.rev - a.rev),
    by_channel: channels.sort((a, b) => b.rev - a.rev),
    negative_sku_channels: negativeSkuChannels,
    anomalies
  };
}

/**
 * Post-response numeric consistency checker:
 * Scans LLM reply for key deterministic metrics (within +-1% tolerance).
 * If any deterministic target figure is missing or drifted, appends a compact code-verified block.
 */
function extractNumbersFromText(text) {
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
  const tol = Math.max(10, Math.abs(target) * tolRatio);
  return nums.some((n) => Math.abs(n - target) <= tol);
}

function fmtKzt(n) {
  return Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₸";
}

export function validateMathConsistency(reply, verifiedMetrics, lang = "RU") {
  const text = String(reply || "");
  if (!text || !verifiedMetrics || typeof verifiedMetrics !== "object") {
    return { ok: true, reply: text, drifted: [] };
  }
  if (verifiedMetrics.data_quality_alert) {
    return { ok: true, reply: text, drifted: [] };
  }

  const nums = extractNumbersFromText(text);
  const drifted = [];
  const checks = [];

  if (typeof verifiedMetrics.pnl_net_profit === "number") {
    checks.push({ key: "pnl_net_profit", labelRu: "Чистая прибыль (P&L)", labelKz: "Таза пайда (P&L)", labelEn: "Net Profit (P&L)", val: verifiedMetrics.pnl_net_profit });
  }
  if (typeof verifiedMetrics.cash_flow === "number" && (
    verifiedMetrics.cash_flow !== verifiedMetrics.pnl_net_profit ||
    verifiedMetrics.cash_flow < 0
  )) {
    checks.push({ key: "cash_flow", labelRu: "Чистый Cash Flow", labelKz: "Таза Cash Flow", labelEn: "Net Cash Flow", val: verifiedMetrics.cash_flow });
  }
  if (typeof verifiedMetrics.break_even_price === "number") {
    checks.push({ key: "break_even_price", labelRu: "Цена безубыточности (Break-even)", labelKz: "Шығынсыздық бағасы (Break-even)", labelEn: "Break-even Price", val: verifiedMetrics.break_even_price });
  }
  if (typeof verifiedMetrics.target_price === "number") {
    checks.push({ key: "target_price", labelRu: "Целевая цена", labelKz: "Мақсатты баға", labelEn: "Target Price", val: verifiedMetrics.target_price });
  }
  if (typeof verifiedMetrics.tax_910_reserve_kzt === "number") {
    checks.push({ key: "tax_910_reserve_kzt", labelRu: "Резерв налога 910.00", labelKz: "910.00 салық резерві", labelEn: "Form 910.00 Tax Reserve", val: verifiedMetrics.tax_910_reserve_kzt });
  }
  if (typeof verifiedMetrics.raw_free_cash_kzt === "number") {
    checks.push({ key: "safe_dividends_kzt", labelRu: "Свободный остаток / Безопасные дивиденды", labelKz: "Бос қалдық / Қауіпсіз дивиденд", labelEn: "Free Cash / Safe Dividends", val: verifiedMetrics.raw_free_cash_kzt });
  }
  if (typeof verifiedMetrics.month1_interest_pnl_kzt === "number") {
    checks.push({ key: "month1_interest_pnl_kzt", labelRu: "Проценты 1-го мес. (P&L)", labelKz: "1-ай пайызы (P&L)", labelEn: "Month-1 Interest (P&L)", val: verifiedMetrics.month1_interest_pnl_kzt });
  }
  if (typeof verifiedMetrics.monthly_annuity_payment_kzt === "number") {
    checks.push({ key: "monthly_annuity_payment_kzt", labelRu: "Аннуитетный платёж (Cash Flow)", labelKz: "Аннуитет төлемі (Cash Flow)", labelEn: "Monthly Payment (Cash Flow)", val: verifiedMetrics.monthly_annuity_payment_kzt });
  }
  if (typeof verifiedMetrics.extra_rev_needed_kzt === "number") {
    checks.push({ key: "extra_rev_needed_kzt", labelRu: "Необходимая доп. выручка", labelKz: "Қосымша қажетті түсім", labelEn: "Required Extra Revenue", val: verifiedMetrics.extra_rev_needed_kzt });
  }
  if (typeof verifiedMetrics.new_profit_kzt === "number") {
    checks.push({ key: "new_profit_kzt", labelRu: "Новая чистая прибыль", labelKz: "Жаңа таза пайда", labelEn: "New Net Profit", val: verifiedMetrics.new_profit_kzt });
  }

  for (const c of checks) {
    // Allow matching either raw_free_cash_kzt or safe_dividends_kzt (0 when negative)
    if (c.key === "safe_dividends_kzt") {
      if (!hasNumberNear(nums, c.val, 0.01) && !hasNumberNear(nums, Math.abs(c.val), 0.01)) {
        drifted.push(c);
      }
      continue;
    }
    if (!hasNumberNear(nums, c.val, 0.01)) {
      drifted.push(c);
    }
  }

  if (!drifted.length) {
    return { ok: true, reply: text, drifted: [] };
  }

  const L = String(lang || "RU").toUpperCase();
  const header = L === "KZ"
    ? "\n\n---\n**Кодпен тексерілген нақты есеп (Merux Math Engine):**"
    : L === "EN"
    ? "\n\n---\n**Code-Verified Reconciliation (Merux Math Engine):**"
    : "\n\n---\n**Сверка точных цифр (Merux Math Engine):**";

  const rowsText = drifted.map((d) => {
    const lbl = L === "KZ" ? d.labelKz : L === "EN" ? d.labelEn : d.labelRu;
    return `- ${lbl}: **${fmtKzt(d.val)}**`;
  });

  return {
    ok: false,
    drifted: drifted.map((d) => d.key),
    reply: `${text}${header}\n${rowsText.join("\n")}`
  };
}
