/**
 * Merux Deterministic Finance Preprocessor (Zero-Dependency ESM)
 * - Auto-detects RU / KZ / EN columns across Kaspi, HoReCa/POS, and FX/Import tables
 * - Deduplicates rows by order_id / batch_id and logs DUPLICATE_ROWS
 * - Merges RU/KZ SKU synonyms via bilingual stem canonicalization + price/model-token affinity
 * - Extracts all 10 prompt-level parameters (tax 3%/4%, USD+cargo, OpEx, waste, cash count,
 *   stock prepay, CapEx, B2B receivables, and owner_draw)
 * - Strictly separates P&L (`pnl_net_profit`) from Cash Flow (`cash_flow`)
 * - Flags: DUPLICATE_ROWS, NEGATIVE_MARGIN_SKU, COGS_SPIKE, RETURN_DELIVERY_LOSS,
 *   CASH_SHORTAGE, CASH_GAP, OWNER_DRAW_NOT_EXPENSE, HIGH_RETURN_RATE
 */

const COL_ALIASES = {
  id: ["order_id", "batch_id", "id", "номер заказа", "номер партии", "тапсырыс"],
  date: ["date", "period", "дата", "период", "күні", "кезең"],
  sku: ["sku", "item", "product", "product / service", "товар", "позиция", "наименование", "тауар"],
  channel: ["channel", "pay_method", "payment method", "method", "канал", "способ оплаты", "төлем әдісі"],
  status: ["status", "payment status", "статус", "мәртебесі"],
  qty: ["qty", "qty_sold", "quantity", "кол-во", "количество", "саны"],
  price: ["price", "price_kzt", "unit price", "unit_price", "list_price_kzt", "list_price", "цена", "бағасы"],
  discount_pct: ["discount_pct", "disc_pct", "скидка %", "скидка_pct"],
  discount_kzt: ["discount", "discount_kzt", "скидка", "скидка (₸)", "жеңілдік"],
  cogs_unit: ["cogs_unit_kzt", "cogs_unit", "unit_cost", "unit cost", "cost", "себестоимость", "өзіндік құн"],
  buy_usd: ["buy_usd", "cost_usd", "purchase_usd", "закуп_usd"],
  weight_kg: ["weight_kg", "weight", "вес", "вес_кг", "салмағы"],
  comm_pct: ["comm_pct", "fee_pct", "commission_pct", "комиссия %", "комиссия_pct"],
  fee_kzt: ["fee", "fee_kzt", "commission_kzt", "комиссия", "комиссия (₸)"],
  deliv_unit: ["deliv_unit_kzt", "deliv_unit", "delivery_unit_kzt", "доставка_ед"],
  orders_cnt: ["orders_cnt", "orders", "order_count", "заказов"],
  delivery_fee: ["delivery_fee_kzt", "delivery_fee", "delivery_kzt", "доставка"],
  ad_spend: ["ad_spend_kzt", "ad_spend", "ads_kzt", "реклама", "таргет"]
};

