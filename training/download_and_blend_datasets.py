#!/usr/bin/env python3
"""
Merux Hybrid Dataset Builder (Commercial-Safe Open Datasets + Merux KZ SME Pack)
Blends 55% local Merux KZ multi-task cases with 45% live-verified MIT / Apache-2.0 / CC-BY-4.0
financial datasets from Hugging Face into unified ChatML JSONL files for QLoRA fine-tuning.

Usage:
  python training/download_and_blend_datasets.py --offline-check
  python training/download_and_blend_datasets.py --output-dir training/built
"""

import argparse
import hashlib
import json
import os
import random
from pathlib import Path

MERUX_SYSTEM_EN = (
    "You are Merux AI, a precise financial intelligence engine for SMEs. "
    "Use only verified numbers from tables and user context. Show exact arithmetic, "
    "separate P&L operating profit from Cash Flow, and never hallucinate missing figures."
)

MERUX_SYSTEM_RU_KZ = (
    "Ты финансовый аналитик Merux для малого и среднего бизнеса Казахстана. "
    "Опирайся строго на проверенные цифры, разделяй P&L и Cash Flow, не выдумывай недостающие данные. "
    "Отвечай чётко на языке пользователя."
)


def load_jsonl(path: Path):
    rows = []
    with path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                rows.append(json.loads(line))
    return rows


def to_chatml(system_prompt: str, user_text: str, assistant_text: str, source: str):
    if not user_text or not assistant_text:
        return None
    u = str(user_text).strip()
    a = str(assistant_text).strip()
    if len(u) < 15 or len(a) < 5:
        return None
    return {
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": u},
            {"role": "assistant", "content": a},
        ],
        "meta": {"source": source},
    }


def extract_generic_qa(row: dict, source: str):
    # Handles ConvFinQA, FinQA, DocFinQA, TAT-QA, Finance-Instruct-500k, Sujet, ISSAI MMLU-Pro
    if "messages" in row and isinstance(row["messages"], list) and len(row["messages"]) >= 2:
        return {"messages": row["messages"], "meta": {"source": source}}

    # Special formatting for ISSAI MMLU-Pro Kazakh/Russian multiple-choice business/economics rows
    if "Kazakh_Russian" in source and "question" in row and isinstance(row.get("options"), list):
        opts = [str(o).strip() for o in row["options"] if str(o).strip()]
        idx = row.get("answer_index")
        if not opts or not isinstance(idx, int) or idx < 0 or idx >= len(opts):
            return None
        letters = "ABCDEFGHIJ"
        opt_lines = "\n".join(f"{letters[i]}. {o}" for i, o in enumerate(opts[: len(letters)]))
        user_text = f"{str(row['question']).strip()}\n\n{opt_lines}"
        ans_text = f"{letters[idx]}. {opts[idx]}"
        return to_chatml(MERUX_SYSTEM_RU_KZ, user_text, ans_text, source)

    # Common column patterns across verified HF datasets
    user_keys = ["user_prompt", "query", "question", "user", "instruction", "inputs", "prompt"]
    ctx_keys = ["context", "table", "doc", "document", "pre_text", "text", "input"]
    ans_keys = ["answer", "assistant", "response", "output", "targets", "final_answer"]

    q = next((row[k] for k in user_keys if k in row and row[k]), None)
    a = next((row[k] for k in ans_keys if k in row and row[k]), None)
    ctx = next((row[k] for k in ctx_keys if k in row and row[k]), None)

    if q is None or a is None:
        return None

    if ctx and str(ctx).strip() and str(ctx).strip() not in str(q):
        user_text = f"Context:\n{str(ctx).strip()[:3200]}\n\nQuestion: {str(q).strip()}"
    else:
        user_text = str(q).strip()

    sys_p = MERUX_SYSTEM_RU_KZ if "Kazakh_Russian" in source else MERUX_SYSTEM_EN
    return to_chatml(sys_p, user_text, str(a), source)


# Commercial-safe ungated Parquet mirrors (same MIT/CC-BY-4.0 benchmarks) when gated or legacy .py scripts fail in datasets>=4
UNGATED_PARQUET_FALLBACKS = {
    "TheFinAI/en-convfinqa": ("ChanceFocus/flare-convfinqa", None, "test"),
    "ibm-research/finqa": ("ChanceFocus/flare-finqa", None, "train"),
    "TheFinAI/en-tatqa": ("ChanceFocus/flare-tatqa", None, "test"),
}


