/**
 * Merux Versioned Kazakhstan Tax Rules Engine (Zero-dependency ESM)
 *
 * Centralizes operational tax-estimate rules with effective dates, regional
 * adjustments, and explicit disclaimers so percentages are never hardcoded
 * silently across the codebase.
 *
 * NOTE: Merux provides operational management estimates — NOT official tax
 * filing or statutory accounting software.
 */

export const KZ_TAX_RULES = {
  KZ_910_2026: {
    ruleId: "KZ_910_2026",
    regime: "simplified_910",
    effectiveFrom: "2026-01-01",
    baseRatePct: 4,
    minRatePct: 2,
    maxRatePct: 6,
    taxBase: "gross_revenue_no_expense_deductions",
    sourceRef: "Комитет государственных доходов МФ РК (kgd.gov.kz) / ИПС «Әділет» (adilet.zan.kz), СНР на основе упрощённой декларации с 01.01.2026",
    verifiedAt: "2026-12-14",
    regionalRates: {
      astana: { ratePct: 3, labelRu: "г. Астана", labelKz: "Астана қ.", labelEn: "Astana" },
      almaty: { ratePct: 4, labelRu: "г. Алматы", labelKz: "Алматы қ.", labelEn: "Almaty" },
      shymkent: { ratePct: 4, labelRu: "г. Шымкент", labelKz: "Шымкент қ.", labelEn: "Shymkent" }
    }
  }
};

export function detectKzRegion(text = "") {
  const s = String(text || "").toLowerCase();
  if (/астан|astana|нұр-сұлтан|нур-султан/.test(s)) return "astana";
  if (/алмат|almaty/.test(s)) return "almaty";
  if (/шымкент|shymkent/.test(s)) return "shymkent";
  return null;
}

/**
 * Resolve applicable Kazakhstan simplified-declaration operational tax estimate rule.
 * Preserves explicit user-stated rate when present; otherwise resolves by region
 * (Astana = 3%, base = 4%) and sets `needsVerification = true` with a clear note.
 */
export function resolveKzTaxRule({
  promptText = "",
  explicitRatePct = null,
  region = null,
  lang = "RU"
} = {}) {
  const rule = KZ_TAX_RULES.KZ_910_2026;
  const detectedRegion = region || detectKzRegion(promptText);
  const regionalEntry = detectedRegion ? rule.regionalRates[detectedRegion] : null;

  let appliedRatePct = rule.baseRatePct;
  let rateSource = "national_base_2026";
  let needsVerification = true;

  if (typeof explicitRatePct === "number" && Number.isFinite(explicitRatePct) && explicitRatePct >= 0 && explicitRatePct <= 30) {
    appliedRatePct = explicitRatePct;
    rateSource = "user_specified";
    needsVerification = false;
  } else if (regionalEntry) {
    appliedRatePct = regionalEntry.ratePct;
    rateSource = `regional_${detectedRegion}`;
    needsVerification = false;
  }

  const disclaimer =
    lang === "KZ"
      ? `Операциялық бағалау (${rule.ruleId}, ${appliedRatePct}% кірістен, шығындар шегерілмейді). 2026 жылдан бастап мәслихаттар мөлшерлемені ±50% өзгерте алады (2%–6%) — ресми есептілік үшін өңірлік мөлшерлемені бухгалтермен нақтылаңыз.`
      : lang === "EN"
      ? `Operational estimate (${rule.ruleId}, ${appliedRatePct}% of gross revenue without expense deductions). Starting 2026, local maslikhats may adjust the simplified rate by ±50% (2%–6%); confirm your exact regional rate with an accountant before filing.`
      : `Операционная оценка (${rule.ruleId}, ${appliedRatePct}% от дохода без вычета расходов). С 2026 года маслихаты вправе корректировать базовую ставку 4% в пределах ±50% (2%–6%, например 3% в Астане) — для официальной сдачи формы 910.00 уточните ставку по вашему региону и ОКЭД.`;

  return {
    ruleId: rule.ruleId,
    regime: rule.regime,
    effectiveFrom: rule.effectiveFrom,
    region: detectedRegion || "unspecified",
    appliedRatePct,
    rateSource,
    taxBase: rule.taxBase,
    needsVerification,
    sourceRef: rule.sourceRef,
    disclaimer
  };
}
