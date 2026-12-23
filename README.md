<div align="center">
  <a href="https://merux-production.up.railway.app/site/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner-light.svg" />
      <img src="docs/assets/banner-dark.svg" alt="Merux — Deterministic Financial Analytics for Kazakhstan SMBs" width="100%" />
    </picture>
  </a>

  <p>
    <strong>English</strong> · <a href="README.ru.md">Русский</a> · <a href="https://merux-production.up.railway.app/site/"><strong>Live App ↗</strong></a>
  </p>

  <p>
    <a href="https://merux-production.up.railway.app/site/"><img src="https://img.shields.io/badge/Live-Production-10B981?style=flat-square&amp;labelColor=0F1C22" alt="Live Production" /></a>
    <img src="https://img.shields.io/badge/Node.js-22%2B-10B981?style=flat-square&amp;labelColor=0F1C22" alt="Node.js 22+" />
    <img src="https://img.shields.io/badge/Frontend-Zero--Build%20Vanilla-10B981?style=flat-square&amp;labelColor=0F1C22" alt="Zero-Build Vanilla Frontend" />
    <img src="https://img.shields.io/badge/npm%20audit-0%20vulnerabilities-10B981?style=flat-square&amp;labelColor=0F1C22" alt="0 production vulnerabilities" />
    <img src="https://img.shields.io/badge/Languages-RU%20%C2%B7%20KZ%20%C2%B7%20EN-10B981?style=flat-square&amp;labelColor=0F1C22" alt="RU KZ EN" />
    <img src="https://img.shields.io/badge/Automated%20Checks-320%20passing-10B981?style=flat-square&amp;labelColor=0F1C22" alt="320 automated checks passing" />
  </p>

  <p>
    <strong>Financial analytics platform for small and medium businesses in Kazakhstan.</strong><br />
    Deterministic JavaScript code cleans real 1C, Kaspi, and UMAG exports and computes every metric in integer tiyns — AI explains the verified facts and never invents numbers.
  </p>
</div>

---

## Interface Preview

The preview below adapts automatically to your GitHub color theme.

<p align="center">
  <a href="https://merux-production.up.railway.app/site/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/preview-dark.png" />
      <source media="(prefers-color-scheme: light)" srcset="docs/assets/preview-light.png" />
      <img src="docs/assets/preview-dark.png" alt="Merux live landing page preview" width="100%" />
    </picture>
  </a>
</p>

<p align="center">
  <sub>Interactive Hero Flow Stage (1C · Kaspi · UMAG) · 1C/Kaspi Laser Cleanser · Privacy Blur (<code>P</code>) · Command Palette (<code>⌘K</code>) · Magnetic Drag-and-Drop · Adaptive Dark &amp; Light 3D Wave Canvas</sub>
</p>

<details>
  <summary><strong>View Dark &amp; Light themes side by side</strong></summary>
  <br />
  <table>
    <tr>
      <th width="50%">Dark Editorial Theme</th>
      <th width="50%">Light Daylight Theme</th>
    </tr>
    <tr>
      <td><img src="docs/assets/preview-dark.png" alt="Merux Dark Theme" width="100%" /></td>
      <td><img src="docs/assets/preview-light.png" alt="Merux Light Theme" width="100%" /></td>
    </tr>
  </table>
</details>

---

## Why Merux vs. Generic AI Chatbots

Payment terminals show turnover, not real net profit. General-purpose chatbots approximate math in token space and quietly mix up revenue with cash in the register. Merux enforces deterministic code before any narrative is generated.

| Capability | Merux | Generic AI Chatbot |
| :--- | :--- | :--- |
| **Financial arithmetic** | Deterministic JS engine in **integer tiyns**; exact totals, margins, and unit economics | Probabilistic token prediction; prone to rounding and hallucinated sums |
| **P&amp;L vs. Cash Flow** | Strictly separated: tracks prepayments, B2B receivables, and `USD` / `CNY` FX inventory purchases | Frequently conflates accrual profit with cash balance |
| **Dirty KZ SMB exports** | Auto-detects `windows-1251` &amp; UTF-8 BOM, `;` / `,` / `\t` delimiters, multi-sheet XLSX headers (up to 25 rows), strips trap `Итого` / `Барлығы` rows and duplicate orders, zeroes return revenue while keeping reverse-delivery loss | Breaks on garbled encoding, double-counts summary rows, or drops delivery losses on returns |
| **KZ 2026 Tax Form 910.00** | `4%` base rate, `3%` Astana preset, and regional maslikhat `2%–6%` range guardrail | Outdated or flat assumed percentages without regional caveats |
| **Missing data handling** | Explicit refusal when required cost, FX, or cash register figures are absent | Fills missing values with plausible guesses |
| **Privacy &amp; localization** | Native `RU / KZ / EN`, one-key **Privacy Blur (`P`)**, strict RLS tenant isolation, PII upload reminder | Single workspace without built-in financial redaction or row-level isolation |

---

