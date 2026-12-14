#!/usr/bin/env python3
"""
Merux Qwen QLoRA (SFT) + DPO Alignment Pipeline (1 GPU: A100/H100/L40S/RTX 4090)
Run after: python training/download_and_blend_datasets.py

Recommended base model (Apache 2.0):
  - Qwen/Qwen3.8-27B (or Qwen/Qwen3.5-35B-A3B / Qwen/Qwen2.5-14B-Instruct depending on VRAM)
"""

import argparse
from pathlib import Path


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-model", default="Qwen/Qwen2.5-14B-Instruct")
    parser.add_argument("--train-file", default="training/built/blended_sft_train.jsonl")
    parser.add_argument("--val-file", default="training/built/merux_sft_val.jsonl")
    parser.add_argument("--dpo-file", default="training/built/merux_dpo_train.jsonl")
    parser.add_argument("--output-dir", default="training/checkpoints/merux-qwen-lora")
    parser.add_argument("--epochs", type=int, default=2)
    parser.add_argument("--lr", type=float, default=1.5e-4)
    parser.add_argument("--skip-dpo", action="store_true")
    parser.add_argument("--export-merged", action="store_true")
    args = parser.parse_args()

    from datasets import load_dataset
    from unsloth import FastLanguageModel, PatchDPOTrainer
    from transformers import EarlyStoppingCallback
    from trl import SFTTrainer, SFTConfig, DPOTrainer, DPOConfig

    PatchDPOTrainer()

    print(f"[1/4] Loading base model in 4-bit QLoRA: {args.base_model}")
    model, tokenizer = FastLanguageModel.from_pretrained(
        model_name=args.base_model,
        max_seq_length=4096,
        dtype=None,
        load_in_4bit=True,
    )

    model = FastLanguageModel.get_peft_model(
        model,
        r=16,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
        lora_alpha=32,
        lora_dropout=0.05,
        bias="none",
        use_gradient_checkpointing="unsloth",
        random_state=20261214,
    )

    def format_chat(batch):
        texts = [
            tokenizer.apply_chat_template(msgs, tokenize=False, add_generation_prompt=False)
            for msgs in batch["messages"]
        ]
        return {"text": texts}

    train_ds = load_dataset("json", data_files=args.train_file, split="train").map(format_chat, batched=True)
    val_ds = load_dataset("json", data_files=args.val_file, split="train").map(format_chat, batched=True)

    print(f"[2/4] Starting SFT QLoRA: {len(train_ds)} train / {len(val_ds)} val rows")
    sft_trainer = SFTTrainer(
        model=model,
        tokenizer=tokenizer,
        train_dataset=train_ds,
        eval_dataset=val_ds,
        dataset_text_field="text",
        callbacks=[EarlyStoppingCallback(early_stopping_patience=3)],
        args=SFTConfig(
            output_dir=args.output_dir,
            per_device_train_batch_size=2,
            gradient_accumulation_steps=8,
            warmup_ratio=0.06,
            num_train_epochs=args.epochs,
            learning_rate=args.lr,
            lr_scheduler_type="cosine",
            eval_strategy="steps",
            eval_steps=50,
            save_strategy="steps",
            save_steps=50,
            load_best_model_at_end=True,
            logging_steps=10,
            bf16=True,
            max_seq_length=4096,
            seed=20261214,
        ),
    )
    sft_trainer.train()

    if not args.skip_dpo and Path(args.dpo_file).exists():
        print(f"[3/4] Running DPO Alignment on {args.dpo_file}")
        dpo_raw = load_dataset("json", data_files=args.dpo_file, split="train")

        def format_dpo(ex):
            return {
                "prompt": tokenizer.apply_chat_template(ex["prompt"], tokenize=False, add_generation_prompt=True),
                "chosen": ex["chosen"][0]["content"],
                "rejected": ex["rejected"][0]["content"],
            }

        dpo_ds = dpo_raw.map(format_dpo)
        dpo_kwargs = dict(
            model=model,
            ref_model=None,
            train_dataset=dpo_ds,
            args=DPOConfig(
                output_dir=f"{args.output_dir}-dpo",
                per_device_train_batch_size=2,
                gradient_accumulation_steps=4,
                num_train_epochs=1,
                learning_rate=5e-6,
                beta=0.1,
                bf16=True,
                logging_steps=5,
                seed=20261214,
            ),
        )
        try:
            dpo_trainer = DPOTrainer(processing_class=tokenizer, **dpo_kwargs)
        except TypeError:
            dpo_trainer = DPOTrainer(tokenizer=tokenizer, **dpo_kwargs)
        dpo_trainer.train()

    print(f"[4/4] Saving LoRA adapter to {args.output_dir}")
    model.save_pretrained(args.output_dir)
    tokenizer.save_pretrained(args.output_dir)

    if args.export_merged:
        merged_dir = f"{args.output_dir}-merged-vllm"
        print(f"Exporting merged 16-bit weights for vLLM -> {merged_dir}")
        model.save_pretrained_merged(merged_dir, tokenizer, save_method="merged_16bit")

    print("Training complete! Serve via vLLM and set QWEN_BASE_URL in Railway .env.")


if __name__ == "__main__":
    main()
