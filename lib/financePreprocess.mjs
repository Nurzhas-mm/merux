/**
 * Merux Deterministic Finance Preprocessor (Zero-Dependency ESM)
 * - Auto-detects RU / KZ / EN columns across Kaspi, cafe/POS, and showroom/import tables
 * - Deduplicates rows by order_id / batch_id and logs DUPLICATE_ROWS
 * - Normalizes RU/KZ SKU aliases (e.g., "Капучино 350мл" == "Капучино 350 мл (сүтті)")
 * - Computes exact deterministic aggregates (Kaspi return rule, discounts, USD+cargo COGS, cash channel)
 * - Detects anomalies: DUPLICATE_ROWS, NEGATIVE_MARGIN_SKU, COGS_SPIKE, RETURN_DELIVERY_LOSS, HIGH_RETURN_RATE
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
 * - lowercase, collapse spaces
 * - collapse spaces before units (350 мл -> 350мл, 250 г -> 250г, 100 w -> 100w)
 * - strip parenthetical clarifications (e.g. "(сүтті)") when grouping aliases,
 *   keeping a base key so "Капучино 350мл" and "Капучино 350 мл (сүтті)" merge cleanly.
 */
export function normalizeSkuName(raw) {
  let s = String(raw || "").trim().toLowerCase();
  // Remove parenthetical notes like "(сүтті)" if they don't look like promo tags ("акция")
  s = s.replace(/\(([^)]*)\)/g, (full, inner) => {
    if (/акция|0-0-|promo/i.test(inner)) return full;
    return "";
  });
  s = s.replace(/\s+/g, " ").trim();
  // Collapse space before measurement units
  s = s.replace(/(\d+)\s+(мл|л|г|гр|кг|шт|ml|g|kg|mah|w)\b/gi, "$1$2");
  return s;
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
 * Extract optional numeric parameters from a user prompt (e.g., USD rate, cargo/kg, actual cash in register, tax %).
 */
