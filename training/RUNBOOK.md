# Merux Pro — Hybrid QLoRA SFT + DPO Fine-Tuning Runbook

This runbook produces dedicated fine-tuned **Merux Qwen Pro** weights while preventing catastrophic forgetting / Model Collapse by blending **55% Merux KZ SMB Multi-Task cases** with **45% commercial-safe open financial reasoning datasets** (MIT / Apache-2.0), followed by **DPO alignment**.

---

## 1. Recommended GPU Environment
- **Hardware:** 1× NVIDIA **A100 40GB/80GB** or **L40S 48GB** (RunPod / Lambda / Vast.ai — ~\$1.10–\$1.80/hr, total run ~45–90 min ≈ **\$2–\$3**).
- **Install dependencies (inside GPU pod / venv only — never in Node production):**
  ```bash
  pip install -U unsloth trl datasets accelerate bitsandbytes transformers
  ```

---

## 2. Step 1 — Audit, Split & Blend SFT + DPO Datasets
Ensure the unified leakage-free 90/10 split (`val_250_ids.json` shared across both Few-Shot RAG and QLoRA) and commercial-safe open financial blend exist:
```bash
node scripts/prepare_multitask_dataset.mjs
python3 training/download_and_blend_datasets.py --offline-check
python3 training/download_and_blend_datasets.py --output-dir training/built
```
Outputs in `training/built/` (gitignored):
- `training/built/blended_sft_train.jsonl` (**3,969** ChatML rows: **56.7%** Merux KZ + **43.3%** commercial-safe MIT / Apache-2.0 / CC-BY-4.0 open datasets including ConvFinQA, FinQA, TAT-QA, Finance-Instruct-500k, Sujet-Finance-Instruct-177k, and ISSAI MMLU-Pro Kazakh/Russian; `MBZUAI/KazMMLU` `CC-BY-NC-4.0` strictly blocked)
- `training/built/merux_sft_val.jsonl` (250 isolated validation cases, 0 overlap with train & Few-Shot)
- `training/built/merux_dpo_train.jsonl` (50 gold DPO pairs + any live failures collected by `tests/eval_multitask.mjs`)
- `training/built/blend_report.json` (provenance & license report)

---

## 3. Step 2 — Run Two-Stage QLoRA SFT + DPO Training
```bash
pip install -r training/requirements_training.txt
python3 training/train_qwen_qlora_dpo.py \
  --base-model Qwen/Qwen2.5-14B-Instruct \
  --train-file training/built/blended_sft_train.jsonl \
  --val-file training/built/merux_sft_val.jsonl \
  --dpo-file training/built/merux_dpo_train.jsonl \
  --epochs 2 \
  --lr 1.5e-4 \
  --export-merged
```
Key hyperparameters (anti-overfit & anti-collapse):
- **Stage 1 (SFT):** QLoRA `r=16`, `lora_alpha=32`, 4-bit NF4, `lr=1.5e-4` cosine, `eval_loss` every 50 steps against `datasets/merux_pro_2500/val_250.jsonl` with `EarlyStoppingCallback(patience=3)`.
- **Stage 2 (DPO):** `beta=0.1`, `1 epoch`, `lr=5e-6`, teaching strict P&L vs Cash Flow separation, loan principal vs interest separation, and 100% refusal on missing COGS/FX/status.

---

## 4. Step 3 — Serve via vLLM (FP8 / AWQ) & Zero-Downtime Switch in Merux
Start an OpenAI-compatible vLLM endpoint on your GPU instance (or RunPod Serverless):
```bash
vllm serve training/checkpoints/merux-qwen-pro/merged_16bit_vllm \
  --served-model-name merux-qwen-pro \
  --quantization fp8 \
  --max-model-len 8192 \
  --port 8000 \
  --api-key "<YOUR_VLLM_SECRET_KEY>"
```

Then switch Merux Pro in `.env` and Railway Variables **with zero code changes** (Merux `server.mjs` already routes Pro through OpenAI-compatible `QWEN_BASE_URL` with automatic fallback to Gemini):
```env
QWEN_BASE_URL=https://<your-vllm-endpoint>/v1
QWEN_PRO_MODEL=merux-qwen-pro
QWEN_API_KEY=<YOUR_VLLM_SECRET_KEY>
```

Finally, verify on the 30 unseen validation cases across all 6 task types:
```bash
node tests/eval_multitask.mjs
```
