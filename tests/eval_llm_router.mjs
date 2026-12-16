#!/usr/bin/env node
/**
 * Zero-API-quota unit test suite for lib/llmRouter.mjs:
 *  1. Default per-attempt timeout budgets (22s primary / 18s fallback)
 *  2. Primary hang timeout -> fresh AbortController fallback succeeds
 *  3. Primary 503 -> fallback succeeds
 *  4. Pro DeepSeek 503 -> fallback to Gemini Pro succeeds
 *  5. Pro DeepSeek + PNG attachment -> auto-routes directly to Gemini Vision
 *  6. Strict 404 -> no fallback, sticky upstreamConfigFault (ready: false)
 *  7. Client disconnect (req.on('close')) -> immediate upstream abort, no fallback
 */

import assert from "node:assert/strict";
import {
  PRIMARY_TIMEOUT_MS,
  FALLBACK_TIMEOUT_MS,
  generateChatByTier,
  getRouterHealth,
  resetRouterHealthForTest
} from "../lib/llmRouter.mjs";

const origEnv = { ...process.env };
function restoreEnv() {
  for (const k of Object.keys(process.env)) {
    if (!(k in origEnv)) delete process.env[k];
  }
  Object.assign(process.env, origEnv);
}

function makeGeminiOkResponse(replyText) {
  return {
    ok: true,
    status: 200,
    async json() {
      return {
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify({ reply: replyText, actions: [], highlights: [] }) }]
            }
          }
        ],
        usageMetadata: { promptTokenCount: 120, cachedContentTokenCount: 0, candidatesTokenCount: 25 }
      };
    }
  };
}

function makeErrorResponse(status, msg) {
  return {
    ok: false,
    status,
    async text() {
      return JSON.stringify({ error: { code: status, message: msg } });
    }
  };
}

let passed = 0;
async function test(name, fn) {
  resetRouterHealthForTest();
  process.env.GEMINI_API_KEY = "test-gemini-key";
  process.env.DEEPSEEK_API_KEY = "test-deepseek-key";
  process.env.STANDART_MODEL = "gemini-3.5-flash-lite";
  process.env.STANDART_FALLBACK_MODEL = "gemini-3.8-flash";
  process.env.PRO_PROVIDER = "gemini";
  process.env.PRO_GEMINI_MODEL = "gemini-4-hydrogen";
  process.env.PRO_DEEPSEEK_MODEL = "deepseek-v4-pro";
  try {
    await fn();
    passed++;
    console.log(`PASS ${name}`);
  } finally {
    restoreEnv();
    resetRouterHealthForTest();
  }
}

await test("1. Default per-attempt timeout budgets (22s primary / 18s fallback)", async () => {
  assert.equal(PRIMARY_TIMEOUT_MS, 22_000);
  assert.equal(FALLBACK_TIMEOUT_MS, 18_000);
});

await test("2. Primary hang timeout triggers fallback with fresh non-aborted AbortController", async () => {
  const calls = [];
  const signals = [];
  const mockFetch = (url, opts) => {
    calls.push(url);
    signals.push(opts.signal);
    if (calls.length === 1) {
      // Simulate hung primary that never resolves until its per-attempt signal aborts
      return new Promise((_, reject) => {
        opts.signal.addEventListener("abort", () => {
          reject(opts.signal.reason || new DOMException("Aborted", "AbortError"));
        });
      });
    }
    // Fallback MUST receive a fresh, non-aborted AbortSignal
    assert.equal(opts.signal.aborted, false, "Fallback received an already-aborted signal!");
    assert.notEqual(signals[0], opts.signal, "Fallback reused the primary AbortSignal!");
    return Promise.resolve(makeGeminiOkResponse("Fallback succeeded after primary timeout"));
  };

  const out = await generateChatByTier({
    tier: "standart",
    systemInstruction: "sys",
    message: "hello",
    primaryTimeoutMs: 80,
    fallbackTimeoutMs: 500,
    retryDelayMs: 0,
    fetchImpl: mockFetch
  });

  assert.equal(calls.length, 2);
  assert.match(calls[0], /gemini-3\.5-flash-lite/);
  assert.match(calls[1], /gemini-3\.8-flash/);
  assert.equal(signals[0].aborted, true);
  assert.equal(out.usedFallback, true);
  assert.equal(out.usedModel, "gemini-3.8-flash");
  assert.equal(out.parsedJson.reply, "Fallback succeeded after primary timeout");
});

