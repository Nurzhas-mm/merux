#!/usr/bin/env node
/**
 * Merux Blocker #1: Live Supabase Cross-User RLS + IDOR + Optimistic Lock Test (6 Assertions)
 *
 * Prerequisites:
 *   1. Apply supabase/migrations/0001_workspaces.sql on your live Supabase project.
 *   2. Configure SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY in .env
 *   3. Start local server: node server.mjs
 *   4. Run:
 *        TEST_USER_A_EMAIL=a@example.com TEST_USER_A_PASS=... \
 *        TEST_USER_B_EMAIL=b@example.com TEST_USER_B_PASS=... \
 *        node tests/rls_isolation.mjs
 *      (If TEST_USER_* are omitted and SUPABASE_SERVICE_ROLE_KEY is set, the script creates
 *       two temporary confirmed users and cleans them up automatically.)
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function loadEnv(envPath) {
  if (!fs.existsSync(envPath)) return;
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
loadEnv(path.join(ROOT_DIR, ".env"));

const BASE = process.env.MERUX_TEST_URL || "http://localhost:8080";
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("ERROR: SUPABASE_URL and SUPABASE_ANON_KEY must be set in .env before running rls_isolation.mjs.");
  process.exit(1);
}

const admin = SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

async function signIn(email, password) {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data?.session) throw new Error(`Sign-in failed for ${email}: ${error?.message || "no session"}`);
  return { client, user: data.user, token: data.session.access_token };
}

async function main() {
  console.log(`Running Merux 6-Assertion Live RLS + IDOR + 409 Suite against ${BASE} & ${SUPABASE_URL}...\n`);

  const createdIds = [];
  let emailA = process.env.TEST_USER_A_EMAIL;
  let passA = process.env.TEST_USER_A_PASS;
  let emailB = process.env.TEST_USER_B_EMAIL;
  let passB = process.env.TEST_USER_B_PASS;

  if (!emailA || !emailB) {
    if (!admin) {
      throw new Error("Provide TEST_USER_A_EMAIL/PASS & TEST_USER_B_EMAIL/PASS, or set SUPABASE_SERVICE_ROLE_KEY for auto-provisioning.");
    }
    const tag = crypto.randomBytes(4).toString("hex");
    emailA = `merux_rls_a_${tag}@example.com`;
    passA = `PassA!${tag}99`;
    emailB = `merux_rls_b_${tag}@example.com`;
    passB = `PassB!${tag}99`;
    const uA = await admin.auth.admin.createUser({ email: emailA, password: passA, email_confirm: true });
    if (uA.error) throw uA.error;
    createdIds.push(uA.data.user.id);
    const uB = await admin.auth.admin.createUser({ email: emailB, password: passB, email_confirm: true });
    if (uB.error) throw uB.error;
    createdIds.push(uB.data.user.id);
  }

  try {
    const userA = await signIn(emailA, passA);
    const userB = await signIn(emailB, passB);

    // 1. User A PUT { data: { x: 1 } } -> 200, version 1
    const putA1 = await fetch(`${BASE}/api/workspace`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({ data: { x: 1 }, chat_history: [], lang: "ru" })
    });
    assert.equal(putA1.status, 200);
    const putA1Json = await putA1.json();
    assert.equal(putA1Json.version, 1);
    console.log("PASS 1: User A PUT /api/workspace -> 200, version 1");

    // 2. User B GET /api/workspace (JWT B) -> cannot see User A's data
    const getB = await fetch(`${BASE}/api/workspace`, {
      headers: { Authorization: `Bearer ${userB.token}` }
    });
    assert.equal(getB.status, 200);
    const getBJson = await getB.json();
    assert.notEqual(getBJson.workspace?.data?.x, 1, "User B must NEVER see User A's workspace data");
    console.log("PASS 2: User B GET /api/workspace sees no data from User A");

    // 3a. Positive control: Direct Supabase client (anon key + JWT A) sees User A's own row (1 row)
    const directSelectA = await userA.client.from("workspaces").select("*").eq("user_id", userA.user.id);
    assert.equal(directSelectA.error, null);
    assert.equal(directSelectA.data.length, 1, "Positive control failed: User A must see own row via RLS");
    console.log("PASS 3a: Positive control — Direct Supabase SELECT by User A returns 1 own row (RLS)");

    // 3b. Direct Supabase client (anon key + JWT B): SELECT -> 0 rows of A (RLS enforced)
    const directSelect = await userB.client.from("workspaces").select("*").eq("user_id", userA.user.id);
    assert.equal(directSelect.error, null);
    assert.equal(directSelect.data.length, 0, "RLS must block direct SELECT of User A's row");
    console.log("PASS 3b: Direct Supabase SELECT by authenticated User B returns 0 rows for User A (RLS)");

    // 4. Direct Supabase client (JWT B): UPDATE User A's row -> 0 affected rows (RLS enforced)
    const directUpdate = await userB.client
      .from("workspaces")
      .update({ data: { hacked: true } })
      .eq("user_id", userA.user.id)
      .select();
    assert.equal(directUpdate.data?.length || 0, 0, "RLS must block direct UPDATE of User A's row");
    console.log("PASS 4: Direct Supabase UPDATE by User B affects 0 rows of User A (RLS)");

    // 5. IDOR test: User B PUT /api/workspace with user_id=A in body -> server ignores body.user_id
    const idorRes = await fetch(`${BASE}/api/workspace`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${userB.token}` },
      body: JSON.stringify({ user_id: userA.user.id, data: { x: 999 }, chat_history: [], lang: "ru" })
    });
    assert.equal(idorRes.status, 200);
    const verifyA = await fetch(`${BASE}/api/workspace`, {
      headers: { Authorization: `Bearer ${userA.token}` }
    });
    const verifyAJson = await verifyA.json();
    assert.equal(verifyAJson.workspace?.data?.x, 1, "IDOR failed: User B overwrote User A's row!");
    console.log("PASS 5: IDOR closed — body.user_id ignored, User A data untouched");

    // 6. Optimistic lock: User A updates to version 2, then stale PUT with version 1 -> 409
    const putA2 = await fetch(`${BASE}/api/workspace`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({ data: { x: 2 }, chat_history: [], lang: "ru", version: 1 })
    });
    assert.equal(putA2.status, 200);
    const putA2Json = await putA2.json();
    assert.equal(putA2Json.version, 2);

    const stalePut = await fetch(`${BASE}/api/workspace`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({ data: { x: 3 }, chat_history: [], lang: "ru", version: 1 })
    });
    assert.equal(stalePut.status, 409);
    const staleJson = await stalePut.json();
    assert.equal(staleJson.error, "version_conflict");
    console.log("PASS 6: Optimistic locking enforced — stale version PUT returns 409 version_conflict");

    console.log("\nALL 6 LIVE SUPABASE RLS + IDOR + 409 ASSERTIONS PASSED!");
  } finally {
    if (admin && createdIds.length) {
      for (const id of createdIds) {
        await admin.auth.admin.deleteUser(id).catch(() => {});
      }
      console.log(`Cleaned up ${createdIds.length} temporary test users.`);
    }
  }
}

main().catch((err) => {
  console.error("RLS TEST FAILED:", err);
  process.exit(1);
});