## Core Product Modules

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>1. KZ SMB File Cleanser</h3>
      <p>Parses real-world exports from <strong>1C, Kaspi, UMAG, Paloma365</strong>, PDFs, and receipt photos. Handles <code>windows-1251</code>, UTF-8 BOM, accounting parentheses <code>(45 000)</code>, rich-text Excel cells, formula error cells (<code>#DIV/0!</code>, <code>#VALUE!</code>), and multi-sheet workbooks up to 8 worksheets.</p>
    </td>
    <td width="50%" valign="top">
      <h3>2. Deterministic Financial Core</h3>
      <p>Computes net profit (P&amp;L), Cash Flow, COGS, marketplace commissions, SKU unit economics, loan annuity schedules, break-even thresholds, and <code>USD</code> / <code>CNY</code> import costs in integer tiyns — before passing verified JSON facts to the explanation layer.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>3. Grounded Knowledge &amp; RAG</h3>
      <p>Pairs 13 mathematically verified financial formulas and multilingual concept cards with curated material from <em>OpenStax Principles of Accounting 2e</em> (CC BY 4.0). Answers outside the verified knowledge base trigger an honest refusal instead of fabricated citations.</p>
    </td>
    <td width="50%" valign="top">
      <h3>4. Editorial Fintech Workspace</h3>
      <p>Zero-build vanilla HTML/CSS/JS frontend with full <code>RU / KZ / EN</code> support, Dark/Light themes, keyboard-first Command Palette (<code>⌘K</code>), SSE streaming responses, persistent workspace catalog, and formula-safe <code>.xlsx</code> report exports.</p>
    </td>
  </tr>
</table>

---

## Architecture &amp; Data Pipeline

```mermaid
flowchart LR
    A["Exports &amp; Receipts<br/>1C · Kaspi · UMAG · PDF"] --> B["KZ Preprocessor<br/>win-1251 · BOM · Header Scan · Anti-Total"]
    B --> C["Deterministic Math Core<br/>Integer Tiyns · P&amp;L vs CF · 910.00 · USD/CNY"]
    C --> D["Task Router &amp; RAG<br/>6 Modes · 13 Formulas · OpenStax 2e"]
    D --> E["Tiered AI Explanation<br/>22s/18s Timeouts · Nonce Spotlighting"]
    E --> F["SSE Stream &amp; Safe XLSX Export<br/>RLS Cloud Sync"]
```

- **Zero runtime bloat:** Node.js `>= 22` built-in `fetch`, `TextDecoder`, and HTTP server paired with just 4 vetted production packages (`@supabase/supabase-js`, `busboy`, `exceljs`, `yauzl`).
- **Resilient routing:** Primary (`22s`) and fallback (`18s`) attempts use independent `AbortController` budgets with automatic upstream cancellation when a client disconnects.
- **Honest status surface:** `GET /api/status` returns strictly `{ "ok": true, "ready": true }` without exposing upstream vendors, keys, or internal engine identifiers.

---

## Security &amp; Automated Verification

### Hardened Security Posture
- **Zero dependency vulnerabilities:** `npm audit --omit=dev` reports **0 vulnerabilities**.
- **Strict Content Security Policy:** Zero inline `<script>` tags, zero inline `on*=` handlers, and zero `unsafe-eval`.
- **Database isolation &amp; anti-escalation:** Supabase PostgreSQL Row-Level Security (RLS) backed by trigger `trg_prevent_client_plan_escalation`, pinned `search_path = ''` on trigger functions, and revoked write/read privileges on internal counters and funnel tables for public roles.
- **Document &amp; spreadsheet safety:** Strips control prefixes and neutralizes Excel formula injection (`=`, `+`, `-`, `@`, `|`), validates `/api/export` payloads against prototype pollution (`__proto__`), and sanitizes uploaded filenames.
- **Prompt boundary &amp; abuse controls:** Untrusted workspace data is isolated inside `<UNTRUSTED_WORKSPACE_DATA>` with nonce spotlighting; SSE streams enforce per-subject and global concurrency limits (`429` with `Retry-After`); in-memory rate-limit buckets auto-evict stale keys; cross-origin `OPTIONS` requests are explicitly rejected (`403`).
- **Zero-PII operational alerts:** Optional server alerts log only error codes, routes, file extensions, timestamps, and coarse client diagnostics — never file contents, SKU names, amounts, or emails.

### Verification Matrix (320 Automated Checks)

| Suite | Result | Scope |
| :--- | :---: | :--- |
| `tests/eval_100.mjs` | **100 / 100 PASS** | Deterministic finance math across 10 SMB verticals |
| `tests/eval_knowledge.mjs` | **105 / 105 PASS** | Formula registry accuracy, multilingual concepts, license hygiene |
| `tests/eval_book_rag.mjs` | **47 / 47 PASS** | Multilingual *OpenStax 2e* RAG grounding &amp; refusal tests |
| `tests/staging_smoke.mjs` | **21 / 21 PASS** | End-to-end live production smoke suite |
| `tests/eval_smoke.mjs` | **12 / 12 PASS** | P0 security, CSP, anti-bomb, and export safeguards |
| `tests/engine_stress_test.mjs` | **10 / 10 PASS** | Dirty 1C/UMAG stress tests, returns, `CNY` FX, 910.00 rules |
| `tests/security_audit.mjs` | **9 / 9 PASS** | Full-stack security audit (local &amp; live production) |
| `tests/eval_llm_router.mjs` | **7 / 7 PASS** | Router failover &amp; independent `22s / 18s` timeout recovery |
| `tests/eval_dirty_kz_files.mjs` | **6 / 6 PASS** | `windows-1251`, BOM, header discovery, summary row stripping |
| `tests/eval_finance.mjs` | **3 / 3 PASS** | Golden financial case reconciliation (Level A) |
| `scripts/audit_datasets.mjs` | **PASS** | 15 JSONL + 103 Golden CSVs · `0` quarantined · `0` PII/secrets · `0` train/val leakage |

CI runs automatically on pushes and pull requests to `main` via [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

---

<details>
  <summary><strong>Repository Structure</strong></summary>

```text
merux/
├── server.mjs                    # Node.js 22 HTTP/SSE server, security middleware & export pipeline
├── lib/
│   ├── financePreprocess.mjs     # KZ CSV/XLSX sanitizer (win-1251, BOM, returns, USD/CNY FX)
│   ├── taxRulesEngine.mjs        # KZ 2026 Form 910.00 rules & regional maslikhat guardrails
│   ├── taskRouter.mjs            # 6-mode analytical router & what-if parameter parsing
│   ├── businessProfile.mjs       # Workspace financial context normalization
│   ├── fewShotRetriever.mjs      # Task-matched analytical example selection
│   ├── knowledgeRetriever.mjs    # Formula & OpenStax 2e retrieval engine
│   ├── llmRouter.mjs             # Tiered routing with split 22s / 18s AbortController budgets
│   ├── modelConfig.mjs           # Environment-driven engine configuration
│   └── alerts.mjs                # Zero-PII operational alert dispatcher
├── site/                         # Zero-build vanilla frontend (strict CSP)
│   ├── index.html                # Semantic markup & trilingual DOM contract
│   ├── styles.css                # Dark/Light editorial fintech tokens & layout
│   ├── app.js                    # Workspace state, SSE streaming, drawer & upload flows
│   ├── landing-fx.js             # Spotlight, odometer, Privacy Blur, laser cleanser, ⌘K, DnD
│   ├── wave-bg.js                # Full-viewport 3D dot-wave & contour canvas
│   ├── DESIGN.md                 # Design system specification
│   └── favicon.svg               # Merux Agent vector mark
├── knowledge/                    # Licensed formulas, multilingual concepts & source registry
├── supabase/migrations/          # Schema, RLS policies & anti-escalation DB triggers
├── tests/                        # Unit, RAG, stress, security & staging smoke suites
├── scripts/                      # Dataset audit & verification utilities
├── docs/                         # Assets, runbooks & knowledge integration report
├── .github/workflows/ci.yml      # Automated CI verification pipeline
├── .env.example                  # Configuration template (placeholders only)
└── railway.json                  # Production deployment configuration
```

</details>

<details>
  <summary><strong>Local Setup, Environment &amp; Verification Commands</strong></summary>

### Quick Start

```bash
# Requires Node.js >= 22
npm ci
cp .env.example .env
# Populate required values in .env (see configuration groups below)
npm start
```

### Configuration Groups (see `.env.example` for full template)
- **Server &amp; runtime:** `PORT`
- **Database &amp; auth (Supabase):** `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **AI explanation engines:** configured privately via environment variables with no code edits required
- **Optional bot protection:** `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`
- **Optional zero-PII alerts:** `ALERT_TG_BOT_TOKEN`, `ALERT_TG_CHAT_ID`

> Never commit `.env` or credential files. All secrets are excluded via `.gitignore`.

### Run Checks Locally

```bash
npm audit --omit=dev
node --check server.mjs lib/*.mjs scripts/verify_models.mjs
node tests/eval_dirty_kz_files.mjs
node tests/eval_llm_router.mjs
node tests/eval_100.mjs --unit
node tests/engine_stress_test.mjs
node tests/eval_knowledge.mjs
node tests/eval_book_rag.mjs
node tests/security_audit.mjs
```

</details>

<details>
  <summary><strong>Workspace Plans</strong></summary>

All newly registered workspaces are reviewed and approved before activating AI chat usage. Every tab and report preview remains accessible immediately after sign-in.

| Plan | Daily Limits | Highlights |
| :--- | :--- | :--- |
| **Standard** | **50** messages / **10** files per day | Full deterministic P&amp;L / Cash Flow engine, dirty 1C/Kaspi/UMAG parsing, Form 910.00 reserve, `.xlsx` export |
| **Pro** | **5×** expanded limits (**250** messages / **50** files per day) | Everything in Standard plus higher-depth analytical engine capacity for intensive daily workflows |

</details>

---

<div align="center">
  <sub>Built for Kazakhstan SMBs · <a href="https://merux-production.up.railway.app/site/">merux-production.up.railway.app</a> · <a href="README.ru.md">Читать на русском →</a></sub>
</div>
