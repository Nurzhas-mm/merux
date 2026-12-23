<div align="center">
  <a href="https://merux-production.up.railway.app/site/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner-light.svg" />
      <img src="docs/assets/banner-dark.svg" alt="Merux — Детерминированная финансовая аналитика для малого бизнеса Казахстана" width="100%" />
    </picture>
  </a>

  <p>
    <a href="README.md">English</a> · <strong>Русский</strong> · <a href="https://merux-production.up.railway.app/site/"><strong>Открыть Merux ↗</strong></a>
  </p>

  <p>
    <a href="https://merux-production.up.railway.app/site/"><img src="https://img.shields.io/badge/Live-Production-10B981?style=flat-square&amp;labelColor=0F1C22" alt="Live Production" /></a>
    <img src="https://img.shields.io/badge/Node.js-22%2B-10B981?style=flat-square&amp;labelColor=0F1C22" alt="Node.js 22+" />
    <img src="https://img.shields.io/badge/Frontend-Zero--Build%20Vanilla-10B981?style=flat-square&amp;labelColor=0F1C22" alt="Zero-Build Vanilla Frontend" />
    <img src="https://img.shields.io/badge/npm%20audit-0%20vulnerabilities-10B981?style=flat-square&amp;labelColor=0F1C22" alt="0 production vulnerabilities" />
    <img src="https://img.shields.io/badge/Languages-RU%20%C2%B7%20KZ%20%C2%B7%20EN-10B981?style=flat-square&amp;labelColor=0F1C22" alt="RU KZ EN" />
    <img src="https://img.shields.io/badge/Automated%20Checks-320%20passing-10B981?style=flat-square&amp;labelColor=0F1C22" alt="320 automated checks passing" />
  </p>

  <p>
    <strong>Платформа финансовой аналитики для малого и среднего бизнеса Казахстана.</strong><br />
    Детерминированный JavaScript-код очищает реальные выгрузки 1С, Kaspi и UMAG и считает каждую цифру в целых тиынах — ИИ объясняет проверенные факты и не придумывает суммы.
  </p>
</div>

---

## Превью интерфейса

Скриншот ниже автоматически подстраивается под тёмную или светлую тему GitHub.

<p align="center">
  <a href="https://merux-production.up.railway.app/site/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/preview-dark-ru.png" />
      <source media="(prefers-color-scheme: light)" srcset="docs/assets/preview-light-ru.png" />
      <img src="docs/assets/preview-dark-ru.png" alt="Превью живого интерфейса Merux" width="100%" />
    </picture>
  </a>
</p>

<p align="center">
  <sub>Интерактивный Hero Flow Stage (1С · Kaspi · UMAG) · Лазерная очистка 1С/Kaspi · Privacy Blur (<code>P</code>) · Палитра команд (<code>⌘K</code>) · Drag-and-Drop · Адаптивная 3D-волна в Dark и Light темах</sub>
</p>

<details>
  <summary><strong>Посмотреть Dark и Light темы рядом</strong></summary>
  <br />
  <table>
    <tr>
      <th width="50%">Тёмная тема (Dark Editorial)</th>
      <th width="50%">Светлая тема (Light Daylight)</th>
    </tr>
    <tr>
      <td><img src="docs/assets/preview-dark-ru.png" alt="Merux Dark Theme RU" width="100%" /></td>
      <td><img src="docs/assets/preview-light-ru.png" alt="Merux Light Theme RU" width="100%" /></td>
    </tr>
  </table>
</details>

---

## Почему Merux, а не обычный AI-чат

Платёжные приложения показывают оборот, а не реальную чистую прибыль. Обычные чат-боты угадывают арифметику на уровне токенов и путают прибыль по отгрузкам с деньгами в кассе. В Merux сначала считает строгий код, и только потом формируется понятное объяснение.

