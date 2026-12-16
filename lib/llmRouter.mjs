/**
 * Merux Unified LLM Router (Zero-Dependency ESM, Node 22 native fetch)
 *
 * - Standart: Gemini `STANDART_MODEL` (default `gemini-3.5-flash-lite`) -> fallback `STANDART_FALLBACK_MODEL` (`gemini-3.8-flash`)
 * - Pro (`PRO_PROVIDER=gemini`): `PRO_GEMINI_MODEL` (`gemini-4-hydrogen`) -> fallback `STANDART_FALLBACK_MODEL` -> `STANDART_MODEL`
 * - Pro (`PRO_PROVIDER=deepseek`):
 *     * Text/tabular -> OpenAI-compatible SSE/JSON (`PRO_DEEPSEEK_MODEL`, filters `reasoning_content`)
 *     * Multimodal (images/PDF) -> automatically routed to `PRO_GEMINI_MODEL` -> `STANDART_MODEL`
 *     * Fallback on transient 429/5xx/timeout/empty/missing key -> `PRO_GEMINI_MODEL` -> `STANDART_MODEL`
 * - Strict 404 handling: raises sticky `upstreamConfigFault` without silent fallback
 * - Prompt Caching friendly: static system prefix never mutated with random IDs/timestamps
 * - Returns `{ text, parsedJson, usage: { inputTokens, cachedTokens, outputTokens }, latencyMs, ttftMs, usedFallback }`
 */

import {
  getModelConfig,
  resolveDeepSeekThinking,
  getGeminiThinkingConfig,
  hasAnyLlmConfigured
} from "./modelConfig.mjs";
import { sendOpsAlert } from "./alerts.mjs";

export const PRIMARY_TIMEOUT_MS = 22_000;
export const FALLBACK_TIMEOUT_MS = 18_000;
const CIRCUIT_BREAKER_MS = 60_000;

let upstreamDegradedUntil = 0;
let upstreamConfigFault = false;
let totalAiCalls = 0;
let fallbackAiCalls = 0;

export function getRouterHealth() {
  const ready = hasAnyLlmConfigured() && !upstreamConfigFault && Date.now() >= upstreamDegradedUntil;
  return {
    ready,
    upstreamConfigFault,
    upstreamDegradedUntil,
    totalAiCalls,
    fallbackAiCalls
  };
}

export function markRouterDegraded(upstreamStatus = 503) {
  if (upstreamStatus === 404) {
    upstreamConfigFault = true;
  } else {
    upstreamDegradedUntil = Date.now() + CIRCUIT_BREAKER_MS;
  }
}

export function resetRouterHealthForTest() {
  upstreamDegradedUntil = 0;
  upstreamConfigFault = false;
  totalAiCalls = 0;
  fallbackAiCalls = 0;
}

export function isZeroHighlightValue(val) {
  const s = String(val ?? "").trim();
  if (!s || s === "—" || s === "-" || /^n\/?a$/i.test(s)) return true;
  const stripped = s
    .replace(/[₸$€£%,+\-−\s\u00a0]/g, "")
    .replace(/(kzt|usd|eur|rub|тг|тенге|теңге|тиын)/gi, "");
  if (!stripped) return true;
  const num = Number(stripped);
  return Number.isFinite(num) && num === 0;
}

export function filterMeaningfulHighlights(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((h) => h && typeof h === "object" && h.label && !isZeroHighlightValue(h.value));
}

