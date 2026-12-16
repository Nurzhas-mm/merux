#!/usr/bin/env node
/**
 * Merux Model Verification Script
 * Probes candidate models against Google AI Studio (v1/interactions)
 * and prints real HTTP status, latency, and whether non-empty text was returned.
 * Never prints API keys.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, "..", ".env");

if (fs.existsSync(envPath)) {
  for (const raw of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (k && !(k in process.env)) process.env[k] = v;
  }
}

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) {
  console.error("ERROR: GEMINI_API_KEY not found in environment or .env");
  process.exit(1);
}

const CANDIDATES = [
  process.env.STANDART_MODEL || "gemini-3.5-flash-lite",
  process.env.STANDART_FALLBACK_MODEL || "gemini-3.8-flash",
  process.env.PRO_GEMINI_MODEL || "gemini-4-hydrogen"
].filter((v, i, a) => v && a.indexOf(v) === i);

function extractText(payload) {
  if (payload.output_text) return payload.output_text;
  if (Array.isArray(payload.steps)) {
    return payload.steps
      .filter((s) => s.type === "model_output" && Array.isArray(s.content))
      .flatMap((s) => s.content)
      .filter((p) => p.type === "text" && p.text)
      .map((p) => p.text)
      .join(" ")
      .trim();
  }
  if (Array.isArray(payload.outputs)) {
    return payload.outputs.filter((o) => o.type === "text" && o.text).map((o) => o.text).join(" ").trim();
  }
  return "";
}

console.log("Probing candidate models via Google AI Studio (v1/interactions)...\n");
for (const m of CANDIDATES) {
  const t0 = Date.now();
  try {
    const res = await fetch("https://generativelanguage.googleapis.com/v1/interactions", {
      method: "POST",
      signal: AbortSignal.timeout(15_000),
      headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
      body: JSON.stringify({ model: m, input: "Reply with exactly: PONG", store: false })
    });
    const ms = Date.now() - t0;
    if (res.ok) {
      const payload = await res.json();
      const txt = extractText(payload).slice(0, 60);
      console.log(`PASS  ${m.padEnd(24)} HTTP ${res.status}  ${String(ms).padStart(4)}ms  reply="${txt}"`);
    } else {
      const err = (await res.text()).slice(0, 110).replace(/\s+/g, " ");
      console.log(`FAIL  ${m.padEnd(24)} HTTP ${res.status}  ${String(ms).padStart(4)}ms  ${err}`);
    }
  } catch (err) {
    const ms = Date.now() - t0;
    console.log(`ERR   ${m.padEnd(24)} ${String(ms).padStart(4)}ms  ${err.message}`);
  }
}
