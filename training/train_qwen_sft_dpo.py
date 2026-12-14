#!/usr/bin/env python3
"""
Merux Stage 5B: Two-Stage Qwen QLoRA SFT + DPO Training Pipeline (Unsloth + TRL)
- Stage 1 (SFT): Unsloth 4-bit QLoRA (r=16, lora_alpha=32, max_seq_length=4096, 2 epochs,
  lr=1.5e-4, cosine schedule, eval_loss monitoring + EarlyStopping on val_250.jsonl)
- Stage 2 (DPO): TRL DPOTrainer (beta=0.1, 1 epoch, lr=5e-6) on blended_dpo_train.jsonl
  (eliminates P&L/Cash Flow confusion, hallucination on missing data, and loan principal errors)
- Export: Saves LoRA adapter + optional merged 16-bit weights ready for vLLM (FP8 / AWQ)
"""

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SFT_TRAIN = ROOT / "training" / "blended_sft_train.jsonl"
DEFAULT_SFT_VAL = ROOT / "datasets" / "merux_pro_2500" / "val_250.jsonl"
DEFAULT_DPO_TRAIN = ROOT / "training" / "blended_dpo_train.jsonl"
DEFAULT_OUT_DIR = ROOT / "training" / "checkpoints" / "merux-qwen-pro"


def load_jsonl_dataset(path: Path):
    from datasets import Dataset

    rows = []
    with path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                rows.append(json.loads(line))
    if not rows:
        raise ValueError(f"Dataset file is empty: {path}")
    return Dataset.from_list(rows)


