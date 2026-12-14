# Merux Full Training Kit (Verified Open Datasets + 2,500 KZ SME Cases)

## Files in this kit
1. `datasets/merux_2500_multitask_sft.jsonl` — 2,500 mathematically verified KZ SME ChatML cases across 15 verticals & 6 task types.
2. `datasets/merux_50_dpo_pairs.jsonl` — 50 DPO alignment pairs (`chosen` vs `rejected`).
3. `datasets/verified_open_datasets_catalog.json` — Live-verified (2026-12-14) catalog of MIT / Apache-2.0 / CC-BY-4.0 financial datasets on Hugging Face, Kaggle, UCI, and Kazakhstan Open Data (with CC-BY-NC-4.0 datasets explicitly blocked).
4. `training/download_and_blend_datasets.py` — Downloads commercial-safe HF datasets and blends 55% Merux KZ / 45% Open Verified (~4,500 gold ChatML examples).
5. `training/train_qwen_qlora_dpo.py` — Unsloth 4-bit QLoRA SFT + TRL DPO alignment trainer ready for 1 GPU (RunPod / Colab Pro / A100) + vLLM export.

## Quick Start (GPU server)
```bash
pip install -r training/requirements_training.txt
python training/download_and_blend_datasets.py --output-dir training/built
python training/train_qwen_qlora_dpo.py --base-model Qwen/Qwen2.5-14B-Instruct --export-merged
```
