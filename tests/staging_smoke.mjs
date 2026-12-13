#!/usr/bin/env node
/**
 * Merux Staging Smoke Test (5 Checks)
 * Usage:
 *   STAGING_BASIC_USER=pilot STAGING_BASIC_PASS='...' node tests/staging_smoke.mjs https://merux-staging.railway.app
 *   node tests/staging_smoke.mjs http://localhost:8080   # works without Basic Auth locally
 */

const BASE = (process.argv[2] || "http://localhost:8080").replace(/\/$/, "");
const USER = process.env.STAGING_BASIC_USER || "";
const PASS = process.env.STAGING_BASIC_PASS || "";
const headers = {};
if (USER && PASS) {
  headers.Authorization = "Basic " + Buffer.from(`${USER}:${PASS}`).toString("base64");
}

async function smoke() {
  console.log(`Running Merux Staging Smoke Suite against ${BASE}...\n`);
  const tests = [
    { name: "health", url: `${BASE}/api/health`, expect: 200 },
    { name: "favicon_ico_v5", url: `${BASE}/merux-crystal-v5.ico`, expect: 200, assertBytesMin: 10000 },
    { name: "favicon_png32", url: `${BASE}/merux-crystal-32.png`, expect: 200, assertBytesMin: 1000 },
    { name: "apple_touch_icon", url: `${BASE}/apple-touch-icon-precomposed.png`, expect: 200, assertBytesMin: 4000 },
    { name: "config", url: `${BASE}/api/config`, expect: 200 },
    { name: "status", url: `${BASE}/api/status`, expect: 200 },
    {
      name: "limits_standart_pro",
      url: `${BASE}/api/limits`,
      expect: 200,
      assertJson: (j) => j.ok === true && (j.quota?.plan === "Standart" || j.quota?.plan === "Pro") && j.quota?.limits?.chat > 0 && j.quota?.limits?.upload > 0
    },
    { name: "workspace_401", url: `${BASE}/api/workspace`, expect: 401 },
    { name: "leak_block_server_mjs", url: `${BASE}/server.mjs`, expect: 404 },
    { name: "leak_block_dotenv", url: `${BASE}/.env`, expect: 404 },
    { name: "stealth_admin_404", url: `${BASE}/api/admin/overview`, expect: 404 },
    {
      name: "upload_413",
      url: `${BASE}/api/upload`,
      method: "POST",
      extraHeaders: { "Content-Type": "application/json" },
      body: "x".repeat(11_000_000),
      expect: 413
    },
    {
      name: "chat_live",
      url: `${BASE}/api/chat`,
      method: "POST",
      extraHeaders: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lang: "RU",
        message: "ping",
        data: { businessName: "Smoke", inventory: [], sales: [] },
        metrics: { opResult: 0 },
        history: []
      }),
      expect: 200,
      assertJson: (j) => j.mode === "live" && typeof j.reply === "string" && j.reply.trim().length > 0
    },
    {
      name: "chat_stream_sse",
      url: `${BASE}/api/chat`,
      method: "POST",
      extraHeaders: { "Content-Type": "application/json", "Accept": "text/event-stream" },
      body: JSON.stringify({
        lang: "RU",
        message: "Коротко представься в двух предложениях",
        data: { businessName: "Smoke", inventory: [], sales: [] },
        metrics: { opResult: 0 },
        history: [],
        stream: true
      }),
      expect: 200,
      assertSse: true
    }
  ];

  let pass = 0;
  let fail = 0;
  for (const t of tests) {
    try {
      const res = await fetch(t.url, {
        method: t.method || "GET",
        headers: { ...headers, ...(t.extraHeaders || {}) },
        body: t.body
      });
      let ok = res.status === t.expect;
      let detail = `${res.status} (expected ${t.expect})`;
      if (ok && t.assertBytesMin) {
        const buf = await res.arrayBuffer();
        const cl = Number(res.headers.get("content-length") || 0);
        ok = buf.byteLength >= t.assertBytesMin && cl === buf.byteLength;
        detail += ` (${buf.byteLength} bytes, content-length=${cl})`;
      }
      if (ok && t.assertSse) {
        const ct = String(res.headers.get("content-type") || "");
        const txt = await res.text();
        const hasDelta = txt.includes("event: delta");
        const hasDone = txt.includes("event: done") && txt.includes('"mode":"live"');
        ok = ct.includes("text/event-stream") && hasDelta && hasDone;
        detail += ` (ct=${ct.split(";")[0]}, delta=${hasDelta}, done=${hasDone})`;
      }
      if (ok && t.assertJson) {
        const j = await res.json().catch(() => ({}));
        ok = Boolean(t.assertJson(j));
        if (!ok) detail += ` — JSON assertion failed (${JSON.stringify(j).slice(0, 120)})`;
      }
      console.log(`${ok ? "PASS" : "FAIL"} ${t.name}: ${detail}`);
      ok ? pass++ : fail++;
    } catch (err) {
      console.log(`FAIL ${t.name}: network error (${err.message})`);
      fail++;
    }
  }
  console.log(`\n${pass}/${tests.length} passed`);
  process.exit(fail ? 1 : 0);
}

smoke();
