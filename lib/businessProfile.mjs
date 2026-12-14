/**
 * Merux Adaptive Business Profile Engine (Zero-Dependency ESM)
 * - Persists inside existing `workspaces.data.business_profile` JSONB (Supabase RLS + localStorage)
 * - Auto-enriches from every `/api/upload` (POS source, SKU aliases, baseline COGS, channels, FX, OpEx, tax)
 *   and from `/api/chat` business context mentions
 * - Formats a compact `CLIENT_BUSINESS_PROFILE` block (<= 250 tokens) injected into every AI prompt
 */

import { detectPosSource, extractPromptFinanceParams } from "./financePreprocess.mjs";

const VERTICAL_PATTERNS = [
  { id: "kaspi_electronics", re: /электроник|гаджет|смартфон|пылесос|kaspi\s+магазин|техник/i },
  { id: "horeca_coffee", re: /кофейн|пекарн|ресторан|кафе|бариста|фудкост|horeca|iiko|paloma/i },
  { id: "auto_parts", re: /автозапчаст|сто\b|масло\s+моторн|аккумулятор|шин[аы]|автосервис/i },
  { id: "kbeauty_cosmetics", re: /косметик|уход|сыворотк|крем|k-beauty|аптек/i },
  { id: "beauty_clinic", re: /салон\s+красот|клиник|стоматолог|окрашиван|стрижк|эстетик/i },
  { id: "fashion_showroom", re: /шоурум|одежд|обув|костюм|пальто|плать/i },
  { id: "grocery_ecomarket", re: /продуктов|мини-маркет|экомаркет|говядин|мяс[оа]|гастроном/i },
  { id: "flowers_gifts", re: /цветочн|букет|роз[аы]|подарк/i },
  { id: "construction_tools", re: /стройматериал|инструмент|шурупов[её]рт|цемент|ремонт/i },
  { id: "kids_goods", re: /детск|игрушк|коляск|учебн\w+\s+центр/i },
  { id: "pet_shop", re: /зоомагазин|ветклиник|корм\s+для/i },
  { id: "logistics_fulfillment", re: /фулфилмент|логистик|паллет|складск/i },
  { id: "furniture_decor", re: /мебел|декор|интерьер/i },
  { id: "fitness_sports", re: /фитнес|тренажер|спорт/i },
  { id: "b2b_wholesale", re: /опт\b|оптовы|b2b|дистрибьют/i }
];

const CITY_RE = /\b(Астана|Алматы|Шымкент|Актау|Атырау|Караганда|Актобе|Костанай|Павлодар|Усть-Каменогорск|Семей|Тараз|Уральск|Петропавловск|Кызылорда|Туркестан|Кокшетау|Талдыкорган|Astana|Almaty|Shymkent)\b/i;

export function defaultBusinessProfile() {
  return {
    vertical: null,
    city: null,
    tax_regime: null,
    pos_source: null,
    channels: {},
    sku_aliases: {},
    baseline_cogs: {},
    fx_defaults: {},
    fixed_opex_defaults: {},
    custom_rules: []
  };
}

function clampObj(obj, maxKeys, valTransform) {
  const out = {};
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return out;
  let count = 0;
  for (const [k, v] of Object.entries(obj)) {
    if (count >= maxKeys) break;
    const cleanKey = String(k || "").trim().slice(0, 80);
    if (!cleanKey) continue;
    const cleanVal = valTransform(v);
    if (cleanVal !== null && cleanVal !== undefined && cleanVal !== "") {
      out[cleanKey] = cleanVal;
      count++;
    }
  }
  return out;
}

