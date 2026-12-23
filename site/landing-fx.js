/* ==========================================================================
   MERUX — 6 SIGNATURE INTERACTIONS & HERO FLOW STAGE (site/landing-fx.js)
   Vanilla JS | Zero dependencies | Strict CSP | Full RU / KZ / EN
   1. Border Proximity Spotlight (Bento 1px seams)
   2. Mechanical Odometer Number Roll (tabular-nums)
   3. Privacy Blur / Boss Mode (P shortcut + eye toggle)
   4. 1C & Kaspi Laser Scanner Sweep (600ms beam + decode + strike-through)
   5. Command Palette (⌘K / Ctrl+K, focus trap, keyboard nav)
   6. Full-Viewport Magnetic Drag-and-Drop (drag-depth counter + upload bridge)
   ========================================================================== */
(() => {
  "use strict";

  const reducedMotion = () =>
    Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const FX_COPY = {
    RU: {
      sources: {
        all: {
          title: "Сводка 1С + Kaspi + UMAG",
          sub: "Чистая прибыль (P&L) против фактического Cash Flow",
          profit: "+3,240,800 ₸",
          cogs: "62.4%",
          tax3: "540,000 ₸",
          tax4: "720,000 ₸",
          months: [
            { name: "Янв", p: "+1,840,200 ₸", cf: "+920,000 ₸" },
            { name: "Фев", p: "+2,180,400 ₸", cf: "+1,340,000 ₸" },
            { name: "Мар", p: "+3,240,800 ₸", cf: "+1,910,000 ₸" }
          ],
          pPath: "M 56 122 C 146 112, 196 86, 276 74 C 356 62, 426 48, 496 36",
          cfPath: "M 56 142 C 146 138, 196 128, 276 118 C 356 108, 426 122, 496 98",
          pts: [[56, 122, 142], [276, 74, 118], [496, 36, 98]],
          insight: "Найдены 4 дубля и 2 строки «Итого». Прибыль подтверждена кодом; Cash Flow ниже из-за аванса за товар."
        },
        "1c": {
          title: "1С:Предприятие · опт",
          sub: "Очищено от строк «Итого» и кодировки windows-1251",
          profit: "+1,920,400 ₸",
          cogs: "68.1%",
          tax3: "312,000 ₸",
          tax4: "416,000 ₸",
          months: [
            { name: "Янв", p: "+1,120,000 ₸", cf: "+480,000 ₸" },
            { name: "Фев", p: "+1,490,000 ₸", cf: "+810,000 ₸" },
            { name: "Мар", p: "+1,920,400 ₸", cf: "+1,020,000 ₸" }
          ],
          pPath: "M 56 132 C 146 122, 196 102, 276 92 C 356 80, 426 68, 496 58",
          cfPath: "M 56 150 C 146 146, 196 138, 276 130 C 356 124, 426 132, 496 116",
          pts: [[56, 132, 150], [276, 92, 130], [496, 58, 116]],
          insight: "1С перекодирован из win-1251. B2B-отсрочка на 930 556 ₸ отделена от P&L."
        },
        kaspi: {
          title: "Kaspi Pay · QR и рассрочка",
          sub: "Удержания и возвраты сверены по каждой транзакции",
          profit: "+984,600 ₸",
          cogs: "56.2%",
          tax3: "162,000 ₸",
          tax4: "216,000 ₸",
          months: [
            { name: "Янв", p: "+520,000 ₸", cf: "+410,000 ₸" },
            { name: "Фев", p: "+740,000 ₸", cf: "+640,000 ₸" },
            { name: "Мар", p: "+984,600 ₸", cf: "+860,000 ₸" }
          ],
          pPath: "M 56 138 C 146 126, 196 104, 276 86 C 356 68, 426 58, 496 48",
          cfPath: "M 56 146 C 146 134, 196 116, 276 98 C 356 82, 426 70, 496 60",
          pts: [[56, 138, 146], [276, 86, 98], [496, 48, 60]],
          insight: "Дубль KSP-4018 исключён. Комиссия QR 0.95% и рассрочка учтены автоматически."
        },
        umag: {
          title: "UMAG POS · розница",
          sub: "RU/KZ синонимы SKU объединены перед расчётом маржи",
          profit: "+335,800 ₸",
          cogs: "59.8%",
          tax3: "66,000 ₸",
          tax4: "88,000 ₸",
          months: [
            { name: "Янв", p: "+200,200 ₸", cf: "+185,000 ₸" },
            { name: "Фев", p: "+260,400 ₸", cf: "+230,000 ₸" },
            { name: "Мар", p: "+335,800 ₸", cf: "+295,000 ₸" }
          ],
          pPath: "M 56 146 C 146 138, 196 120, 276 110 C 356 96, 426 84, 496 74",
          cfPath: "M 56 152 C 146 146, 196 130, 276 120 C 356 110, 426 98, 496 88",
          pts: [[56, 146, 152], [276, 110, 120], [496, 74, 88]],
          insight: "Склеено 19 пар RU/KZ SKU. Закуп кофе вырос на +14.2% — проверьте цену."
        }
      },
      srcAll: "Все источники",
      srcAllSub: "418 строк",
      src1cSub: "win-1251 · опт",
      srcKaspiSub: "QR · рассрочка",
      srcUmagSub: "розница · SKU",
      legProfit: "Чистая прибыль",
      legCf: "Cash Flow",
      kpiProfit: "Чистая прибыль",
      kpiTaxPrefix: "Резерв 910.00",
      agentCta: "Открыть в чате",
      b1Title: "P&L отдельно от Cash Flow",
      b1Bullets: [
        "Аванс за товар и B2B-дебиторка не искажают прибыль",
        "Кассовый разрыв виден до конца месяца"
      ],
      b1Pnl: "P&L Прибыль",
      b1Cf: "Cash Flow",
      b1Eq: "Выручка ≠ Деньги в кассе",
      b2Title: "Налоги РК и пресеты 910.00",
      b2Btn3: "3% Астана",
      b2Btn4: "4% Базовая",
      b2Desc: "Расчёт резерва от очищенной выручки с учётом региональных ставок маслихата.",
      b2Reserve: "Резерв к уплате (полугодие)",
      b2Note: (r) => `Форма 910.00 · ставка ${r}% применяется к доходу 18 000 000 ₸ без вычетов`,
      b3Title: "Динамика выручки и запас кассы",
      b3Growth: "+18.4% за Q4",
      b3Runway: "Безопасный запас денег (Runway)",
      b3MonthsLbl: "Покрытие OPEX",
      b3MonthsVal: "4.6 мес.",
      b4Title: "Автоочистка 1С и Kaspi",
      btnClean: "Очистить выгрузку",
      btnReset: "Показать сырой файл",
      cleanResult: "фантомной выручки удалено",
      b5Title: "Контроль маржи и скачков закупа",
      b5Bullets: [
        "Сразу подсвечивает товары, которые уходят в минус после комиссии Wolt и доставки",
        "Сравнивает новый закуп с базой <code>business_profile</code> и предупреждает о росте цены"
      ],
      b5Sku1: "Кофе в зёрнах (1 кг)",
      b5Sku2: "Сет №4 · Wolt 28% + доставка",
      b6Title: "Приватность и RLS-защита",
      b6Bullets: [
        "Каждый кабинет изолирован на уровне строк Postgres по вашему JWT",
        "Файлы проверяются по magic-bytes и анти-бомб фильтрам; удаление в 1 клик"
      ],
      cmdPlaceholder: "Поиск команды...",
      cmdEmpty: "Команды не найдены",
      dropTitle: "Отпустите CSV, XLSX, PDF или чек в любом месте",
      dropSub: "Мгновенная проверка P&L, Cash Flow и резерва 910.00",
      cmds: [
        { id: "upload", label: "Загрузить CSV / XLSX отчёт", group: "Файл" },
        { id: "chat", label: "Открыть чат Merux Agent", group: "Чат" },
        { id: "src-1c", label: "Источник Hero: 1С:Предприятие", group: "Демо" },
        { id: "src-kaspi", label: "Источник Hero: Kaspi Pay", group: "Демо" },
        { id: "src-umag", label: "Источник Hero: UMAG POS", group: "Демо" },
        { id: "laser", label: "Запустить лазерную очистку 1С", group: "FX" },
        { id: "theme", label: "Переключить тему (Тёмная / Светлая)", group: "Тема" },
        { id: "privacy", label: "Переключить Privacy Blur (P)", group: "Приватность" },
        { id: "lang-ru", label: "Язык: Русский (RU)", group: "Язык" },
        { id: "lang-kz", label: "Язык: Қазақша (KZ)", group: "Язык" },
        { id: "lang-en", label: "Язык: English (EN)", group: "Язык" },
        { id: "jump-arch", label: "Перейти к Модульной архитектуре", group: "Навигация" },
        { id: "jump-compare", label: "Почему Merux — сравнение с ИИ", group: "Навигация" },
        { id: "jump-tax", label: "Перейти к Налогу 910.00", group: "Навигация" },
        { id: "jump-pricing", label: "Перейти к Тарифам", group: "Навигация" }
      ]
    },
    KZ: {
      sources: {
        all: {
          title: "1С + Kaspi + UMAG жиынтығы",
          sub: "Таза пайда (P&L) және нақты Cash Flow",
          profit: "+3,240,800 ₸",
          cogs: "62.4%",
          tax3: "540,000 ₸",
          tax4: "720,000 ₸",
          months: [
            { name: "Қаң", p: "+1,840,200 ₸", cf: "+920,000 ₸" },
            { name: "Ақп", p: "+2,180,400 ₸", cf: "+1,340,000 ₸" },
            { name: "Нау", p: "+3,240,800 ₸", cf: "+1,910,000 ₸" }
          ],
          pPath: "M 56 122 C 146 112, 196 86, 276 74 C 356 62, 426 48, 496 36",
          cfPath: "M 56 142 C 146 138, 196 128, 276 118 C 356 108, 426 122, 496 98",
          pts: [[56, 122, 142], [276, 74, 118], [496, 36, 98]],
          insight: "4 дубликат пен 2 «Итого» жолы табылды. Пайда кодпен расталды; тауар авансы Cash Flow-ды төмендетті."
        },
        "1c": {
          title: "1С:Кәсіпорын · көтерме",
          sub: "«Итого» жолдары мен windows-1251 тазаланды",
          profit: "+1,920,400 ₸",
          cogs: "68.1%",
          tax3: "312,000 ₸",
          tax4: "416,000 ₸",
          months: [
            { name: "Қаң", p: "+1,120,000 ₸", cf: "+480,000 ₸" },
            { name: "Ақп", p: "+1,490,000 ₸", cf: "+810,000 ₸" },
            { name: "Нау", p: "+1,920,400 ₸", cf: "+1,020,000 ₸" }
          ],
          pPath: "M 56 132 C 146 122, 196 102, 276 92 C 356 80, 426 68, 496 58",
          cfPath: "M 56 150 C 146 146, 196 138, 276 130 C 356 124, 426 132, 496 116",
          pts: [[56, 132, 150], [276, 92, 130], [496, 58, 116]],
          insight: "1С win-1251-ден UTF-8-ге аударылды. 930 556 ₸ B2B дебиторка бөлек есептелді."
        },
        kaspi: {
          title: "Kaspi Pay · QR және бөліп төлеу",
          sub: "Әр транзакцияның комиссиясы мен қайтаруы тексерілді",
          profit: "+984,600 ₸",
          cogs: "56.2%",
          tax3: "162,000 ₸",
          tax4: "216,000 ₸",
          months: [
            { name: "Қаң", p: "+520,000 ₸", cf: "+410,000 ₸" },
            { name: "Ақп", p: "+740,000 ₸", cf: "+640,000 ₸" },
            { name: "Нау", p: "+984,600 ₸", cf: "+860,000 ₸" }
          ],
          pPath: "M 56 138 C 146 126, 196 104, 276 86 C 356 68, 426 58, 496 48",
          cfPath: "M 56 146 C 146 134, 196 116, 276 98 C 356 82, 426 70, 496 60",
          pts: [[56, 138, 146], [276, 86, 98], [496, 48, 60]],
          insight: "KSP-4018 дубликаты өшірілді. QR 0.95% комиссиясы автоматты ескерілді."
        },
        umag: {
          title: "UMAG POS · бөлшек сауда",
          sub: "RU/KZ тауар атаулары біріктірілді",
          profit: "+335,800 ₸",
          cogs: "59.8%",
          tax3: "66,000 ₸",
          tax4: "88,000 ₸",
          months: [
            { name: "Қаң", p: "+200,200 ₸", cf: "+185,000 ₸" },
            { name: "Ақп", p: "+260,400 ₸", cf: "+230,000 ₸" },
            { name: "Нау", p: "+335,800 ₸", cf: "+295,000 ₸" }
          ],
          pPath: "M 56 146 C 146 138, 196 120, 276 110 C 356 96, 426 84, 496 74",
          cfPath: "M 56 152 C 146 146, 196 130, 276 120 C 356 110, 426 98, 496 88",
          pts: [[56, 146, 152], [276, 110, 120], [496, 74, 88]],
          insight: "19 RU/KZ SKU жұбы біріктірілді. Кофе бағасы +14.2% өсті."
        }
      },
      srcAll: "Барлық дереккөз",
      srcAllSub: "418 жол",
      src1cSub: "win-1251 · көтерме",
      srcKaspiSub: "QR · бөліп төлеу",
      srcUmagSub: "бөлшек · SKU",
      legProfit: "Таза пайда",
      legCf: "Cash Flow",
      kpiProfit: "Таза пайда",
      kpiTaxPrefix: "910.00 резерв",
      agentCta: "Чатта ашу",
      b1Title: "P&L мен Cash Flow бөлек",
      b1Bullets: [
        "Тауар авансы мен B2B дебиторка пайданы бұзбайды",
        "Кассалық алшақтық ай соңына дейін көрінеді"
      ],
      b1Pnl: "P&L Пайда",
      b1Cf: "Cash Flow",
      b1Eq: "Түсім ≠ Кассадағы ақша",
      b2Title: "ҚР салығы және 910.00 пресеттері",
      b2Btn3: "3% Астана",
      b2Btn4: "4% Базалық",
      b2Desc: "Өңірлік мәслихат мөлшерлемесімен таза түсімнен резерв есептеу.",
      b2Reserve: "Төленетін резерв (жартыжылдық)",
      b2Note: (r) => `910.00 нысаны · ${r}% мөлшерлемесі 18 000 000 ₸ кіріске қолданылады`,
      b3Title: "Түсім динамикасы және касса қоры",
      b3Growth: "+18.4% Q4 өсімі",
      b3Runway: "Қауіпсіз ақша қоры (Runway)",
      b3MonthsLbl: "OPEX қамтуы",
      b3MonthsVal: "4.6 ай",
      b4Title: "1С және Kaspi автотазалау",
      btnClean: "Есепті тазалау",
      btnReset: "Бастапқы файл",
      cleanResult: "жалған түсім өшірілді",
      b5Title: "Маржа мен баға өсімін бақылау",
      b5Bullets: [
        "Wolt комиссиясы мен жеткізуден кейін зиянға кететін тауарды көрсетеді",
        "Жаңа сатып алуды <code>business_profile</code> базасымен салыстырады"
      ],
      b5Sku1: "Кофе дәні (1 кг)",
      b5Sku2: "Сет №4 · Wolt 28% + жеткізу",
      b6Title: "Құпиялылық және RLS қорғанысы",
      b6Bullets: [
        "Әр кабинет Postgres RLS арқылы JWT бойынша оқшауланған",
        "Файлдар magic-bytes сүзгісінен өтеді; 1 батырмамен жою"
      ],
      cmdPlaceholder: "Команданы іздеу...",
      cmdEmpty: "Команда табылмады",
      dropTitle: "CSV, XLSX, PDF немесе чекті кез келген жерге тастаңыз",
      dropSub: "P&L, Cash Flow және 910.00 резервін жедел тексеру",
      cmds: [
        { id: "upload", label: "CSV / XLSX есеп жүктеу", group: "Файл" },
        { id: "chat", label: "Merux Agent чатын ашу", group: "Чат" },
        { id: "src-1c", label: "Hero дереккөзі: 1С:Кәсіпорын", group: "Демо" },
        { id: "src-kaspi", label: "Hero дереккөзі: Kaspi Pay", group: "Демо" },
        { id: "src-umag", label: "Hero дереккөзі: UMAG POS", group: "Демо" },
        { id: "laser", label: "1С лазерлік тазалауды қосу", group: "FX" },
        { id: "theme", label: "Тақырыпты ауыстыру (Қараңғы / Жарық)", group: "Тақырып" },
        { id: "privacy", label: "Privacy Blur ауыстыру (P)", group: "Құпиялылық" },
        { id: "lang-ru", label: "Тіл: Русский (RU)", group: "Тіл" },
        { id: "lang-kz", label: "Тіл: Қазақша (KZ)", group: "Тіл" },
        { id: "lang-en", label: "Тіл: English (EN)", group: "Тіл" },
        { id: "jump-arch", label: "Модульдік архитектураға өту", group: "Навигация" },
        { id: "jump-compare", label: "Неге Merux — ЖИ-мен салыстыру", group: "Навигация" },
        { id: "jump-tax", label: "910.00 салығына өту", group: "Навигация" },
        { id: "jump-pricing", label: "Тарифтерге өту", group: "Навигация" }
      ]
    },
    EN: {
      sources: {
        all: {
          title: "1C + Kaspi + UMAG Combined",
          sub: "Operating Net Profit (P&L) vs actual Cash Flow",
          profit: "+3,240,800 ₸",
          cogs: "62.4%",
          tax3: "540,000 ₸",
          tax4: "720,000 ₸",
          months: [
            { name: "Jan", p: "+1,840,200 ₸", cf: "+920,000 ₸" },
            { name: "Feb", p: "+2,180,400 ₸", cf: "+1,340,000 ₸" },
            { name: "Mar", p: "+3,240,800 ₸", cf: "+1,910,000 ₸" }
          ],
          pPath: "M 56 122 C 146 112, 196 86, 276 74 C 356 62, 426 48, 496 36",
          cfPath: "M 56 142 C 146 138, 196 128, 276 118 C 356 108, 426 122, 496 98",
          pts: [[56, 122, 142], [276, 74, 118], [496, 36, 98]],
          insight: "Caught 4 duplicates and 2 Total rows. Profit verified in code; Cash Flow trails due to stock prepayment."
        },
        "1c": {
          title: "1C:Enterprise · Wholesale",
          sub: "Stripped Total rows and decoded windows-1251 export",
          profit: "+1,920,400 ₸",
          cogs: "68.1%",
          tax3: "312,000 ₸",
          tax4: "416,000 ₸",
          months: [
            { name: "Jan", p: "+1,120,000 ₸", cf: "+480,000 ₸" },
            { name: "Feb", p: "+1,490,000 ₸", cf: "+810,000 ₸" },
            { name: "Mar", p: "+1,920,400 ₸", cf: "+1,020,000 ₸" }
          ],
          pPath: "M 56 132 C 146 122, 196 102, 276 92 C 356 80, 426 68, 496 58",
          cfPath: "M 56 150 C 146 146, 196 138, 276 130 C 356 124, 426 132, 496 116",
          pts: [[56, 132, 150], [276, 92, 130], [496, 58, 116]],
          insight: "Decoded 1C from win-1251. Separated 930,556 ₸ in B2B receivables from P&L."
        },
        kaspi: {
          title: "Kaspi Pay · QR & Installments",
          sub: "Channel deductions and returns reconciled per order",
          profit: "+984,600 ₸",
          cogs: "56.2%",
          tax3: "162,000 ₸",
          tax4: "216,000 ₸",
          months: [
            { name: "Jan", p: "+520,000 ₸", cf: "+410,000 ₸" },
            { name: "Feb", p: "+740,000 ₸", cf: "+640,000 ₸" },
            { name: "Mar", p: "+984,600 ₸", cf: "+860,000 ₸" }
          ],
          pPath: "M 56 138 C 146 126, 196 104, 276 86 C 356 68, 426 58, 496 48",
          cfPath: "M 56 146 C 146 134, 196 116, 276 98 C 356 82, 426 70, 496 60",
          pts: [[56, 138, 146], [276, 86, 98], [496, 48, 60]],
          insight: "Removed duplicate KSP-4018. QR 0.95% fees and installments applied automatically."
        },
        umag: {
          title: "UMAG POS · Retail",
          sub: "Merged bilingual RU/KZ product aliases into single SKUs",
          profit: "+335,800 ₸",
          cogs: "59.8%",
          tax3: "66,000 ₸",
          tax4: "88,000 ₸",
          months: [
            { name: "Jan", p: "+200,200 ₸", cf: "+185,000 ₸" },
            { name: "Feb", p: "+260,400 ₸", cf: "+230,000 ₸" },
            { name: "Mar", p: "+335,800 ₸", cf: "+295,000 ₸" }
          ],
          pPath: "M 56 146 C 146 138, 196 120, 276 110 C 356 96, 426 84, 496 74",
          cfPath: "M 56 152 C 146 146, 196 130, 276 120 C 356 110, 426 98, 496 88",
          pts: [[56, 146, 152], [276, 110, 120], [496, 74, 88]],
          insight: "Merged 19 RU/KZ SKU pairs. Coffee bean cost jumped +14.2% — review pricing."
        }
      },
      srcAll: "All Sources",
      srcAllSub: "418 rows",
      src1cSub: "win-1251 · B2B",
      srcKaspiSub: "QR · terms",
      srcUmagSub: "retail · SKU",
      legProfit: "Net Profit",
      legCf: "Cash Flow",
      kpiProfit: "Net Profit",
      kpiTaxPrefix: "Tax Reserve",
      agentCta: "Open in Chat",
      b1Title: "P&L vs Cash Flow Separation",
      b1Bullets: [
        "Inventory prepayments and B2B receivables stay out of net profit",
        "Spots cash-flow gaps before month-end"
      ],
      b1Pnl: "P&L Profit",
      b1Cf: "Cash Flow",
      b1Eq: "Revenue ≠ Cash",
      b2Title: "Kazakhstan Tax & 910.00 Presets",
      b2Btn3: "3% Astana",
      b2Btn4: "4% Base",
      b2Desc: "Simplified tax reserve computed on clean turnover with regional rates.",
      b2Reserve: "Half-year Tax Reserve",
      b2Note: (r) => `Form 910.00 · ${r}% rate applied to 18,000,000 ₸ revenue without deductions`,
      b3Title: "Revenue & Cash Runway KPI",
      b3Growth: "+18.4% Q4 Growth",
      b3Runway: "Cash Runway Safely Managed",
      b3MonthsLbl: "OPEX Coverage",
      b3MonthsVal: "4.6 mo",
      b4Title: "1C & Kaspi Cleanser",
      btnClean: "Clean Export",
      btnReset: "Reset Raw",
      cleanResult: "phantom revenue removed",
      b5Title: "Profit Margin & COGS Alerts",
      b5Bullets: [
        "Flags negative-margin SKUs after Wolt commissions and delivery fees",
        "Compares incoming unit costs against <code>business_profile</code> baselines"
      ],
      b5Sku1: "Coffee beans (1 kg)",
      b5Sku2: "Combo #4 · Wolt 28% + delivery",
      b6Title: "100% Secure & Privacy-First",
      b6Bullets: [
        "Every workspace is isolated via Postgres RLS bound to your verified JWT",
        "Magic-bytes & bomb guards on every upload; one-click workspace wipe"
      ],
      cmdPlaceholder: "Search commands...",
      cmdEmpty: "No matching commands",
      dropTitle: "Drop CSV, XLSX, PDF or receipt anywhere",
      dropSub: "Instant P&L, Cash Flow & 910.00 check",
      cmds: [
        { id: "upload", label: "Upload CSV / XLSX report", group: "File" },
        { id: "chat", label: "Open Merux Agent chat", group: "Chat" },
        { id: "src-1c", label: "Hero source: 1C:Enterprise", group: "Demo" },
        { id: "src-kaspi", label: "Hero source: Kaspi Pay", group: "Demo" },
        { id: "src-umag", label: "Hero source: UMAG POS", group: "Demo" },
        { id: "laser", label: "Run 1C Laser Clean demo", group: "FX" },
        { id: "theme", label: "Toggle Dark / Light theme", group: "Theme" },
        { id: "privacy", label: "Toggle Privacy Blur (P)", group: "Privacy" },
        { id: "lang-ru", label: "Language: Русский (RU)", group: "Lang" },
        { id: "lang-kz", label: "Language: Қазақша (KZ)", group: "Lang" },
        { id: "lang-en", label: "Language: English (EN)", group: "Lang" },
        { id: "jump-arch", label: "Jump to Modular Architecture", group: "Nav" },
        { id: "jump-compare", label: "Why Merux — compare vs chatbots", group: "Nav" },
        { id: "jump-tax", label: "Jump to Tax 910.00", group: "Nav" },
        { id: "jump-pricing", label: "Jump to Pricing", group: "Nav" }
      ]
    }
  };

  let curLang = "RU";
  let curSource = "all";
  let curTaxRate = 3;
  let cleanserDone = false;
  let dragDepth = 0;
  let cmdActiveIdx = 0;
  let cmdFiltered = [];
  let cmdPrevFocus = null;

  const getLang = () => window.__MERUX_BRIDGE?.getLang?.() || curLang || "RU";

  /* ---------- FX #2: Mechanical Odometer Number Roll ---------- */
  function renderOdometer(el, targetText, animate = true) {
    if (!el) return;
    const str = String(targetText || "");
    if (!animate || reducedMotion()) {
      el.textContent = str;
      el.dataset.odoVal = str;
      return;
    }

    const wrap = document.createElement("span");
    wrap.className = "odo-wrap";
    let digitIdx = 0;
    const reelsToRoll = [];

    for (const ch of str) {
      if (/\d/.test(ch)) {
        const slot = document.createElement("span");
        slot.className = "odo-digit";
        const reel = document.createElement("span");
        reel.className = "odo-reel";
        reel.style.transform = "translateY(0%)";
        for (let d = 0; d <= 9; d++) {
          const cell = document.createElement("span");
          cell.textContent = String(d);
          reel.appendChild(cell);
        }
        reel.style.transitionDelay = `${Math.min(digitIdx * 20, 220)}ms`;
        slot.appendChild(reel);
        wrap.appendChild(slot);
        reelsToRoll.push({ reel, target: Number(ch) });
        digitIdx++;
      } else {
        const chEl = document.createElement("span");
        chEl.className = "odo-char";
        chEl.textContent = ch;
        wrap.appendChild(chEl);
      }
    }

    el.textContent = "";
    el.appendChild(wrap);
    el.dataset.odoVal = str;

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        for (const { reel, target } of reelsToRoll) {
          reel.style.transform = `translateY(-${target * 10}%)`;
        }
      });
    });
  }

  /* ---------- Theme Switcher (Moon = Dark -> Sun = Light) ---------- */
  function applyTheme(mode) {
    const isLight = mode === "light";
    const html = document.documentElement;
    if (isLight) html.setAttribute("data-theme", "light");
    else html.removeAttribute("data-theme");
    try { localStorage.setItem("merux_theme", isLight ? "light" : "dark"); } catch (_) {}
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", isLight ? "#F6F8FA" : "#04090B");
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(isLight));
      btn.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
    });
    window.dispatchEvent(new CustomEvent("merux:theme", { detail: { theme: isLight ? "light" : "dark" } }));
  }

  function toggleTheme() {
    applyTheme(document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light");
  }

  /* ---------- FX #3: Privacy Blur / Boss Mode (P shortcut) ---------- */
  function applyPrivacy(masked) {
    const html = document.documentElement;
    if (masked) html.setAttribute("data-privacy", "masked");
    else html.removeAttribute("data-privacy");
    try { sessionStorage.setItem("merux_privacy", masked ? "1" : "0"); } catch (_) {}
    document.querySelectorAll("[data-privacy-toggle]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(masked));
    });
  }

  function togglePrivacy() {
    applyPrivacy(document.documentElement.getAttribute("data-privacy") !== "masked");
  }

  /* ---------- Hero Flow Stage ---------- */
  function areaFromLine(d) {
    return `${d} L 496 170 L 56 170 Z`;
  }

  function setHeroSource(srcKey, animate = true) {
    const c = FX_COPY[curLang] || FX_COPY.RU;
    const s = c.sources[srcKey] || c.sources.all;
    curSource = c.sources[srcKey] ? srcKey : "all";

    document.querySelectorAll(".flow-source-pill").forEach((btn) => {
      const active = btn.dataset.flowSource === curSource;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    ["all", "1c", "kaspi", "umag"].forEach((k) => {
      const active = curSource === "all" || curSource === k;
      document.getElementById(`conn-${k}`)?.classList.toggle("is-active", active);
      document.querySelector(`[data-conn-pulse="${k}"]`)?.classList.toggle("is-active", active);
    });

    const tEl = document.getElementById("flow-chart-title");
    const subEl = document.getElementById("flow-chart-sub");
    const insEl = document.getElementById("flow-agent-insight");
    if (tEl) tEl.textContent = s.title;
    if (subEl) subEl.textContent = s.sub;
    if (insEl) insEl.textContent = s.insight;

    document.getElementById("flow-profit-line")?.setAttribute("d", s.pPath);
    document.getElementById("flow-profit-area")?.setAttribute("d", areaFromLine(s.pPath));
    document.getElementById("flow-cf-line")?.setAttribute("d", s.cfPath);
    document.getElementById("flow-cf-area")?.setAttribute("d", areaFromLine(s.cfPath));

    s.pts.forEach(([cx, py, cy], idx) => {
      const g = document.querySelector(`.flow-point[data-flow-month="${idx}"]`);
      if (!g) return;
      g.querySelectorAll(".pt-hit, .pt-ring, .pt-dot").forEach((el) => {
        el.setAttribute("cx", String(cx));
        el.setAttribute("cy", String(py));
      });
      const cfDot = g.querySelector(".pt-cf");
      if (cfDot) {
        cfDot.setAttribute("cx", String(cx));
        cfDot.setAttribute("cy", String(cy));
      }
      const lbl = document.getElementById(`lbl-m${idx}`);
      if (lbl && s.months[idx]) lbl.textContent = s.months[idx].name;
    });

    const taxVal = curTaxRate === 4 ? s.tax4 : s.tax3;
    const kpiTaxLbl = document.getElementById("kpi-lbl-tax");
    if (kpiTaxLbl) kpiTaxLbl.textContent = `${c.kpiTaxPrefix} (${curTaxRate}%)`;

    renderOdometer(document.getElementById("kpi-profit-odo"), s.profit, animate);
    renderOdometer(document.getElementById("kpi-cogs-odo"), s.cogs, animate);
    renderOdometer(document.getElementById("kpi-tax-odo"), taxVal, animate);

    if (animate) window.__MERUX_BRIDGE?.setMascotState?.("positive", 700);
  }

  function showChartTooltip(monthIdx) {
    const c = FX_COPY[curLang] || FX_COPY.RU;
    const s = c.sources[curSource] || c.sources.all;
    const m = s.months[monthIdx];
    const pt = s.pts[monthIdx];
    if (!m || !pt) return;
    const tt = document.getElementById("flow-tooltip");
    const guide = document.getElementById("flow-hover-guide");
    if (guide) {
      guide.setAttribute("x1", String(pt[0]));
      guide.setAttribute("x2", String(pt[0]));
      guide.setAttribute("opacity", "1");
    }
    document.querySelectorAll(".flow-point").forEach((g, i) => {
      g.classList.toggle("is-active", i === monthIdx);
    });
    if (tt) {
      tt.hidden = false;
      const mEl = document.getElementById("tt-month");
      const vp = document.getElementById("tt-val-profit");
      const vc = document.getElementById("tt-val-cf");
      if (mEl) mEl.textContent = m.name;
      if (vp) vp.textContent = m.p;
      if (vc) vc.textContent = m.cf;
    }
  }

  function hideChartTooltip() {
    const tt = document.getElementById("flow-tooltip");
    const guide = document.getElementById("flow-hover-guide");
    if (tt) tt.hidden = true;
    if (guide) guide.setAttribute("opacity", "0");
    document.querySelectorAll(".flow-point").forEach((g) => g.classList.remove("is-active"));
  }

  /* ---------- Bento Tax Preset Switcher ---------- */
  function setTaxRate(rate, animate = true) {
    curTaxRate = rate === 4 ? 4 : 3;
    const c = FX_COPY[curLang] || FX_COPY.RU;
    document.querySelectorAll("[data-tax-rate]").forEach((b) => {
      const active = Number(b.dataset.taxRate) === curTaxRate;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    const note = document.getElementById("b2-tax-note");
    if (note) note.textContent = c.b2Note(curTaxRate);
    renderOdometer(document.getElementById("bento-tax-odo"), curTaxRate === 4 ? "720,000 ₸" : "540,000 ₸", animate);

    const s = c.sources[curSource] || c.sources.all;
    const kpiTaxLbl = document.getElementById("kpi-lbl-tax");
    if (kpiTaxLbl) kpiTaxLbl.textContent = `${c.kpiTaxPrefix} (${curTaxRate}%)`;
    renderOdometer(document.getElementById("kpi-tax-odo"), curTaxRate === 4 ? s.tax4 : s.tax3, animate);
  }

  /* ---------- FX #4: 1C & Kaspi Laser Scanner Sweep ---------- */
  function runLaserClean(forceClean = false) {
    const wrap = document.getElementById("cleanser-table-wrap");
    const btnLbl = document.getElementById("laser-btn-label");
    const chip = document.getElementById("cleanser-result-chip");
    const r0 = document.getElementById("clean-r0-name");
    const r1 = document.querySelector('[data-clean-row="1"]');
    const r2 = document.querySelector('[data-clean-row="2"]');
    const r0Row = document.querySelector('[data-clean-row="0"]');
    const c = FX_COPY[curLang] || FX_COPY.RU;
    if (!wrap) return;

    if (cleanserDone && !forceClean) {
      cleanserDone = false;
      wrap.classList.remove("is-scanning");
      r0Row?.classList.remove("is-decoded");
      r1?.classList.remove("is-stripped");
      r2?.classList.remove("is-stripped");
      if (r0) r0.textContent = r0.dataset.raw || r0.textContent;
      if (chip) chip.hidden = true;
      if (btnLbl) btnLbl.textContent = c.btnClean;
      return;
    }

    cleanserDone = true;
    wrap.classList.remove("is-scanning");
    void wrap.offsetWidth;
    wrap.classList.add("is-scanning");

    const applyRowStates = () => {
      r0Row?.classList.add("is-decoded");
      if (r0) r0.textContent = r0.dataset.clean || r0.textContent;
      r1?.classList.add("is-stripped");
      r2?.classList.add("is-stripped");
      if (chip) {
        chip.hidden = false;
        const txt = document.getElementById("cleanser-result-text");
        if (txt) {
          txt.innerHTML = `<strong data-sensitive-amount>−1,029,000 ₸</strong> ${c.cleanResult}`;
        }
      }
      if (btnLbl) btnLbl.textContent = c.btnReset;
    };

    if (reducedMotion()) {
      applyRowStates();
    } else {
      setTimeout(() => {
        r0Row?.classList.add("is-decoded");
        if (r0) r0.textContent = r0.dataset.clean || r0.textContent;
      }, 150);
      setTimeout(() => r1?.classList.add("is-stripped"), 290);
      setTimeout(() => r2?.classList.add("is-stripped"), 440);
      setTimeout(() => {
        if (chip) {
          chip.hidden = false;
          const txt = document.getElementById("cleanser-result-text");
          if (txt) {
            txt.innerHTML = `<strong data-sensitive-amount>−1,029,000 ₸</strong> ${c.cleanResult}`;
          }
        }
        if (btnLbl) btnLbl.textContent = c.btnReset;
      }, 590);
    }
  }

  /* ---------- FX #1: Bento Border Proximity Spotlight ---------- */
  function initBorderSpotlight() {
    if (!window.matchMedia || !window.matchMedia("(hover: hover)").matches) return;
    if (reducedMotion()) return;
    const grid = document.getElementById("bento-grid-modular");
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll(".bento-card"));
    let rafId = 0;
    let lastX = 0;
    let lastY = 0;

    const update = () => {
      rafId = 0;
      for (const card of cards) {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${(lastX - r.left).toFixed(1)}px`);
        card.style.setProperty("--my", `${(lastY - r.top).toFixed(1)}px`);
      }
    };

    grid.addEventListener("pointermove", (e) => {
      lastX = e.clientX;
      lastY = e.clientY;
      grid.classList.add("is-tracking");
      if (!rafId) rafId = window.requestAnimationFrame(update);
    }, { passive: true });

    grid.addEventListener("pointerleave", () => {
      grid.classList.remove("is-tracking");
    });
  }

  /* ---------- FX #5: Command Palette (⌘K / Ctrl+K) ---------- */
  function renderCmdList() {
    const c = FX_COPY[curLang] || FX_COPY.RU;
    const input = document.getElementById("cmd-palette-input");
    const list = document.getElementById("cmd-palette-list");
    if (!list) return;
    const q = (input?.value || "").trim().toLowerCase();
    cmdFiltered = c.cmds.filter((it) => !q || `${it.label} ${it.group}`.toLowerCase().includes(q));
    if (cmdActiveIdx >= cmdFiltered.length) cmdActiveIdx = 0;

    if (!cmdFiltered.length) {
      list.innerHTML = `<div class="cmd-empty">${c.cmdEmpty}</div>`;
      return;
    }

    list.innerHTML = cmdFiltered.map((it, idx) => `
      <button type="button" class="cmd-item${idx === cmdActiveIdx ? " is-selected" : ""}" role="option" aria-selected="${idx === cmdActiveIdx}" data-cmd-id="${it.id}">
        <span>${it.label}</span>
        <span class="cmd-item-group">${it.group}</span>
      </button>
    `).join("");
  }

  function openCmdPalette() {
    const modal = document.getElementById("cmd-palette");
    const backdrop = document.getElementById("cmd-palette-backdrop");
    const input = document.getElementById("cmd-palette-input");
    if (!modal || !backdrop) return;
    cmdPrevFocus = document.activeElement;
    cmdActiveIdx = 0;
    if (input) input.value = "";
    backdrop.hidden = false;
    modal.hidden = false;
    renderCmdList();
    input?.focus();
  }

  function closeCmdPalette() {
    const modal = document.getElementById("cmd-palette");
    const backdrop = document.getElementById("cmd-palette-backdrop");
    if (modal) modal.hidden = true;
    if (backdrop) backdrop.hidden = true;
    if (cmdPrevFocus && typeof cmdPrevFocus.focus === "function" && document.contains(cmdPrevFocus)) {
      cmdPrevFocus.focus();
    }
    cmdPrevFocus = null;
  }

  function executeCmd(id) {
    closeCmdPalette();
    const b = window.__MERUX_BRIDGE;
    switch (id) {
      case "upload": b?.openUploadPicker?.(); break;
      case "chat": b?.openChat?.(null); break;
      case "src-1c": setHeroSource("1c", true); document.getElementById("hero-flow-stage")?.scrollIntoView({ behavior: "smooth", block: "center" }); break;
      case "src-kaspi": setHeroSource("kaspi", true); document.getElementById("hero-flow-stage")?.scrollIntoView({ behavior: "smooth", block: "center" }); break;
      case "src-umag": setHeroSource("umag", true); document.getElementById("hero-flow-stage")?.scrollIntoView({ behavior: "smooth", block: "center" }); break;
      case "laser":
        document.getElementById("bento-cleanser")?.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => runLaserClean(true), 260);
        break;
      case "theme": toggleTheme(); break;
      case "privacy": togglePrivacy(); break;
      case "lang-ru": b?.setLang?.("RU"); break;
      case "lang-kz": b?.setLang?.("KZ"); break;
      case "lang-en": b?.setLang?.("EN"); break;
      case "jump-arch": document.getElementById("modular-architecture")?.scrollIntoView({ behavior: "smooth" }); break;
      case "jump-compare": document.getElementById("showcase-compare")?.scrollIntoView({ behavior: "smooth" }); break;
      case "jump-tax": document.getElementById("bento-tax")?.scrollIntoView({ behavior: "smooth", block: "center" }); break;
      case "jump-pricing": document.getElementById("showcase-pricing")?.scrollIntoView({ behavior: "smooth" }); break;
      default: break;
    }
  }

  /* ---------- FX #6: Full-Viewport Magnetic Drag-and-Drop ---------- */
  function initGlobalDragDrop() {
    const overlay = document.getElementById("global-drop-overlay");
    if (!overlay) return;

    const hasFiles = (e) => {
      const types = e.dataTransfer?.types;
      return Boolean(types && Array.from(types).includes("Files"));
    };

    const showOverlay = () => {
      const c = FX_COPY[curLang] || FX_COPY.RU;
      const t = document.getElementById("drop-overlay-title");
      const s = document.getElementById("drop-overlay-sub");
      const p = document.getElementById("drop-overlay-pii");
      if (t) t.textContent = c.dropTitle;
      if (s) s.textContent = c.dropSub;
      if (p) p.textContent = window.__MERUX_BRIDGE?.getPiiHint?.() || "";
      overlay.hidden = false;
      overlay.setAttribute("aria-hidden", "false");
    };

    const hideOverlay = () => {
      dragDepth = 0;
      overlay.hidden = true;
      overlay.setAttribute("aria-hidden", "true");
    };

    window.addEventListener("dragenter", (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth++;
      showOverlay();
    });

    window.addEventListener("dragover", (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
    });

    window.addEventListener("dragleave", (e) => {
      if (!hasFiles(e) && dragDepth === 0) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) hideOverlay();
    });

    window.addEventListener("drop", (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      hideOverlay();
      if (file) window.__MERUX_BRIDGE?.handleDroppedFile?.(file);
    });
  }

  /* ---------- Apple-Tactile Pointer Sheen & tanh Lean ---------- */
  function initTactileButtons() {
    if (reducedMotion()) return;
    if (!window.matchMedia || !window.matchMedia("(hover: hover)").matches) return;

    document.addEventListener("pointermove", (e) => {
      const btn = e.target.closest?.(".btn-tactile");
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const lx = e.clientX - r.left;
      const ly = e.clientY - r.top;
      btn.style.setProperty("--x", `${((lx / r.width) * 100).toFixed(1)}%`);
      btn.style.setProperty("--y", `${((ly / r.height) * 100).toFixed(1)}%`);
      const dx = lx - r.width / 2;
      const dy = ly - r.height / 2;
      const tx = (Math.tanh(dx / 90) * 2.2).toFixed(2);
      const ty = (Math.tanh(dy / 90) * 1.4 - 1).toFixed(2);
      btn.style.transform = `translate(${tx}px, ${ty}px)`;
    }, { passive: true });

    document.addEventListener("pointerout", (e) => {
      const btn = e.target.closest?.(".btn-tactile");
      if (btn && !btn.contains(e.relatedTarget)) {
        btn.style.transform = "";
      }
    }, { passive: true });
  }

  /* ---------- Sync All Dynamic Text on Language Switch ---------- */
  function syncLanguage(newLang) {
    curLang = FX_COPY[newLang] ? newLang : "RU";
    const c = FX_COPY[curLang];
    const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    const setHtml = (id, v) => { const el = document.getElementById(id); if (el) el.innerHTML = v; };

    setText("src-lbl-all", c.srcAll);
    setText("src-sub-all", c.srcAllSub);
    setText("src-sub-1c", c.src1cSub);
    setText("src-sub-kaspi", c.srcKaspiSub);
    setText("src-sub-umag", c.srcUmagSub);
    setText("leg-profit", c.legProfit);
    setText("leg-cf", c.legCf);
    setText("kpi-lbl-profit", c.kpiProfit);
    setText("flow-agent-cta-lbl", c.agentCta);

    setText("b1-title", c.b1Title);
    setHtml("b1-bullets", c.b1Bullets.map((t) => `<li>${t}</li>`).join(""));
    setText("b1-pnl-lbl", c.b1Pnl);
    setText("b1-cf-lbl", c.b1Cf);
    setText("b1-eq", c.b1Eq);

    setText("b2-title", c.b2Title);
    setText("tax-btn-3", c.b2Btn3);
    setText("tax-btn-4", c.b2Btn4);
    setText("b2-desc", c.b2Desc);
    setText("b2-reserve-lbl", c.b2Reserve);

    setText("b3-title", c.b3Title);
    setText("b3-growth", c.b3Growth);
    setText("b3-runway-lbl", c.b3Runway);
    setText("b3-months-lbl", c.b3MonthsLbl);
    setText("b3-months-val", c.b3MonthsVal);

    setText("b4-title", c.b4Title);
    setText("laser-btn-label", cleanserDone ? c.btnReset : c.btnClean);
    if (cleanserDone) {
      const txt = document.getElementById("cleanser-result-text");
      if (txt) txt.innerHTML = `<strong data-sensitive-amount>−1,029,000 ₸</strong> ${c.cleanResult}`;
    }

    setText("b5-title", c.b5Title);
    setHtml("b5-bullets", c.b5Bullets.map((t) => `<li>${t}</li>`).join(""));
    setText("b5-sku1", c.b5Sku1);
    setText("b5-sku2", c.b5Sku2);

    setText("b6-title", c.b6Title);
    setHtml("b6-bullets", c.b6Bullets.map((t) => `<li>${t}</li>`).join(""));

    const cmdInput = document.getElementById("cmd-palette-input");
    if (cmdInput) cmdInput.placeholder = c.cmdPlaceholder;
    if (!document.getElementById("cmd-palette")?.hidden) renderCmdList();

    setHeroSource(curSource, false);
    setTaxRate(curTaxRate, false);
  }

  /* ---------- Wire Events on Load ---------- */
  function initFx() {
    curLang = getLang();

    // Restore saved theme (default dark)
    try {
      applyTheme(localStorage.getItem("merux_theme") === "light" ? "light" : "dark");
    } catch (_) {
      applyTheme("dark");
    }

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", toggleTheme);
    });

    // Restore privacy mode from sessionStorage
    try {
      if (sessionStorage.getItem("merux_privacy") === "1") applyPrivacy(true);
    } catch (_) {}

    document.querySelectorAll("[data-privacy-toggle]").forEach((btn) => {
      btn.addEventListener("click", togglePrivacy);
    });

    document.querySelectorAll(".flow-source-pill").forEach((btn) => {
      btn.addEventListener("click", () => setHeroSource(btn.dataset.flowSource, true));
    });

    document.querySelectorAll(".flow-point").forEach((pt) => {
      const idx = Number(pt.dataset.flowMonth);
      pt.addEventListener("pointerenter", () => showChartTooltip(idx));
      pt.addEventListener("focus", () => showChartTooltip(idx));
      pt.addEventListener("click", () => showChartTooltip(idx));
    });
    document.getElementById("flow-svg-wrap")?.addEventListener("pointerleave", hideChartTooltip);

    document.querySelectorAll("[data-tax-rate]").forEach((btn) => {
      btn.addEventListener("click", () => setTaxRate(Number(btn.dataset.taxRate), true));
    });

    document.getElementById("btn-laser-clean")?.addEventListener("click", () => runLaserClean(false));

    // Command palette triggers & keyboard nav
    document.getElementById("btn-cmd-palette")?.addEventListener("click", openCmdPalette);
    document.getElementById("cmd-palette-backdrop")?.addEventListener("click", closeCmdPalette);
    document.getElementById("cmd-palette-input")?.addEventListener("input", () => {
      cmdActiveIdx = 0;
      renderCmdList();
    });
    document.getElementById("cmd-palette-list")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cmd-id]");
      if (btn) executeCmd(btn.dataset.cmdId);
    });

    document.addEventListener("keydown", (e) => {
      const cmdModal = document.getElementById("cmd-palette");
      const cmdOpen = cmdModal && !cmdModal.hidden;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (cmdOpen) closeCmdPalette();
        else openCmdPalette();
        return;
      }

      if (cmdOpen) {
        if (e.key === "Escape") {
          e.preventDefault();
          closeCmdPalette();
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          cmdActiveIdx = (cmdActiveIdx + 1) % Math.max(1, cmdFiltered.length);
          renderCmdList();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          cmdActiveIdx = (cmdActiveIdx - 1 + Math.max(1, cmdFiltered.length)) % Math.max(1, cmdFiltered.length);
          renderCmdList();
        } else if (e.key === "Enter" && cmdFiltered[cmdActiveIdx]) {
          e.preventDefault();
          executeCmd(cmdFiltered[cmdActiveIdx].id);
        }
        return;
      }

      // Privacy Blur shortcut (P) — strictly ignored inside form inputs
      const tag = (document.activeElement?.tagName || "").toUpperCase();
      const isEditable =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        Boolean(document.activeElement?.isContentEditable);
      if (!isEditable && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === "p" || e.key === "P" || e.key === "з" || e.key === "З")) {
        togglePrivacy();
      }
    });

    // Mobile nav toggle
    const mobileBtn = document.getElementById("btn-mobile-nav");
    const mobileMenu = document.getElementById("mobile-nav-menu");
    mobileBtn?.addEventListener("click", () => {
      if (!mobileMenu) return;
      const open = mobileMenu.hidden;
      mobileMenu.hidden = !open;
      mobileBtn.setAttribute("aria-expanded", String(open));
    });
    mobileMenu?.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        mobileMenu.hidden = true;
        mobileBtn?.setAttribute("aria-expanded", "false");
      });
    });
    document.getElementById("btn-mobile-auth")?.addEventListener("click", () => {
      if (mobileMenu) mobileMenu.hidden = true;
      mobileBtn?.setAttribute("aria-expanded", "false");
      window.__MERUX_BRIDGE?.openAuth?.();
    });

    // Staggered scroll reveals (one-shot)
    if (!reducedMotion() && "IntersectionObserver" in window) {
      const reveals = Array.from(document.querySelectorAll(".bento-card.reveal"));
      reveals.forEach((el, idx) => {
        el.style.transitionDelay = `${(idx % 2) * 60}ms`;
        el.classList.add("pre-reveal");
      });
      const io = new IntersectionObserver((entries) => {
        for (const ent of entries) {
          if (ent.isIntersecting) {
            ent.target.classList.remove("pre-reveal");
            io.unobserve(ent.target);
          }
        }
      }, { threshold: 0.12 });
      reveals.forEach((el) => io.observe(el));
    }

    initBorderSpotlight();
    initGlobalDragDrop();
    initTactileButtons();
    syncLanguage(curLang);

    window.addEventListener("merux:lang", (e) => {
      syncLanguage(e.detail?.lang || getLang());
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFx);
  } else {
    initFx();
  }
})();