| Параметр | Merux | Обычный AI-чат |
| :--- | :--- | :--- |
| **Арифметика** | Детерминированный JS-движок в **целых тиынах**: точная прибыль, маржа и юнит-экономика | Вероятностная генерация чисел, риск ошибок округления и галлюцинаций |
| **P&amp;L и Cash Flow** | Строго разделены: авансы, B2B-дебиторка и валютный закуп `USD` / `CNY` не искажают прибыль | Часто смешивает прибыль по начислению и остаток наличных |
| **Грязные выгрузки РК** | Автоопределение `windows-1251` и UTF-8 BOM, разделителей `;` / `,` / `\t`, поиск шапки до 25 строк на мульти-лист XLSX, отсечение `Итого` / `Барлығы` и дублей, обнуление выручки по возвратам с сохранением расхода обратной логистики | Ломается на кодировке, удваивает итоговые строки и теряет логистику возвратов |
| **Налоги РК 2026 (910.00)** | Базовая ставка `4%`, пресет Астана `3%`, предупреждение о региональном диапазоне маслихатов `2%–6%` | Устаревшие или усреднённые ставки без региональных оговорок |
| **Нехватка данных** | Честный отказ, если не указана себестоимость, валютный курс или остаток кассы | Додумывает правдоподобные цифры вместо отказа |
| **Приватность и языки** | `RU / KZ / EN`, размытие сумм по клавише **`P`**, RLS-изоляция аккаунтов, напоминание о ПДн | Нет встроенного режима скрытия сумм и изоляции данных по строкам |

---

