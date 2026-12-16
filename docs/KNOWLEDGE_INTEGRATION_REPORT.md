# Merux Knowledge Integration & Dataset Engineering Report

Date: 2026-12-16

## 1. Repository Audit Summary (Phase 0)
- **Existing deterministic engine:** `lib/financePreprocess.mjs` (100/100 PASS on `tests/eval_100.mjs --unit`), `lib/taxRulesEngine.mjs` (KZ 2026 Form 910.00 versioned rules), `lib/businessProfile.mjs`, `lib/taskRouter.mjs`, `lib/fewShotRetriever.mjs`.
- **Existing datasets verified directly on disk:**
  - `training/built/blended_sft_train.jsonl`: **3,969** SFT train examples (0 overlap with validation, 0 `KazMMLU` / `CC-BY-NC` contamination).
  - `training/built/merux_sft_val.jsonl`: **250** isolated validation examples (`training/built/val_250_ids.json`).
  - `training/built/merux_dpo_train.jsonl`: **50** DPO preference pairs.
- **Zero new production npm dependencies:** `npm audit --omit=dev` = **0 vulnerabilities**.

## 2. Implemented Knowledge Architecture (3 Separated Assets)
1. **Structured Knowledge Base (`knowledge/`):**
   - `knowledge/sources/metadata/registry.json`: License & provenance registry enforcing Category A (commercial permitted), Category B (rejected non-commercial, e.g. `CC-BY-NC-4.0`), Category C (quarantined), and Category D (written permission).
   - `knowledge/structured/formulas/formula_registry.json`: **13** verified financial formulas (`gross_profit`, `gross_margin`, `markup_pct`, `operating_profit`, `net_profit`, `contribution_margin`, `contribution_margin_ratio`, `break_even_revenue`, `current_ratio`, `working_capital`, `inventory_turnover`, `cash_conversion_cycle`, `cash_flow_bridge`) with explicit accrual/cash basis and zero-denominator guards.
   - `knowledge/structured/concepts/financial_concepts.json`: **6** core multilingual (`RU / KZ / EN`) concepts covering accounting, managerial accounting, pricing, inventory/working capital, loan interest vs principal, and missing-data honest refusal.
   - `knowledge/kazakhstan_business/tax_and_rules_2026.json`: Physically separated Kazakhstan 2026 jurisdiction rules (Form `910.00` 4% base / ±50% maslikhat regional range, Kaspi/Wolt return delivery loss).
2. **Authorized Ingestion & Copyright Gate (`scripts/ingest_knowledge.mjs`):**
   - Natively ingests `.md`, `.txt`, `.html`, `.json` with SHA-256 checksum deduplication, heading/section chunking, prompt-injection sanitization, and strict Category A/B/C/D routing into `knowledge/sources/approved/` vs `knowledge/sources/quarantined/`. Explicitly reports unsupported binary formats (`.pdf`/`.epub`/`.docx`) rather than silently skipping them.
3. **Production Knowledge RAG Retriever (`lib/knowledgeRetriever.mjs` -> `server.mjs`):**
   - Loads ONLY `commercial_use_allowed === true` sources into an in-memory index (avg latency **< 0.1 ms**).
   - Injects a compact `VERIFIED_FINANCIAL_KNOWLEDGE` block into `buildSystemPrompt` explicitly marked as general reference that must NEVER override deterministic `VERIFIED_METRICS_JSON` or user-supplied figures.
   - Provides deterministic `evaluateFormula(formulaId, inputs)` with strict `null` returns on zero denominators.

## 3. Evaluation & Verification Results
- `node tests/eval_knowledge.mjs`: **105/105 PASSED** (license gate A/B/C/D, prompt-injection sanitization, 28 formula + zero-denominator checks, 24 multilingual RU/KZ/EN retrieval precision/recall cases, 4 noise-rejection checks, 6 dataset hygiene & zero-leakage checks).
- `node tests/eval_100.mjs --unit`: **100/100 PASS**.
- `npm audit --omit=dev`: **0 vulnerabilities**.

## 4. How to Ingest Future Authorized Books / Guides
Convert any legally authorized (`CC-BY-4.0`, `CC0`, `Public-Domain`, or `Written-License`) book/guide into Markdown or TXT, then run:
```bash
node scripts/ingest_knowledge.mjs \
  --file path/to/book.md \
  --title "Book Title" \
  --author "Author Name" \
  --license CC-BY-4.0 \
  --lang ru
```
Approved chunks are written to `knowledge/sources/approved/` and picked up automatically by `lib/knowledgeRetriever.mjs`. Any `CC-BY-NC*` document is rejected; unknown licenses are quarantined in `knowledge/sources/quarantined/`.
