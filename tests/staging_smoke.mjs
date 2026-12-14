#!/usr/bin/env node
/**
 * Merux Staging Smoke Test (15 Checks)
 * Usage:
 *   node tests/staging_smoke.mjs https://merux-production.up.railway.app
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = (process.argv[2] || "http://localhost:8080").replace(/\/$/, "");
const USER = process.env.STAGING_BASIC_USER || "";
const PASS = process.env.STAGING_BASIC_PASS || "";
const headers = {};
if (USER && PASS) {
  headers.Authorization = "Basic " + Buffer.from(`${USER}:${PASS}`).toString("base64");
}

async function resolveSmokeBearerToken() {
  if (process.env.SMOKE_BEARER_TOKEN) return process.env.SMOKE_BEARER_TOKEN;
  const vaultPath = path.join(__dirname, "..", ".merux-admin-credentials.txt");
  if (!fs.existsSync(vaultPath)) return null;
  try {
    const vault = fs.readFileSync(vaultPath, "utf8");
    const email = (vault.match(/Логин \(Email\):\s+(\S+)/) || [])[1];
    const pass = (vault.match(/Пароль:\s+(\S+)/) || [])[1];
    if (!email || !pass) return null;
    const cfg = await (await fetch(`${BASE}/api/config`, { headers })).json();
    if (!cfg?.supabaseUrl || !cfg?.supabaseAnonKey) return null;
    const sb = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: false } });
    const { data } = await sb.auth.signInWithPassword({ email, password: pass });
    return data?.session?.access_token || null;
  } catch (_) {
    return null;
  }
}

async function smoke() {
  console.log(`Running Merux Staging Smoke Suite against ${BASE}...\n`);
  const bearer = await resolveSmokeBearerToken();
  const authHeaders = bearer ? { Authorization: `Bearer ${bearer}` } : {};

  const tests = [
    { name: "health", url: `${BASE}/api/health`, expect: 200 },
    { name: "favicon_ico_v5", url: `${BASE}/merux-crystal-v5.ico`, expect: 200, assertBytesMin: 10000 },
    { name: "favicon_png32", url: `${BASE}/merux-crystal-32.png`, expect: 200, assertBytesMin: 1000 },
    { name: "apple_touch_icon", url: `${BASE}/apple-touch-icon-precomposed.png`, expect: 200, assertBytesMin: 4000 },
    { name: "config", url: `${BASE}/api/config`, expect: 200 },
    { name: "status", url: `${BASE}/api/status`, expect: 200 },
    {
      name: "limits_guest_pct_only",
      url: `${BASE}/api/limits`,
      expect: 200,
      assertJson: (j) =>
        j.ok === true &&
        j.quota?.signedIn === false &&
        j.quota?.tier === "guest" &&
        typeof j.quota?.remainingPct?.chat === "number" &&
        typeof j.quota?.remainingPct?.upload === "number" &&
        j.quota?.limits === undefined &&
        j.quota?.used === undefined
    },
    { name: "workspace_401", url: `${BASE}/api/workspace`, expect: 401 },
    { name: "workspace_delete_401", url: `${BASE}/api/workspace`, method: "DELETE", expect: 401 },
    { name: "robots_txt", url: `${BASE}/robots.txt`, expect: 200 },
    { name: "sitemap_xml", url: `${BASE}/sitemap.xml`, expect: 200 },
    {
      name: "funnel_event_200",
      url: `${BASE}/api/event`,
      method: "POST",
      extraHeaders: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "landing_view", lang: "RU" }),
      expect: 200,
      assertJson: (j) => j.ok === true
    },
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
    }
  ];

  const isLocal = BASE.includes("localhost") || BASE.includes("127.0.0.1");
  if (isLocal) {
    const guestIp = `198.51.100.${Math.floor(Math.random() * 190) + 20}`;
    const csvPayload = JSON.stringify({
      filename: "guest_smoke.csv",
      mimeType: "text/csv",
      lang: "RU",
      dataBase64: Buffer.from("sku,qty,price\nТовар А,2,5000\n").toString("base64")
    });
    for (let i = 1; i <= 5; i++) {
      tests.push({
        name: `guest_chat_${i}_of_5`,
        url: `${BASE}/api/chat`,
        method: "POST",
        extraHeaders: { "Content-Type": "application/json", "X-Forwarded-For": guestIp },
        body: JSON.stringify({ lang: "RU", message: `ping ${i}` }),
        expect: 200,
        assertJson: (j) =>
          (j.mode === "live" || j.mode === "local") &&
          j.quota?.tier === "guest" &&
          j.quota?.signedIn === false &&
          j.quota?.remainingPct?.chat === Math.max(0, 100 - i * 20)
      });
    }
    tests.push({
      name: "guest_chat_6_limit_429",
      url: `${BASE}/api/chat`,
      method: "POST",
      extraHeaders: { "Content-Type": "application/json", "X-Forwarded-For": guestIp },
      body: JSON.stringify({ lang: "RU", message: "ping 6" }),
      expect: 429,
      assertJson: (j) => j.code === "guest_quota_exceeded" && j.requireAuth === true && j.quota?.remainingPct?.chat === 0
    });
    for (let i = 1; i <= 2; i++) {
      tests.push({
        name: `guest_upload_${i}_of_2`,
        url: `${BASE}/api/upload`,
        method: "POST",
        extraHeaders: { "Content-Type": "application/json", "X-Forwarded-For": guestIp },
        body: csvPayload,
        expect: 200,
        assertJson: (j) =>
          j.ok === true &&
          j.quota?.tier === "guest" &&
          j.quota?.signedIn === false &&
          j.quota?.remainingPct?.upload === Math.max(0, 100 - i * 50)
      });
    }
    tests.push({
      name: "guest_upload_3_limit_429",
      url: `${BASE}/api/upload`,
      method: "POST",
      extraHeaders: { "Content-Type": "application/json", "X-Forwarded-For": guestIp },
      body: csvPayload,
      expect: 429,
      assertJson: (j) => j.code === "guest_quota_exceeded" && j.requireAuth === true && j.quota?.remainingPct?.upload === 0
    });
  } else {
    tests.push({
      name: "guest_chat_allowed",
      url: `${BASE}/api/chat`,
      method: "POST",
      extraHeaders: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: "RU", message: "ping" }),
      expectAny: [200, 429],
      assertJson: (j, status) =>
        status === 200
          ? j.quota?.tier === "guest" && j.quota?.signedIn === false
          : j.code === "guest_quota_exceeded" && j.requireAuth === true
    });
  }

  if (bearer) {
    tests.push(
      {
        name: "limits_auth_pct_only",
        url: `${BASE}/api/limits`,
        extraHeaders: authHeaders,
        expect: 200,
        assertJson: (j) =>
          j.ok === true &&
          (j.quota?.plan === "Standart" || j.quota?.plan === "Pro") &&
          typeof j.quota?.usagePct?.chat === "number" &&
          typeof j.quota?.usagePct?.upload === "number" &&
          j.quota?.limits === undefined &&
          j.quota?.used === undefined
      },
      {
        name: "chat_live_auth",
        url: `${BASE}/api/chat`,
        method: "POST",
        extraHeaders: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({
          lang: "RU",
          message: "ping",
          data: { businessName: "Smoke", inventory: [], sales: [] },
          metrics: { opResult: 0 },
          history: []
        }),
        expect: 200,
        assertJson: (j) => j.mode === "live" && typeof j.reply === "string" && j.reply.trim().length > 0 && typeof j.quota?.usagePct?.chat === "number"
      },
      {
        name: "chat_stream_sse_auth",
        url: `${BASE}/api/chat`,
        method: "POST",
        extraHeaders: { "Content-Type": "application/json", "Accept": "text/event-stream", ...authHeaders },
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
    );
  }

  let pass = 0;
  let fail = 0;
  for (const t of tests) {
    try {
      const res = await fetch(t.url, {
        method: t.method || "GET",
        headers: { ...headers, ...(t.extraHeaders || {}) },
        body: t.body
      });
      let ok = Array.isArray(t.expectAny) ? t.expectAny.includes(res.status) : res.status === t.expect;
      let detail = `${res.status} (expected ${Array.isArray(t.expectAny) ? t.expectAny.join("|") : t.expect})`;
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
        ok = Boolean(t.assertJson(j, res.status));
        if (!ok) detail += ` — JSON assertion failed (${JSON.stringify(j).slice(0, 140)})`;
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
