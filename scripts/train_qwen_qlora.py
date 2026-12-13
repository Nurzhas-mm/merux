#!/usr/bin/env python3
"""
Merux Pro — Qwen QLoRA Fine-Tuning Pipeline (Unsloth + TRL SFTTrainer)
Trains Qwen on `datasets/qwen_train_80.jsonl` and evaluates on `datasets/qwen_val_20.jsonl`.
Exports:
  1) LoRA adapter weights (`outputs/merux-qwen-lora`) for DashScope / PEFT serving
  2) Merged 16-bit weights (`outputs/merux-qwen-merged-vllm`) ready for vLLM deployment
"""

import os
from datasets import load_dataset
from unsloth import FastLanguageModel, is_bfloat16_supported
from trl import SFTTrainer
from transformers import TrainingArguments

BASE_MODEL = os.environ.get("MERUX_BASE_MODEL", "unsloth/Qwen2.5-14B-Instruct-bnb-4bit")
MAX_SEQ_LENGTH = 4096
TRAIN_PATH = os.environ.get("MERUX_TRAIN_JSONL", "datasets/qwen_train_80.jsonl")
VAL_PATH = os.environ.get("MERUX_VAL_JSONL", "datasets/qwen_val_20.jsonl")
LORA_OUT_DIR = os.environ.get("MERUX_LORA_OUT", "outputs/merux-qwen-lora")
MERGED_OUT_DIR = os.environ.get("MERUX_MERGED_OUT", "outputs/merux-qwen-merged-vllm")


def main():
    print(f"[Merux QLoRA] Loading base model: {BASE_MODEL}")
    model, tokenizer = FastLanguageModel.from_pretrained(
        model_name=BASE_MODEL,
        max_seq_length=MAX_SEQ_LENGTH,
        dtype=None,
        load_in_4bit=True,
    )

    model = FastLanguageModel.get_peft_model(
        model,
        r=16,
        lora_alpha=32,
        lora_dropout=0.0,
        target_modules=[
            "q_proj",
            "k_proj",
            "v_proj",
            "o_proj",
            "gate_proj",
            "up_proj",
            "down_proj",
        ],
        bias="none",
        use_gradient_checkpointing="unsloth",
        random_state=42,
    )

    dataset = load_dataset(
        "json",
        data_files={"train": TRAIN_PATH, "validation": VAL_PATH},
    )

    def format_chatml(batch):
        texts = [
            tokenizer.apply_chat_template(
                msgs,
                tokenize=False,
                add_generation_prompt=False,
            )
            for msgs in batch["messages"]
        ]
        return {"text": texts}

    dataset = dataset.map(format_chatml, batched=True, remove_columns=["messages"])
    print(
        f"[Merux QLoRA] Formatted {len(dataset['train'])} train / {len(dataset['validation'])} val examples."
    )

    training_args = TrainingArguments(
        output_dir="outputs/checkpoints",
        per_device_train_batch_size=2,
        per_device_eval_batch_size=2,
        gradient_accumulation_steps=4,
        warmup_ratio=0.08,
        num_train_epochs=3,
        learning_rate=2e-4,
        fp16=not is_bfloat16_supported(),
        bf16=is_bfloat16_supported(),
        logging_steps=5,
        eval_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
        metric_for_best_model="eval_loss",
        optim="adamw_8bit",
        weight_decay=0.01,
        lr_scheduler_type="cosine",
        seed=42,
        report_to="none",
    )

    trainer = SFTTrainer(
        model=model,
        tokenizer=tokenizer,
        train_dataset=dataset["train"],
        eval_dataset=dataset["validation"],
        dataset_text_field="text",
        max_seq_length=MAX_SEQ_LENGTH,
        packing=False,
        args=training_args,
    )

    trainer.train()

    print(f"[Merux QLoRA] Saving LoRA adapter -> {LORA_OUT_DIR}")
    model.save_pretrained(LORA_OUT_DIR)
    tokenizer.save_pretrained(LORA_OUT_DIR)

    print(f"[Merux QLoRA] Exporting merged 16-bit weights for vLLM -> {MERGED_OUT_DIR}")
    model.save_pretrained_merged(MERGED_OUT_DIR, tokenizer, save_method="merged_16bit")
    print("[Merux QLoRA] Training and export complete.")


if __name__ == "__main__":
    main()