## Ключевые модули продукта

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>1. Очистка выгрузок бизнеса РК</h3>
      <p>Разбирает реальные файлы из <strong>1С, Kaspi, UMAG, Paloma365</strong>, PDF и фото чеков. Поддерживает <code>windows-1251</code>, UTF-8 BOM, бухгалтерские минусы <code>(45 000)</code>, rich-text ячейки Excel, очистку ошибок формул (<code>#DIV/0!</code>, <code>#VALUE!</code>) и мульти-лист книги до 8 вкладок.</p>
    </td>
    <td width="50%" valign="top">
      <h3>2. Детерминированное финядро</h3>
      <p>Считает чистую прибыль (P&amp;L), Cash Flow, себестоимость (COGS), комиссии маркетплейсов, юнит-экономику SKU, аннуитет кредитов, точку безубыточности и импорт в <code>USD</code> / <code>CNY</code> в целых тиынах — до передачи проверенных фактов в слой объяснений.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>3. База знаний и RAG</h3>
      <p>Объединяет 13 математически проверенных финансовых формул, мультиязычный глоссарий и материалы учебника <em>OpenStax Principles of Accounting 2e</em> (CC BY 4.0). На вопросы вне подтверждённой базы система честно отказывается придумывать источники.</p>
    </td>
    <td width="50%" valign="top">
      <h3>4. Финтех-интерфейс без сборки</h3>
      <p>Чистый vanilla HTML/CSS/JS с поддержкой <code>RU / KZ / EN</code>, Dark и Light тем, клавиатурной палитрой команд (<code>⌘K</code>), SSE-стримингом ответов, каталогом рабочего пространства и безопасным экспортом отчётов в <code>.xlsx</code>.</p>
    </td>
  </tr>
</table>

---

## Архитектура и пайплайн данных

```mermaid
flowchart LR
    A["Выгрузки и чеки<br/>1С · Kaspi · UMAG · PDF"] --> B["Препроцессор РК<br/>win-1251 · BOM · Шапка · Анти-итого"]
    B --> C["Детерминированное ядро<br/>Тиыны · P&amp;L / CF · 910.00 · USD/CNY"]
    C --> D["Роутер задач и RAG<br/>6 режимов · 13 формул · OpenStax 2e"]
    D --> E["Уровневый AI-анализ<br/>Таймауты 22с/18с · Nonce-изоляция"]
    E --> F["SSE-стрим и безопасный XLSX<br/>RLS-синхронизация"]
```

- **Минимум зависимостей:** встроенные `fetch`, `TextDecoder` и HTTP-сервер Node.js `>= 22` плюс всего 4 проверенных продакшн-пакета (`@supabase/supabase-js`, `busboy`, `exceljs`, `yauzl`).
- **Отказоустойчивый роутинг:** основная (`22s`) и резервная (`18s`) попытки используют независимые `AbortController` таймауты с немедленной отменой upstream-запроса при обрыве соединения клиентом.
- **Закрытая поверхность:** `GET /api/status` возвращает строго `{ "ok": true, "ready": true }` без раскрытия провайдеров, ключей и внутренних идентификаторов движка.

---

## Безопасность и автотесты

### Контур защиты
- **Чистые зависимости:** `npm audit --omit=dev` — **0 vulnerabilities**.
- **Строгий CSP:** ноль inline `<script>`, ноль inline `on*=` обработчиков и никакого `unsafe-eval`.
- **Изоляция БД и защита тарифа:** Supabase PostgreSQL RLS дополнен триггером `trg_prevent_client_plan_escalation` против самоэскалации плана, закреплённым `search_path = ''` на триггер-функциях и отзывом лишних прав у публичных ролей на служебные таблицы.
- **Безопасность файлов и экспорта:** экранирование Excel Formula Injection (`=`, `+`, `-`, `@`, `|`) со снятием управляющих префиксов, валидация `/api/export` от загрязнения прототипа (`__proto__`) и очистка имён загружаемых файлов.
- **Защита от инъекций и перегрузок:** пользовательские данные изолированы внутри `<UNTRUSTED_WORKSPACE_DATA>` с nonce-разделителем; действуют лимиты одновременных SSE-потоков (`429 Retry-After`), автоочистка бакетов rate-limit и явный `403` на cross-origin `OPTIONS`.
- **Телеметрия без ПДн:** серверные уведомления передают только код ошибки, маршрут, расширение файла, время и обезличенную диагностику клиента — без содержимого таблиц, названий SKU, сумм и email.

### Матрица верификации (320 автотестов)

| Набор проверок | Результат | Что покрывает |
| :--- | :---: | :--- |
| `tests/eval_100.mjs` | **100 / 100 PASS** | Детерминированные финрасчёты в 10 вертикалях малого бизнеса |
| `tests/eval_knowledge.mjs` | **105 / 105 PASS** | Точность реестра формул, мультиязычные концепты, чистота лицензий |
| `tests/eval_book_rag.mjs` | **47 / 47 PASS** | Мультиязычный RAG по *OpenStax 2e* и честные отказы |
| `tests/staging_smoke.mjs` | **21 / 21 PASS** | Сквозная проверка боевого окружения (Production) |
| `tests/eval_smoke.mjs` | **12 / 12 PASS** | P0-безопасность, CSP, защита от бомб и экспорт `.xlsx` |
| `tests/engine_stress_test.mjs` | **10 / 10 PASS** | Стресс-тест грязных файлов 1С/UMAG, возвратов, `CNY`, 910.00 |
| `tests/security_audit.mjs` | **9 / 9 PASS** | Полный стек безопасности (локально и на проде) |
| `tests/eval_llm_router.mjs` | **7 / 7 PASS** | Отказоустойчивый роутинг и раздельные таймауты `22s / 18s` |
| `tests/eval_dirty_kz_files.mjs` | **6 / 6 PASS** | `windows-1251`, BOM, автопоиск шапки и отсечение итоговых строк |
| `tests/eval_finance.mjs` | **3 / 3 PASS** | Сверка эталонных финансовых кейсов (Level A) |
| `scripts/audit_datasets.mjs` | **PASS** | 15 JSONL + 103 Golden CSV · `0` карантина · `0` ПДн/секретов · `0` утечки train/val |

CI запускается автоматически на каждый push и pull request в `main` через [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

---

<details>
  <summary><strong>Структура репозитория</strong></summary>

```text
merux/
├── server.mjs                    # Node.js 22 HTTP/SSE сервер, защита и пайплайн экспорта
├── lib/
│   ├── financePreprocess.mjs     # Очистка выгрузок РК (win-1251, BOM, возвраты, USD/CNY)
│   ├── taxRulesEngine.mjs        # Правила формы 910.00 РК 2026 и лимиты маслихатов
│   ├── taskRouter.mjs            # Роутер 6 режимов и разбор what-if сценариев
│   ├── businessProfile.mjs       # Нормализация финансового профиля бизнеса
│   ├── fewShotRetriever.mjs      # Подбор релевантных примеров под задачу
│   ├── knowledgeRetriever.mjs    # Поиск по формулам и OpenStax 2e
│   ├── llmRouter.mjs             # Роутинг с независимыми бюджетами 22с / 18с
│   ├── modelConfig.mjs           # Конфигурация движков через переменные окружения
│   └── alerts.mjs                # Отправка алертов без ПДн
├── site/                         # Zero-build фронтенд (строгий CSP)
│   ├── index.html                # Семантическая разметка и DOM-контракт RU/KZ/EN
│   ├── styles.css                # Токены и сетка Dark/Light тем
│   ├── app.js                    # Состояние, SSE-стриминг, drawer и загрузка файлов
│   ├── landing-fx.js             # Спотлайт, одометр, Privacy Blur, очистка 1С, ⌘K, DnD
│   ├── wave-bg.js                # Полноэкранный canvas с 3D-волной и изолиниями
│   ├── DESIGN.md                 # Спецификация дизайн-системы
│   └── favicon.svg               # Векторный знак Merux Agent
├── knowledge/                    # Лицензированные формулы, глоссарий и реестр источников
├── supabase/migrations/          # Схема БД, RLS-политики и триггеры защиты
├── tests/                        # Юнит-, RAG-, стресс-, security- и smoke-тесты
├── scripts/                      # Скрипты аудита датасетов и проверок
├── docs/                         # Ассеты, runbook и отчёт по базе знаний
├── .github/workflows/ci.yml      # Автоматический CI-пайплайн
├── .env.example                  # Шаблон конфигурации (без секретов)
└── railway.json                  # Конфигурация деплоя
```

</details>

<details>
  <summary><strong>Локальный запуск, окружение и команды проверки</strong></summary>

### Быстрый старт

```bash
# Требуется Node.js >= 22
npm ci
cp .env.example .env
# Заполните необходимые переменные в .env
npm start
```

### Группы переменных окружения (полный шаблон в `.env.example`)
- **Сервер:** `PORT`
- **БД и авторизация (Supabase):** `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **Движки объяснений:** настраиваются приватно через `.env` без изменения кода
- **Антибот-защита (опционально):** `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`
- **Алерты без ПДн (опционально):** `ALERT_TG_BOT_TOKEN`, `ALERT_TG_CHAT_ID`

> Никогда не коммитьте `.env` и файлы учётных данных — они исключены через `.gitignore`.

### Запуск всех проверок

```bash
npm audit --omit=dev
node --check server.mjs lib/*.mjs scripts/verify_models.mjs
node tests/eval_dirty_kz_files.mjs
node tests/eval_llm_router.mjs
node tests/eval_100.mjs --unit
node tests/engine_stress_test.mjs
node tests/eval_knowledge.mjs
node tests/eval_book_rag.mjs
node tests/security_audit.mjs
```

</details>

<details>
  <summary><strong>Тарифы рабочего пространства</strong></summary>

Каждый новый аккаунт проходит подтверждение перед активацией AI-чата. Все вкладки интерфейса и просмотр разделов доступны сразу после входа.

| Тариф | Суточные лимиты | Возможности |
| :--- | :--- | :--- |
| **Standard** | **50** сообщений / **10** файлов в сутки | Детерминированный расчёт P&amp;L и Cash Flow, очистка 1С/Kaspi/UMAG, резерв 910.00, экспорт `.xlsx` |
| **Pro** | **5×** повышенные лимиты (**250** сообщений / **50** файлов в сутки) | Всё из Standard плюс расширенная глубина аналитики для интенсивной ежедневной работы |

</details>

---

<div align="center">
  <sub>Сделано для малого бизнеса Казахстана · <a href="https://merux-production.up.railway.app/site/">merux-production.up.railway.app</a> · <a href="README.md">Read in English →</a></sub>
</div>
