#!/usr/bin/env python3
"""
Merux Stage 5A: Hybrid Open-Finance + Merux KZ Dataset Blender (Anti-Model-Collapse)
- Reads `datasets/merux_pro_2500/open_datasets_recipe.json`
- Blends Merux `train_2250.jsonl` (55%) with commercial-safe MIT/Apache-2.0 datasets (45%):
    * TheFinAI/en-convfinqa (15%, MIT)
    * kensho/DocFinQA (10%, MIT)
    * Josephgflowers/Finance-Instruct-500k (10%, Apache-2.0, curated high-signal rows)
    * Optional local Kaggle SMB Retail POS CSVs (--kaggle-dir, 10%, MIT; auto-rebalances to HF if omitted)
- Guarantees ZERO overlap with `datasets/merux_pro_2500/val_250.jsonl`
- Writes:
    * training/blended_sft_train.jsonl  (ChatML { "messages": [...] })
    * training/blended_dpo_train.jsonl  (merux_50_dpo_pairs + dpo_collected_failures)
"""

import argparse
import json
import os
import random
from pathlib import Path
from typing import Any, Dict, List

ROOT = Path(__file__).resolve().parent.parent
PACK_DIR = ROOT / "datasets" / "merux_pro_2500"
TRAIN_2250 = PACK_DIR / "train_2250.jsonl"
VAL_250 = PACK_DIR / "val_250.jsonl"
DPO_50 = PACK_DIR / "merux_50_dpo_pairs.jsonl"
DPO_COLLECTED = PACK_DIR / "dpo_collected_failures.jsonl"
RECIPE_PATH = PACK_DIR / "open_datasets_recipe.json"

OUT_DIR = ROOT / "training"
OUT_SFT = OUT_DIR / "blended_sft_train.jsonl"
OUT_DPO = OUT_DIR / "blended_dpo_train.jsonl"

DEFAULT_OPEN_SYSTEM = (
    "You are Merux, an exact AI financial analyst. Rely strictly on verified figures, "
    "show step-by-step arithmetic clearly, never invent missing numbers, and separate P&L from Cash Flow."
)


def read_jsonl(path: Path) -> List[Dict[str, Any]]:
    if not path.exists():
        return []
    rows = []
    with path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                rows.append(json.loads(line))
    return rows