export function normalizeBusinessProfile(raw) {
  const base = defaultBusinessProfile();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;

  if (typeof raw.vertical === "string" && raw.vertical.trim()) base.vertical = raw.vertical.trim().slice(0, 48);
  if (typeof raw.city === "string" && raw.city.trim()) base.city = raw.city.trim().slice(0, 48);
  if (typeof raw.tax_regime === "string" && raw.tax_regime.trim()) base.tax_regime = raw.tax_regime.trim().slice(0, 48);
  if (typeof raw.pos_source === "string" && raw.pos_source.trim()) base.pos_source = raw.pos_source.trim().slice(0, 48);

  base.channels = clampObj(raw.channels, 12, (v) => {
    if (typeof v === "number" && Number.isFinite(v)) return Math.round(v * 100) / 100;
    if (v && typeof v === "object") {
      const feePct = Number(v.fee_pct);
      return { fee_pct: Number.isFinite(feePct) ? Math.round(feePct * 100) / 100 : 0 };
    }
    return null;
  });

  base.sku_aliases = clampObj(raw.sku_aliases, 40, (v) => {
    const s = String(v || "").trim().slice(0, 80);
    return s || null;
  });

  base.baseline_cogs = clampObj(raw.baseline_cogs, 40, (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
  });

  if (raw.fx_defaults && typeof raw.fx_defaults === "object") {
    const usd = Number(raw.fx_defaults.usd_rate);
    const cargo = Number(raw.fx_defaults.cargo_per_kg);
    if (Number.isFinite(usd) && usd >= 100 && usd <= 2000) base.fx_defaults.usd_rate = Math.round(usd * 100) / 100;
    if (Number.isFinite(cargo) && cargo > 0 && cargo <= 50000) base.fx_defaults.cargo_per_kg = Math.round(cargo * 100) / 100;
  }

  if (raw.fixed_opex_defaults && typeof raw.fixed_opex_defaults === "object") {
    base.fixed_opex_defaults = clampObj(raw.fixed_opex_defaults, 10, (v) => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
    });
  }

  if (Array.isArray(raw.custom_rules)) {
    base.custom_rules = raw.custom_rules
      .map((r) => String(r || "").trim().slice(0, 120))
      .filter(Boolean)
      .slice(0, 10);
  }

  return base;
}

export function detectVerticalFromText(text) {
  const s = String(text || "");
  for (const v of VERTICAL_PATTERNS) {
    if (v.re.test(s)) return v.id;
  }
  return null;
}

export function detectCityFromText(text) {
  const m = String(text || "").match(CITY_RE);
  return m ? m[1] : null;
}

export function detectTaxRegimeFromText(text) {
  const s = String(text || "");
  if (/910\.00|упрощ[её]нк|оңайлатылған/i.test(s)) {
    const pct = s.match(/(?:налог|салық|910\.00|ип|тоо)[^0-9%]{0,20}(\d+(?:[.,]\d+)?)\s*%/i);
    return pct ? `Упрощёнка 910.00 (${pct[1]}%)` : "Упрощёнка 910.00 (3%)";
  }
  if (/розничн\w+\s+налог|бөлшек\s+салық/i.test(s)) return "Розничный налог (4%)";
  const m = s.match(/(ип|тоо)\s*(\d+(?:[.,]\d+)?)\s*%/i);
  if (m) return `${m[1].toUpperCase()} ${m[2]}%`;
  return null;
}

/**
 * Auto-enrich business profile on every tabular file upload (`POST /api/upload`).
 */