// Bilingual KZ -> RU canonical retail dictionary for deterministic RU/KZ SKU unification
const KZ_TO_RU_PHRASES = [
  [/шаш\s+қию/gi, "стрижка"],
  [/сиыр\s+еті/gi, "говядина мякоть"],
  [/қой\s+еті/gi, "баранина"],
  [/тауық\s+еті/gi, "курица"]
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

function toNum(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const cleaned = String(v ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/[₸$€%\s]/g, "")
    .replace(/,/g, ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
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
 *   when bilingual equivalents reorder words (e.g., "Жүн костюм" <-> "Костюм шерстяной",
 *   "C дәрумені сарысуы" <-> "Сыворотка Витамин C", "25 Эквадор раушаны" <-> "Букет 25 роз Эквадор").
 */
export function normalizeSkuName(raw) {
  let s = String(raw || "").trim().toLowerCase().replace(/ё/g, "е");
  const promoTags = [];

  s = s.replace(/\(([^)]*)\)/g, (full, inner) => {
    const cleanInner = inner.trim();
    if (/акция|0-0-|promo/i.test(cleanInner)) {
      promoTags.push(`(${cleanInner})`);
      return " ";
    }
    // Keep standalone measurement units like "(4л)", "(кг)", "(500мл)"
    if (/^(\d+\s*)?(мл|л|г|гр|кг|шт|ml|g|kg|l)$/i.test(cleanInner)) {
      return ` ${cleanInner} `;
    }
    return " ";
  });

  // Collapse space before measurement units ("350 мл" -> "350мл", "4 л" -> "4л")
  s = s.replace(/(\d+)\s+(мл|л|г|гр|кг|шт|ml|g|kg|mah|w|v)\b/gi, "$1$2");

  // Normalize hyphens between words ("робот-пылесос" -> "робот пылесос") while keeping specs like "5w-30", "0-0-24"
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

/**
 * Extract distinctive model/spec tokens (e.g. "s10", "5w-30", "3в1", "21v", "350мл")
 * for secondary price+spec synonym verification.
 */
function extractSpecTokens(raw) {
  const s = String(raw || "").toLowerCase().replace(/(\d+)\s+(мл|л|г|гр|кг|ml|g|kg|v|w)\b/gi, "$1$2");
  const matches = s.match(/\b(?:[a-z]+\d+[a-z0-9-]*|\d+[a-zа-я]+\d*[a-z0-9-]*|brushless)\b/gi) || [];
  return new Set(matches.map((m) => m.toLowerCase()));
}

export function detectColumns(headers) {
  const norm = headers.map((h) => String(h || "").trim().toLowerCase().replace(/\s*\(₸\)\s*/g, "").trim());
  const map = {};
  for (const [key, aliases] of Object.entries(COL_ALIASES)) {
    const idx = norm.findIndex((h) => aliases.includes(h));
    if (idx !== -1) map[key] = idx;
  }
  return map;
}

/**
 * Extract all 10 prompt-level financial parameters deterministically:
 * - tax_pct (3% / 4%)
 * - usd_rate, cargo_per_kg, extra_ad_usd
 * - opex_kzt (rent, payroll/FOT, utilities/consumables)
 * - waste_kzt (spoilage / write-offs)
 * - actual_cash_kzt (physical cash count in register)
 * - stock_prepay_kzt (inventory prepayment — Cash Flow only, NOT P&L)
 * - capex_kzt (equipment / furniture / machinery purchases — Cash Flow only, NOT P&L)
 * - receivables_kzt (unpaid B2B invoices / deferred payment — Cash Flow only, NOT P&L)
 * - owner_draw_kzt (owner personal withdrawal / dividends — Cash Flow only, NOT P&L!)
 */
export function extractPromptFinanceParams(text) {
  const s = String(text || "").replace(/\u00a0/g, " ");
  const out = {};

  // 1. USD exchange rate
  const usdM = s.match(/(?:курс(?:\s+доллара|\s+usd|\s+\$)?|usd[\s_-]*rate)\s*[:=—-]?\s*(\d[\d\s.,]*)/i);
  if (usdM) {
    const val = toNum(usdM[1]);
    if (val >= 100 && val <= 2000) out.usd_rate = val;
  }

  // 2. Cargo rate per kg
  const cargoM = s.match(/(?:карго|cargo(?:\s+per\s+kg)?)\s*[:=—-]?\s*(\d[\d\s.,]*)/i);
  if (cargoM) {
    const val = toNum(cargoM[1]);
    if (val > 0 && val <= 50000) out.cargo_per_kg = val;
  }

  // 3. Physical cash in register
  const cashM = s.match(/(?:в\s+кассе(?:\s+наличными)?(?:\s+лежит|\s+фактически)?|наличными\s+в\s+кассе|фактический\s+остаток\s+наличных)\s*[:=—-]?\s*(\d[\d\s]*)/i);
  if (cashM) {
    const val = toNum(cashM[1]);
    if (val > 0) out.actual_cash_kzt = val;
  }

  // 4. Tax %
  const taxM = s.match(/(?:налог|салық|tax)[^0-9%]{0,30}(\d+(?:[.,]\d+)?)\s*%/i);
  if (taxM) {
    const val = toNum(taxM[1]);
    if (val > 0 && val <= 50) out.tax_pct = val;
  }

  // Split prompt into atomic clauses by period, comma, semicolon, newline, or " и " when followed by a number/$
  const clauses = s
    .split(/[.!?;,\n]+|\s+и\s+(?=\d|\$)/i)
    .map((x) => x.trim())
    .filter(Boolean);

  let opexKzt = 0;
  let wasteKzt = 0;
  let extraAdUsd = 0;
  let extraAdKzt = 0;
  let stockPrepayKzt = 0;
  let capexKzt = 0;
  let receivablesKzt = 0;
  let ownerDrawKzt = 0;

  for (const clause of clauses) {
    if (/курс|карго|cargo|налог|салық|tax|в\s+кассе|оборот|выручк/i.test(clause)) continue;

    const usdAmtM = clause.match(/\$\s*(\d[\d\s]*)|(\d[\d\s]*)\s*(?:\$|usd\b)/i);
    if (usdAmtM) {
      const usdVal = toNum(usdAmtM[1] || usdAmtM[2]);
      if (usdVal > 0 && /таргет|реклам|instagram|ads|маркет/i.test(clause)) {
        extraAdUsd += usdVal;
        continue;
      }
    }

    const kztM = clause.match(/(\d[\d\s]{2,})\s*(?:₸|тг|тенге|kzt)/i);
    if (!kztM) continue;
    const val = toNum(kztM[1]);
    if (val <= 0) continue;

    if (/владелец\s+забрал|собственник\s+забрал|на\s+личные\s+нужды|личные\s+расходы\s+владельца|дивиденд/i.test(clause)) {
      ownerDrawKzt += val;
    } else if (/не\s+оплатили|отсрочк[аи]\s+платежа|дебиторск|клиенты-юрлица/i.test(clause)) {
      receivablesKzt += val;
    } else if (/предоплат|закуп\s+парти|новую\s+партию|весенн\w+\s+парти|парти[юяи]\s+товара/i.test(clause)) {
      stockPrepayKzt += val;
    } else if (/(?:^|\s)купили\s+|capex|капитальн|оборудован|свет\s+и\s+касс|ремонт|стеллаж|кофемолк|аппарат|витрин|камер|стенд|подъ[её]мник|рохл|терминал|ларь|шкаф|отпаривател/i.test(clause)) {
      capexKzt += val;
    } else if (/списан|просроч|порч|брак|waste/i.test(clause)) {
      wasteKzt += val;
    } else if (/таргет|реклам|instagram|ads/i.test(clause)) {
      extraAdKzt += val;
    } else if (/склад|аренд|фот|менеджер|бариста|админ|стилист|smm|зарплат|упаков|съёмк|съемк|коммунал|стакан|расход/i.test(clause)) {
      opexKzt += val;
    }
  }

  if (opexKzt > 0) out.opex_kzt = opexKzt;
  if (wasteKzt > 0) out.waste_kzt = wasteKzt;
  if (extraAdUsd > 0) out.extra_ad_usd = extraAdUsd;
  if (extraAdKzt > 0) out.extra_ad_kzt = extraAdKzt;
  if (stockPrepayKzt > 0) out.stock_prepay_kzt = stockPrepayKzt;
  if (capexKzt > 0) out.capex_kzt = capexKzt;
  if (receivablesKzt > 0) out.receivables_kzt = receivablesKzt;
  if (ownerDrawKzt > 0) out.owner_draw_kzt = ownerDrawKzt;
  const totalNonPnl = stockPrepayKzt + capexKzt;
  if (totalNonPnl > 0) out.prepay_capex_kzt = totalNonPnl;

  return out;
}

function isReturnStatus(statusStr) {
  return /возврат|қайтару|return|refund/i.test(String(statusStr || ""));
}

function isCashChannel(channelStr) {
  return /налич|cash|қолма-қол/i.test(String(channelStr || ""));
}

function pushAnomaly(list, code, fields) {
  list.push({ code, type: code, ...fields });
}

/**
 * Main deterministic financial preprocessor.
 */
export function preprocessFinanceTable(headers, rows, options = {}) {
  const promptParams = options.promptText ? extractPromptFinanceParams(options.promptText) : {};
  const usdRate = options.usd_rate ?? promptParams.usd_rate ?? null;
  const cargoPerKg = options.cargo_per_kg ?? promptParams.cargo_per_kg ?? null;
  const actualCashKzt = options.actual_cash_kzt ?? promptParams.actual_cash_kzt ?? null;
  const taxPct = options.tax_pct ?? promptParams.tax_pct ?? null;

  const cols = detectColumns(headers);
  const anomalies = [];

  // 1. Filter empty rows & deduplicate by ID (or exact row if no ID column)
  const nonEmpty = (rows || []).filter((r) => Array.isArray(r) && r.some((c) => String(c ?? "").trim() !== ""));
  const seenIds = new Set();
  const seenFull = new Set();
  const dedupedRows = [];
  let dupRemovedCount = 0;
  let dupRemovedRev = 0;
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
        const qty = cols.qty !== undefined ? toNum(r[cols.qty]) : 1;
        const listPrice = cols.price !== undefined ? toNum(r[cols.price]) : 0;
        const discPct = cols.discount_pct !== undefined ? toNum(r[cols.discount_pct]) : 0;
        const discKzt = cols.discount_kzt !== undefined ? toNum(r[cols.discount_kzt]) : 0;
        const salePrice = listPrice * (1 - discPct / 100);
        dupRemovedRev += Math.max(0, qty * salePrice - discKzt);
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
      dup_removed_rev: round0(dupRemovedRev),
      note: `Removed ${dupRemovedCount} duplicate row(s) (${[...new Set(dupIds)].join(", ") || "exact match"}), preventing ${round0(dupRemovedRev)} KZT fake revenue.`
    });
  }

  const hasUsdCols = cols.buy_usd !== undefined || cols.weight_kg !== undefined;
  const missingParams = [];
  if (cols.buy_usd !== undefined && !usdRate) missingParams.push("usd_rate");
  if (cols.weight_kg !== undefined && cargoPerKg === null) missingParams.push("cargo_per_kg");

  // Pre-build SKU alias merge map: first by canonical normalizeSkuName, then by identical list_price + shared model/spec token
  const rawSkuMeta = new Map();
  for (const r of dedupedRows) {
    const rawSku = cols.sku !== undefined ? String(r[cols.sku] ?? "").trim() : "Unknown";
    const listPrice = cols.price !== undefined ? toNum(r[cols.price]) : 0;
    if (!rawSkuMeta.has(rawSku)) {
      rawSkuMeta.set(rawSku, {
        rawSku,
        norm: normalizeSkuName(rawSku),
        specs: extractSpecTokens(rawSku),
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

  // 2. Deterministic row-by-row financial aggregation
  let totalRev = 0;
  let totalCogs = 0;
  let totalFees = 0;
  let totalDelivery = 0;
  let returnDeliveryLoss = 0;
  let csvAdSpend = 0;

  const bySku = new Map();
  const bySkuChannel = new Map();
  const byChannel = new Map();

  for (const r of dedupedRows) {
    const rawSku = cols.sku !== undefined ? String(r[cols.sku] ?? "").trim() : "Unknown";
    const normSku = rawToGroupKey.get(rawSku) || normalizeSkuName(rawSku);
    const channel = cols.channel !== undefined ? String(r[cols.channel] ?? "").trim() || "Default" : "Default";
    const status = cols.status !== undefined ? String(r[cols.status] ?? "").trim() : "";
    const isRet = isReturnStatus(status);

    const qty = cols.qty !== undefined ? toNum(r[cols.qty]) : 1;
    const listPrice = cols.price !== undefined ? toNum(r[cols.price]) : 0;
    const discPct = cols.discount_pct !== undefined ? toNum(r[cols.discount_pct]) : 0;
    const discKzt = cols.discount_kzt !== undefined ? toNum(r[cols.discount_kzt]) : 0;
    const salePrice = listPrice * (1 - discPct / 100);

    let cogsUnit = 0;
    let buyUsdVal = 0;
    if (cols.cogs_unit !== undefined) {
      cogsUnit = toNum(r[cols.cogs_unit]);
    } else if (hasUsdCols) {
      buyUsdVal = cols.buy_usd !== undefined ? toNum(r[cols.buy_usd]) : 0;
      const weightKg = cols.weight_kg !== undefined ? toNum(r[cols.weight_kg]) : 0;
      cogsUnit = (usdRate ? buyUsdVal * usdRate : 0) + (cargoPerKg !== null ? weightKg * cargoPerKg : 0);
    }

    let delivery = 0;
    if (cols.delivery_fee !== undefined) {
      delivery = toNum(r[cols.delivery_fee]);
    } else if (cols.deliv_unit !== undefined) {
      const ordersCnt = cols.orders_cnt !== undefined ? toNum(r[cols.orders_cnt]) : qty;
      delivery = ordersCnt * toNum(r[cols.deliv_unit]);
    }
    const adSpend = cols.ad_spend !== undefined ? toNum(r[cols.ad_spend]) : 0;

    let rev = 0;
    let cogs = 0;
    let fee = 0;
    if (!isRet) {
      rev = Math.max(0, qty * salePrice - discKzt);
      cogs = qty * cogsUnit;
      if (cols.fee_kzt !== undefined) {
        fee = toNum(r[cols.fee_kzt]);
      } else if (cols.comm_pct !== undefined) {
        fee = rev * (toNum(r[cols.comm_pct]) / 100);
      }
    } else {
      returnDeliveryLoss += delivery;
    }

    const contribution = rev - cogs - fee - delivery - adSpend;

    totalRev += rev;
    totalCogs += cogs;
    totalFees += fee;
    totalDelivery += delivery;
    csvAdSpend += adSpend;

    if (!bySku.has(normSku)) {
      bySku.set(normSku, {
        norm_sku: normSku,
        display_name: rawSku,
        merged_aliases: new Set([rawSku]),
        qty_sold: 0,
        qty_returned: 0,
        rev: 0,
        cogs: 0,
        fees: 0,
        delivery: 0,
        return_delivery_loss: 0,
        ad_spend: 0,
        contribution: 0,
        cogs_units: [],
        buy_usds: []
      });
    }
    const skuRec = bySku.get(normSku);
    skuRec.merged_aliases.add(rawSku);
    if (isRet) {
      skuRec.qty_returned += qty;
      skuRec.return_delivery_loss += delivery;
    } else {
      skuRec.qty_sold += qty;
    }
    skuRec.rev += rev;
    skuRec.cogs += cogs;
    skuRec.fees += fee;
    skuRec.delivery += delivery;
    skuRec.ad_spend += adSpend;
    skuRec.contribution += contribution;
    if (cogsUnit > 0) skuRec.cogs_units.push(cogsUnit);
    if (buyUsdVal > 0) skuRec.buy_usds.push(buyUsdVal);

    const scKey = `${normSku}||${channel}`;
    if (!bySkuChannel.has(scKey)) {
      bySkuChannel.set(scKey, {
        sku: skuRec.display_name,
        norm_sku: normSku,
        channel,
        qty_sold: 0,
        rev: 0,
        cogs: 0,
        fees: 0,
        delivery: 0,
        ad_spend: 0,
        contribution: 0
      });
    }
    const sc = bySkuChannel.get(scKey);
    if (!isRet) sc.qty_sold += qty;
    sc.rev += rev;
    sc.cogs += cogs;
    sc.fees += fee;
    sc.delivery += delivery;
    sc.ad_spend += adSpend;
    sc.contribution += contribution;

    if (!byChannel.has(channel)) {
      byChannel.set(channel, { channel, rev: 0, cogs: 0, fees: 0, delivery: 0, ad_spend: 0, contribution: 0, is_cash: isCashChannel(channel) });
    }
    const ch = byChannel.get(channel);
    ch.rev += rev;
    ch.cogs += cogs;
    ch.fees += fee;
    ch.delivery += delivery;
    ch.ad_spend += adSpend;
    ch.contribution += contribution;
  }

  // 3. Finalize SKU summaries & SKU-level anomaly flags
  const skuSummary = [];
  for (const s of bySku.values()) {
    const totalUnits = s.qty_sold + s.qty_returned;
    const returnRatePct = totalUnits > 0 ? round2((s.qty_returned / totalUnits) * 100) : 0;
    const minCogs = s.cogs_units.length ? Math.min(...s.cogs_units) : 0;
    const maxCogs = s.cogs_units.length ? Math.max(...s.cogs_units) : 0;
    const cogsKztSpikePct = minCogs > 0 ? round2(((maxCogs - minCogs) / minCogs) * 100) : 0;

    const minUsd = s.buy_usds.length ? Math.min(...s.buy_usds) : 0;
    const maxUsd = s.buy_usds.length ? Math.max(...s.buy_usds) : 0;
    const usdSpikePct = minUsd > 0 ? round2(((maxUsd - minUsd) / minUsd) * 100) : 0;
    const effectiveSpikePct = Math.max(cogsKztSpikePct, usdSpikePct);

    const aliasesArr = [...s.merged_aliases];
    const item = {
      sku: s.display_name,
      norm_sku: s.norm_sku,
      merged_aliases: aliasesArr,
      qty_sold: s.qty_sold,
      qty_returned: s.qty_returned,
      return_rate_pct: returnRatePct,
      rev: round0(s.rev),
      cogs: round0(s.cogs),
      fees: round0(s.fees),
      delivery: round0(s.delivery),
      return_delivery_loss: round0(s.return_delivery_loss),
      ad_spend: round0(s.ad_spend),
      contribution: round0(s.contribution)
    };
    skuSummary.push(item);

    if (item.contribution < 0) {
      pushAnomaly(anomalies, "NEGATIVE_MARGIN_SKU", {
        sku: item.sku,
        channel: "ALL",
        contribution: item.contribution,
        note: `SKU "${item.sku}" has negative contribution: ${item.contribution} KZT.`
      });
    }
    if (effectiveSpikePct > 15) {
      pushAnomaly(anomalies, "COGS_SPIKE", {
        sku: item.sku,
        norm_sku: item.norm_sku,
        min_cogs: round2(minCogs),
        max_cogs: round2(maxCogs),
        ...(minUsd > 0 ? { from_usd: round2(minUsd), to_usd: round2(maxUsd) } : {}),
        spike_pct: effectiveSpikePct,
        merged_aliases: aliasesArr,
        note: minUsd > 0 && usdSpikePct >= cogsKztSpikePct
          ? `Purchase USD price for "${item.sku}" spiked +${round0(usdSpikePct)}% ($${minUsd} -> $${maxUsd}; aliases: ${aliasesArr.join(" / ")}).`
          : `COGS for "${item.sku}" spiked +${round0(cogsKztSpikePct)}% (${round0(minCogs)} -> ${round0(maxCogs)} KZT; aliases: ${aliasesArr.join(" / ")}).`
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
  for (const sc of bySkuChannel.values()) {
    const contrib = round0(sc.contribution);
    if (contrib < 0) {
      negativeSkuChannels.push({ sku: sc.sku, channel: sc.channel, contribution: contrib });
      const alreadyWholeSku = anomalies.some((a) => a.code === "NEGATIVE_MARGIN_SKU" && a.sku === sc.sku && a.channel === "ALL");
      if (!alreadyWholeSku) {
        pushAnomaly(anomalies, "NEGATIVE_MARGIN_SKU", {
          sku: sc.sku,
          channel: sc.channel,
          contribution: contrib,
          note: `"${sc.sku}" via "${sc.channel}" has negative contribution: ${contrib} KZT.`
        });
      }
    }
  }

  if (returnDeliveryLoss > 0) {
    pushAnomaly(anomalies, "RETURN_DELIVERY_LOSS", {
      amount: round0(returnDeliveryLoss),
      note: `Non-refundable delivery loss on returned orders: ${round0(returnDeliveryLoss)} KZT.`
    });
  }

  const channels = [...byChannel.values()].map((c) => ({
    channel: c.channel,
    is_cash: c.is_cash,
    rev: round0(c.rev),
    cogs: round0(c.cogs),
    fees: round0(c.fees),
    delivery: round0(c.delivery),
    ad_spend: round0(c.ad_spend),
    contribution: round0(c.contribution)
  }));

  const cashChannelRev = channels.filter((c) => c.is_cash).reduce((a, c) => a + c.rev, 0);
  const cashShortage = actualCashKzt !== null && cashChannelRev > 0 ? round0(cashChannelRev - actualCashKzt) : null;
  const cashShortageLoss = cashShortage !== null && cashShortage > 0 ? cashShortage : 0;

  if (cashShortageLoss > 0) {
    pushAnomaly(anomalies, "CASH_SHORTAGE", {
      expected_cash_kzt: round0(cashChannelRev),
      actual_cash_kzt: round0(actualCashKzt),
      shortage_kzt: cashShortageLoss,
      note: `Cash register shortage: expected ${round0(cashChannelRev)} KZT vs physical ${round0(actualCashKzt)} KZT (-${cashShortageLoss} KZT).`
    });
  }

  // 4. P&L vs Cash Flow separation
  const extraAdUsd = options.extra_ad_usd ?? promptParams.extra_ad_usd ?? 0;
  const extraAdKzt = (options.extra_ad_kzt ?? promptParams.extra_ad_kzt ?? 0) + (extraAdUsd && usdRate ? round0(extraAdUsd * usdRate) : 0);
  const totalAdCombined = round0(csvAdSpend + extraAdKzt);

  const grossProfit = totalRev - totalCogs - totalFees;
  const operatingBeforeOpex = totalRev - totalCogs - totalFees - totalDelivery - csvAdSpend;
  const estimatedTax = taxPct !== null ? round0(totalRev * (taxPct / 100)) : 0;
  const opexKzt = options.opex_kzt ?? promptParams.opex_kzt ?? 0;
  const wasteKzt = options.waste_kzt ?? promptParams.waste_kzt ?? 0;

  const stockPrepayKzt = options.stock_prepay_kzt ?? promptParams.stock_prepay_kzt ?? 0;
  const capexKzt = options.capex_kzt ?? promptParams.capex_kzt ?? 0;
  const legacyPrepayCapex = options.prepay_capex_kzt ?? ((stockPrepayKzt + capexKzt) || promptParams.prepay_capex_kzt || 0);
  const effectiveStockAndCapex = (stockPrepayKzt + capexKzt) > 0 ? (stockPrepayKzt + capexKzt) : legacyPrepayCapex;
  const receivablesKzt = options.receivables_kzt ?? promptParams.receivables_kzt ?? 0;
  const ownerDrawKzt = options.owner_draw_kzt ?? promptParams.owner_draw_kzt ?? 0;

  // P&L Net Profit: subtracts COGS, fees, delivery, all ads, tax, OpEx, waste, cash shortage.
  // NEVER subtracts stock_prepay, CapEx, B2B receivables, or owner_draw!
  const pnlNetProfit = round0(
    operatingBeforeOpex - extraAdKzt - estimatedTax - opexKzt - wasteKzt - cashShortageLoss
  );
  const pnlMarginPct = totalRev > 0 ? round2((pnlNetProfit / totalRev) * 100) : 0;

  // Cash Flow: pnl_net_profit - stock_prepay - capex - receivables - owner_draw
  const cashFlow = round0(
    pnlNetProfit - effectiveStockAndCapex - receivablesKzt - ownerDrawKzt
  );

  if (ownerDrawKzt > 0) {
    pushAnomaly(anomalies, "OWNER_DRAW_NOT_EXPENSE", {
      amount_kzt: round0(ownerDrawKzt),
      note: `Owner personal withdrawal (${round0(ownerDrawKzt)} KZT) is dividends/equity draw — excluded from P&L expenses and deducted only from Cash Flow.`
    });
  }

  if (cashFlow < 0) {
    pushAnomaly(anomalies, "CASH_GAP", {
      pnl_net_profit: pnlNetProfit,
      cash_flow: cashFlow,
      stock_prepay_kzt: round0(stockPrepayKzt),
      capex_kzt: round0(capexKzt),
      receivables_kzt: round0(receivablesKzt),
      owner_draw_kzt: round0(ownerDrawKzt),
      note: `Cash gap detected: Cash Flow is ${cashFlow} KZT despite P&L result of ${pnlNetProfit} KZT.`
    });
  }

  return {
    rows_input: nonEmpty.length,
    rows_deduped: dedupedRows.length,
    dup_removed_count: dupRemovedCount,
    dup_removed_rev: round0(dupRemovedRev),
    // Top-level exact KPI summary for direct LLM & benchmark consumption
    rev: round0(totalRev),
    cogs: round0(totalCogs),
    fees: round0(totalFees),
    deliv: round0(totalDelivery),
    return_deliv_loss: round0(returnDeliveryLoss),
    ad_kzt: totalAdCombined,
    tax_kzt: estimatedTax,
    opex_kzt: round0(opexKzt),
    waste_kzt: round0(wasteKzt),
    cash_shortage_kzt: cashShortageLoss,
    pnl_net_profit: pnlNetProfit,
    pnl_margin_pct: pnlMarginPct,
    stock_prepay_kzt: round0(stockPrepayKzt),
    capex_kzt: round0(capexKzt),
    receivables_kzt: round0(receivablesKzt),
    owner_draw_kzt: round0(ownerDrawKzt),
    cash_flow: cashFlow,
    params_used: {
      usd_rate: usdRate,
      cargo_per_kg: cargoPerKg,
      tax_pct: taxPct,
      actual_cash_kzt: actualCashKzt,
      missing_params: missingParams
    },
    totals: {
      total_rev: round0(totalRev),
      total_cogs: round0(totalCogs),
      total_fees: round0(totalFees),
      total_delivery: round0(totalDelivery),
      return_delivery_loss: round0(returnDeliveryLoss),
      total_ad: round0(csvAdSpend),
      total_ad_with_external: totalAdCombined,
      gross_profit: round0(grossProfit),
      contribution_after_delivery_ad: round0(operatingBeforeOpex),
      estimated_tax_kzt: taxPct !== null ? estimatedTax : null,
      cash_channel_rev: round0(cashChannelRev),
      cash_shortage_kzt: cashShortage
    },
    pnl_summary: {
      contribution_after_delivery_ad: round0(operatingBeforeOpex),
      opex_kzt: round0(opexKzt),
      waste_kzt: round0(wasteKzt),
      extra_ad_kzt: round0(extraAdKzt),
      cash_shortage_kzt: cashShortageLoss,
      tax_kzt: estimatedTax,
      net_profit_pnl: pnlNetProfit,
      pnl_net_profit: pnlNetProfit,
      pnl_margin_pct: pnlMarginPct,
      stock_prepay_kzt: round0(stockPrepayKzt),
      capex_kzt: round0(capexKzt),
      prepayments_and_capex_kzt: round0(effectiveStockAndCapex),
      receivables_kzt: round0(receivablesKzt),
      owner_draw_kzt: round0(ownerDrawKzt),
      net_cash_flow: cashFlow,
      cash_flow: cashFlow,
      cash_gap_detected: cashFlow < 0
    },
    by_sku: skuSummary.sort((a, b) => b.rev - a.rev),
    by_channel: channels.sort((a, b) => b.rev - a.rev),
    negative_sku_channels: negativeSkuChannels,
    anomalies
  };
}