export function extractPartialReplyFromJson(raw) {
  const s = String(raw || "").replace(/<think>[\s\S]*?<\/think>/gi, "");
  const matches = [...s.matchAll(/"reply"\s*:\s*"/g)];
  const m = matches.length ? matches[matches.length - 1] : null;
  if (!m) {
    const trimmed = s.trimStart();
    if (trimmed.length > 36 && !trimmed.startsWith("{") && !trimmed.startsWith("`") && !trimmed.startsWith("<")) {
      return trimmed;
    }
    return "";
  }
  let i = m.index + m[0].length;
  let out = "";
  while (i < s.length) {
    const ch = s[i];
    if (ch === '"') break;
    if (ch === "\\") {
      if (i + 1 >= s.length) break;
      const next = s[i + 1];
      if (next === "n") { out += "\n"; i += 2; continue; }
      if (next === "r") { out += "\r"; i += 2; continue; }
      if (next === "t") { out += "\t"; i += 2; continue; }
      if (next === '"' || next === "\\" || next === "/") { out += next; i += 2; continue; }
      if (next === "u") {
        if (i + 6 > s.length) break;
        const hex = s.slice(i + 2, i + 6);
        if (/^[0-9a-fA-F]{4}$/.test(hex)) {
          out += String.fromCharCode(parseInt(hex, 16));
          i += 6;
          continue;
        }
      }
      out += next;
      i += 2;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

export function normalizeExtractedJsonObj(obj, fallbackText = "") {
  if (!obj || typeof obj !== "object") {
    return { reply: String(fallbackText || "").trim(), actions: [], highlights: [] };
  }
  let replyVal = obj.reply;
  if (replyVal && typeof replyVal === "object" && typeof replyVal.reply === "string") {
    replyVal = replyVal.reply;
  } else if (replyVal && typeof replyVal === "object") {
    replyVal = JSON.stringify(replyVal, null, 2);
  } else if (typeof replyVal !== "string") {
    if (obj.detected_source && obj.column_mapping) {
      replyVal = JSON.stringify(obj, null, 2);
    } else {
      replyVal = typeof obj.summary === "string" ? obj.summary : "";
    }
  }
  return {
    ...obj,
    reply: String(replyVal || "").trim(),
    actions: Array.isArray(obj.actions) ? obj.actions : [],
    highlights: filterMeaningfulHighlights(obj.highlights)
  };
}

export function extractJson(text) {
  const withoutThink = String(text || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  if (!withoutThink) return { reply: "", actions: [], highlights: [] };
  const fenced = withoutThink.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : withoutThink;
  try {
    return normalizeExtractedJsonObj(JSON.parse(candidate), withoutThink);
  } catch (_) {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return normalizeExtractedJsonObj(JSON.parse(candidate.slice(start, end + 1)), withoutThink);
      } catch (_) {}
    }
    const recovered = extractPartialReplyFromJson(candidate).trim();
    if (recovered) return { reply: recovered, actions: [], highlights: [] };
    if (candidate.startsWith("{")) return { reply: "", actions: [], highlights: [] };
    return { reply: withoutThink, actions: [], highlights: [] };
  }
}

function createAttemptController(clientSignal, timeoutMs) {
  const controller = new AbortController();
  let timedOut = false;

  const onClientAbort = () => {
    controller.abort(clientSignal.reason || new DOMException("Client aborted request", "AbortError"));
  };

  if (clientSignal) {
    if (clientSignal.aborted) {
      onClientAbort();
    } else {
      clientSignal.addEventListener("abort", onClientAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new DOMException(`Upstream attempt timed out after ${timeoutMs}ms`, "AbortError"));
  }, timeoutMs);

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      if (clientSignal) {
        clientSignal.removeEventListener("abort", onClientAbort);
      }
    }
  };
}

function buildGeminiContents({ messages = [], message = "", attachments = [] }) {
  const contents = [];
  const cleanHist = Array.isArray(messages)
    ? messages.slice(-10).filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    : [];
  for (const h of cleanHist) {
    contents.push({
      role: h.role === "assistant" ? "model" : "user",
      parts: [{ text: h.content }]
    });
  }
  const userParts = [];
  if (typeof message === "string" && message.trim()) {
    userParts.push({ text: message });
  }
  for (const att of attachments || []) {
    if (att?.data && att?.mimeType) {
      userParts.push({ inlineData: { mimeType: att.mimeType, data: att.data } });
    }
  }
  if (userParts.length) {
    contents.push({ role: "user", parts: userParts });
  }
  return contents.length ? contents : [{ role: "user", parts: [{ text: "ping" }] }];
}

function buildOpenAiMessages({ systemInstruction = "", messages = [], message = "" }) {
  const out = [{ role: "system", content: String(systemInstruction || "") }];
  const cleanHist = Array.isArray(messages)
    ? messages.slice(-10).filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    : [];
  for (const h of cleanHist) {
    out.push({ role: h.role, content: h.content });
  }
  if (typeof message === "string" && message.trim()) {
    out.push({ role: "user", content: message });
  }
  return out;
}

function parseGeminiUsage(usageMetadata = {}) {
  return {
    inputTokens: Number(usageMetadata.promptTokenCount || 0),
    cachedTokens: Number(usageMetadata.cachedContentTokenCount || 0),
    outputTokens: Number(usageMetadata.candidatesTokenCount || 0)
  };
}

function parseOpenAiUsage(usage = {}) {
  return {
    inputTokens: Number(usage.prompt_tokens || 0),
    cachedTokens: Number(usage.prompt_cache_hit_tokens || usage.prompt_tokens_details?.cached_tokens || 0),
    outputTokens: Number(usage.completion_tokens || 0)
  };
}

async function invokeGeminiSingle({
  model,
  apiKey,
  systemInstruction,
  messages,
  message,
  attachments,
  taskType,
  stream,
  onDelta,
  attemptSignal,
  fetchImpl = globalThis.fetch
}) {
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY is not configured.");
    err.upstreamStatus = 503;
    throw err;
  }
  const t0 = Date.now();
  let ttftMs = null;

  const genConfig = {
    maxOutputTokens: 2048,
    responseMimeType: "application/json"
  };
  const thinkingCfg = getGeminiThinkingConfig(model, taskType);
  if (thinkingCfg) genConfig.thinkingConfig = thinkingCfg;

  const endpoint = stream
    ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`
    : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const res = await fetchImpl(endpoint, {
    method: "POST",
    signal: attemptSignal,
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: String(systemInstruction || "") }] },
      contents: buildGeminiContents({ messages, message, attachments }),
      generationConfig: genConfig
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    const err = new Error(`Gemini upstream ${res.status} (${model}): ${errText.slice(0, 240)}`);
    err.upstreamStatus = res.status;
    throw err;
  }

  let rawFullText = "";
  let usage = { inputTokens: 0, cachedTokens: 0, outputTokens: 0 };

  if (stream && res.body) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let sseBuf = "";
    let emittedLen = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      sseBuf += decoder.decode(value, { stream: true });
      let nlIdx;
      while ((nlIdx = sseBuf.indexOf("\n")) !== -1) {
        const line = sseBuf.slice(0, nlIdx).trim();
        sseBuf = sseBuf.slice(nlIdx + 1);
        if (!line.startsWith("data:")) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr || jsonStr === "[DONE]") continue;
        try {
          const evt = JSON.parse(jsonStr);
          if (evt.usageMetadata) usage = parseGeminiUsage(evt.usageMetadata);
          const parts = evt?.candidates?.[0]?.content?.parts;
          if (Array.isArray(parts)) {
            for (const p of parts) {
              if (p && !p.thought && typeof p.text === "string" && p.text.length > 0) {
                rawFullText += p.text;
              }
            }
            const partial = extractPartialReplyFromJson(rawFullText);
            if (partial.length > emittedLen) {
              if (ttftMs === null) ttftMs = Date.now() - t0;
              const slice = partial.slice(emittedLen);
              emittedLen = partial.length;
              if (onDelta) onDelta(slice);
            }
          }
        } catch (_) {}
      }
    }

    const parsedJson = extractJson(rawFullText);
    if (!parsedJson.reply && !parsedJson.summary) {
      throw new Error(`Empty Gemini stream response (${model})`);
    }
    if (parsedJson.reply && parsedJson.reply.length > emittedLen) {
      if (ttftMs === null) ttftMs = Date.now() - t0;
      if (onDelta) onDelta(parsedJson.reply.slice(emittedLen));
    }
    return {
      text: parsedJson.reply || parsedJson.summary || "",
      parsedJson,
      usage,
      latencyMs: Date.now() - t0,
      ttftMs: ttftMs ?? (Date.now() - t0),
      usedModel: model,
      usedProvider: "gemini"
    };
  }

  const payload = await res.json();
  if (payload.usageMetadata) usage = parseGeminiUsage(payload.usageMetadata);
  const parts = payload?.candidates?.[0]?.content?.parts || [];
  rawFullText = parts.filter((p) => p && !p.thought && typeof p.text === "string").map((p) => p.text).join("");
  const parsedJson = extractJson(rawFullText);
  if (!parsedJson.reply && !parsedJson.summary) {
    throw new Error(`Empty Gemini JSON response (${model})`);
  }
  const latencyMs = Date.now() - t0;
  return {
    text: parsedJson.reply || parsedJson.summary || "",
    parsedJson,
    usage,
    latencyMs,
    ttftMs: latencyMs,
    usedModel: model,
    usedProvider: "gemini"
  };
}

async function invokeDeepSeekSingle({
  model,
  baseUrl,
  apiKey,
  systemInstruction,
  messages,
  message,
  thinking,
  stream,
  onDelta,
  attemptSignal,
  fetchImpl = globalThis.fetch
}) {
  if (!apiKey) {
    const err = new Error("DEEPSEEK_API_KEY is not configured.");
    err.upstreamStatus = 503;
    throw err;
  }
  const t0 = Date.now();
  let ttftMs = null;

  const bodyObj = {
    model,
    max_tokens: 2048,
    stream: Boolean(stream),
    response_format: { type: "json_object" },
    messages: buildOpenAiMessages({ systemInstruction, messages, message })
  };
  if (thinking) {
    bodyObj.thinking = { type: "enabled" };
  }
  if (stream) {
    bodyObj.stream_options = { include_usage: true };
  }

  const res = await fetchImpl(`${baseUrl}/chat/completions`, {
    method: "POST",
    signal: attemptSignal,
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify(bodyObj)
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    const err = new Error(`DeepSeek upstream ${res.status} (${model}): ${errText.slice(0, 240)}`);
    err.upstreamStatus = res.status;
    throw err;
  }

  let rawFullText = "";
  let usage = { inputTokens: 0, cachedTokens: 0, outputTokens: 0 };

  if (stream && res.body) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let sseBuf = "";
    let emittedLen = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      sseBuf += decoder.decode(value, { stream: true });
      let nlIdx;
      while ((nlIdx = sseBuf.indexOf("\n")) !== -1) {
        const line = sseBuf.slice(0, nlIdx).trim();
        sseBuf = sseBuf.slice(nlIdx + 1);
        if (!line.startsWith("data:")) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr || jsonStr === "[DONE]") continue;
        try {
          const evt = JSON.parse(jsonStr);
          if (evt.usage) usage = parseOpenAiUsage(evt.usage);
          // Explicitly ignore delta.reasoning_content so only clean content reaches the client
          const chunkTxt = evt?.choices?.[0]?.delta?.content;
          if (typeof chunkTxt === "string" && chunkTxt.length > 0) {
            rawFullText += chunkTxt;
            const partial = extractPartialReplyFromJson(rawFullText);
            if (partial.length > emittedLen) {
              if (ttftMs === null) ttftMs = Date.now() - t0;
              const slice = partial.slice(emittedLen);
              emittedLen = partial.length;
              if (onDelta) onDelta(slice);
            }
          }
        } catch (_) {}
      }
    }

    const parsedJson = extractJson(rawFullText);
    if (!parsedJson.reply && !parsedJson.summary) {
      throw new Error(`Empty DeepSeek stream response (${model})`);
    }
    if (parsedJson.reply && parsedJson.reply.length > emittedLen) {
      if (ttftMs === null) ttftMs = Date.now() - t0;
      if (onDelta) onDelta(parsedJson.reply.slice(emittedLen));
    }
    return {
      text: parsedJson.reply || parsedJson.summary || "",
      parsedJson,
      usage,
      latencyMs: Date.now() - t0,
      ttftMs: ttftMs ?? (Date.now() - t0),
      usedModel: model,
      usedProvider: "deepseek"
    };
  }

  const payload = await res.json();
  if (payload.usage) usage = parseOpenAiUsage(payload.usage);
  rawFullText = payload?.choices?.[0]?.message?.content || "";
  const parsedJson = extractJson(rawFullText);
  if (!parsedJson.reply && !parsedJson.summary) {
    throw new Error(`Empty DeepSeek JSON response (${model})`);
  }
  const latencyMs = Date.now() - t0;
  return {
    text: parsedJson.reply || parsedJson.summary || "",
    parsedJson,
    usage,
    latencyMs,
    ttftMs: latencyMs,
    usedModel: model,
    usedProvider: "deepseek"
  };
}

function buildRouteChain(tier, hasAttachments, cfg) {
  const chain = [];
  const pushUnique = (provider, model) => {
    if (!model) return;
    if (!chain.some((c) => c.provider === provider && c.model === model)) {
      chain.push({ provider, model });
    }
  };

  if (tier === "pro") {
    if (cfg.proProvider === "deepseek" && !hasAttachments && cfg.deepseekApiKey) {
      pushUnique("deepseek", cfg.proDeepSeekModel);
    }
    pushUnique("gemini", cfg.proGeminiModel);
    pushUnique("gemini", cfg.standartFallbackModel);
    pushUnique("gemini", cfg.standartModel);
  } else {
    pushUnique("gemini", cfg.standartModel);
    pushUnique("gemini", cfg.standartFallbackModel);
  }
  return chain;
}

async function executeByTier({
  tier = "standart",
  systemInstruction = "",
  messages = [],
  message = "",
  attachments = [],
  taskType = "",
  stream = false,
  onDelta = null,
  signal = null,
  primaryTimeoutMs = PRIMARY_TIMEOUT_MS,
  fallbackTimeoutMs = FALLBACK_TIMEOUT_MS,
  retryDelayMs = 600,
  fetchImpl = globalThis.fetch
}) {
  const cfg = getModelConfig();
  const hasAttachments = Array.isArray(attachments) && attachments.length > 0;
  const chain = buildRouteChain(tier, hasAttachments, cfg);
  let lastErr = null;

  for (let idx = 0; idx < chain.length; idx++) {
    if (signal?.aborted) {
      throw signal.reason || new DOMException("Client aborted request", "AbortError");
    }
    const hop = chain[idx];
    const usedFallback = idx > 0;
    const attemptTimeoutMs = idx === 0 ? primaryTimeoutMs : fallbackTimeoutMs;
    const attempt = createAttemptController(signal, attemptTimeoutMs);
    try {
      const result =
        hop.provider === "deepseek"
          ? await invokeDeepSeekSingle({
              model: hop.model,
              baseUrl: cfg.proDeepSeekBaseUrl,
              apiKey: cfg.deepseekApiKey,
              systemInstruction,
              messages,
              message,
              thinking: resolveDeepSeekThinking(cfg, taskType),
              stream,
              onDelta,
              attemptSignal: attempt.signal,
              fetchImpl
            })
          : await invokeGeminiSingle({
              model: hop.model,
              apiKey: cfg.geminiApiKey,
              systemInstruction,
              messages,
              message,
              attachments,
              taskType,
              stream,
              onDelta,
              attemptSignal: attempt.signal,
              fetchImpl
            });

      attempt.cleanup();
      upstreamDegradedUntil = 0;
      upstreamConfigFault = false;
      totalAiCalls++;
      if (usedFallback) fallbackAiCalls++;
      const ratio = totalAiCalls ? Math.round((fallbackAiCalls / totalAiCalls) * 100) : 0;
      console.log(
        `[ai-${tier}${stream ? "-stream" : ""}] served_by=${hop.provider}/${hop.model} fallback=${usedFallback} fallback_rate=${ratio}% latency=${result.latencyMs}ms ttft=${result.ttftMs}ms tokens=${result.usage.inputTokens}/${result.usage.cachedTokens}/${result.usage.outputTokens}`
      );
      return { ...result, usedFallback };
    } catch (err) {
      const timedOut = attempt.didTimeout();
      attempt.cleanup();
      // If client disconnected (req.on('close')), abort immediately without fallback
      if (signal?.aborted) throw err;
      lastErr = err;
      // Strict 404 rule: sticky config fault — never mask an invalid model ID with silent fallback
      if (err?.upstreamStatus === 404) {
        upstreamConfigFault = true;
        console.error(`[CRITICAL] Model config fault (404) for '${hop.provider}/${hop.model}': ${err.message}`);
        void sendOpsAlert({
          code: "llm_config_fault_404",
          route: `/llm/${tier}`,
          status: "404",
          reason: `${hop.provider}/${hop.model}`
        });
        throw err;
      }
      const isTransient =
        timedOut ||
        [429, 500, 502, 503, 504].includes(err?.upstreamStatus) ||
        err?.name === "AbortError" ||
        err?.name === "TimeoutError" ||
        /timeout|timed out|Empty .* response/i.test(String(err?.message || ""));
      if (isTransient && idx + 1 < chain.length) {
        const reason = timedOut ? `attempt timeout (${attemptTimeoutMs}ms)` : String(err?.message || "").slice(0, 100);
        console.warn(`[ai-${tier}] transient failure on ${hop.provider}/${hop.model} (${reason}), falling back to ${chain[idx + 1].provider}/${chain[idx + 1].model}`);
        if (retryDelayMs > 0) {
          await new Promise((r) => setTimeout(r, retryDelayMs));
        }
        continue;
      }
      if (timedOut || [429, 500, 502, 503, 504].includes(err?.upstreamStatus)) {
        upstreamDegradedUntil = Date.now() + CIRCUIT_BREAKER_MS;
      }
      if (usedFallback || idx + 1 >= chain.length) {
        void sendOpsAlert({
          code: "llm_chain_exhausted",
          route: `/llm/${tier}`,
          status: String(err?.upstreamStatus || (timedOut ? "timeout" : "error")),
          reason: timedOut ? "primary_and_fallback_timeout" : `failed_after_${idx + 1}_hops`
        });
      }
      throw err;
    }
  }
  throw lastErr || new Error("No LLM provider configured.");
}

export async function streamChatByTier(opts) {
  return executeByTier({ ...opts, stream: true });
}

export async function generateChatByTier(opts) {
  return executeByTier({ ...opts, stream: false });
}