await test("3. Primary 503 triggers fallback and returns clean response", async () => {
  const calls = [];
  const mockFetch = async (url) => {
    calls.push(url);
    if (calls.length === 1) return makeErrorResponse(503, "High demand");
    return makeGeminiOkResponse("Recovered on fallback after 503");
  };

  const out = await generateChatByTier({
    tier: "standart",
    systemInstruction: "sys",
    message: "hello",
    retryDelayMs: 0,
    fetchImpl: mockFetch
  });

  assert.equal(calls.length, 2);
  assert.equal(out.usedFallback, true);
  assert.equal(out.usedModel, "gemini-3.8-flash");
  assert.equal(out.parsedJson.reply, "Recovered on fallback after 503");
});

await test("4. Pro DeepSeek 503 falls back to Gemini Pro (gemini-4-hydrogen)", async () => {
  process.env.PRO_PROVIDER = "deepseek";
  const calls = [];
  const mockFetch = async (url) => {
    calls.push(url);
    if (calls.length === 1) return makeErrorResponse(503, "DeepSeek overloaded");
    return makeGeminiOkResponse("Pro Gemini fallback reply");
  };

  const out = await generateChatByTier({
    tier: "pro",
    systemInstruction: "sys",
    message: "analyze P&L",
    retryDelayMs: 0,
    fetchImpl: mockFetch
  });

  assert.equal(calls.length, 2);
  assert.match(calls[0], /deepseek\.com/);
  assert.match(calls[1], /gemini-4-hydrogen/);
  assert.equal(out.usedFallback, true);
  assert.equal(out.usedProvider, "gemini");
  assert.equal(out.usedModel, "gemini-4-hydrogen");
});

await test("5. Pro DeepSeek + PNG attachment auto-routes directly to Gemini Vision", async () => {
  process.env.PRO_PROVIDER = "deepseek";
  const calls = [];
  const mockFetch = async (url) => {
    calls.push(url);
    return makeGeminiOkResponse("Vision extracted receipt");
  };

  const out = await generateChatByTier({
    tier: "pro",
    systemInstruction: "sys",
    message: "inspect receipt",
    attachments: [{ data: "AAAA", mimeType: "image/png" }],
    retryDelayMs: 0,
    fetchImpl: mockFetch
  });

  assert.equal(calls.length, 1);
  assert.match(calls[0], /gemini-4-hydrogen/);
  assert.equal(out.usedFallback, false);
  assert.equal(out.usedProvider, "gemini");
});

await test("6. Strict 404 sets sticky upstreamConfigFault without silent fallback", async () => {
  const calls = [];
  const mockFetch = async (url) => {
    calls.push(url);
    return makeErrorResponse(404, "Model not found");
  };

  await assert.rejects(
    () =>
      generateChatByTier({
        tier: "standart",
        systemInstruction: "sys",
        message: "hello",
        retryDelayMs: 0,
        fetchImpl: mockFetch
      }),
    (err) => err.upstreamStatus === 404
  );

  assert.equal(calls.length, 1, "404 must NOT trigger silent fallback!");
  const health = getRouterHealth();
  assert.equal(health.upstreamConfigFault, true);
  assert.equal(health.ready, false);
});

await test("7. Client disconnect (req.on close) immediately aborts upstream without fallback", async () => {
  const clientCtrl = new AbortController();
  const calls = [];
  let upstreamAborted = false;

  const mockFetch = (url, opts) => {
    calls.push(url);
    return new Promise((_, reject) => {
      opts.signal.addEventListener("abort", () => {
        upstreamAborted = true;
        reject(new DOMException("Client disconnected", "AbortError"));
      });
      setTimeout(() => clientCtrl.abort(), 30);
    });
  };

  await assert.rejects(
    () =>
      generateChatByTier({
        tier: "standart",
        systemInstruction: "sys",
        message: "hello",
        signal: clientCtrl.signal,
        primaryTimeoutMs: 5000,
        fallbackTimeoutMs: 5000,
        retryDelayMs: 0,
        fetchImpl: mockFetch
      }),
    (err) => err.name === "AbortError"
  );

  assert.equal(upstreamAborted, true);
  assert.equal(calls.length, 1, "Client disconnect must NOT trigger fallback!");
});

console.log(`\nALL ${passed}/7 LLM ROUTER UNIT TESTS PASSED!`);
