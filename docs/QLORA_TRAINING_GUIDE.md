# Merux Pro — QLoRA Fine-Tuning & vLLM Deployment Guide (Qwen)

Этот документ описывает полный цикл дообучения весов **Qwen** на проверенном финансовом датасете РК (`80 train / 20 val`, без утечки валидационных примеров) и подключения обученной модели к тарифу **Pro** в `server.mjs`.

---

## 1. Подготовленные датасеты
Скрипт `node scripts/prepare_qlora_split.mjs` валидирует `datasets/merux_100_cases_sft.jsonl` (`math_verified: true`, 0 PII) и формирует:
- `datasets/qwen_train_80.jsonl` — **80** стратифицированных ChatML-диалогов (10 ниш РК × 3 языковых режима `ru` / `mixed` / `kz`), без поля `meta`.
- `datasets/qwen_val_20.jsonl` — **20** отложенных валидационных диалогов (по 2 кейса на каждую из 10 ниш).
- `datasets/val_20_ids.json` — список 20 `case_id`, жёстко исключённых из Few-Shot ретривера (`lib/fewShotRetriever.mjs`).
- `datasets/dpo_failures.jsonl` — автоматически собираемые пары `{ prompt, chosen, rejected, tier, case_id }` из `node tests/eval_100.mjs --live` для последующего DPO-выравнивания (`TRL DPOTrainer`).

---

## 2. Запуск QLoRA-обучения на 1 GPU (RunPod / Colab L4 или A100 24–40 GB)

### Установка окружения
```bash
pip install --upgrade "unsloth[colab-new] @ git+https://github.com/unslothai/unsloth.git"
pip install --no-deps trl peft accelerate bitsandbytes datasets
```

### Старт обучения (`r=16`, `lora_alpha=32`, 4-bit, `max_seq_length=4096`, `epochs=3`, `lr=2e-4`)
```bash
# Базовая модель по умолчанию: unsloth/Qwen2.5-14B-Instruct-bnb-4bit
# Для Qwen3-14B / 32B переопредели MERUX_BASE_MODEL:
MERUX_BASE_MODEL="unsloth/Qwen2.5-14B-Instruct-bnb-4bit" python3 scripts/train_qwen_qlora.py
```

После завершения (~8–12 минут на 1× L4/A100) создаются две папки:
1. `outputs/merux-qwen-lora` — компактный LoRA-адаптер (~65 МБ, подходит для импорта в Alibaba Cloud Model Studio / PAI-EAS).
2. `outputs/merux-qwen-merged-vllm` — готовая 16-bit модель для прямого запуска через **vLLM**.

---

## 3. Поднятие инференса через vLLM (OpenAI-совместимый API)

```bash
pip install vllm
vllm serve outputs/merux-qwen-merged-vllm \
  --served-model-name merux-qwen-pro \
  --max-model-len 8192 \
  --api-key "$YOUR_VLLM_SECRET_KEY" \
  --host 0.0.0.0 \
  --port 8000
```

Либо загрузите `datasets/qwen_train_80.jsonl` / `outputs/merux-qwen-lora` напрямую в **Alibaba Cloud Model Studio (Singapore)** → *Fine-tuning* и получите `model_id` кастомного деплоя.

---

## 4. Подключение обученной модели к тарифу Pro в Merux (`.env` / Railway)

`server.mjs` уже поддерживает любой OpenAI-совместимый эндпоинт для тарифа **Pro** (`streamQwenPro` + `callQwenPro` с бесшовным резервом на основной движок). Укажите в `.env` (и передайте в Railway через `--stdin`):

```ini
QWEN_API_KEY=<ваш_ключ_vLLM_или_DashScope>
QWEN_BASE_URL=https://<ваш-vllm-или-dashscope-домен>/v1
QWEN_PRO_MODEL=merux-qwen-pro
QWEN_PRO_VISION_MODEL=qwen-vl-max
```

После обновления переменных запустите контрольный бенчмарк на 20 отложенных кейсах:
```bash
node tests/eval_100.mjs --live
```
