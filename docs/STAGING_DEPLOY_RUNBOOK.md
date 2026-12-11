# Merux Staging-Deploy Runbook (Railway Hobby — 5 Pilot Sellers)

> **Hard Gate:** Do **not** deploy staging until Supabase free-tier is live, `supabase/migrations/0001_workspaces.sql` is applied, and `node tests/rls_isolation.mjs` passes **6/6 + positive control**.

---

## 1. Prerequisites
- Railway account on **Hobby plan** (\$5/mo with \$5 included usage — avoids free-tier idle sleep).
- GitHub repo connected to Railway (confirm `.env` and `node_modules/` are gitignored).
- Live Supabase project with `supabase/migrations/0001_workspaces.sql` applied and `tests/rls_isolation.mjs` green.
- Custom SMTP provider (Resend / Postmark / SES) configured in Supabase Auth (default Supabase SMTP is rate-limited).

---

## 2. Environment Variables (Railway → Settings → Environment)
```env
NODE_ENV=production
PORT=8080
RAILWAY_DEPLOYMENT_DRAINING_SECONDS=30
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_ANON_KEY=<anon_key>
SUPABASE_SERVICE_ROLE_KEY=<service_role_key>
GEMINI_API_KEY=<your_ai_provider_key>
AI_MODEL_PRIMARY=gemini-3.5-flash
AI_MODEL_FALLBACK=gemini-3.5-flash-lite
```
- **Pre-deploy model gate:** Run `node scripts/verify_models.mjs` before every deploy to confirm both `AI_MODEL_PRIMARY` and `AI_MODEL_FALLBACK` return live `HTTP 200` (guards against upstream model deprecation).
- `server.mjs` reads `RAILWAY_DEPLOYMENT_DRAINING_SECONDS` and sets the `SIGTERM` force-exit timer to `(drainingSeconds - 5) * 1000` ms (default `25_000` ms) so in-flight AI requests drain cleanly before Railway kills the container.

---

## 3. Domain & Private Basic Auth (Pilot-Only Access)
1. **Generate Railway Domain:** Settings → Domains → Generate Domain (e.g., `merux-staging.railway.app`).
2. **Add Basic Auth Proxy (`nginx-password-auth` template):**
   - Railway Deploy → Search Templates → `nginx-password-auth`.
   - Set `BASIC_AUTH_USER=pilot` and `BASIC_AUTH_PASS=<strong_random_password>`.
   - Point proxy upstream to Merux's Railway private internal domain (Settings → Networking → Private Domain).
   - Remove public domain from the raw Node service so all pilot traffic goes through Basic Auth.

---

## 4. Supabase Auth & Post-Deploy Credential Rotation
1. **Supabase Auth URLs:**
   - Site URL = `https://merux-staging.railway.app`
   - Redirect Allowlist includes `https://merux-staging.railway.app/site/` and `/auth/v1/callback`.
2. **Localized Email Template (Go template using `{{ .Data.language }}`):**
   ```text
   {{ if eq .Data.language "kz" }}Сәлем! Поштаңызды растаңыз: {{ .ConfirmationURL }}
   {{ else if eq .Data.language "en" }}Hi! Confirm your email: {{ .ConfirmationURL }}
   {{ else }}Привет! Подтвердите почту: {{ .ConfirmationURL }}{{ end }}
   ```
3. **Credential Rotation Hygiene:**
   - Rotate `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` whenever keys are moved from local testing to Railway staging (and immediately after any provider security advisory).

---

## 5. Verify Staging (`tests/staging_smoke.mjs`)
```bash
STAGING_BASIC_USER=pilot STAGING_BASIC_PASS='<password>' \
  node tests/staging_smoke.mjs https://merux-staging.railway.app
```
Expected: **5/5 passed** (`health` 200, `config` 200, `status` 200, `workspace_401` 401, `upload_413` 413).

---

## 6. Minimal Monitoring & Rollback
- **Metrics & Logs:** Railway Dashboard → Metrics (CPU/RAM/requests) and live streaming Deployment Logs.
- **Uptime:** Free UptimeRobot ping every 5 min to `https://merux-staging.railway.app/api/health` → email alert.
- **Rollback:** Railway Settings → Deployments → Rollback to previous deployment (last 5 kept). Database migrations are versioned under `supabase/migrations/`.
- *(Hold off on Sentry & Upstash Redis until public launch.)*

---

## 7. Pilot Execution Workflow
1. Share staging URL + Basic Auth credentials with 5 pilot sellers.
2. Collect signed consent via `docs/PILOT_CONSENT_RU_KZ.md`.
3. For each raw file: compute KPIs into `evals/<merchant>.kpi.json` (using `evals/sample_merchant.kpi.template.json`), run `node scripts/anonymize_pilot.mjs raw.csv`, delete raw file, and upload only `*.anon.csv`.
4. After 10–20 anonymized files + sidecars → build the **Golden Eval Set** (RU & KZ separately).
