#!/usr/bin/env node
/**
 * Merux Persistent Quota & KZ 2026 Tax Rules Verification Suite
 * 1. Tests atomic Postgres RPC `increment_usage_counter` under 10 concurrent calls (limit 5 -> strictly 5 allowed, 5 rejected)
 * 2. Tests persistence across separate client reads (simulating container restart)
 * 3. Tests `lib/taxRulesEngine.mjs` versioned KZ 2026 rules (Astana 3%, Base 4%, Explicit override)
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { resolveKzTaxRule } from "../lib/taxRulesEngine.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, "..", ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
  }
}

const SUPABASE_URL = (process.env.SUPABASE_URL || "").trim();
const SERVICE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
const ANON_KEY = (process.env.SUPABASE_ANON_KEY || "").trim();

let pass = 0;
let fail = 0;
function assert(name, cond, detail = "") {
  if (cond) {
    console.log(`PASS ${name}`);
    pass++;
  } else {
    console.error(`FAIL ${name}${detail ? ": " + detail : ""}`);
    fail++;
  }
}

async function run() {
  // 1. KZ 2026 Tax Rules Engine unit tests
  const astanaRule = resolveKzTaxRule({ promptText: "Магазин в Астане, оборот за полугодие 18 000 000 тг" });
  assert("tax_2026_astana_3pct", astanaRule.appliedRatePct === 3 && astanaRule.region === "astana" && astanaRule.needsVerification === false);

  const baseRule = resolveKzTaxRule({ promptText: "Оборот за полугодие 18 000 000 тг, ИП упрощёнка" });
  assert("tax_2026_national_base_4pct", baseRule.appliedRatePct === 4 && baseRule.needsVerification === true && baseRule.taxBase === "gross_revenue_no_expense_deductions");

  const explicitRule = resolveKzTaxRule({ promptText: "Упрощёнка 2%", explicitRatePct: 2 });
  assert("tax_2026_explicit_override", explicitRule.appliedRatePct === 2 && explicitRule.rateSource === "user_specified" && explicitRule.needsVerification === false);

  // 2. Supabase Persistent Atomic Quota Tests
  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.log("SKIP Supabase persistent quota tests (SUPABASE_URL / SERVICE_ROLE_KEY missing)");
    process.exit(fail ? 1 : 0);
  }

  const sbAdmin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const testKey = `9999-12-31:ip:smoke_${crypto.randomBytes(6).toString("hex")}`;

  try {
    // 2a. Anon client MUST NOT be allowed to call increment_usage_counter directly
    if (ANON_KEY) {
      const sbAnon = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
      const { error: anonErr } = await sbAnon.rpc("increment_usage_counter", { p_key: testKey, p_kind: "chat", p_limit: 5 });
      assert("rpc_revoked_from_anon", Boolean(anonErr), "anon was able to execute increment_usage_counter!");
    }

    // 2b. 10 concurrent chat requests against guest limit 5 -> strictly 5 allowed, 5 denied (zero race condition)
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        sbAdmin.rpc("increment_usage_counter", { p_key: testKey, p_kind: "chat", p_limit: 5 })
      )
    );
    const errors = results.filter((r) => r.error);
    assert("rpc_10_concurrent_no_errors", errors.length === 0, errors.map((e) => e.error.message).join("; "));

    const allowedCount = results.filter((r) => Array.isArray(r.data) && r.data[0]?.allowed === true).length;
    const deniedCount = results.filter((r) => Array.isArray(r.data) && r.data[0]?.allowed === false).length;
    assert("rpc_atomic_concurrency_5_of_10", allowedCount === 5 && deniedCount === 5, `allowed=${allowedCount}, denied=${deniedCount}`);

    // 2c. Persistence check (fresh query simulating container restart)
    const { data: persisted, error: selErr } = await sbAdmin
      .from("usage_counters")
      .select("chat_count, upload_count")
      .eq("key", testKey)
      .single();
    assert("quota_persisted_in_postgres", !selErr && persisted?.chat_count === 5 && persisted?.upload_count === 0, JSON.stringify(persisted));

    // 2d. Upload counter (limit 2 -> 3 parallel -> strictly 2 allowed, 1 denied)
    const upResults = await Promise.all(
      Array.from({ length: 3 }, () =>
        sbAdmin.rpc("increment_usage_counter", { p_key: testKey, p_kind: "upload", p_limit: 2 })
      )
    );
    const upAllowed = upResults.filter((r) => Array.isArray(r.data) && r.data[0]?.allowed === true).length;
    const upDenied = upResults.filter((r) => Array.isArray(r.data) && r.data[0]?.allowed === false).length;
    assert("rpc_upload_atomic_2_of_3", upAllowed === 2 && upDenied === 1, `allowed=${upAllowed}, denied=${upDenied}`);
  } finally {
    await sbAdmin.from("usage_counters").delete().eq("key", testKey);
  }

  console.log(`\n${pass}/${pass + fail} passed`);
  process.exit(fail ? 1 : 0);
}

run();