export function enrichProfileFromUpload(existing, { headers = [], verifiedMetrics = null, promptText = "" } = {}) {
  const profile = normalizeBusinessProfile(existing);

  const pos = verifiedMetrics?.detected_pos_source || (headers.length ? detectPosSource(headers) : null);
  if (pos && pos !== "Custom CSV/XLSX") {
    profile.pos_source = pos;
  }

  if (verifiedMetrics?.discovered_sku_aliases) {
    for (const [alias, canonical] of Object.entries(verifiedMetrics.discovered_sku_aliases)) {
      if (Object.keys(profile.sku_aliases).length < 40) {
        profile.sku_aliases[alias] = canonical;
      }
    }
  }

  if (verifiedMetrics?.sku_unit_cogs) {
    for (const [normSku, unitCogs] of Object.entries(verifiedMetrics.sku_unit_cogs)) {
      // Preserve earliest baseline COGS so future uploads detect supplier price hikes
      if (!(normSku in profile.baseline_cogs) && Object.keys(profile.baseline_cogs).length < 40) {
        profile.baseline_cogs[normSku] = unitCogs;
      }
    }
  }

  if (Array.isArray(verifiedMetrics?.by_channel)) {
    for (const ch of verifiedMetrics.by_channel) {
      if (!ch.channel || ch.channel === "Default") continue;
      if (Object.keys(profile.channels).length >= 12 && !(ch.channel in profile.channels)) continue;
      const inferredFeePct = ch.rev > 0 ? Math.round((ch.fees / ch.rev) * 1000) / 10 : 0;
      profile.channels[ch.channel] = { fee_pct: inferredFeePct };
    }
  }

  const params = verifiedMetrics?.params_used || {};
  if (params.usd_rate) profile.fx_defaults.usd_rate = params.usd_rate;
  if (params.cargo_per_kg !== null && params.cargo_per_kg !== undefined) {
    profile.fx_defaults.cargo_per_kg = params.cargo_per_kg;
  }

  return enrichProfileFromChat(profile, promptText, verifiedMetrics?.opex_kzt || 0);
}

/**
 * Lightweight profile enrichment from chat text without overwriting existing explicit values unnecessarily.
 */
export function enrichProfileFromChat(existing, promptText = "", detectedOpex = 0) {
  const profile = normalizeBusinessProfile(existing);
  const s = String(promptText || "");
  if (!s) return profile;

  const vert = detectVerticalFromText(s);
  if (vert && !profile.vertical) profile.vertical = vert;

  const city = detectCityFromText(s);
  if (city && !profile.city) profile.city = city;

  const taxReg = detectTaxRegimeFromText(s);
  if (taxReg) profile.tax_regime = taxReg;

  const p = extractPromptFinanceParams(s);
  if (p.usd_rate) profile.fx_defaults.usd_rate = p.usd_rate;
  if (p.cargo_per_kg) profile.fx_defaults.cargo_per_kg = p.cargo_per_kg;
  const opexVal = detectedOpex || p.opex_kzt || 0;
  if (opexVal > 0 && !profile.fixed_opex_defaults.monthly_opex_kzt) {
    profile.fixed_opex_defaults.monthly_opex_kzt = Math.round(opexVal);
  }

  return normalizeBusinessProfile(profile);
}

/**
 * Format compact `CLIENT_BUSINESS_PROFILE` block strictly within <= 250 tokens (~800 chars).
 */
export function formatBusinessProfileBlock(rawProfile) {
  const p = normalizeBusinessProfile(rawProfile);
  const compact = {};
  if (p.vertical) compact.vertical = p.vertical;
  if (p.city) compact.city = p.city;
  if (p.tax_regime) compact.tax_regime = p.tax_regime;
  if (p.pos_source) compact.pos_source = p.pos_source;

  const chEntries = Object.entries(p.channels).slice(0, 5);
  if (chEntries.length) compact.channels = Object.fromEntries(chEntries);

  const aliasEntries = Object.entries(p.sku_aliases).slice(0, 6);
  if (aliasEntries.length) compact.sku_aliases = Object.fromEntries(aliasEntries);

  const cogsEntries = Object.entries(p.baseline_cogs).slice(0, 6);
  if (cogsEntries.length) compact.baseline_cogs = Object.fromEntries(cogsEntries);

  if (Object.keys(p.fx_defaults).length) compact.fx_defaults = p.fx_defaults;
  if (Object.keys(p.fixed_opex_defaults).length) compact.fixed_opex_defaults = p.fixed_opex_defaults;
  if (p.custom_rules.length) compact.custom_rules = p.custom_rules.slice(0, 3);

  if (!Object.keys(compact).length) return "";
  let jsonStr = JSON.stringify(compact);
  if (jsonStr.length > 750) {
    delete compact.baseline_cogs;
    jsonStr = JSON.stringify(compact).slice(0, 750);
  }
  return `CLIENT_BUSINESS_PROFILE (persisted workspace context — apply client's tax regime, POS, SKU aliases & defaults automatically):\n${jsonStr}`;
}