def stream_hf_slice(ds_id: str, config_name, split_name: str, source_label: str, target_n: int, rng: random.Random):
    from datasets import load_dataset, get_dataset_split_names

    resolved_split = split_name
    try:
        avail = get_dataset_split_names(ds_id, config_name)
        if avail and resolved_split not in avail:
            resolved_split = "train" if "train" in avail else avail[0]
    except Exception:
        pass

    ds = load_dataset(ds_id, config_name, split=resolved_split, streaming=True)
    buf = []
    scanned = 0
    max_scan = max(target_n * 6, 2500)
    for row in ds:
        scanned += 1
        if "Kazakh_Russian" in source_label:
            cat = str(row.get("category", "")).lower()
            if cat and not any(k in cat for k in ("business", "econ", "law", "math")):
                if scanned >= max_scan:
                    break
                continue
        rec = extract_generic_qa(row, source_label)
        if rec:
            buf.append(rec)
        if len(buf) >= target_n * 2 or scanned >= max_scan:
            break
    rng.shuffle(buf)
    return buf[:target_n]


def fetch_hf_samples(catalog: dict, seed: int):
    rng = random.Random(seed)
    collected = []
    stats = {}

    for item in catalog["datasets"]:
        lic_upper = str(item.get("license", "")).upper()
        if not item.get("commercial_safe") or "NC" in lic_upper or "kazmmlu" in str(item.get("id", "")).lower():
            print(f"[SKIP NC] {item['id']} ({item['license']}) — excluded from commercial training.")
            continue
        hf_id = item.get("hf_load_id")
        target_n = int(item.get("recommended_sample", 0))
        if not hf_id or target_n <= 0:
            continue

        # Skip giant single-JSON DocFinQA unless explicitly authenticated/requested to avoid multi-minute hang
        if hf_id == "kensho/DocFinQA" and not os.environ.get("MERUX_INCLUDE_DOCFINQA"):
            print(f"[SKIP SLOW-JSON] {hf_id} (set MERUX_INCLUDE_DOCFINQA=1 on GPU pod to include)")
            stats[hf_id] = 0
            continue

        print(f"[FETCH] {hf_id} (license={item['license']}, target={target_n})...")
        try:
            if hf_id == "issai/MMLU-Pro_Kazakh_Russian":
                half = max(1, target_n // 2)
                kz_rows = stream_hf_slice(hf_id, "kazakh", "test", f"{hf_id}:kazakh", half, rng)
                ru_rows = stream_hf_slice(hf_id, "russian", "test", f"{hf_id}:russian", target_n - len(kz_rows), rng)
                chosen = kz_rows + ru_rows
            else:
                try:
                    chosen = stream_hf_slice(hf_id, None, "train", hf_id, target_n, rng)
                except Exception as primary_err:
                    if hf_id in UNGATED_PARQUET_FALLBACKS:
                        fb_id, fb_cfg, fb_split = UNGATED_PARQUET_FALLBACKS[hf_id]
                        print(f"  -> primary unavailable ({str(primary_err)[:70]}), using ungated Parquet mirror: {fb_id}")
                        chosen = stream_hf_slice(fb_id, fb_cfg, fb_split, fb_id, target_n, rng)
                    else:
                        raise
            collected.extend(chosen)
            stats[hf_id] = len(chosen)
            print(f"  -> collected {len(chosen)} clean ChatML rows from {hf_id}")
        except Exception as exc:
            print(f"  [WARN] Could not load {hf_id}: {exc}")
            stats[hf_id] = 0

    return collected, stats


def dedup_records(records):
    seen = set()
    unique = []
    for r in records:
        msgs = r.get("messages", [])
        key_str = "||".join(m.get("content", "")[:240] for m in msgs)
        h = hashlib.sha256(key_str.encode("utf-8")).hexdigest()
        if h not in seen:
            seen.add(h)
            unique.append(r)
    return unique


def strip_meta(rec):
    return {"messages": rec["messages"]}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--catalog", default="datasets/verified_open_datasets_catalog.json")
    parser.add_argument("--local-sft", default="datasets/merux_2500_multitask_sft.jsonl")
    parser.add_argument("--local-dpo", default="datasets/merux_pro_2500/merux_50_dpo_pairs.jsonl")
    parser.add_argument("--collected-dpo", default="datasets/dpo_collected_failures.jsonl")
    parser.add_argument("--val-ids", default="datasets/merux_pro_2500/val_250_ids.json", help="Shared holdout val IDs to guarantee zero leakage with Few-Shot RAG")
    parser.add_argument("--output-dir", default="training/built")
    parser.add_argument("--seed", type=int, default=20261214)
    parser.add_argument("--offline-check", action="store_true", help="Validate local files & catalog without internet")
    args = parser.parse_args()

    catalog = json.loads(Path(args.catalog).read_text(encoding="utf-8"))
    local_sft = load_jsonl(Path(args.local_sft))
    local_dpo = load_jsonl(Path(args.local_dpo))

    # Strict commercial license verification (hard block on CC-BY-NC / KazMMLU)
    safe_hf = [
        d for d in catalog["datasets"]
        if d.get("commercial_safe")
        and "NC" not in str(d.get("license", "")).upper()
        and "kazmmlu" not in str(d.get("id", "")).lower()
        and d.get("hf_load_id")
        and d.get("recommended_sample", 0) > 0
    ]
    blocked_nc = [d["id"] for d in catalog["datasets"] if not d.get("commercial_safe") or "NC" in str(d.get("license", "")).upper()]

    print(f"Verified catalog loaded: {len(safe_hf)} commercial-safe HF sources, {len(blocked_nc)} NC blocked ({blocked_nc})")
    print(f"Local Merux KZ SFT: {len(local_sft)} rows | Local DPO: {len(local_dpo)} pairs")

    # Unified 90/10 split: use shared val_250_ids.json if available so QLoRA and Few-Shot RAG share the EXACT same holdout set
    rng = random.Random(args.seed)
    val_ids_path = Path(args.val_ids)
    local_train, local_val = [], []
    if val_ids_path.exists():
        shared_val_ids = set(json.loads(val_ids_path.read_text(encoding="utf-8")))
        for r in local_sft:
            rid = r.get("meta", {}).get("id")
            if rid in shared_val_ids:
                local_val.append(r)
            else:
                local_train.append(r)
    else:
        by_task = {}
        for r in local_sft:
            t = r.get("meta", {}).get("task_type", "general")
            by_task.setdefault(t, []).append(r)
        for t, bucket in sorted(by_task.items()):
            rng.shuffle(bucket)
            val_n = max(1, int(len(bucket) * 0.10))
            local_val.extend(bucket[:val_n])
            local_train.extend(bucket[val_n:])

    # Hard leakage assertion
    val_id_set = {r.get("meta", {}).get("id") for r in local_val if r.get("meta", {}).get("id")}
    train_id_set = {r.get("meta", {}).get("id") for r in local_train if r.get("meta", {}).get("id")}
    assert not (val_id_set & train_id_set), "LEAKAGE DETECTED between train and val splits!"

    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    if args.offline_check:
        print(f"[OFFLINE CHECK PASS] Local split ready: {len(local_train)} train / {len(local_val)} val.")
        print("Planned open HF target total:", sum(d["recommended_sample"] for d in safe_hf))
        return

    open_rows, open_stats = fetch_hf_samples(catalog, args.seed)
    # Enforce ~55/45 ratio: cap open_rows at ~82% of local_train count
    max_open = int(len(local_train) * 0.82)
    rng.shuffle(open_rows)
    open_rows = open_rows[:max_open]

    blended_train = dedup_records(local_train + open_rows)
    rng.shuffle(blended_train)

    # Merge DPO pairs (base 50 + any auto-collected live failures from both standard paths)
    all_dpo = list(local_dpo)
    for extra_p in [Path(args.collected_dpo), Path("datasets/merux_pro_2500/dpo_collected_failures.jsonl")]:
        if extra_p.exists():
            all_dpo.extend(load_jsonl(extra_p))

    with (out_dir / "blended_sft_train.jsonl").open("w", encoding="utf-8") as f:
        for r in blended_train:
            f.write(json.dumps(strip_meta(r), ensure_ascii=False) + "\n")

    with (out_dir / "merux_sft_val.jsonl").open("w", encoding="utf-8") as f:
        for r in local_val:
            f.write(json.dumps(strip_meta(r), ensure_ascii=False) + "\n")

    with (out_dir / "merux_dpo_train.jsonl").open("w", encoding="utf-8") as f:
        for d in all_dpo:
            f.write(json.dumps({"prompt": d["prompt"], "chosen": d["chosen"], "rejected": d["rejected"]}, ensure_ascii=False) + "\n")

    (out_dir / "val_250_ids.json").write_text(json.dumps(sorted(val_id_set), ensure_ascii=False, indent=2), encoding="utf-8")

    summary = {
        "local_train_rows": len(local_train),
        "local_val_rows": len(local_val),
        "open_hf_rows_added": len(open_rows),
        "blended_train_total": len(blended_train),
        "merux_kz_share_pct": round(len(local_train) / max(1, len(blended_train)) * 100, 1),
        "dpo_pairs_total": len(all_dpo),
        "blocked_non_commercial": blocked_nc,
        "zero_val_leakage_verified": True,
        "open_source_breakdown": open_stats,
    }
    (out_dir / "blend_report.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print("\n[DONE] Hybrid dataset built:", json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
