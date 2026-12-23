/**
 * Merux Legacy Few-Shot Retriever Compatibility Shim (Zero-Dependency ESM)
 * Production few-shot retrieval runs through `lib/taskRouter.mjs` backed by
 * `datasets/merux_pro_2500/fewshot_index.json`. Legacy 80/100-case JSONL files
 * were retired after overlapping `tests/golden_eval_100`.
 */

export function retrieveFewShots() {
  return [];
}
