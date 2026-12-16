/**
 * Merux Centralized AI Model & Provider Configuration (Zero-Dependency ESM)
 *
 * All model IDs and Pro provider selection (`gemini` <-> `deepseek`) are controlled
 * strictly via environment variables without editing application code.
 * Provider/model identifiers are NEVER exposed to the frontend or `/api/status`.
 */

const HEAVY_FINANCIAL_TASKS = new Set([
  "pnl_diagnosis",
  "scenario_what_if",
  "cashflow_forecast_910"
]);

export function isHeavyFinancialTask(taskType = "") {
  return HEAVY_FINANCIAL_TASKS.has(String(taskType || "").trim());
}

export function getModelConfig() {
  const proProviderRaw = (process.env.PRO_PROVIDER || "gemini").trim().toLowerCase();
  const proProvider = proProviderRaw === "deepseek" ? "deepseek" : "gemini";

  const standartModel = (process.env.STANDART_MODEL || "gemini-3.5-flash-lite").trim();
  const standartFallbackModel = (process.env.STANDART_FALLBACK_MODEL || "gemini-3.8-flash").trim();

  const proGeminiModel = (process.env.PRO_GEMINI_MODEL || "gemini-4-hydrogen").trim();
  const proDeepSeekModel = (process.env.PRO_DEEPSEEK_MODEL || "deepseek-v4-pro").trim();
  const proDeepSeekBaseUrl = (process.env.PRO_DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1").trim().replace(/\/$/, "");
  const proDeepSeekThinkingRaw = (process.env.PRO_DEEPSEEK_THINKING || "").trim().toLowerCase();

  const geminiApiKey = (process.env.GEMINI_API_KEY || "").trim();
  const deepseekApiKey = (process.env.DEEPSEEK_API_KEY || "").trim();

  return {
    standartModel,
    standartFallbackModel,
    proProvider,
    proGeminiModel,
    proDeepSeekModel,
    proDeepSeekBaseUrl,
    proDeepSeekThinkingRaw,
    geminiApiKey,
    deepseekApiKey
  };
}

/**
 * Determine whether DeepSeek thinking mode should be enabled for a given task.
 * - Explicit `PRO_DEEPSEEK_THINKING=true|false` overrides auto behavior.
 * - Default: `true` for heavy financial tasks (`pnl_diagnosis`, `scenario_what_if`, `cashflow_forecast_910`),
 *   `false` for fast conversational/schema queries.
 */
export function resolveDeepSeekThinking(cfg, taskType = "") {
  if (cfg.proDeepSeekThinkingRaw === "true" || cfg.proDeepSeekThinkingRaw === "1") return true;
  if (cfg.proDeepSeekThinkingRaw === "false" || cfg.proDeepSeekThinkingRaw === "0") return false;
  return isHeavyFinancialTask(taskType);
}

/**
 * Conditional Gemini thinkingConfig: only passed to 3.8 / 4.x models that support thinkingLevel,
 * never sent to 3.5-flash-lite (avoids 400 Invalid Argument).
 */
export function getGeminiThinkingConfig(modelName = "", taskType = "") {
  const m = String(modelName || "").toLowerCase();
  if (/^gemini-(?:4|3\.8)/.test(m)) {
    return { thinkingLevel: isHeavyFinancialTask(taskType) ? "LOW" : "LOW" };
  }
  return null;
}

export function hasAnyLlmConfigured() {
  const cfg = getModelConfig();
  return Boolean(cfg.geminiApiKey || cfg.deepseekApiKey);
}
