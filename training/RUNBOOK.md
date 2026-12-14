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
Ensure the 90/10 leakage-free split exists (`val_250.jsonl` is **never** included in training or Few-Shot):
```bash
node scripts/prepare_multitask_dataset.mjs
python3 training/blend_open_and_merux.py
```
Outputs:
- `training/blended_sft_train.jsonl` (~4,090 ChatML rows: 55% `train_2250.jsonl` + 45% ConvFinQA / DocFinQA / Finance-Instruct-500k)
- `training/blended_dpo_train.jsonl` (`merux_50_dpo_pairs.jsonl` + any auto-collected live failures from `datasets/merux_pro_2500/dpo_collected_failures.jsonl`)

> Tip: For an offline dry-run without Hugging Face downloads, run `python3 training/blend_open_and_merux.py --merux-only`.

---

## 3. Step 2 — Run Two-Stage QLoRA SFT + DPO Training
```bash
python3 training/train_qwen_sft_dpo.py \
  --base-model unsloth/Qwen2.5-14B-Instruct-bnb-4bit \
  --max-seq-len 4096 \
  --sft-epochs 2 \
  --dpo-epochs 1 \
  --export-merged-16bit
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