def write_jsonl(path: Path, rows: List[Dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        for row in rows:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")


def load_val_prompt_hashes() -> set:
    val_rows = read_jsonl(VAL_250)
    hashes = set()
    for r in val_rows:
        msgs = r.get("messages", [])
        if len(msgs) >= 2:
            hashes.add(str(msgs[1].get("content", "")).strip())
    return hashes


def to_chatml(user_text: str, assistant_text: str, system_text: str = DEFAULT_OPEN_SYSTEM) -> Dict[str, Any]:
    return {
        "messages": [
            {"role": "system", "content": system_text.strip()},
            {"role": "user", "content": user_text.strip()},
            {"role": "assistant", "content": assistant_text.strip()},
        ]
    }


def fetch_convfinqa(limit: int, seed: int) -> List[Dict[str, Any]]:
    from datasets import load_dataset

    ds = load_dataset("TheFinAI/en-convfinqa", split="train")
    idxs = list(range(len(ds)))
    random.Random(seed).shuffle(idxs)
    out = []
    for i in idxs:
        if len(out) >= limit:
            break
        row = ds[i]
        q = str(row.get("query") or row.get("question") or row.get("input") or "").strip()
        a = str(row.get("answer") or row.get("output") or row.get("response") or "").strip()
        if len(q) >= 40 and len(a) >= 2 and len(q) <= 6000:
            out.append(to_chatml(q, a))
    return out


def fetch_docfinqa(limit: int, seed: int) -> List[Dict[str, Any]]:
    from datasets import load_dataset

    ds = load_dataset("kensho/DocFinQA", split="train")
    idxs = list(range(len(ds)))
    random.Random(seed + 1).shuffle(idxs)
    out = []
    for i in idxs:
        if len(out) >= limit:
            break
        row = ds[i]
        ctx = str(row.get("Context") or row.get("context") or "").strip()
        q = str(row.get("Question") or row.get("question") or "").strip()
        prog = str(row.get("Program") or row.get("program") or "").strip()
        ans = str(row.get("Answer") or row.get("answer") or "").strip()
        if not q or not ans or len(ctx) > 5500:
            continue
        user_msg = f"Financial context:\n{ctx}\n\nQuestion: {q}" if ctx else q
        asst_msg = f"Calculation: {prog}\nFinal Answer: {ans}" if prog else ans
        out.append(to_chatml(user_msg, asst_msg))
    return out


def fetch_finance_instruct(limit: int, seed: int) -> List[Dict[str, Any]]:
    from datasets import load_dataset

    ds = load_dataset("Josephgflowers/Finance-Instruct-500k", split="train", streaming=True)
    rng = random.Random(seed + 2)
    out = []
    scanned = 0
    for row in ds:
        scanned += 1
        if scanned > max(limit * 8, 12000) or len(out) >= limit:
            break
        user = str(row.get("user") or row.get("instruction") or row.get("input") or "").strip()
        asst = str(row.get("assistant") or row.get("output") or "").strip()
        sys_txt = str(row.get("system") or DEFAULT_OPEN_SYSTEM).strip()
        if len(user) < 30 or len(asst) < 40 or len(user) + len(asst) > 5000:
            continue
        # Favor numerical / accounting / margin / cash-flow reasoning rows
        low = (user + " " + asst).lower()
        is_high_signal = any(k in low for k in ("margin", "cash flow", "p&l", "revenue", "ebitda", "break-even", "cost", "ratio", "profit", "balance sheet"))
        if is_high_signal or rng.random() < 0.15:
            out.append(to_chatml(user, asst, sys_txt))
    return out


def normalize_dpo_record(rec: Dict[str, Any]) -> Dict[str, Any]:
    prompt = rec.get("prompt")
    if isinstance(prompt, list):
        # Convert chat prompt list into plain text prompt or keep conversational format for TRL >=0.12
        prompt_msgs = prompt
    else:
        prompt_msgs = [
            {"role": "system", "content": DEFAULT_OPEN_SYSTEM},
            {"role": "user", "content": str(prompt or "").strip()},
        ]

    def norm_side(val: Any) -> List[Dict[str, str]]:
        if isinstance(val, list):
            return val
        return [{"role": "assistant", "content": str(val or "").strip()}]

    return {
        "prompt": prompt_msgs,
        "chosen": norm_side(rec.get("chosen")),
        "rejected": norm_side(rec.get("rejected")),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Blend Merux KZ SFT/DPO data with open commercial-safe finance datasets.")
    parser.add_argument("--seed", type=int, default=20261214)
    parser.add_argument("--merux-only", action="store_true", help="Skip Hugging Face downloads and build from Merux local files only (for dry-run/CI).")
    parser.add_argument("--kaggle-jsonl", type=str, default="", help="Optional pre-formatted ChatML JSONL from Kaggle Small Business Financial Dataset.")
    args = parser.parse_args()

    recipe = json.loads(RECIPE_PATH.read_text(encoding="utf-8"))
    val_hashes = load_val_prompt_hashes()

    merux_train = read_jsonl(TRAIN_2250)
    if not merux_train:
        raise FileNotFoundError(f"Run `node scripts/prepare_multitask_dataset.mjs` first: missing {TRAIN_2250}")

    # Hard leakage guard
    clean_merux = []
    for r in merux_train:
        msgs = r.get("messages", [])
        if len(msgs) >= 2 and str(msgs[1].get("content", "")).strip() in val_hashes:
            raise RuntimeError("DATA LEAKAGE DETECTED: validation prompt found inside train_2250.jsonl!")
        clean_merux.append({"messages": msgs})

    # Target ~55% Merux (2,250 rows) => ~4,090 total SFT rows (1,840 open finance rows = 45%)
    target_total = int(round(len(clean_merux) / 0.55))
    open_budget = max(0, target_total - len(clean_merux))

    open_rows: List[Dict[str, Any]] = []
    source_counts = {"merux_train_2250": len(clean_merux)}

    if not args.merux_only and open_budget > 0:
        kaggle_rows = read_jsonl(Path(args.kaggle_jsonl)) if args.kaggle_jsonl else []
        has_kaggle = len(kaggle_rows) > 0
        if has_kaggle:
            q_conv = int(target_total * 0.15)
            q_doc = int(target_total * 0.10)
            q_inst = int(target_total * 0.10)
            q_kag = min(len(kaggle_rows), int(target_total * 0.10))
            open_rows.extend([{"messages": r["messages"]} for r in kaggle_rows[:q_kag] if "messages" in r])
            source_counts["kaggle_smb"] = q_kag
        else:
            # Rebalance the 45% open share across the 3 MIT/Apache-2.0 HF datasets
            q_conv = int(open_budget * 0.40)
            q_doc = int(open_budget * 0.30)
            q_inst = open_budget - q_conv - q_doc

        for name, fn, limit in [
            ("TheFinAI/en-convfinqa", fetch_convfinqa, q_conv),
            ("kensho/DocFinQA", fetch_docfinqa, q_doc),
            ("Josephgflowers/Finance-Instruct-500k", fetch_finance_instruct, q_inst),
        ]:
            try:
                rows = fn(limit, args.seed)
                open_rows.extend(rows)
                source_counts[name] = len(rows)
            except Exception as exc:
                print(f"[WARN] Could not fetch {name}: {exc}")
                source_counts[name] = 0

    blended_sft = clean_merux + open_rows
    random.Random(args.seed).shuffle(blended_sft)
    write_jsonl(OUT_SFT, blended_sft)

    # Merge DPO pairs: 50 gold pairs + any live benchmark failures collected by tests/eval_multitask.mjs
    dpo_base = read_jsonl(DPO_50)
    dpo_extra = read_jsonl(DPO_COLLECTED)
    blended_dpo = []
    for rec in dpo_base + dpo_extra:
        norm = normalize_dpo_record(rec)
        if norm["chosen"][0]["content"] and norm["rejected"][0]["content"] and norm["chosen"][0]["content"] != norm["rejected"][0]["content"]:
            blended_dpo.append(norm)
    random.Random(args.seed + 7).shuffle(blended_dpo)
    write_jsonl(OUT_DPO, blended_dpo)

    merux_pct = (len(clean_merux) / len(blended_sft) * 100.0) if blended_sft else 0.0
    print("=== Merux Hybrid SFT + DPO Blend Complete ===")
    print(f"Recipe: {recipe.get('description')}")
    print(f"SFT total: {len(blended_sft)} rows (Merux share: {merux_pct:.1f}%) -> {OUT_SFT}")
    print(f"SFT breakdown: {json.dumps(source_counts, ensure_ascii=False)}")
    print(f"DPO total: {len(blended_dpo)} pairs (base={len(dpo_base)}, collected_failures={len(dpo_extra)}) -> {OUT_DPO}")


if __name__ == "__main__":
    main()