export function extractPromptFinanceParams(text) {
  const s = String(text || "");
  const out = {};

  // USD rate: "курс доллара 470", "курс 470 ₸", "usd 470"
  const usdM = s.match(/(?:курс(?:\s+доллара|\s+usd|\s+\$)?|usd[\s_-]*rate)\s*[:=—-]?\s*(\d[\d\s.,]*)/i);
  if (usdM) {
    const val = toNum(usdM[1]);
    if (val >= 100 && val <= 2000) out.usd_rate = val;
  }

  // Cargo per kg: "карго 2 500 ₸/кг", "карго 2500/кг"
  const cargoM = s.match(/(?:карго|cargo(?:\s+per\s+kg)?)\s*[:=—-]?\s*(\d[\d\s.,]*)/i);
  if (cargoM) {
    const val = toNum(cargoM[1]);
    if (val > 0 && val <= 50000) out.cargo_per_kg = val;
  }

  // Actual cash in register: "в кассе наличными лежит 1 659 000", "в кассе 1 659 000"
  const cashM = s.match(/(?:в\s+кассе(?:\s+наличными)?(?:\s+лежит|\s+фактически)?|наличными\s+в\s+кассе|фактический\s+остаток\s+наличных)\s*[:=—-]?\s*(\d[\d\s.,]*)/i);
  if (cashM) {
    const val = toNum(cashM[1]);
    if (val > 0) out.actual_cash_kzt = val;
  }

  // Tax %: "налог 3%"
  const taxM = s.match(/(?:налог|салық|tax)[^0-9%]{0,20}(\d+(?:[.,]\d+)?)\s*%/i);
  if (taxM) {
    const val = toNum(taxM[1]);
    if (val > 0 && val <= 50) out.tax_pct = val;
  }

  // Extract clause-level KZT/USD operating expenses, waste, extra ads, prepayments & CapEx
  // Split prompt into clauses by comma, period, semicolon, or " и " when followed by a number+currency
  const clauses = s
    .replace(/\u00a0/g, " ")
    .split(/[.,;\n]+|\s+и\s+(?=\d|\$)/i)
    .map((c) => c.trim())
    .filter(Boolean);

  let opexKzt = 0;
  let wasteKzt = 0;
  let extraAdUsd = 0;
  let extraAdKzt = 0;
  let prepayCapexKzt = 0;

  for (const clause of clauses) {
    // Skip clauses that are exchange rate, cargo, tax, actual cash in register, or total turnover ("Оборот 27 млн")
    if (/курс|карго|cargo|налог|салық|tax|в\s+кассе|оборот|выручк/i.test(clause)) continue;

    // USD amounts like "$1 850" or "1 850 $"
    const usdAmtM = clause.match(/\$\s*(\d[\d\s]*)|(\d[\d\s]*)\s*(?:\$|usd\b)/i);
    if (usdAmtM) {
      const usdVal = toNum(usdAmtM[1] || usdAmtM[2]);
      if (usdVal > 0 && /таргет|реклам|instagram|ads|маркет/i.test(clause)) {
        extraAdUsd += usdVal;
        continue;
      }
    }

    // KZT amounts like "350 000 ₸" or "6 200 000 ₸" (require ₸/тг/тенге/kzt so counts like "2 менеджера" are ignored)
    const kztM = clause.match(/(\d[\d\s]{2,})\s*(?:₸|тг|тенге|kzt)/i);
    if (!kztM) continue;
    const val = toNum(kztM[1]);
    if (val <= 0) continue;

    if (/предоплат|закуп|парти[юяи]|оборудован|свет\s+и\s+касс|ремонт|capex|капитальн/i.test(clause)) {
      prepayCapexKzt += val;
    } else if (/списан|просроч|порч|брак|waste/i.test(clause)) {
      wasteKzt += val;
    } else if (/таргет|реклам|ads/i.test(clause)) {
      extraAdKzt += val;
    } else if (/склад|аренд|фот|менеджер|бариста|админ|стилист|smm|зарплат|упаков|съёмк|съемк|коммунал|стакан|расход/i.test(clause)) {
      opexKzt += val;
    }
  }

  if (opexKzt > 0) out.opex_kzt = opexKzt;
  if (wasteKzt > 0) out.waste_kzt = wasteKzt;
  if (extraAdUsd > 0) out.extra_ad_usd = extraAdUsd;
  if (extraAdKzt > 0) out.extra_ad_kzt = extraAdKzt;
  if (prepayCapexKzt > 0) out.prepay_capex_kzt = prepayCapexKzt;

  return out;
}

function isReturnStatus(statusStr) {
  return /возврат|қайтару|return|refund/i.test(String(statusStr || ""));
}

function isCashChannel(channelStr) {
  return /налич|cash|қолма-қол/i.test(String(channelStr || ""));
}

