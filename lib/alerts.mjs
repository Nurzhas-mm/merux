/**
 * Merux Lightweight Telegram Ops Alerts (Zero-Dependency ESM, Node 22 native fetch)
 * - No-op unless both ALERT_TG_BOT_TOKEN and ALERT_TG_CHAT_ID are set in .env
 * - Anti-spam throttling: max 1 identical alert key per 5 minutes
 * - Hard 4s AbortController timeout; never throws or blocks request handlers
 * - Strict PII exclusion: only sends event code, route, file extension, status, short error tag, and ISO timestamp
 */

const THROTTLE_WINDOW_MS = 5 * 60 * 1000;
const ALERT_TIMEOUT_MS = 4_000;
const lastSentByKey = new Map();

function sanitizeTag(val, maxLen = 64) {
  return String(val || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[redacted]")
    .replace(/\b\d{10,16}\b/g, "[redacted]")
    .trim()
    .slice(0, maxLen);
}

export function resetAlertThrottleForTest() {
  lastSentByKey.clear();
}

export async function sendOpsAlert(
  { code = "api_error", route = "", ext = "", status = "", reason = "" } = {},
  { fetchImpl = globalThis.fetch, nowMs = Date.now(), throttleMs = THROTTLE_WINDOW_MS } = {}
) {
  const token = String(process.env.ALERT_TG_BOT_TOKEN || "").trim();
  const chatId = String(process.env.ALERT_TG_CHAT_ID || "").trim();
  if (!token || !chatId) {
    return { sent: false, reason: "unconfigured" };
  }

  const safeCode = sanitizeTag(code, 40) || "api_error";
  const safeRoute = sanitizeTag(route, 48);
  const safeExt = sanitizeTag(ext, 12);
  const safeStatus = sanitizeTag(status, 12);
  const safeReason = sanitizeTag(reason, 80);

  const throttleKey = `${safeCode}|${safeRoute}|${safeExt}|${safeStatus}`;
  const prev = lastSentByKey.get(throttleKey) || 0;
  if (nowMs - prev < throttleMs) {
    return { sent: false, reason: "throttled", throttleKey };
  }
  lastSentByKey.set(throttleKey, nowMs);

  // Prune stale throttle keys to keep memory bounded
  if (lastSentByKey.size > 200) {
    for (const [k, ts] of lastSentByKey.entries()) {
      if (nowMs - ts >= throttleMs) lastSentByKey.delete(k);
    }
  }

  const lines = [
    `[Merux Alert] ${safeCode}`,
    safeRoute ? `route: ${safeRoute}` : "",
    safeStatus ? `status: ${safeStatus}` : "",
    safeExt ? `ext: ${safeExt}` : "",
    safeReason ? `reason: ${safeReason}` : "",
    `time: ${new Date(nowMs).toISOString()}`
  ].filter(Boolean);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ALERT_TIMEOUT_MS);
  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join("\n"),
        disable_web_page_preview: true
      })
    });
    return { sent: Boolean(res?.ok), status: res?.status || 0 };
  } catch (_) {
    return { sent: false, reason: "network_or_timeout" };
  } finally {
    clearTimeout(timer);
  }
}

export async function sendOwnerNotification(
  { title = "Merux", lines = [], throttleKey = "", throttleMs = 0 } = {},
  { fetchImpl = globalThis.fetch, nowMs = Date.now() } = {}
) {
  const token = String(process.env.ALERT_TG_BOT_TOKEN || "").trim();
  const chatId = String(process.env.ALERT_TG_CHAT_ID || "").trim();
  if (!token || !chatId) {
    return { sent: false, reason: "unconfigured" };
  }

  if (throttleKey && throttleMs > 0) {
    const prev = lastSentByKey.get(throttleKey) || 0;
    if (nowMs - prev < throttleMs) {
      return { sent: false, reason: "throttled", throttleKey };
    }
    lastSentByKey.set(throttleKey, nowMs);
    if (lastSentByKey.size > 400) {
      for (const [k, ts] of lastSentByKey.entries()) {
        if (nowMs - ts >= 60 * 60 * 1000) lastSentByKey.delete(k);
      }
    }
  }

  const text = [String(title || "").trim(), ...(Array.isArray(lines) ? lines : [])]
    .map((l) => String(l || "").trim())
    .filter(Boolean)
    .join("\n")
    .slice(0, 1200);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ALERT_TIMEOUT_MS);
  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true
      })
    });
    return { sent: Boolean(res?.ok), status: res?.status || 0 };
  } catch (_) {
    return { sent: false, reason: "network_or_timeout" };
  } finally {
    clearTimeout(timer);
  }
}