def main() -> None:
    parser = argparse.ArgumentParser(description="Train Merux Qwen Pro via 2-Stage QLoRA SFT + DPO.")
    parser.add_argument("--base-model", default="unsloth/Qwen2.5-14B-Instruct-bnb-4bit", help="HF base model ID (e.g. unsloth/Qwen2.5-14B-Instruct-bnb-4bit or unsloth/Qwen3-14B-unsloth-bnb-4bit)")
    parser.add_argument("--sft-train", type=Path, default=DEFAULT_SFT_TRAIN)
    parser.add_argument("--sft-val", type=Path, default=DEFAULT_SFT_VAL)
    parser.add_argument("--dpo-train", type=Path, default=DEFAULT_DPO_TRAIN)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUT_DIR)
    parser.add_argument("--max-seq-len", type=int, default=4096)
    parser.add_argument("--sft-epochs", type=float, default=2.0)
    parser.add_argument("--dpo-epochs", type=float, default=1.0)
    parser.add_argument("--batch-size", type=int, default=2)
    parser.add_argument("--grad-accum", type=int, default=8)
    parser.add_argument("--skip-dpo", action="store_true")
    parser.add_argument("--export-merged-16bit", action="store_true", help="Export merged 16-bit safetensors for vLLM FP8/AWQ serving.")
    args = parser.parse_args()

    import torch
    from unsloth import FastLanguageModel, PatchDPOTrainer, is_bfloat16_supported
    from transformers import EarlyStoppingCallback
    from trl import SFTTrainer, SFTConfig, DPOTrainer, DPOConfig

    PatchDPOTrainer()

    print(f"[Stage 1] Loading 4-bit base model: {args.base_model} (max_seq_len={args.max_seq_len})")
    model, tokenizer = FastLanguageModel.from_pretrained(
        model_name=args.base_model,
        max_seq_length=args.max_seq_len,
        dtype=None,
        load_in_4bit=True,
    )

    model = FastLanguageModel.get_peft_model(
        model,
        r=16,
        lora_alpha=32,
        lora_dropout=0.0,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
        bias="none",
        use_gradient_checkpointing="unsloth",
        random_state=20261214,
    )

    def format_chat(example):
        text = tokenizer.apply_chat_template(
            example["messages"],
            tokenize=False,
            add_generation_prompt=False,
        )
        return {"text": text}

    train_ds = load_jsonl_dataset(args.sft_train).map(format_chat)
    val_ds = load_jsonl_dataset(args.sft_val).map(format_chat)
    print(f"[Stage 1] SFT train={len(train_ds)} | val={len(val_ds)}")

    sft_dir = args.output_dir / "stage1_sft"
    sft_dir.mkdir(parents=True, exist_ok=True)
    use_bf16 = is_bfloat16_supported()

    sft_trainer = SFTTrainer(
        model=model,
        tokenizer=tokenizer,
        train_dataset=train_ds,
        eval_dataset=val_ds,
        dataset_text_field="text",
        max_seq_length=args.max_seq_len,
        packing=False,
        callbacks=[EarlyStoppingCallback(early_stopping_patience=3)],
        args=SFTConfig(
            output_dir=str(sft_dir),
            per_device_train_batch_size=args.batch_size,
            per_device_eval_batch_size=args.batch_size,
            gradient_accumulation_steps=args.grad_accum,
            num_train_epochs=args.sft_epochs,
            learning_rate=1.5e-4,
            lr_scheduler_type="cosine",
            warmup_ratio=0.05,
            weight_decay=0.01,
            fp16=not use_bf16,
            bf16=use_bf16,
            optim="adamw_8bit",
            logging_steps=10,
            eval_strategy="steps",
            eval_steps=50,
            save_strategy="steps",
            save_steps=50,
            save_total_limit=2,
            load_best_model_at_end=True,
            metric_for_best_model="eval_loss",
            greater_is_better=False,
            seed=20261214,
            report_to="none",
        ),
    )

    sft_metrics = sft_trainer.train()
    print("[Stage 1] SFT complete:", sft_metrics.metrics)
    model.save_pretrained(str(sft_dir / "best_adapter"))
    tokenizer.save_pretrained(str(sft_dir / "best_adapter"))

    # Stage 2: DPO Preference Alignment
    if not args.skip_dpo and args.dpo_train.exists():
        dpo_raw = load_jsonl_dataset(args.dpo_train)

        def format_dpo(example):
            prompt_txt = tokenizer.apply_chat_template(
                example["prompt"], tokenize=False, add_generation_prompt=True
            )
            chosen_txt = example["chosen"][0]["content"] if isinstance(example["chosen"], list) else str(example["chosen"])
            rejected_txt = example["rejected"][0]["content"] if isinstance(example["rejected"], list) else str(example["rejected"])
            return {"prompt": prompt_txt, "chosen": chosen_txt, "rejected": rejected_txt}

        dpo_ds = dpo_raw.map(format_dpo)
        dpo_dir = args.output_dir / "stage2_dpo"
        dpo_dir.mkdir(parents=True, exist_ok=True)
        print(f"[Stage 2] Starting DPO alignment on {len(dpo_ds)} pairs (beta=0.1, epochs={args.dpo_epochs})")

        dpo_trainer = DPOTrainer(
            model=model,
            ref_model=None,
            processing_class=tokenizer,
            train_dataset=dpo_ds,
            args=DPOConfig(
                output_dir=str(dpo_dir),
                beta=0.1,
                num_train_epochs=args.dpo_epochs,
                per_device_train_batch_size=1,
                gradient_accumulation_steps=4,
                learning_rate=5e-6,
                lr_scheduler_type="cosine",
                warmup_ratio=0.1,
                fp16=not use_bf16,
                bf16=use_bf16,
                optim="adamw_8bit",
                max_length=args.max_seq_len,
                max_prompt_length=min(2560, args.max_seq_len // 2),
                logging_steps=5,
                save_strategy="epoch",
                seed=20261214,
                report_to="none",
            ),
        )
        dpo_metrics = dpo_trainer.train()
        print("[Stage 2] DPO complete:", dpo_metrics.metrics)

    final_lora_dir = args.output_dir / "final_lora_adapter"
    model.save_pretrained(str(final_lora_dir))
    tokenizer.save_pretrained(str(final_lora_dir))
    print(f"[Export] Saved final LoRA adapter -> {final_lora_dir}")

    if args.export_merged_16bit:
        merged_dir = args.output_dir / "merged_16bit_vllm"
        model.save_pretrained_merged(str(merged_dir), tokenizer, save_method="merged_16bit")
        print(f"[Export] Saved merged 16-bit model for vLLM (FP8/AWQ) -> {merged_dir}")


if __name__ == "__main__":
    main()