/**
 * Main deterministic financial preprocessor.
 * @param {string[]} headers
 * @param {string[][]} rows - raw data rows (excluding header row)
 * @param {object} options - { usd_rate?, cargo_per_kg?, actual_cash_kzt?, tax_pct?, promptText? }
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
    anomalies.push({
      code: "DUPLICATE_ROWS",
      count: dupRemovedCount,
      duplicate_ids: [...new Set(dupIds)],
      dup_removed_rev: round0(dupRemovedRev),
      note: `Removed ${dupRemovedCount} duplicate row(s) (${[...new Set(dupIds)].join(", ") || "exact match"}), preventing ${round0(dupRemovedRev)} KZT fake revenue.`
    });
  }

  // Check if currency/cargo parameters are required
  const hasUsdCols = cols.buy_usd !== undefined || cols.weight_kg !== undefined;
  const missingParams = [];
  if (cols.buy_usd !== undefined && !usdRate) missingParams.push("usd_rate");
  if (cols.weight_kg !== undefined && cargoPerKg === null) missingParams.push("cargo_per_kg");

  // 2. Deterministic row-by-row financial aggregation
  let totalRev = 0;
  let totalCogs = 0;
  let totalFees = 0;
  let totalDelivery = 0;
  let returnDeliveryLoss = 0;
  let totalAd = 0;

  const bySku = new Map();
  const bySkuChannel = new Map();
  const byChannel = new Map();

  for (const r of dedupedRows) {
    const rawSku = cols.sku !== undefined ? String(r[cols.sku] ?? "").trim() : "Unknown";
    const normSku = normalizeSkuName(rawSku);
    const channel = cols.channel !== undefined ? String(r[cols.channel] ?? "").trim() || "Default" : "Default";
    const status = cols.status !== undefined ? String(r[cols.status] ?? "").trim() : "";
    const isRet = isReturnStatus(status);

    const qty = cols.qty !== undefined ? toNum(r[cols.qty]) : 1;
    const listPrice = cols.price !== undefined ? toNum(r[cols.price]) : 0;
    const discPct = cols.discount_pct !== undefined ? toNum(r[cols.discount_pct]) : 0;
    const discKzt = cols.discount_kzt !== undefined ? toNum(r[cols.discount_kzt]) : 0;
    const salePrice = listPrice * (1 - discPct / 100);

    // Unit COGS (either direct KZT or USD * rate + weight_kg * cargo_per_kg)
    let cogsUnit = 0;
    if (cols.cogs_unit !== undefined) {
      cogsUnit = toNum(r[cols.cogs_unit]);
    } else if (hasUsdCols) {
      const buyUsd = cols.buy_usd !== undefined ? toNum(r[cols.buy_usd]) : 0;
      const weightKg = cols.weight_kg !== undefined ? toNum(r[cols.weight_kg]) : 0;
      cogsUnit = (usdRate ? buyUsd * usdRate : 0) + (cargoPerKg !== null ? weightKg * cargoPerKg : 0);
    }

    // Delivery & Ads apply on BOTH delivered and returned orders (Kaspi rule!)
    let delivery = 0;
    if (cols.delivery_fee !== undefined) {
      delivery = toNum(r[cols.delivery_fee]);
    } else if (cols.deliv_unit !== undefined) {
      const ordersCnt = cols.orders_cnt !== undefined ? toNum(r[cols.orders_cnt]) : qty;
      delivery = ordersCnt * toNum(r[cols.deliv_unit]);
    }
    const adSpend = cols.ad_spend !== undefined ? toNum(r[cols.ad_spend]) : 0;

    // Kaspi return rule: return zeroes revenue, COGS, and commission; delivery & ad_spend stay as losses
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
    totalAd += adSpend;

    // Aggregate by normalized SKU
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
        cogs_units: []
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

    // Aggregate by (SKU + Channel)
    const scKey = `${normSku}||${channel}`;
    if (!bySkuChannel.has(scKey)) {
      bySkuChannel.set(scKey, {
        sku: rawSku,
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

    // Aggregate by Channel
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

  // 3. Finalize breakdowns & anomaly detectors
  const skuSummary = [];
  for (const s of bySku.values()) {
    const totalUnits = s.qty_sold + s.qty_returned;
    const returnRatePct = totalUnits > 0 ? round2((s.qty_returned / totalUnits) * 100) : 0;
    const minCogs = s.cogs_units.length ? Math.min(...s.cogs_units) : 0;
    const maxCogs = s.cogs_units.length ? Math.max(...s.cogs_units) : 0;
    const cogsSpikePct = minCogs > 0 ? round2(((maxCogs - minCogs) / minCogs) * 100) : 0;

    const item = {
      sku: s.display_name,
      norm_sku: s.norm_sku,
      merged_aliases: [...s.merged_aliases],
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
      anomalies.push({
        code: "NEGATIVE_MARGIN_SKU",
        sku: item.sku,
        channel: "ALL",
        contribution: item.contribution,
        note: `SKU "${item.sku}" has negative contribution: ${item.contribution} KZT.`
      });
    }
    if (cogsSpikePct > 15) {
      anomalies.push({
        code: "COGS_SPIKE",
        sku: item.sku,
        norm_sku: item.norm_sku,
        min_cogs: round2(minCogs),
        max_cogs: round2(maxCogs),
        spike_pct: cogsSpikePct,
        merged_aliases: item.merged_aliases,
        note: `COGS for "${item.sku}" spiked +${cogsSpikePct}% (${minCogs} -> ${maxCogs} KZT).`
      });
    }
    if (returnRatePct > 20) {
      anomalies.push({
        code: "HIGH_RETURN_RATE",
        sku: item.sku,
        return_rate_pct: returnRatePct,
        qty_returned: s.qty_returned,
        qty_sold: s.qty_sold,
        note: `SKU "${item.sku}" has high return rate: ${returnRatePct}%.`
      });
    }
  }

  // Check negative margin per (SKU + Channel) when channel differs from overall SKU
  const negativeSkuChannels = [];
  for (const sc of bySkuChannel.values()) {
    const contrib = round0(sc.contribution);
    if (contrib < 0) {
      negativeSkuChannels.push({ sku: sc.sku, channel: sc.channel, contribution: contrib });
      const alreadyWholeSku = anomalies.some((a) => a.code === "NEGATIVE_MARGIN_SKU" && a.sku === sc.sku && a.channel === "ALL");
      if (!alreadyWholeSku) {
        anomalies.push({
          code: "NEGATIVE_MARGIN_SKU",
          sku: sc.sku,
          channel: sc.channel,
          contribution: contrib,
          note: `"${sc.sku}" via "${sc.channel}" has negative contribution: ${contrib} KZT.`
        });
      }
    }
  }

  if (returnDeliveryLoss > 0) {
    anomalies.push({
      code: "RETURN_DELIVERY_LOSS",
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

  const grossProfit = totalRev - totalCogs - totalFees;
  const operatingBeforeOpex = totalRev - totalCogs - totalFees - totalDelivery - totalAd;
  const estimatedTax = taxPct !== null ? round0(totalRev * (taxPct / 100)) : 0;
  const opexKzt = options.opex_kzt ?? promptParams.opex_kzt ?? 0;
  const wasteKzt = options.waste_kzt ?? promptParams.waste_kzt ?? 0;
  const extraAdUsd = options.extra_ad_usd ?? promptParams.extra_ad_usd ?? 0;
  const extraAdKzt = (options.extra_ad_kzt ?? promptParams.extra_ad_kzt ?? 0) + (extraAdUsd && usdRate ? round0(extraAdUsd * usdRate) : 0);
  const prepayCapexKzt = options.prepay_capex_kzt ?? promptParams.prepay_capex_kzt ?? 0;

  const netProfitPnl = round0(
    operatingBeforeOpex - estimatedTax - opexKzt - wasteKzt - extraAdKzt - (cashShortage || 0)
  );
  const netCashFlow = round0(netProfitPnl - prepayCapexKzt);

  return {
    rows_input: nonEmpty.length,
    rows_deduped: dedupedRows.length,
    dup_removed_count: dupRemovedCount,
    dup_removed_rev: round0(dupRemovedRev),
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
      total_ad: round0(totalAd),
      gross_profit: round0(grossProfit),
      contribution_after_delivery_ad: round0(operatingBeforeOpex),
      estimated_tax_kzt: taxPct !== null ? estimatedTax : null,
      cash_channel_rev: round0(cashChannelRev),
      cash_shortage_kzt: cashShortage
    },
    pnl_summary: {
      contribution_after_delivery_ad: round0(operatingBeforeOpex),
      opex_kzt: opexKzt,
      waste_kzt: wasteKzt,
      extra_ad_kzt: extraAdKzt,
      cash_shortage_kzt: cashShortage || 0,
      tax_kzt: estimatedTax,
      net_profit_pnl: netProfitPnl,
      prepayments_and_capex_kzt: prepayCapexKzt,
      net_cash_flow: netCashFlow,
      cash_gap_detected: netCashFlow < 0
    },
    by_sku: skuSummary.sort((a, b) => b.rev - a.rev),
    by_channel: channels.sort((a, b) => b.rev - a.rev),
    negative_sku_channels: negativeSkuChannels,
    anomalies
  };
}
