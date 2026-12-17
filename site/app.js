(() => {
  "use strict";

  const CHECK_SVG = `<span class="check-dot" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>`;

  const COPY = {
    RU: {
      htmlLang: "ru",
      xlsx: "../profit_analytics_microbiz_tracker_v1.1_RU.xlsx",
      navFeatures: "Возможности",
      navAnalysis: "Аналитика",
      navCompare: "Почему Merux",
      navPricing: "Тарифы",
      navLocal: "Для Казахстана",
      legalPrivacy: "Политика конфиденциальности",
      legalTerms: "Условия использования",
      legalDisclaimer: "Дисклеймер ИИ и налогов",
      deleteCloudData: "Удалить облачные данные",
      navCta: "Открыть ИИ-чат",
      heroTitle: "Узнайте, сколько бизнес зарабатывает на самом деле.",
      heroLead: "Платёжные приложения показывают оборот, а не чистую прибыль. Напишите Merux о продажах или скиньте выписку PDF/Excel — через 30 секунд увидите реальную маржу, комиссии и товары к дозакупу.",
      heroPrimaryCta: "Проверить прибыль бесплатно",
      heroSecondaryCta: "Как это работает",
      uploadPiiHint: "Перед загрузкой удалите столбцы с ИИН, ФИО и телефонами ваших клиентов — для анализа нужны только товары и суммы.",
      stageTitle: "Merux · Живой пример работы",
      stageStatus: "Готов к работе",
      exploreTitle: "Всё для ясности в цифрах — в одном окне.",
      exploreSub: "Переключайте сценарии ниже, чтобы увидеть, как Merux работает с реальными данными магазина.",
      qTabs: ["Чат-учёт", "Диагностика прибыли", "Файлы и чеки", "Выгрузка в Excel"],
      heroOmniboxPlaceholder: "Спросите о вашем бизнесе или загрузите файл...",
      heroUploadLabel: "CSV / PDF / Чек",
      s4Title: "Загрузите банковскую выписку, Excel или фото чека.",
      s4Text: "Не хотите вводить сделки вручную? Перетащите файл в чат — Merux очистит дубликаты, распознает суммы и комиссии и покажет превью перед сохранением.",
      s4Bullets: [
        "Автоочистка пустых строк и дублей для CSV и Excel",
        "Чтение PDF-выписок и фото бумажных чеков",
        "Кнопка «Применить к данным» — вы всегда контролируете запись"
      ],
      s4Cta: "Загрузить файл в Merux",
      bento: [
        { dark: true, stat: "100%", title: "Точная математика в коде, без ошибок ИИ", text: "ИИ понимает живой текст и даёт советы, но каждое тенге выручки, себестоимости и остатков считает строгий движок." },
        { dark: false, stat: "30 сек", title: "Удобно с телефона прямо из WhatsApp", text: "Никаких мелких ячеек Excel на экране смартфона. Запишите сделку или загрузите чек за полминуты." }
      ],
      compareSection: {
        kicker: "Почему не обычный чат-бот",
        title: "Чем Merux отличается от ChatGPT, Claude, Gemini и DeepSeek",
        sub: "Универсальные нейросети отлично пишут тексты, но считают прибыль «в уме», путают закуп товара с расходом и додумывают цифры, когда в таблице не хватает данных. Мы собрали Merux специально под учёт и реальную торговлю.",
        colTopic: "Что проверяем",
        colOther: "ChatGPT, Claude, Gemini, DeepSeek",
        colMerux: "Merux",
        trainCards: [
          {
            stat: "2 500+ сценариев",
            title: "База под реальную торговлю и услуги",
            text: "Ответы опираются на 2 500 проверенных бизнес-задач по 15 нишам (кофейни, СТО, бутики, маркетплейсы) — в каждый запрос подбираются живые эталоны учёта."
          },
          {
            stat: "6 режимов + DPO",
            title: "Специализированные правила без домыслов",
            text: "Роутер определяет тип задачи (P&L, юнит-экономика, форма 910.00, прогнозы, маппинг POS, честный отказ) и использует нашу базу из 4 000+ проверенных кейсов в RAG-подсказках — веса пока не переобучались, пакет SFT + DPO подготовлен для следующего этапа."
          },
          {
            stat: "3 слоя защиты",
            title: "Считает код, а не языковая модель",
            text: "Перед ответом математику с точностью до тенге просчитывает серверный движок, а после ответа алгоритмы ещё раз сверяют каждую цифру с таблицей и профилем магазина."
          }
        ],
        rows: [
          {
            topic: "Арифметика и маржа",
            other: "Складывает длинные таблицы в тексте — на десятках строк регулярно ошибается на тысячи тенге.",
            merux: "Строки, дубликаты, скидки и комиссии считает код на сервере без округлений «на глаз»."
          },
          {
            topic: "Прибыль vs свободные деньги",
            other: "Часто списывает в убыток аванс за новую партию, покупку оборудования или тело кредита.",
            merux: "Строго разделяет P&L (заработанная прибыль) и Cash Flow (деньги на счёте и кассовые разрывы)."
          },
          {
            topic: "Таблицы из POS и локальные правила",
            other: "Не знает комиссии Kaspi и Wolt, форму 910.00 (3%/4%), карго за кг и микс RU/KZ названий.",
            merux: "Автоматически читает Kaspi, UMAG, Paloma365, iiko, 1С, МойСклад и Wildberries/Ozon и склеивает синонимы SKU."
          },
          {
            topic: "Если в файле не хватает данных",
            other: "Всё равно напишет красивый ответ с выдуманной себестоимостью или средним курсом.",
            merux: "Остановит расчёт, покажет уже известную выручку и прямо перечислит, каких цифр не хватает."
          },
          {
            topic: "Память о магазине",
            other: "В каждом новом чате приходится заново объяснять налоги, кассу и закупочные цены.",
            merux: "Запоминает ваш профиль, тарифы каналов и старый закуп — и сам предупреждает, если поставщик поднял цену."
          }
        ]
      },
      pulse: [
        ["< 3 сек", "Разбор любой продажи"],
        ["QR и карты", "Авторасчёт комиссий"],
        ["RU · KZ · EN", "Три языка без формул"],
        ["Excel v1.1", "Выгрузка в 1 клик"]
      ],
      diagExpLabel: "Интерактивный разбор сценариев",
      diagExpBadge: "Без выдуманных цифр",
      diagStepLabels: ["Что проверяет", "Что находит", "Что вы получаете"],
      diagScenarios: [
        {
          tab: "P&L и касса",
          checks: "Выручку, себестоимость, закупы товара и авансы.",
          finds: "Почему прибыль на бумаге есть, а свободных денег в кассе не хватает.",
          result: "Чёткое разделение операционной прибыли и реального Cash Flow."
        },
        {
          tab: "Комиссии и возвраты",
          checks: "Эквайринг, обратную логистику, скидки и отменённые заказы.",
          finds: "Заказы, в которых доставка и комиссии съедают всю торговую наценку.",
          result: "Точная картина скрытых потерь по каждому каналу продаж."
        },
        {
          tab: "Слабые товары",
          checks: "Маржинальность и долю прибыли по каждой позиции каталога.",
          finds: "Товары, которые продаются в минус или замораживают оборотные деньги.",
          result: "Понятный список позиций на пересмотр цены или вывод из продажи."
        },
        {
          tab: "Чистота учёта",
          checks: "Дубликаты строк, разные названия одного SKU и сверку кассы.",
          finds: "Задвоенные сделки, расхождения в отчётах и незамеченные недостачи.",
          result: "Очищенная финансовая база без часов ручной сверки в таблицах."
        }
      ],
      heroDemos: [
        {
          chip: "Где я теряю деньги?",
          q: "Где я сейчас теряю деньги и на чём зарабатываю больше всего?",
          head: "Персональный разбор · Ноябрь 2026",
          metrics: [
            ["Чистая прибыль", "₸16,190", "pos"],
            ["Комиссии + возвраты", "₸2,410", "warn"],
            ["Лучшая маржа", "72% (Свечи)", "pos"]
          ],
          note: "Главный драйвер — Свечи ручной работы (39% всей выручки). Но на складе осталось всего 6 хлопковых шопперов — пора сделать дозакуп."
        },
        {
          chip: "Записать продажу по QR",
          q: "Продал 3 свечи по 6500 по QR, скидка 500",
          head: "Продажа записана автоматически",
          metrics: [
            ["Чистая сумма", "₸19,000", "pos"],
            ["Комиссия оплаты (~0.95%)", "₸180", ""],
            ["Прибыль со сделки", "₸13,420", "pos"]
          ],
          note: "Остаток «Свеча ручной работы» обновлён (32 → 29 шт.). Себестоимость ₸5,400 учтена автоматически."
        },
        {
          chip: "Что нужно дозакупить?",
          q: "Проверь склад: какие товары скоро закончатся?",
          head: "Радар остатков склада",
          metrics: [
            ["Критично мало", "1 товар", "warn"],
            ["Стоимость склада", "₸237,450", ""],
            ["Рекомендуемый заказ", "+15 шт.", "pos"]
          ],
          note: "«Шоппер из хлопка» упал до 6 шт. при пороге 8 шт. Остальные 4 позиции в норме."
        }
      ],
      s1Title: "Ведите учёт так же просто, как пишете в WhatsApp.",
      s1Text: "Вам не нужно искать нужный столбец или помнить формулы. Напишите обычным предложением, что вы продали или потратили — Merux сам разложит сумму, скидку, комиссию оплаты и себестоимость.",
      s1Bullets: [
        "Понимает живой текст на русском, казахском и английском",
        "Сам списывает товар со склада и считает маржу по каждой сделке",
        "Учитывает возвраты, не ломая историю прошлых продаж"
      ],
      s1Cta: "Попробовать записать продажу в чате",
      s1MockUser: "Что даёт Merux владельцу бизнеса",
      s1MockAi: "Точная финансовая картина вместо ручных таблиц:",
      s1MockKvs: [
        ["Математика без ошибок", "Считает код, а не ИИ «на глаз»"],
        ["P&L и Cash Flow отдельно", "Сразу видно кассовый разрыв"],
        ["Чистка дублей и возвратов", "Учитывает невозвратную логистику"],
        ["3 языка и Excel в 1 клик", "RU / KZ / EN прямо с телефона"]
      ],
      s2Title: "Персональная аналитика бизнеса в один клик.",
      s2Text: "Не знаете, что спросить у аналитика? Просто нажмите на готовый сценарий — Merux проверит ваши реальные продажи, расходы, комиссии и остатки и выдаст понятный план действий на неделю.",
      s2Chips: ["Отчёт по прибыли", "Аудит комиссий и возвратов", "Топ и слабые товары", "Радар дозакупа", "План действий на неделю"],
      s2Cta: "Запустить живой разбор прибыли",
      s2DiagTitle: "Что Merux проверяет автоматически",
      s2DiagRows: [
        ["Дубликаты заказов и накладных", "Отсекаются до расчёта"],
        ["Возвраты и обратная доставка", "Выручка обнуляется, логистика в убыток"],
        ["Убыточные товары и каналы", "Отрицательная маржа сразу видна"],
        ["Закупы, CapEx и сверка кассы", "Отдельный расчёт Cash Flow"]
      ],
      s2DiagCallout: "Вся арифметика выполняется детерминированным движком на сервере — ИИ объясняет факты, а не придумывает цифры.",
      s3Title: "Создано для реальных продавцов, на трёх языках.",
      s3Text: "Учтены все повседневные задачи малого бизнеса: учёт в тенге, комиссии оплат и эквайринга, три языка (русский, казахский, английский) и выгрузка в Excel в один клик.",
      s3Points: [
        ["Тенге и комиссии из коробки", "Автоматический учёт комиссий QR/карт и разбивка по способам оплаты."],
        ["Три языка без сложных терминов", "Понятно даже тем, кто никогда не открывал Excel."],
        ["Экспорт в Excel v1.1 в любой момент", "Все 4 локализованные версии .xlsx готовы к скачиванию."]
      ],
      s3ExportTitle: "Нужен файл? Выгрузите готовый Excel",
      s3ExportDesc: "ИИ работает на той же точной финансовой модели, что и шаблоны Merux v1.1.",
      closingTitle: "Готовы увидеть, сколько ваш бизнес зарабатывает на самом деле?",
      closingText: "Откройте рабочее пространство Merux: загрузите первую таблицу или чек — или просто напишите о своём бизнесе в чат.",
      closingBtn: "Открыть Merux Чат",
      footerNote: "Управленческая аналитика для малого бизнеса · Не заменяет официальную бухгалтерию",
      // Chat workspace
      backHome: "На главную",
      liveSnapshot: "Живая сводка бизнеса",
      oneClickTitle: "Анализ в один клик",
      exportExcel: "Посмотреть отчёт в Excel",
      manageData: "Сделки и каталог",
      drawerTitle: "Сделки и каталог",
      tabTx: "Операции",
      tabCat: "Каталог",
      applyBtn: "Применить к данным",
      appliedBtn: "Применено ✓",
      signIn: "Войти",
      signUp: "Регистрация",
      signOut: "Выйти",
      authSignInTitle: "Вход в Merux",
      authSignUpTitle: "Создать аккаунт Merux",
      authSub: "Сохраняйте продажи, каталог и историю ИИ на всех устройствах.",
      authEmail: "Email",
      authPassword: "Пароль",
      authNoAccount: "Нет аккаунта?",
      authHaveAccount: "Уже есть аккаунт?",
      authNotConfigured: "Облачная авторизация пока не подключена — вы работаете в локальном режиме.",
      authCheckEmail: "Проверьте почту и перейдите по ссылке подтверждения, затем войдите в Merux.",
      demoBanner: "Войдите в аккаунт, чтобы отправлять запросы и загружать файлы",
      cloudSynced: "Синхронизировано с облаком",
      rateLimitMsg: (s) => `Слишком много запросов. Подождите ${s} сек. и попробуйте снова.`,
      fileTooBigMsg: "Файл слишком большой (лимит 10 МБ).",
      fileTypeMsg: "Неподдерживаемый формат. Разрешены: .csv, .xlsx, .pdf, .png, .jpg.",
      migratePrompt: "Ваш облачный кабинет пока пуст. Перенести текущие локальные данные в облако или начать с чистого листа?",
      migrateYes: "Перенести текущие данные",
      migrateClean: "Начать с чистого листа",
      resetDemo: "Очистить данные",
      chatHeaderTitle: "Merux Аналитик",
      chatHeaderSub: "Пишите продажи обычным текстом или нажмите кнопку анализа слева",
      newChat: "Новый чат",
      placeholder: "Напишите вопрос, сделку или прикрепите файл...",
      snapLabels: { rev: "Чистая выручка", profit: "Чистая прибыль", fees: "Комиссии оплат", reorders: "К дозакупу" },
      quickActions: [
        { id: "profit", label: "Полный отчёт по прибыли" },
        { id: "fees", label: "Аудит комиссий и возвратов" },
        { id: "products", label: "Топ и слабые товары" },
        { id: "restock", label: "Что срочно дозакупить?" },
        { id: "advice", label: "Что улучшить на этой неделе?" }
      ],
      composerChips: [
        "Что ты умеешь и с чего начать?",
        "Как загрузить таблицу или чек?",
        "Как ты отличаешь прибыль от кассового разрыва?"
      ],
      welcomeHtml: () => `
        <span class="ai-tag">Merux · ИИ-аналитик бизнеса</span>
        <div>Привет! Я <strong>Merux</strong> — ваш ИИ-аналитик прибыли и финансов. Я разбираю таблицы (Excel/CSV), фото чеков и PDF-выписки, отделяю чистую прибыль от кассовых разрывов, нахожу дубликаты и убыточные товары и собираю готовый отчёт в Excel.</div>
        <div style="margin-top:0.45rem;color:var(--ink-2);">Загрузите первый файл через скрепку ниже, запишите операцию текстом или выберите вопрос.</div>
      `
    },
    KZ: {
      htmlLang: "kk",
      xlsx: "../profit_analytics_microbiz_tracker_v1.1_KZ.xlsx",
      navFeatures: "Мүмкіндіктер",
      navAnalysis: "Талдау",
      navCompare: "Неге Merux",
      navPricing: "Тарифтер",
      navLocal: "Қазақстан үшін",
      legalPrivacy: "Құпиялылық саясаты",
      legalTerms: "Пайдалану шарттары",
      legalDisclaimer: "ЖИ және салық ескертуі",
      deleteCloudData: "Бұлтты деректерді жою",
      navCta: "ИИ-чатты ашу",
      heroTitle: "Бизнесіңіздің нақты таза пайдасын 30 секундта көріңіз.",
      heroLead: "Төлем қосымшалары тек айналымды көрсетеді, таза пайданы емес. Merux-қа сатылымды жазыңыз немесе PDF/Excel файлын жүктеңіз — нақты маржаны, комиссияны және таусылып жатқан тауарды 30 секундта көресіз.",
      heroPrimaryCta: "Пайданы тегін тексеру",
      heroSecondaryCta: "Қалай жұмыс істейді",
      uploadPiiHint: "Жүктемес бұрын клиенттердің ЖСН, аты-жөні мен телефон нөмірлері бар бағандарды өшіріңіз — талдауға тек тауарлар мен сомалар қажет.",
      stageTitle: "Merux · Тікелей жұмыс үлгісі",
      stageStatus: "Дайын",
      exploreTitle: "Сандардағы айқындық — бір терезеде.",
      exploreSub: "Merux дүкеннің нақты деректерімен қалай жұмыс істейтінін көру үшін сценарийді таңдаңыз.",
      qTabs: ["Чат-есеп", "Пайда талдауы", "Файлдар мен чектер", "Excel-ге жүктеу"],
      heroOmniboxPlaceholder: "Бизнесіңіз туралы сұраңыз немесе файл жүктеңіз...",
      heroUploadLabel: "CSV / PDF / Чек",
      s4Title: "Банк үзіндісін, Excel немесе чек фотосын жүктеңіз.",
      s4Text: "Қолмен енгізуге уақыт жоқ па? Файлды чатқа салыңыз — Merux қайталанған жолдарды тазалап, сома мен комиссияны өзі шығарады.",
      s4Bullets: [
        "CSV және Excel файлдарындағы бос жолдар мен дубльдерді автотазалау",
        "PDF үзінділер мен чек фотоларын тану",
        "«Деректерге қосу» батырмасы арқылы толық бақылау"
      ],
      s4Cta: "Merux-қа файл жүктеу",
      bento: [
        { dark: true, stat: "100%", title: "Дәл есеп кодта — ИИ қателігінсіз", text: "ИИ мәтінді түсініп кеңес береді, ал әр теңге мен қойма қалдығын дәл формулалар есептейді." },
        { dark: false, stat: "30 сек", title: "Телефоннан WhatsApp арқылы оңай", text: "Смартфонда ұсақ Excel ұяшықтарын ашудың қажеті жоқ. Сатылымды 30 секундта тіркеңіз." }
      ],
      compareSection: {
        kicker: "Неге қарапайым чат-бот емес",
        title: "Merux-тың ChatGPT, Claude, Gemini және DeepSeek-тен басты айырмашылығы",
        sub: "Әмбебап ЖИ мәтінді жақсы жазғанымен, пайданы ойша есептеп шатасады, тауар сатып алуды шығынға қосады және кесте толық болмаса санды ойдан шығарады. Біз Merux-ты сауда мен қызмет саласының нақты есебіне бейімдеп құрдық.",
        colTopic: "Не тексеріледі",
        colOther: "ChatGPT, Claude, Gemini, DeepSeek",
        colMerux: "Merux",
        trainCards: [
          {
            stat: "2 500+ сценарий",
            title: "Нақты сауда мен қызметке бапталған",
            text: "Жауаптар 15 бағыттағы (кофейня, СТО, дүкен, маркетплейс) 2 500 тексерілген бизнес-жағдайға сүйенеді — әр сұранысқа сай нақты үлгі іріктеледі."
          },
          {
            stat: "6 режим + DPO",
            title: "Ойдан сан қоспайтын қатаң жүйе",
            text: "Роутер 6 бағыттың бірін таңдап (P&L, юнит-экономика, 910.00, болжам, POS маппинг, адал бас тарту), 4 000+ тексерілген кейсті RAG-кеңестерде қолданады; болашақта салмақтарды оқытуға арналған SFT + DPO жинағы дайын."
          },
          {
            stat: "3 қорғаныс қабаты",
            title: "Санды ЖИ емес, сервер коды санайды",
            text: "Жауап бермес бұрын барлық соманы, комиссия мен салықты сервер коды теңгеге дейін есептейді, ал соңында әр санды кестемен қайта тексереді."
          }
        ],
        rows: [
          {
            topic: "Арифметика және маржа",
            other: "Ұзын кестені мәтінмен қосып есептейді — ондаған жолда мыңдаған теңгеге жиі қателеседі.",
            merux: "Барлық жолды, дубликатты, жеңілдікті және комиссияны сервер коды қатесіз, дәл теңгеге дейін есептейді."
          },
          {
            topic: "Пайда мен кассадағы ақша",
            other: "Жаңа тауарға алдын ала төлемді, жабдық алуды немесе несиенің негізгі қарызын жиі зиянға жазады.",
            merux: "Таза пайда (P&L) мен шоттағы нақты ақша қозғалысын (Cash Flow) бөліп, кассалық алшақтықты дәл көрсетеді."
          },
          {
            topic: "POS жүйелер мен жергілікті есеп",
            other: "Kaspi мен Wolt комиссиясын, 910.00 нысанын (3%/4%), келіге карго және RU/KZ тауар атауларын білмейді.",
            merux: "Kaspi, UMAG, Paloma365, iiko, 1С, МойСклад және WB/Ozon кестелерін танып, RU/KZ атауларын автоматты біріктіреді."
          },
          {
            topic: "Кестеде дерек жетіспесе",
            other: "Өзіндік құн немесе доллар бағамы болмаса да, шамалап пайда санап бере салады.",
            merux: "Бос цифр ойлап таппайды: белгілі түсімді көрсетіп, нақты не жетіспейтінін тізіп береді."
          },
          {
            topic: "Дүкен тарихын есте сақтау",
            other: "Әр жаңа чатта салық режимін, комиссияны және бұрынғы бағаны қайта түсіндіру керек.",
            merux: "Сіздің бизнес профиліңізді сақтап, жеткізуші бағаны көтерсе келесі есепте өзі ескертеді."
          }
        ]
      },
      pulse: [
        ["< 3 сек", "Кез келген сатылымды талдау"],
        ["QR және карта", "Комиссияны автоесептеу"],
        ["RU · KZ · EN", "Формуласыз үш тіл"],
        ["Excel v1.1", "1 батырмамен жүктеу"]
      ],
      diagExpLabel: "Сценарийлер бойынша интерактивті талдау",
      diagExpBadge: "Ойдан шығарылған сансыз",
      diagStepLabels: ["Нені тексереді", "Нені анықтайды", "Нәтижесі"],
      diagScenarios: [
        {
          tab: "P&L және касса",
          checks: "Түсім, өзіндік құн, тауар сатып алу және алдын ала төлемдер.",
          finds: "Қағазда пайда бар, бірақ кассада бос ақша неге жетпейтінін.",
          result: "Операциялық пайда мен нақты Cash Flow бөлек әрі анық көрінеді."
        },
        {
          tab: "Комиссия мен қайтару",
          checks: "Эквайринг, кері жеткізу, жеңілдік және бас тартылған тапсырыстар.",
          finds: "Жеткізу мен комиссия бүкіл үстемеақыны жеп қоятын сатылымдар.",
          result: "Әр сату арнасы бойынша жасырын шығындардың нақты картасы."
        },
        {
          tab: "Әлсіз тауарлар",
          checks: "Каталогтағы әр позицияның маржасы мен пайдадағы үлесі.",
          finds: "Зиянға сатылып жатқан немесе айналым ақшасын байлап тұрған тауарлар.",
          result: "Бағаны қайта қарауға немесе алып тастауға дайын тізім."
        },
        {
          tab: "Есеп тазалығы",
          checks: "Қайталанған жолдар, бір тауардың әртүрлі атауы және касса сәйкестігі.",
          finds: "Қосарланған мәмілелер, есептегі ауытқулар мен байқалмаған жетіспеушілік.",
          result: "Кестеде қолмен салыстырмай-ақ тазартылған нақты қаржы базасы."
        }
      ],
      heroDemos: [
        {
          chip: "Ақшаны қайда жоғалтып жатырмын?",
          q: "Қазір ақшаны қайда жоғалтып жатырмын және ең тиімді тауар қайсы?",
          head: "Жеке талдау · Қараша 2026",
          metrics: [
            ["Таза пайда", "₸16,190", "pos"],
            ["Комиссия + қайтару", "₸2,410", "warn"],
            ["Ең жоғары маржа", "72% (Шам)", "pos"]
          ],
          note: "Негізгі табыс көзі — Қолдан жасалған шам (түсімнің 39%-ы). Ал қоймада тек 6 мақта шоппер қалды — тапсырыс беру керек."
        },
        {
          chip: "QR сатылымын тіркеу",
          q: "QR арқылы 3 шамды 6500-ден саттым, жеңілдік 500",
          head: "Сатылым автоматты тіркелді",
          metrics: [
            ["Таза сома", "₸19,000", "pos"],
            ["Төлем комиссиясы", "₸180", ""],
            ["Мәміле пайдасы", "₸13,420", "pos"]
          ],
          note: "«Қолдан жасалған шам» қалдығы жаңартылды (32 → 29 дана). Өзіндік құн ₸5,400 автоматты есептелді."
        },
        {
          chip: "Не тапсырыс беру керек?",
          q: "Қойманы тексер: қай тауарлар таусылуға жақын?",
          head: "Қойма радары",
          metrics: [
            ["Аз қалған тауар", "1 тауар", "warn"],
            ["Қойма құны", "₸237,450", ""],
            ["Ұсынылатын тапсырыс", "+15 дана", "pos"]
          ],
          note: "«Мақта шоппер» 6 данаға дейін түсті (шегі — 8 дана). Қалған 4 тауар жеткілікті."
        }
      ],
      s1Title: "Есепті WhatsApp-қа жазғандай оңай жүргізіңіз.",
      s1Text: "Бағандар мен формулаларды іздеудің қажеті жоқ. Бүгін не сатқаныңызды немесе жұмсағаныңызды жай ғана жазыңыз — Merux соманы, жеңілдікті, төлем комиссиясын және қалдықты өзі есептейді.",
      s1Bullets: [
        "Қазақша, орысша және ағылшынша еркін мәтінді түсінеді",
        "Қоймадан тауарды өзі шегеріп, әр сатылымның пайдасын есептейді",
        "Қайтаруларды бұрынғы тарихты бұзбай бөлек тіркейді"
      ],
      s1Cta: "Чатта сатылым жазып көру",
      s1MockUser: "Merux бизнес иесіне не береді",
      s1MockAi: "Қолмен кесте жүргізудің орнына нақты қаржы көрінісі:",
      s1MockKvs: [
        ["Қатесіз математика", "Сандарды нақты код есептейді"],
        ["P&L және Cash Flow бөлек", "Кассалық алшақтық бірден көрінеді"],
        ["Дубликат пен қайтару аудиті", "Жеткізу шығыны нақты ескеріледі"],
        ["3 тіл және Excel 1 батырмада", "RU / KZ / EN телефоннан"]
      ],
      s2Title: "Бір батырмамен жеке бизнес-талдау.",
      s2Text: "Не сұрау керегін білмейсіз бе? Дайын батырманы басыңыз — Merux нақты сатылым, шығын және қалдықтарды тексеріп, апталық нақты кеңестер береді.",
      s2Chips: ["Пайда есебі", "Комиссия және қайтару аудиті", "Топ және әлсіз тауарлар", "Тапсырыс радары", "Апталық жоспар"],
      s2Cta: "Тікелей пайда талдауын бастау",
      s2DiagTitle: "Merux автоматты түрде нені тексереді",
      s2DiagRows: [
        ["Қайталанған тапсырыстар", "Есепке дейін өшіріледі"],
        ["Қайтару және логистика", "Түсім нөлденеді, жеткізу шығынға"],
        ["Тиімсіз тауар мен арна", "Теріс маржа бірден белгіленеді"],
        ["Сатып алу және касса сәйкестігі", "Cash Flow бөлек есептеледі"]
      ],
      s2DiagCallout: "Барлық есеп серверде нақты формуламен жүргізіледі — ЖИ сандарды ойдан шығармайды, тек фактіні түсіндіреді.",
      s3Title: "Нақты сатушылар үшін үш тілде жасалған.",
      s3Text: "Теңге, төлем комиссиялары және үш тіл (қазақша, орысша, ағылшынша). Қажет болса, дайын Excel файлын бір батырмамен жүктеп алыңыз.",
      s3Points: [
        ["Теңге және комиссиялар есебі", "Төлем әдістері мен QR/карта комиссияларын бөлек бақылау."],
        ["Күрделі терминсіз үш тіл", "Excel-ді бұрын қолданбаған адамға да түсінікті."],
        ["Кез келген уақытта Excel v1.1 экспорты", "Барлық 4 .xlsx нұсқасы жүктеуге дайын."]
      ],
      s3ExportTitle: "Файл керек пе? Дайын Excel жүктеңіз",
      s3ExportDesc: "ИИ дәл сол Merux v1.1 қаржы моделімен жұмыс істейді.",
      closingTitle: "Бизнесіңіздің нақты қанша табатынын көруге дайынсыз ба?",
      closingText: "Merux жұмыс кеңістігін ашыңыз: алғашқы кесте немесе чекті жүктеңіз — немесе бизнесіңіз туралы чатқа жазыңыз.",
      closingBtn: "Merux Чатын ашу",
      footerNote: "Шағын бизнеске арналған басқарушылық аналитика · Ресми бухгалтерияны алмастырмайды",
      backHome: "Басты бет",
      liveSnapshot: "Бизнестің тікелей көрсеткіштері",
      oneClickTitle: "Бір батырмамен талдау",
      exportExcel: "Есепті Excel-де көру",
      manageData: "Мәмілелер мен каталог",
      drawerTitle: "Мәмілелер мен каталог",
      tabTx: "Операциялар",
      tabCat: "Каталог",
      applyBtn: "Деректерге қосу",
      appliedBtn: "Қосылды ✓",
      signIn: "Кіру",
      signUp: "Тіркелу",
      signOut: "Шығу",
      authSignInTitle: "Merux-қа кіру",
      authSignUpTitle: "Merux аккаунтын ашу",
      authSub: "Сатылым, каталог және ИИ тарихын барлық құрылғыда сақтаңыз.",
      authEmail: "Email",
      authPassword: "Құпиясөз",
      authNoAccount: "Аккаунт жоқ па?",
      authHaveAccount: "Аккаунтыңыз бар ма?",
      authNotConfigured: "Бұлтты авторизация әлі қосылмаған — жергілікті режимде жұмыс істеп жатырсыз.",
      authCheckEmail: "Поштаңызды тексеріп, растау сілтемесіне өтіңіз, содан кейін Merux-қа кіріңіз.",
      demoBanner: "Сұраныс пен файл жіберу үшін аккаунтқа кіріңіз",
      cloudSynced: "Бұлтпен синхрондалды",
      rateLimitMsg: (s) => `Сұраныс тым көп. ${s} сек. күтіп қайта көріңіз.`,
      fileTooBigMsg: "Файл тым үлкен (10 МБ лимит).",
      fileTypeMsg: "Қолдау көрсетілмейтін формат. Рұқсат: .csv, .xlsx, .pdf, .png, .jpg.",
      migratePrompt: "Бұлтты кабинетіңіз бос. Қазіргі жергілікті деректерді көшірейік пе, әлде таза күйде бастаймыз ба?",
      migrateYes: "Деректерді көшіру",
      migrateClean: "Таза күйде бастау",
      resetDemo: "Деректерді тазарту",
      chatHeaderTitle: "Merux Аналитик",
      chatHeaderSub: "Сатылымды жай мәтінмен жазыңыз немесе сол жақтан талдауды таңдаңыз",
      newChat: "Жаңа чат",
      placeholder: "Сұрақ, мәміле жазыңыз немесе файл тіркеңіз...",
      snapLabels: { rev: "Таза түсім", profit: "Таза пайда", fees: "Төлем комиссиясы", reorders: "Тапсырысқа" },
      quickActions: [
        { id: "profit", label: "Толық пайда есебі" },
        { id: "fees", label: "Комиссия және қайтару аудиті" },
        { id: "products", label: "Топ және әлсіз тауарлар" },
        { id: "restock", label: "Нені шұғыл дозакуп жасау керек?" },
        { id: "advice", label: "Осы аптада нені жақсарту керек?" }
      ],
      composerChips: [
        "Сен не істей аласың және неден бастау керек?",
        "Кесте немесе чекті қалай жүктеймін?",
        "Пайда мен кассалық алшақтықты қалай ажыратасың?"
      ],
      welcomeHtml: () => `
        <span class="ai-tag">Merux · Бизнес ЖИ-аналитигі</span>
        <div>Сәлем! Мен <strong>Merux</strong> — сіздің пайда мен қаржы бойынша ЖИ-аналитигіңізбін. Кестелерді (Excel/CSV), чектер мен PDF-үзінділерді талдаймын, таза пайданы кассалық алшақтықтан ажыратамын, дубликаттар мен тиімсіз тауарларды тауып, дайын Excel есебін құрастырамын.</div>
        <div style="margin-top:0.45rem;color:var(--ink-2);">Бастау үшін төмендегі түйме арқылы файл жүктеңіз, операция жазыңыз немесе сұрақ таңдаңыз.</div>
      `
    },
    EN: {
      htmlLang: "en",
      xlsx: "../profit_analytics_microbiz_tracker_v1.1_EN.xlsx",
      navFeatures: "Capabilities",
      navAnalysis: "Analyses",
      navCompare: "Why Merux",
      navPricing: "Plans",
      navLocal: "For Kazakhstan",
      legalPrivacy: "Privacy Policy",
      legalTerms: "Terms of Use",
      legalDisclaimer: "AI & Tax Disclaimer",
      deleteCloudData: "Delete Cloud Data",
      navCta: "Open AI Chat",
      heroTitle: "See what your business actually keeps, not just revenue.",
      heroLead: "Payment apps show gross turnover, not real profit. Message Merux or drop a CSV/PDF statement to see your exact net margin, fees, and low stock in 30 seconds.",
      heroPrimaryCta: "Check My Profit",
      heroSecondaryCta: "How it works",
      uploadPiiHint: "Remove columns with customer IDs, full names, or phone numbers before uploading — only items and amounts are needed.",
      stageTitle: "Merux · Live Workspace Preview",
      stageStatus: "Ready",
      exploreTitle: "Everything you need for profit clarity, in one window.",
      exploreSub: "Switch scenarios below to see how Merux handles real shop numbers.",
      qTabs: ["Chat Logging", "Profit Diagnosis", "Files & Receipts", "Excel Export"],
      heroOmniboxPlaceholder: "Ask about your business or upload a file...",
      heroUploadLabel: "CSV / PDF / Receipt",
      s4Title: "Drop a bank statement, Excel sheet, or receipt photo.",
      s4Text: "Don't want to type orders manually? Drop any file into chat—Merux removes duplicates, extracts amounts and fees, and lets you confirm before saving.",
      s4Bullets: [
        "Deterministic duplicate & empty-row cleanup for CSV and Excel",
        "Reads PDF statements and receipt photos directly",
        "Confirm with 'Apply to Live Data' before anything changes"
      ],
      s4Cta: "Upload a file in Merux",
      bento: [
        { dark: true, stat: "100%", title: "Exact code math, zero AI hallucinations", text: "AI understands messy messages and writes plain advice, while deterministic code computes every tenge of profit and stock." },
        { dark: false, stat: "30 sec", title: "Built for phones, right from WhatsApp", text: "No pinching tiny spreadsheet cells on mobile. Log a sale or drop a receipt between customers." }
      ],
      compareSection: {
        kicker: "Beyond Generic Chatbots",
        title: "Why Merux beats ChatGPT, Claude, Gemini, and DeepSeek on business numbers",
        sub: "General chatbots write great prose, but they guess spreadsheet math in their head, confuse cash purchases with operating losses, and invent profit when key columns are missing. Merux is built specifically for real SME bookkeeping.",
        colTopic: "What gets checked",
        colOther: "ChatGPT, Claude, Gemini, DeepSeek",
        colMerux: "Merux",
        trainCards: [
          {
            stat: "2,500+ cases",
            title: "Grounded in 15 retail & service verticals",
            text: "Every request retrieves curated examples from 2,500 verified cases across coffee shops, auto repair, clinics, beauty studios, and marketplaces."
          },
          {
            stat: "6 modes + DPO",
            title: "Strict task routing & error guards",
            text: "A dedicated router picks the exact workflow (P&L, unit economics, 910.00 tax, what-if, POS mapping, honest refusal) and retrieves from 4,000+ curated cases via RAG; our SFT + DPO pack is prepared for future weight fine-tuning."
          },
          {
            stat: "3-Layer Engine",
            title: "Server code computes, AI explains",
            text: "Every total, duplicate filter, and break-even price runs in exact server math before generation, then a post-check verifies every quoted figure."
          }
        ],
        rows: [
          {
            topic: "Spreadsheet arithmetic",
            other: "Adds numbers in token prediction—quietly drifts by thousands on multi-row tables.",
            merux: "Computes every row, fee, discount, and return in exact integer server math."
          },
          {
            topic: "Profit vs Cash Flow",
            other: "Often subtracts inventory prepayments, equipment CapEx, or loan principal from net profit.",
            merux: "Separates P&L operating profit from Cash Flow outflows and flags cash gaps clearly."
          },
          {
            topic: "Local POS exports & taxes",
            other: "Misses Kaspi/Wolt fee rules, 3%/4% simplified tax reserves, cargo-by-weight, and mixed RU/KZ SKU labels.",
            merux: "Recognizes Kaspi, UMAG, Paloma365, iiko, 1C, MoySklad, and WB/Ozon columns and merges bilingual SKU aliases."
          },
          {
            topic: "Incomplete tables",
            other: "Assumes rough COGS or exchange rates to give a plausible-looking profit figure.",
            merux: "Stops profit calculation, states only verified turnover, and lists the exact missing fields."
          },
          {
            topic: "Business memory",
            other: "Starts every new thread blank—forgetting your tax rate, channel fees, and supplier costs.",
            merux: "Keeps your adaptive business profile and alerts you when supplier COGS quietly spikes across uploads."
          }
        ]
      },
      pulse: [
        ["< 3 sec", "Plain-text sale parsing"],
        ["QR & Cards", "Automatic fee tracking"],
        ["RU · KZ · EN", "Zero spreadsheet jargon"],
        ["Excel v1.1", "1-click workbook export"]
      ],
      diagExpLabel: "Interactive Diagnostic Scenarios",
      diagExpBadge: "Zero Fake Numbers",
      diagStepLabels: ["Inspects", "Uncovers", "Delivers"],
      diagScenarios: [
        {
          tab: "P&L vs Cash Flow",
          checks: "Revenue, COGS, stock prepayments, and capital expenses.",
          finds: "Why paper profit looks healthy while cash in the register feels tight.",
          result: "Clean separation between operating profit and real cash flow."
        },
        {
          tab: "Fees & Returns",
          checks: "Payment processing fees, reverse logistics, discounts, and cancellations.",
          finds: "Orders where delivery costs and commissions silently erase margin.",
          result: "A clear breakdown of hidden leaks across every sales channel."
        },
        {
          tab: "Weak SKUs",
          checks: "Unit margin and profit contribution for every product in your catalog.",
          finds: "Items selling at a loss or locking up working capital.",
          result: "An actionable shortlist to reprice, bundle, or discontinue."
        },
        {
          tab: "Data Hygiene",
          checks: "Duplicate rows, inconsistent SKU names, and register reconciliation.",
          finds: "Double-counted orders, split product labels, and unnoticed shortages.",
          result: "A clean, verified ledger without hours of manual spreadsheet checks."
        }
      ],
      heroDemos: [
        {
          chip: "Where am I losing money?",
          q: "Where am I losing money right now, and what earns the most?",
          head: "Personalized Diagnosis · Nov 2026",
          metrics: [
            ["Operating Profit", "₸16,190", "pos"],
            ["Fees + Refunds", "₸2,410", "warn"],
            ["Top Margin", "72% (Candles)", "pos"]
          ],
          note: "Handmade Candles drive 39% of your revenue at high margin. Watch out: Canvas Tote Bags are down to 6 units and need restocking."
        },
        {
          chip: "Log a QR sale",
          q: "Sold 3 candles at 6500 via QR, 500 discount",
          head: "Sale logged automatically",
          metrics: [
            ["Net Sale", "₸19,000", "pos"],
            ["Payment Fee (~0.95%)", "₸180", ""],
            ["Deal Profit", "₸13,420", "pos"]
          ],
          note: "Inventory updated for Handmade Candle (32 → 29 units). COGS of ₸5,400 applied automatically."
        },
        {
          chip: "What needs restocking?",
          q: "Check my inventory: what is running low?",
          head: "Inventory Restock Radar",
          metrics: [
            ["Low Stock Items", "1 item", "warn"],
            ["Total Stock Value", "₸237,450", ""],
            ["Suggested Order", "+15 units", "pos"]
          ],
          note: "Canvas Tote Bag is at 6 units (reorder level is 8). All other 4 catalog items are healthy."
        }
      ],
      s1Title: "Track sales like messaging a friend.",
      s1Text: "No hunting for columns or formulas. Simply write what happened today—Merux extracts the product, quantity, discount, and payment fee, then updates your inventory automatically.",
      s1Bullets: [
        "Understands natural language in Russian, Kazakh, and English",
        "Auto-deducts stock and calculates deal profit on the spot",
        "Logs refunds cleanly without overwriting historical sales"
      ],
      s1Cta: "Try logging a sale in chat",
      s1MockUser: "What Merux delivers for business owners",
      s1MockAi: "Verified financial clarity instead of manual spreadsheets:",
      s1MockKvs: [
        ["Deterministic Math", "Exact code engine — zero LLM guesswork"],
        ["P&L vs Cash Flow", "Spots cash gaps before they hurt"],
        ["Duplicate & Return Audit", "Tracks non-refundable delivery losses"],
        ["3 Languages + Excel", "RU / KZ / EN right from your phone"]
      ],
      s2Title: "Personalized business analyses in one click.",
      s2Text: "Not sure what to ask? Click a specialized analysis and Merux inspects your real margins, fees, returns, and stock—then gives you a clear weekly action plan.",
      s2Chips: ["Profit Report", "Fee & Refund Audit", "Best & Worst Products", "Restock Radar", "Weekly Action Plan"],
      s2Cta: "Run a live profit diagnosis",
      s2DiagTitle: "What Merux audits automatically",
      s2DiagRows: [
        ["Duplicate Orders & Rows", "Removed before totals are summed"],
        ["Returns & Delivery Loss", "Zeroes revenue, keeps delivery as loss"],
        ["Loss-Making SKUs & Channels", "Negative margin flagged immediately"],
        ["Inventory Prepayments & CapEx", "Separated into Net Cash Flow"]
      ],
      s2DiagCallout: "Every total is computed deterministically on the server—the AI explains verified facts instead of guessing numbers.",
      s3Title: "Built for real sellers, ready in three languages.",
      s3Text: "Tailored for everyday microbusinesses: local currency formatting, automatic payment fee tracking, three languages, plus 1-click export to Excel whenever you need a file.",
      s3Points: [
        ["Currency & payment fees built in", "Track QR/card commissions and payment mix automatically."],
        ["Zero accounting jargon", "Designed for busy owners who dislike complex spreadsheets."],
        ["Export to Excel v1.1 anytime", "All 4 localized .xlsx editions stay ready to download."]
      ],
      s3ExportTitle: "Need a file? Download the Excel edition",
      s3ExportDesc: "Merux runs on the exact same verified financial model as Merux Workbook v1.1.",
      closingTitle: "Ready to see what your business actually earns?",
      closingText: "Open your Merux workspace: upload your first spreadsheet or receipt, or tell the analyst about your business.",
      closingBtn: "Launch Merux Chat",
      footerNote: "Operational business intelligence · Not statutory tax or accounting software",
      backHome: "Home",
      liveSnapshot: "Live Business Snapshot",
      oneClickTitle: "1-Click Personalized Analyses",
      exportExcel: "View Report in Excel",
      manageData: "Transactions & Catalog",
      drawerTitle: "Transactions & Catalog",
      tabTx: "Transactions",
      tabCat: "Catalog",
      applyBtn: "Apply to Live Data",
      appliedBtn: "Applied ✓",
      signIn: "Sign In",
      signUp: "Sign Up",
      signOut: "Sign Out",
      authSignInTitle: "Sign in to Merux",
      authSignUpTitle: "Create Merux Account",
      authSub: "Save your sales, catalog, and AI history across devices.",
      authEmail: "Email",
      authPassword: "Password",
      authNoAccount: "Don't have an account?",
      authHaveAccount: "Already have an account?",
      authNotConfigured: "Cloud auth is not configured yet — you are running in local mode.",
      authCheckEmail: "Check your email to confirm your account, then sign in to Merux.",
      demoBanner: "Sign in to send AI requests and upload files",
      cloudSynced: "Synced to cloud",
      rateLimitMsg: (s) => `Too many requests. Please wait ${s}s and try again.`,
      fileTooBigMsg: "File exceeds the 10 MB limit.",
      fileTypeMsg: "Unsupported file type. Allowed: .csv, .xlsx, .pdf, .png, .jpg.",
      migratePrompt: "Your cloud workspace is empty. Migrate your current local data to the cloud or start clean?",
      migrateYes: "Migrate local data",
      migrateClean: "Start clean",
      resetDemo: "Clear Data",
      chatHeaderTitle: "Merux Analyst",
      chatHeaderSub: "Log sales in plain text or pick a 1-click analysis on the left",
      newChat: "New Chat",
      placeholder: "Ask a question, log a deal, or attach a file...",
      snapLabels: { rev: "Net Revenue", profit: "Operating Profit", fees: "Payment Fees", reorders: "Low Stock" },
      quickActions: [
        { id: "profit", label: "Full Profit Report" },
        { id: "fees", label: "Payment Fee & Refund Audit" },
        { id: "products", label: "Top & Weak Products" },
        { id: "restock", label: "What Needs Restocking?" },
        { id: "advice", label: "What Should I Fix This Week?" }
      ],
      composerChips: [
        "What can you do and how do I start?",
        "How do I upload a spreadsheet or receipt?",
        "How do you separate Net Profit from Cash Flow?"
      ],
      welcomeHtml: () => `
        <span class="ai-tag">Merux · AI Business Analyst</span>
        <div>Hi! I'm <strong>Merux</strong>, your AI profit and finance analyst. I clean spreadsheets (Excel/CSV), read receipt photos and PDFs, separate real Net Profit from Cash Flow gaps, flag duplicates and loss-making items, and export clean Excel reports.</div>
        <div style="margin-top:0.45rem;color:var(--ink-2);">Attach your first file below, type a transaction, or pick a question to begin.</div>
      `
    }
  };

  function defaultData(lang) {
    const businessName = lang === "KZ" ? "Менің бизнесім" : lang === "EN" ? "My Business" : "Мой бизнес";
    return {
      businessName,
      inventory: [],
      sales: [],
      returns: [],
      expenses: [],
      business_profile: null
    };
  }

  let lang = "RU";
  let heroDemoIdx = 0;
  let activeDiagIdx = 0;
  let data = null;
  let apiReady = false;
  let chatHistory = [];
  let drawerTab = "tx";
  const pendingUploads = new Map();
  let uploadSeq = 1;

  // Supabase Auth & Cloud Sync state
  let sbClient = null;
  let authUser = null;
  let accessToken = null;
  let authMode = "signin"; // "signin" | "signup"
  let syncTimer = null;
  let toastTimer = null;
  let planQuota = null;
  let isAdminOwner = false;
  let turnstileSiteKey = "";
  let turnstileToken = "";
  let turnstileWidgetId = null;
  let firstUploadTracked = false;

  const PRICING_COPY = {
    RU: {
      kicker: "Тарифы Merux",
      title: "Понятные лимиты для старта и масштабирования",
      sub: "Создайте аккаунт Standart для ежедневного контроля прибыли или подключите Pro для максимальных объёмов и глубокой аналитики.",
      trust: [
        "RLS-изоляция данных в Supabase",
        "Данные клиентов не обучают внешние модели",
        "Удаление облачного кабинета в 1 клик"
      ],
      cards: [
        {
          id: "standart",
          name: "Standart",
          tag: "Базовый аккаунт",
          sub: "Для ежедневного учёта и контроля маржи малого бизнеса.",
          featured: true,
          features: [
            "50 сообщений и 10 файлов в сутки",
            "Облачный кабинет с RLS-изоляцией и историей",
            "Адаптивная память магазина (SKU, POS, закупочные цены)",
            "Выгрузка чистых отчётов в Excel (.xlsx)"
          ],
          cta: "Создать аккаунт Standart",
          action: "standart"
        },
        {
          id: "pro",
          name: "Pro",
          tag: "В 5× больше лимитов",
          sub: "Для активных продавцов и компаний с регулярными выгрузками.",
          pro: true,
          features: [
            "В 5 раз больше использования (250 сообщений и 50 файлов в сутки)",
            "Расширенный Pro-движок и 2-shot финансовый RAG",
            "Глубокий разбор Cash Flow Bridge, дебиторки и 910.00",
            "Приоритетное подключение и сопровождение пилота"
          ],
          cta: "Открыть и запросить Pro",
          action: "pro"
        }
      ]
    },
    KZ: {
      kicker: "Merux тарифтері",
      title: "Бастау мен өсуге арналған түсінікті лимиттер",
      sub: "Күнделікті пайда бақылауы үшін Standart аккаунтын ашыңыз немесе үлкен көлем мен терең талдау үшін Pro қосыңыз.",
      trust: [
        "Supabase RLS деректер оқшаулауы",
        "Клиент деректері сыртқы модельдерді оқытпайды",
        "Бұлтты деректерді 1 батырмамен жою"
      ],
      cards: [
        {
          id: "standart",
          name: "Standart",
          tag: "Негізгі аккаунт",
          sub: "Күнделікті есеп пен маржаны бақылауға арналған.",
          featured: true,
          features: [
            "Күніне 50 хабарлама және 10 файл",
            "RLS қорғалған бұлтты кабинет және тарих",
            "Дүкен профилі (SKU, POS, сатып алу бағалары)",
            "Таза Excel (.xlsx) есебін жүктеу"
          ],
          cta: "Standart аккаунтын ашу",
          action: "standart"
        },
        {
          id: "pro",
          name: "Pro",
          tag: "5× көп мүмкіндік",
          sub: "Тұрақты үлкен есептер мен терең талдауға арналған.",
          pro: true,
          features: [
            "5 есе көп пайдалану лимиті (күніне 250 хабарлама және 50 файл)",
            "Кеңейтілген Pro-движок және 2-shot RAG",
            "Cash Flow Bridge, дебиторка және 910.00 терең талдауы",
            "Басымды қосу және пилоттық қолдау"
          ],
          cta: "Pro қосуға өтінім",
          action: "pro"
        }
      ]
    },
    EN: {
      kicker: "Merux Plans",
      title: "Clear daily limits built for small business owners",
      sub: "Create a Standart account for everyday profit tracking or step up to Pro for high-volume financial analytics.",
      trust: [
        "Supabase RLS row-level isolation",
        "Customer data never trains external models",
        "One-click cloud workspace deletion"
      ],
      cards: [
        {
          id: "standart",
          name: "Standart",
          tag: "Account plan",
          sub: "Built for everyday margin tracking and clean bookkeeping.",
          featured: true,
          features: [
            "50 chat messages & 10 file uploads per day",
            "Cloud workspace with Supabase RLS & chat history",
            "Adaptive shop memory (SKU aliases, POS, COGS baseline)",
            "Clean formula-safe Excel (.xlsx) exports"
          ],
          cta: "Create Standart Account",
          action: "standart"
        },
        {
          id: "pro",
          name: "Pro",
          tag: "5× higher limits",
          sub: "For busy merchants running frequent statements and scenarios.",
          pro: true,
          features: [
            "5× more daily usage (250 chat messages & 50 file uploads per day)",
            "Extended Pro engine + 2-shot financial RAG",
            "Deep Cash Flow Bridge, receivables & 910.00 planning",
            "Priority pilot onboarding & support"
          ],
          cta: "Open & Request Pro",
          action: "pro"
        }
      ]
    }
  };

  const LEGAL_DOCS = {
    RU: {
      privacy: {
        title: "Политика конфиденциальности Merux",
        html: `
          <div class="legal-note-banner">Пилотная редакция документа. Перед коммерческим масштабированием документ подлежит финальной юридической проверке с учётом Закона РК «О персональных данных и их защите».</div>
          <h3>1. Какие данные хранятся</h3>
          <p>При регистрации сохраняется ваш email (Supabase Auth) и данные рабочего пространства (JSON-структура сделок, профиля бизнеса и истории чата), изолированные на уровне строк БД (Row Level Security — доступ только по вашему JWT). Для контроля дневных гостевых лимитов IP-адрес хешируется с ежедневной солью (SHA-256) и в открытом виде в базе не хранится.</p>
          <h3>2. Обработка ИИ-провайдерами</h3>
          <p>Тексты запросов и извлечённые сводки передаются внешним API-провайдерам ИИ исключительно для формирования ответа в вашей сессии. Merux не использует ваши финансовые таблицы для обучения публичных моделей. Рекомендуем не загружать избыточные персональные данные клиентов (ИИН, номера карт).</p>
          <h3>3. Права пользователя и удаление данных</h3>
          <p>Вы можете в любой момент выгрузить данные в Excel (.xlsx) или полностью удалить облачное рабочее пространство кнопкой «Удалить облачные данные» в меню чата.</p>
        `
      },
      terms: {
        title: "Условия использования Merux",
        html: `
          <div class="legal-note-banner">Пилотная редакция. Используя Merux, вы соглашаетесь с правилами сервиса и дневными лимитами выбранного тарифа.</div>
          <h3>1. Доступ и тарифы</h3>
          <p>Для работы с ИИ-чатом и загрузки файлов требуется регистрация. После входа на тарифе Standart доступны дневные лимиты (50 сообщений и 10 файлов в сутки) и облачная синхронизация; тариф Pro (в 5 раз больше лимитов: 250 сообщений и 50 файлов в сутки) активируется по согласованию с командой Merux.</p>
          <h3>2. Ограничения и безопасность</h3>
          <p>Запрещены попытки обхода лимитов, автоматизированный парсинг, загрузка вредоносных архивов или файлов, нарушающих законодательство. Сервис применяет rate limiting и проверки целостности файлов.</p>
          <h3>3. Доступность сервиса</h3>
          <p>Сервис предоставляется по принципу «как есть» (as-is) в рамках пилотной и продуктовой эксплуатации.</p>
        `
      },
      disclaimer: {
        title: "Дисклеймер ИИ и налоговых расчётов",
        html: `
          <h3>1. Не является официальным бухгалтерским или налоговым ПО</h3>
          <p>Merux — инструмент операционной бизнес-аналитики. Расчёты P&amp;L, Cash Flow, юнит-экономики и налоговых резервов носят управленческий информационный характер и не заменяют бухгалтера или сдачу официальной налоговой отчётности.</p>
          <h3>2. Налоговые ставки в Казахстане (с 2026 года)</h3>
          <p>Базовая ставка по упрощённой декларации (форма 910.00) применяется к доходу без вычета расходов и может корректироваться местными маслихатами в пределах ±50% (от 2% до 6%, например 3% в Астане). Перед уплатой налогов всегда сверяйте актуальную ставку по вашему региону и ОКЭД на kgd.gov.kz или с бухгалтером.</p>
          <h3>3. Ответственность за исходные файлы</h3>
          <p>Точность расчётов напрямую зависит от полноты загружаемых данных (наличия себестоимости, статусов возвратов, комиссий и курса валют). При отсутствии критических полей Merux отказывается выдумывать прибыль.</p>
        `
      }
    },
    KZ: {
      privacy: {
        title: "Merux құпиялылық саясаты",
        html: `
          <div class="legal-note-banner">Пилоттық нұсқа. Коммерциялық кеңейту алдында ҚР «Дербес деректер және оларды қорғау туралы» Заңына сәйкес заңгер тексерісінен өтеді.</div>
          <h3>1. Қандай деректер сақталады</h3>
          <p>Тіркелген кезде email (Supabase Auth) және жұмыс кеңістігінің деректері сақталады; әр қолданушының деректері RLS (Row Level Security) арқылы оқшауланған. Қонақ лимиттері үшін IP-мекенжай тәуліктік тұзбен SHA-256 хештеледі және ашық түрде сақталмайды.</p>
          <h3>2. ЖИ-провайдерлер арқылы өңдеу</h3>
          <p>Сұраныстар тек ағымдағы жауапты дайындау үшін ЖИ API-ге жіберіледі. Клиенттердің қаржылық кестелері жалпы модельдерді оқытуға қолданылмайды.</p>
          <h3>3. Деректерді жою құқығы</h3>
          <p>Кез келген уақытта деректерді Excel-ге жүктеуге немесе «Бұлтты деректерді жою» батырмасы арқылы толық өшіруге болады.</p>
        `
      },
      terms: {
        title: "Merux пайдалану шарттары",
        html: `
          <div class="legal-note-banner">Пилоттық нұсқа. Merux қызметін пайдалану арқылы тариф лимиттері мен қауіпсіздік ережелеріне келісесіз.</div>
          <h3>1. Тарифтер мен лимиттер</h3>
          <p>ЖИ-чатпен жұмыс істеу және файл жүктеу үшін аккаунтқа кіру қажет. Standart аккаунтында күніне 50 хабарлама және 10 файл, сондай-ақ бұлтты сақтау ашылады; Pro тарифі (5 есе көп лимит: 250 хабарлама және 50 файл) сұраныс бойынша қосылады.</p>
          <h3>2. Қауіпсіздік талаптары</h3>
          <p>Лимиттерді айналып өту, автоматты парсинг және зиянды файлдарды жүктеуге тыйым салынады.</p>
        `
      },
      disclaimer: {
        title: "ЖИ және салық есептері бойынша ескерту",
        html: `
          <h3>1. Ресми бухгалтерлік бағдарлама емес</h3>
          <p>Merux — операциялық бизнес-аналитика құралы. P&amp;L, Cash Flow және салық резерві есептері тек басқарушылық бағалау ретінде беріледі және ресми салық есептілігін алмастырмайды.</p>
          <h3>2. ҚР 2026 жылғы 910.00 салық мөлшерлемелері</h3>
          <p>Жеңілдетілген декларация бойынша базалық мөлшерлеме кірістен (шығындарды шегермей) есептеледі және өңірлік мәслихат шешімімен ±50% (2%–6%) өзгеруі мүмкін. Ресми төлем алдында kgd.gov.kz немесе бухгалтер арқылы нақтылаңыз.</p>
        `
      }
    },
    EN: {
      privacy: {
        title: "Merux Privacy Policy",
        html: `
          <div class="legal-note-banner">Pilot edition. Final legal review will be completed prior to full commercial billing launch.</div>
          <h3>1. Data We Store</h3>
          <p>When you sign up, we store your email (Supabase Auth) and workspace JSON isolated via Postgres Row Level Security (accessible strictly with your verified JWT). Guest rate counters use daily salted SHA-256 IP hashes—raw guest IP addresses are never persisted in Postgres.</p>
          <h3>2. AI Processing</h3>
          <p>Query context and deterministic summaries are sent to external AI APIs solely to generate responses in your session. Merux does not use your uploaded financial data to train external models.</p>
          <h3>3. Export &amp; Right to Erasure</h3>
          <p>You can export your workspace to Excel (.xlsx) or permanently erase your cloud workspace at any time via “Delete Cloud Data” in the sidebar.</p>
        `
      },
      terms: {
        title: "Merux Terms of Use",
        html: `
          <div class="legal-note-banner">Pilot edition. By using Merux you agree to fair usage limits and security policies.</div>
          <h3>1. Access &amp; Daily Quotas</h3>
          <p>An account is required to send AI queries and upload files. Standart accounts include 50 chat messages and 10 file uploads per day with cloud sync; Pro (5× higher limits: 250 messages and 50 files per day) is enabled upon request.</p>
          <h3>2. Acceptable Use</h3>
          <p>Automated scraping, quota evasion, and malicious archive/file uploads are prohibited and enforced via rate limiting and strict file validation.</p>
        `
      },
      disclaimer: {
        title: "AI & Tax Estimate Disclaimer",
        html: `
          <h3>1. Operational Analytics Only</h3>
          <p>Merux provides operational management analytics (P&amp;L, Cash Flow, SKU margins, tax reserves) and is not statutory accounting software or legal/tax filing advice.</p>
          <h3>2. Kazakhstan 2026 Simplified Tax Rules</h3>
          <p>Simplified declaration (Form 910.00) rates apply to gross revenue without expense deductions and may vary by region (±50% maslikhat adjustment, 2%–6%). Always confirm your applicable regional rate with a qualified accountant or kgd.gov.kz.</p>
        `
      }
    }
  };

  function collectClientMeta() {
    try {
      const sw = window.screen?.width || window.innerWidth || 0;
      const sh = window.screen?.height || window.innerHeight || 0;
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      const ref = String(document.referrer || "").slice(0, 140);
      return { screen: sw && sh ? `${sw}×${sh}` : "", tz, ref };
    } catch (_) {
      return {};
    }
  }

  function trackEvent(eventName) {
    try {
      const headers = { "Content-Type": "application/json" };
      if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
      fetch("/api/event", {
        method: "POST",
        headers,
        body: JSON.stringify({ event: eventName, lang, meta: collectClientMeta() }),
        keepalive: true
      }).catch(() => {});
    } catch (_) {}
  }

  function initTurnstile(siteKey) {
    turnstileSiteKey = String(siteKey || "").trim();
    if (!turnstileSiteKey) return;
    if (document.getElementById("cf-turnstile-script")) return;
    const mount = () => {
      const host = document.getElementById("turnstile-host");
      if (!host || !window.turnstile || turnstileWidgetId !== null) return;
      try {
        turnstileWidgetId = window.turnstile.render(host, {
          sitekey: turnstileSiteKey,
          appearance: "interaction-only",
          callback: (tok) => { turnstileToken = tok || ""; },
          "expired-callback": () => { turnstileToken = ""; },
          "error-callback": () => { turnstileToken = ""; }
        });
      } catch (_) {}
    };
    const s = document.createElement("script");
    s.id = "cf-turnstile-script";
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.defer = true;
    s.onload = mount;
    document.head.appendChild(s);
  }

  function resetTurnstileWidget() {
    turnstileToken = "";
    if (window.turnstile && turnstileWidgetId !== null) {
      try { window.turnstile.reset(turnstileWidgetId); } catch (_) {}
    }
  }

  function openLegalModal(docKey) {
    const docs = LEGAL_DOCS[lang] || LEGAL_DOCS.RU;
    const doc = docs[docKey] || docs.privacy;
    const titleEl = document.getElementById("legal-modal-title");
    const bodyEl = document.getElementById("legal-modal-body");
    const modal = document.getElementById("legal-modal");
    const backdrop = document.getElementById("legal-backdrop");
    if (!modal || !backdrop || !titleEl || !bodyEl) return;
    titleEl.textContent = doc.title;
    bodyEl.innerHTML = doc.html;
    backdrop.hidden = false;
    modal.hidden = false;
  }

  function closeLegalModal() {
    const modal = document.getElementById("legal-modal");
    const backdrop = document.getElementById("legal-backdrop");
    if (modal) modal.hidden = true;
    if (backdrop) backdrop.hidden = true;
  }

  function renderPricing() {
    const el = document.getElementById("pricing-content");
    if (!el) return;
    const p = PRICING_COPY[lang] || PRICING_COPY.RU;
    el.innerHTML = `
      <div class="pricing-head">
        <span class="compare-kicker">${esc(p.kicker)}</span>
        <h2 id="pricing-title">${esc(p.title)}</h2>
        <p>${esc(p.sub)}</p>
      </div>
      <div class="pricing-grid">
        ${p.cards.map((card) => `
          <article class="pricing-card${card.featured ? " featured" : ""}${card.pro ? " pro-card" : ""}">
            <div class="pricing-card-head">
              <h3>${esc(card.name)}</h3>
              <span class="pricing-tag">${esc(card.tag)}</span>
            </div>
            <p class="pricing-sub">${esc(card.sub)}</p>
            <ul class="pricing-list">
              ${card.features.map((f) => `<li>${esc(f)}</li>`).join("")}
            </ul>
            <button type="button" class="btn ${card.pro ? "btn-light" : card.featured ? "btn-primary" : "btn-outline"} pricing-cta" data-pricing-cta="${esc(card.action)}">${esc(card.cta)}</button>
          </article>
        `).join("")}
      </div>
      <div class="pricing-trust-strip">
        ${p.trust.map((item) => `<span>✓ ${esc(item)}</span>`).join("")}
      </div>
    `;
  }

  async function deleteCloudWorkspace() {
    if (!authUser || !accessToken) return;
    const confirmMsg =
      lang === "KZ"
        ? "Бұлтты жұмыс кеңістігіндегі барлық деректер мен чат тарихын жоюға сенімдісіз бе?"
        : lang === "EN"
        ? "Permanently delete your cloud workspace data and chat history?"
        : "Удалить все данные вашего облачного кабинета и историю чата безвозвратно?";
    if (!window.confirm(confirmMsg)) return;
    try {
      const res = await apiFetch("/api/workspace", { method: "DELETE" });
      if (!res.ok) throw new Error("delete_failed");
      localStorage.removeItem(storageKey(lang));
      data = loadData(lang);
      cloudVersion = null;
      renderSidebar();
      resetChatThread();
      const doneMsg =
        lang === "KZ"
          ? "Бұлтты деректер жойылды."
          : lang === "EN"
          ? "Cloud workspace data deleted."
          : "Облачные данные удалены.";
      showToast(doneMsg);
    } catch (_) {
      showToast(lang === "EN" ? "Could not delete cloud data." : "Не удалось удалить облачные данные.", true);
    }
  }

  function updateAdminEntryVisibility() {
    const btn = document.getElementById("btn-open-admin");
    if (!btn) return;
    const show = Boolean(isAdminOwner && authUser && accessToken);
    btn.hidden = !show;
    btn.style.display = show ? "" : "none";
    const lbl = document.getElementById("lbl-open-admin");
    if (lbl) {
      lbl.textContent = lang === "KZ" ? "Админ-панель" : lang === "EN" ? "Admin Panel" : "Админ-панель";
    }
  }

  function isPlanPending() {
    return Boolean(authUser && accessToken && planQuota && planQuota.tier === "pending" && !isAdminOwner);
  }

  function pendingApprovalCopy() {
    if (lang === "KZ") {
      return {
        badge: "Тексеруде",
        title: "Тарифті мақұлдауды күтуде",
        body: "Сіз сайттың барлық бөлімдерін еркін қарай аласыз. ЖИ-чат пен файлдарды талдау әкімші Standart немесе Pro тарифін белсендірген соң бірден ашылады."
      };
    }
    if (lang === "EN") {
      return {
        badge: "Pending",
        title: "Awaiting plan approval",
        body: "You can freely browse all sections of the site. AI chat and file analysis will unlock as soon as the administrator approves your Standart or Pro plan."
      };
    }
    return {
      badge: "Ожидает",
      title: "Ожидает одобрения тарифа",
      body: "Вы можете свободно просматривать все вкладки и разделы сайта. ИИ-чат и анализ файлов откроются сразу после одобрения тарифа Standart или Pro администратором."
    };
  }

  function syncPendingChatLock() {
    const pending = isPlanPending();
    const banner = document.getElementById("pending-approval-banner");
    const chatInput = document.getElementById("chat-input");
    const uploadBtn = document.getElementById("btn-upload-file");
    const sendBtn = document.querySelector("#chat-form .send-btn");
    if (banner) {
      if (pending) {
        const c = pendingApprovalCopy();
        banner.innerHTML = `<strong>${esc(c.title)}</strong><span>${esc(c.body)}</span>`;
        banner.hidden = false;
      } else {
        banner.hidden = true;
      }
    }
    if (chatInput) chatInput.disabled = pending;
    if (uploadBtn) uploadBtn.disabled = pending;
    if (sendBtn) sendBtn.disabled = pending;
  }

  function renderPlanQuota() {
    const box = document.getElementById("plan-quota-box");
    syncPendingChatLock();
    if (!box) return;
    if (!planQuota || !planQuota.signedIn || (!planQuota.remainingPct && !planQuota.usagePct)) {
      box.hidden = true;
      return;
    }
    if (planQuota.tier === "pending" && !isAdminOwner) {
      const c = pendingApprovalCopy();
      box.hidden = false;
      box.innerHTML = `
        <div class="plan-quota-head">
          <span>${esc(c.title)}</span>
          <span class="plan-badge pending">${esc(c.badge)}</span>
        </div>
        <div class="quota-pending-note">${esc(c.body)}</div>
      `;
      return;
    }
    const isPro = planQuota.tier === "pro";
    const planLabel = isPro ? "Pro" : "Standart";
    const titleTxt = lang === "KZ" ? "Тариф · Usage" : lang === "EN" ? "Plan · Usage" : "Тариф · Usage";
    const chatLbl = lang === "KZ" ? "Хабарламалар" : lang === "EN" ? "Messages" : "Сообщения";
    const uploadLbl = lang === "KZ" ? "Файлдар" : lang === "EN" ? "Files" : "Файлы";

    const getRemainingPct = (kind) => {
      if (planQuota.remainingPct && typeof planQuota.remainingPct[kind] === "number") {
        return planQuota.remainingPct[kind];
      }
      const used = Number(planQuota.usagePct?.[kind] || 0);
      return Math.max(0, 100 - used);
    };

    // Countdown display from 100% down to 0%
    const rowHtml = (label, rawRemPct) => {
      const pct = Math.max(0, Math.min(100, Math.round(Number(rawRemPct) || 0)));
      const cls = pct <= 0 ? "full" : pct <= 20 ? "warn" : "";
      return `
        <div class="quota-row">
          <div class="quota-row-meta">
            <span>${esc(label)}</span>
            <strong class="${cls}">${pct}%</strong>
          </div>
          <div class="quota-bar"><div class="quota-bar-fill ${cls}" style="width:${pct}%"></div></div>
        </div>
      `;
    };

    const badgeCls = isPro ? " pro" : "";
    box.hidden = false;
    box.innerHTML = `
      <div class="plan-quota-head">
        <span>${esc(titleTxt)}</span>
        <span class="plan-badge${badgeCls}">${esc(planLabel)}</span>
      </div>
      ${rowHtml(chatLbl, getRemainingPct("chat"))}
      ${rowHtml(uploadLbl, getRemainingPct("upload"))}
    `;
  }

  function isGuestQuotaExhausted(kind) {
    if (authUser && accessToken) return false;
    if (!planQuota || !planQuota.remainingPct) return false;
    if (kind === "all") {
      return Number(planQuota.remainingPct.chat) <= 0 && Number(planQuota.remainingPct.upload) <= 0;
    }
    return Number(planQuota.remainingPct[kind]) <= 0;
  }

  function guestLimitModalSub(kind) {
    if (lang === "KZ") {
      if (kind === "upload") return "Кірусіз файл жүктеу лимиті таусылды. Жалғастыру үшін кіріңіз немесе Standart аккаунтын тіркеңіз.";
      if (kind === "chat") return "Кірусіз хабарлама лимиті таусылды. Жалғастыру үшін кіріңіз немесе Standart аккаунтын тіркеңіз.";
      return "Қонақ режимінің барлық лимиттері таусылды. Жалғастыру үшін кіріңіз немесе Standart аккаунтын тіркеңіз.";
    }
    if (lang === "EN") {
      if (kind === "upload") return "Guest file upload limit reached. Sign in or create a Standart account to continue.";
      if (kind === "chat") return "Guest message limit reached. Sign in or create a Standart account to continue.";
      return "All guest limits have been used. Sign in or create a Standart account to continue.";
    }
    if (kind === "upload") return "Лимит загрузки файлов без входа исчерпан. Войдите или зарегистрируйте аккаунт Standart, чтобы продолжить.";
    if (kind === "chat") return "Лимит сообщений без входа исчерпан. Войдите или зарегистрируйте аккаунт Standart, чтобы продолжить.";
    return "Все бесплатные гостевые лимиты исчерпаны. Войдите или создайте аккаунт Standart, чтобы продолжить работу.";
  }

  function promptGuestAuthForLimit(kind, customMsg = "") {
    const subMsg = customMsg || guestLimitModalSub(kind);
    showToast(subMsg, true);
    openAuthModal("signup", subMsg);
  }

  function maybePromptOnGuestLimitReached(quota, kind = "chat") {
    if (!quota || quota.signedIn || (authUser && accessToken)) return;
    const remChat = Number(quota.remainingPct?.chat ?? 100);
    const remUpload = Number(quota.remainingPct?.upload ?? 100);
    const hitChat = kind === "chat" && remChat <= 0;
    const hitUpload = kind === "upload" && remUpload <= 0;
    if (hitChat || hitUpload) {
      const hitKind = remChat <= 0 && remUpload <= 0 ? "all" : (hitUpload ? "upload" : "chat");
      setTimeout(() => {
        const modal = document.getElementById("auth-modal");
        if (!authUser && modal && modal.hidden) {
          promptGuestAuthForLimit(hitKind);
        }
      }, 1100);
    }
  }

  function requireSignedInForAction() {
    if (authUser && accessToken) {
      if (isPlanPending()) {
        showToast(pendingApprovalCopy().body, true);
        return false;
      }
      return true;
    }
    const msg = lang === "KZ"
      ? "Сұраныс жіберу үшін аккаунтқа кіріңіз немесе тіркеліңіз"
      : lang === "EN"
      ? "Please sign in or create an account to use Merux"
      : "Войдите или создайте аккаунт, чтобы отправлять запросы в Merux";
    showToast(msg, true);
    openAuthModal("signin");
    return false;
  }

  async function loadPlanLimits() {
    try {
      const res = await apiFetch("/api/limits");
      if (!res.ok) {
        isAdminOwner = false;
        updateAdminEntryVisibility();
        return;
      }
      const j = await res.json();
      isAdminOwner = Boolean(j?.isOwner && authUser && accessToken);
      updateAdminEntryVisibility();
      if (j?.quota) {
        planQuota = j.quota;
        renderPlanQuota();
      }
    } catch (_) {
      isAdminOwner = false;
      updateAdminEntryVisibility();
    }
  }

  function showToast(msg, isWarn = false) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.className = `toast${isWarn ? " toast-warn" : ""}`;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
  }

  async function apiFetch(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (accessToken) {
      headers["Authorization"] = `Bearer ${accessToken}`;
    } else if (turnstileSiteKey && turnstileToken && (url === "/api/chat" || url === "/api/upload")) {
      headers["X-Turnstile-Token"] = turnstileToken;
    }
    const res = await fetch(url, { ...options, headers });
    if (!accessToken && turnstileSiteKey && (url === "/api/chat" || url === "/api/upload")) {
      resetTurnstileWidget();
    }
    if (res.status === 403) {
      try {
        const j = await res.clone().json();
        if (j.code === "plan_pending_approval") {
          showToast(j.error || pendingApprovalCopy().body, true);
          loadPlanLimits();
        } else if (j.code === "bot_detected" && j.error) {
          showToast(j.error, true);
        }
      } catch (_) {}
    }
    if (res.status === 429) {
      let sec = 60;
      let customErr = null;
      try {
        const j = await res.clone().json();
        if (j.retryAfterSec) sec = j.retryAfterSec;
        if (j.quota) {
          planQuota = j.quota;
          renderPlanQuota();
        }
        if (j.code === "quota_exceeded" && j.error) customErr = j.error;
      } catch (_) {}
      showToast(customErr || COPY[lang].rateLimitMsg(sec), true);
    } else if (res.status === 413) {
      showToast(COPY[lang].fileTooBigMsg, true);
    } else if (res.status === 415) {
      showToast(COPY[lang].fileTypeMsg, true);
    }
    return res;
  }

  let cloudVersion = null;

  function scheduleCloudSync() {
    if (!accessToken || !authUser) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      try {
        const body = { data, chat_history: chatHistory.slice(-20), lang: lang.toLowerCase() };
        if (Number.isInteger(cloudVersion) && cloudVersion >= 1) body.version = cloudVersion;
        const res = await apiFetch("/api/workspace", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
        if (res.ok) {
          const out = await res.json().catch(() => ({}));
          if (Number.isInteger(out.version)) cloudVersion = out.version;
          const syncEl = document.querySelector(".auth-banner-sync");
          if (syncEl) syncEl.textContent = COPY[lang].cloudSynced;
        } else if (res.status === 409) {
          showToast(lang === "KZ" ? "Деректер басқа қойындыда жаңартылды. Бетті жаңартыңыз." : lang === "EN" ? "Workspace was updated in another tab. Refresh to sync." : "Данные обновлены в другой вкладке. Обновите страницу.", true);
        }
      } catch (_) {}
    }, 800);
  }

  function esc(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function fmtKzt(v) {
    const n = Number(v) || 0;
    const s = Math.abs(Math.round(n)).toLocaleString("en-US");
    return (n < 0 ? "-" : "") + "₸" + s;
  }

  function storageKey(l) {
    return `merux_data_v3_${l}`;
  }

  function loadData(l) {
    const raw = localStorage.getItem(storageKey(l));
    if (raw) {
      try { return JSON.parse(raw); } catch (_) {}
    }
    return defaultData(l);
  }

  function saveData() {
    localStorage.setItem(storageKey(lang), JSON.stringify(data));
    scheduleCloudSync();
  }

  function computeMetrics() {
    const invMap = new Map();
    const products = data.inventory.map((p) => {
      const rec = { ...p, sold: 0, restocked: 0, rev: 0, cogs: 0, profit: 0, onHand: 0, low: false };
      invMap.set(p.name, rec);
      return rec;
    });

    let grossRev = 0, paidCogs = 0, fees = 0, pendingRev = 0, kaspiRev = 0, paidCount = 0;
    for (const s of data.sales) {
      const inv = invMap.get(s.product);
      const net = s.qty * s.price - (s.discount || 0);
      const ucost = s.costOverride !== null && s.costOverride !== undefined ? s.costOverride : (inv ? inv.cost : 0);
      const cogs = s.qty * ucost;
      if (s.paid) {
        grossRev += net;
        paidCogs += cogs;
        fees += s.fee || 0;
        paidCount += 1;
        if (/qr|kaspi/i.test(String(s.method))) kaspiRev += net;
        if (inv) {
          inv.sold += s.qty;
          inv.rev += net;
          inv.cogs += cogs;
          inv.profit += (net - cogs - (s.fee || 0));
        }
      } else {
        pendingRev += net;
      }
    }

    let refunds = 0, restockedCogs = 0;
    for (const r of data.returns) {
      refunds += r.amount || 0;
      const inv = invMap.get(r.product);
      if (r.restock && inv) {
        inv.restocked += r.qty;
        restockedCogs += r.qty * inv.cost;
      }
    }

    let stockVal = 0;
    const lowStock = [];
    for (const p of products) {
      p.onHand = p.open + p.stockIn + p.restocked + (p.adj || 0) - p.sold;
      p.low = p.onHand <= p.reorder;
      stockVal += p.onHand * p.cost;
      if (p.low) lowStock.push(p);
    }

    let paidExp = 0;
    const expByCat = {};
    for (const e of data.expenses) {
      if (e.paid) {
        paidExp += e.amount;
        expByCat[e.cat] = (expByCat[e.cat] || 0) + e.amount;
      }
    }

    const netRev = grossRev - refunds;
    const netCogs = paidCogs - restockedCogs;
    const grossProfit = netRev - netCogs;
    const opResult = grossProfit - (paidExp + fees);
    const grossMarginPct = netRev > 0 ? ((grossProfit / netRev) * 100).toFixed(1) : "0.0";
    const kaspiSharePct = grossRev > 0 ? ((kaspiRev / grossRev) * 100).toFixed(1) : "0.0";

    const ranked = [...products].sort((a, b) => b.profit - a.profit);
    return {
      grossRev, refunds, netRev, netCogs, grossProfit, paidExp, fees, opResult,
      pendingRev, paidCount, stockVal, lowStock, grossMarginPct, kaspiSharePct,
      ranked, expByCat, products
    };
  }

  // ==================== LANDING RENDER ====================
  function renderLanding() {
    const c = COPY[lang];
    document.documentElement.lang = c.htmlLang;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.dataset.i18n;
      if (c[k]) el.textContent = c[k];
    });
    document.getElementById("nav-cta").textContent = c.navCta;

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.lang === lang));
    });

    // Qwen Hero Omnibox & Quick Pills
    const omniInput = document.getElementById("hero-omnibox-input");
    if (omniInput) omniInput.placeholder = c.heroOmniboxPlaceholder;
    const upLbl = document.getElementById("hero-upload-label");
    if (upLbl) upLbl.textContent = c.heroUploadLabel;

    const quickPillsEl = document.getElementById("hero-quick-pills");
    if (quickPillsEl) {
      quickPillsEl.innerHTML = c.heroDemos.map((d) => `
        <button type="button" class="hero-pill" data-hero-prompt="${esc(d.q)}">${esc(d.chip)}</button>
      `).join("");
    }

    // Qwen Tabbed Showcase headers & tabs
    const expTitle = document.getElementById("explore-title");
    if (expTitle) expTitle.textContent = c.exploreTitle;
    const expSub = document.getElementById("explore-sub");
    if (expSub) expSub.textContent = c.exploreSub;
    c.qTabs.forEach((lbl, idx) => {
      const t = document.getElementById(`qtab-${idx}`);
      if (t) t.textContent = lbl;
    });

    // Panel 2: Upload Demo Card
    const s4Title = document.getElementById("s4-title");
    if (s4Title) s4Title.textContent = c.s4Title;
    const s4Text = document.getElementById("s4-text");
    if (s4Text) s4Text.textContent = c.s4Text;
    const s4Cta = document.getElementById("s4-cta");
    if (s4Cta) s4Cta.textContent = c.s4Cta;
    const s4List = document.getElementById("s4-list");
    if (s4List) s4List.innerHTML = c.s4Bullets.map((b) => `<li>${CHECK_SVG}<span>${esc(b)}</span></li>`).join("");
    const s4Demo = document.getElementById("s4-demo");
    if (s4Demo) {
      const fTitle = lang === "KZ" ? "Қолдау көрсетілетін форматтар мен қорғаныс" : lang === "EN" ? "Supported Formats & Data Safety" : "Поддерживаемые форматы и защита";
      const fBadge = lang === "KZ" ? "10 МБ дейін" : lang === "EN" ? "Up to 10 MB" : "До 10 МБ";
      const fNote = lang === "KZ"
        ? "Алдымен алдын ала қарау көрсетіледі — деректер тек сіз растағаннан кейін қосылады. Әр аккаунт RLS арқылы оқшауланған."
        : lang === "EN"
        ? "Preview before apply — nothing is saved until you confirm. Every workspace is strictly isolated via Row Level Security."
        : "Сначала показываем предпросмотр — данные сохраняются только после вашего подтверждения. Каждый аккаунт изолирован через RLS.";
      s4Demo.innerHTML = `
        <div class="upload-demo-file"><span>${esc(fTitle)}</span><span class="stage-status">${esc(fBadge)}</span></div>
        <div class="ai-card-metrics" style="margin:0;">
          <div class="ai-metric"><span>${esc(lang === "KZ" ? "Кестелер" : lang === "EN" ? "Spreadsheets" : "Таблицы")}</span><strong class="pos">.CSV · .XLSX</strong></div>
          <div class="ai-metric"><span>${esc(lang === "KZ" ? "Құжаттар" : lang === "EN" ? "Documents" : "Документы")}</span><strong class="pos">.PDF</strong></div>
          <div class="ai-metric"><span>${esc(lang === "KZ" ? "Чек фотосы" : lang === "EN" ? "Receipts" : "Фото чеков")}</span><strong class="pos">.PNG · .JPG</strong></div>
        </div>
        <div class="upload-anomaly">${esc(fNote)}</div>
      `;
    }

    // Bento Highlights
    const bentoEl = document.getElementById("bento-grid");
    if (bentoEl) {
      bentoEl.innerHTML = c.bento.map((b) => `
        <article class="bento-card${b.dark ? " bento-dark" : ""}">
          <div class="bento-stat">${esc(b.stat)}</div>
          <div>
            <h3>${esc(b.title)}</h3>
            <p>${esc(b.text)}</p>
          </div>
        </article>
      `).join("");
    }

    // Competitive Advantage & Model Training Comparison
    const compareEl = document.getElementById("compare-content");
    if (compareEl && c.compareSection) {
      const cmp = c.compareSection;
      compareEl.innerHTML = `
        <div class="compare-head">
          <span class="compare-kicker">${esc(cmp.kicker)}</span>
          <h2 id="compare-title">${esc(cmp.title)}</h2>
          <p>${esc(cmp.sub)}</p>
        </div>
        <div class="compare-grid">
          ${cmp.trainCards.map((tc) => `
            <article class="compare-train-card">
              <div class="compare-train-num">${esc(tc.stat)}</div>
              <h3>${esc(tc.title)}</h3>
              <p>${esc(tc.text)}</p>
            </article>
          `).join("")}
        </div>
        <div class="compare-table-wrap">
          <div class="compare-table-head">
            <span>${esc(cmp.colTopic)}</span>
            <span>${esc(cmp.colOther)}</span>
            <span>${esc(cmp.colMerux)}</span>
          </div>
          ${cmp.rows.map((row) => `
            <div class="compare-row">
              <div class="compare-row-topic">${esc(row.topic)}</div>
              <div class="compare-row-other" data-other-label="${esc(cmp.colOther)}">${esc(row.other)}</div>
              <div class="compare-row-merux" data-merux-label="${esc(cmp.colMerux)}">${esc(row.merux)}</div>
            </div>
          `).join("")}
        </div>
      `;
    }

    // Pulse strip
    document.getElementById("pulse-strip").innerHTML = c.pulse.map(([k, v]) => `
      <div class="pulse-item"><strong>${esc(k)}</strong><span>${esc(v)}</span></div>
    `).join("");

    // Showcase 1
    document.getElementById("s1-list").innerHTML = c.s1Bullets.map((b) => `<li>${CHECK_SVG}<span>${esc(b)}</span></li>`).join("");
    document.getElementById("s1-mock").innerHTML = `
      <div class="mock-bubble-u">${esc(c.s1MockUser)}</div>
      <div class="mock-bubble-a">
        <strong>${esc(c.s1MockAi)}</strong>
        <div class="mock-kv-grid">
          ${c.s1MockKvs.map(([k, v]) => `<div class="mock-kv"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join("")}
        </div>
      </div>
    `;

    // Showcase 2
    document.getElementById("s2-chips").innerHTML = c.s2Chips.map((ch) => `<span class="analysis-pill">${esc(ch)}</span>`).join("");
    document.getElementById("s2-diagnostic").innerHTML = `
      <h3>${esc(c.s2DiagTitle)}</h3>
      ${c.s2DiagRows.map(([k, v]) => `<div class="diag-row"><span>${esc(k)}</span><span class="diag-num">${esc(v)}</span></div>`).join("")}
      <div class="diag-callout">${esc(c.s2DiagCallout)}</div>
    `;
    renderDiagExplorer();
    renderPricing();

    // Showcase 3
    document.getElementById("s3-points").innerHTML = c.s3Points.map(([t, d]) => `
      <div class="local-point"><strong>${esc(t)}</strong><span>${esc(d)}</span></div>
    `).join("");
    document.getElementById("s3-export").innerHTML = `
      <h3>${esc(c.s3ExportTitle)}</h3>
      <p>${esc(c.s3ExportDesc)}</p>
      <div class="export-list">
        <a class="export-file" href="../profit_analytics_microbiz_tracker_v1.1_RU.xlsx" download="Merux_Template_v1.1_RU.xlsx">
          <span>Merux Шаблон v1.1 · Русский</span><span class="export-tag">KZT .xlsx</span>
        </a>
        <a class="export-file" href="../profit_analytics_microbiz_tracker_v1.1_KZ.xlsx" download="Merux_Template_v1.1_KZ.xlsx">
          <span>Merux Үлгі v1.1 · Қазақша</span><span class="export-tag">KZT .xlsx</span>
        </a>
        <a class="export-file" href="../profit_analytics_microbiz_tracker_v1.1_EN.xlsx" download="Merux_Template_v1.1_EN.xlsx">
          <span>Merux Workbook v1.1 · English</span><span class="export-tag">KZT .xlsx</span>
        </a>
        <a class="export-file" href="../profit_analytics_microbiz_tracker_v1.1_US_Etsy.xlsx" download="Merux_Template_v1.1_USD.xlsx">
          <span>Merux Workbook v1.1 · International</span><span class="export-tag">USD .xlsx</span>
        </a>
      </div>
    `;
  }

  // ==================== CHAT WORKSPACE RENDER ====================
  function renderAuthBanner() {
    const c = COPY[lang];
    const banner = document.getElementById("auth-banner");
    renderPlanQuota();
    updateAdminEntryVisibility();
    const navAuth = document.getElementById("btn-nav-auth");
    if (navAuth) {
      navAuth.textContent = authUser ? authUser.email.split("@")[0] : c.signIn;
    }
    const delWsBtn = document.getElementById("btn-delete-workspace");
    if (delWsBtn) {
      delWsBtn.hidden = !(authUser && accessToken);
    }
    if (!banner) return;
    if (authUser) {
      banner.innerHTML = `
        <div class="auth-banner-user" title="${esc(authUser.email)}">${esc(authUser.email)}</div>
        <div class="auth-banner-sync">${esc(c.cloudSynced)}</div>
        <button type="button" class="btn-subtle" id="btn-sign-out">${esc(c.signOut)}</button>
      `;
    } else {
      banner.innerHTML = `
        <div class="auth-banner-text">${esc(c.demoBanner)}</div>
        <button type="button" class="btn-subtle" id="btn-sidebar-auth">${esc(c.signIn)}</button>
      `;
    }
  }

  function renderSidebar() {
    const c = COPY[lang];
    const m = computeMetrics();
    renderAuthBanner();
    const snapName = document.getElementById("snap-business-name");
    if (snapName) snapName.textContent = data.businessName;
    document.getElementById("chat-header-sub").textContent = c.chatHeaderSub;
    document.getElementById("chat-input").placeholder = c.placeholder;

    const snapGrid = document.getElementById("snap-grid");
    if (snapGrid) {
      snapGrid.innerHTML = `
        <div class="snap-tile"><span>${esc(c.snapLabels.rev)}</span><strong>${fmtKzt(m.netRev)}</strong></div>
        <div class="snap-tile"><span>${esc(c.snapLabels.profit)}</span><strong>${fmtKzt(m.opResult)}</strong></div>
        <div class="snap-tile"><span>${esc(c.snapLabels.fees)}</span><strong>${fmtKzt(m.fees)}</strong></div>
        <div class="snap-tile ${m.lowStock.length ? "alert" : ""}"><span>${esc(c.snapLabels.reorders)}</span><strong>${m.lowStock.length}</strong></div>
      `;
    }

    document.getElementById("quick-actions").innerHTML = c.quickActions.map((qa) => `
      <button type="button" class="quick-btn" data-analysis="${qa.id}">${esc(qa.label)}</button>
    `).join("");

    document.getElementById("composer-suggestions").innerHTML = c.composerChips.map((txt) => `
      <button type="button" class="suggestion-chip" data-suggest="${esc(txt)}">${esc(txt)}</button>
    `).join("");
  }

  function renderDiagExplorer() {
    const c = COPY[lang];
    const pillsEl = document.getElementById("diag-exp-pills");
    const flowEl = document.getElementById("diag-exp-flow");
    if (!pillsEl || !flowEl || !c.diagScenarios) return;

    const lblEl = document.getElementById("diag-exp-label");
    const badgeEl = document.getElementById("diag-exp-badge");
    if (lblEl) lblEl.textContent = c.diagExpLabel;
    if (badgeEl) badgeEl.textContent = c.diagExpBadge;

    if (activeDiagIdx >= c.diagScenarios.length) activeDiagIdx = 0;
    const sc = c.diagScenarios[activeDiagIdx];

    pillsEl.innerHTML = c.diagScenarios.map((item, idx) => `
      <button type="button" class="diag-exp-pill${idx === activeDiagIdx ? " active" : ""}" role="tab" aria-selected="${idx === activeDiagIdx ? "true" : "false"}" data-diag-idx="${idx}">${esc(item.tab)}</button>
    `).join("");

    pillsEl.querySelectorAll("[data-diag-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeDiagIdx = Number(btn.getAttribute("data-diag-idx")) || 0;
        renderDiagExplorer();
    renderPricing();
      });
    });

    flowEl.innerHTML = `
      <div class="diag-step">
        <span class="diag-step-kicker">${esc(c.diagStepLabels[0])}</span>
        <p>${esc(sc.checks)}</p>
      </div>
      <div class="diag-step">
        <span class="diag-step-kicker">${esc(c.diagStepLabels[1])}</span>
        <p>${esc(sc.finds)}</p>
      </div>
      <div class="diag-step outcome">
        <span class="diag-step-kicker">${esc(c.diagStepLabels[2])}</span>
        <p>${esc(sc.result)}</p>
      </div>
    `;
  }

  function appendMsg(role, html) {
    const box = document.getElementById("chat-messages");
    const div = document.createElement("div");
    div.className = `msg msg-${role}`;
    div.innerHTML = `<div class="msg-bubble">${html}</div>`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    return div;
  }

  function appendAiWithThinking(html) {
    const lbl = lang === "KZ" ? "Талдау жүргізілуде..." : lang === "EN" ? "Analyzing..." : "Анализирую...";
    const node = appendMsg("ai", `<div class="thinking-line"><span class="thinking-bar" aria-hidden="true"></span><span>${lbl}</span></div>`);
    setTimeout(() => {
      node.querySelector(".msg-bubble").innerHTML = html;
      const box = document.getElementById("chat-messages");
      box.scrollTop = box.scrollHeight;
    }, 280);
  }

  function pushHistory(role, content) {
    const clean = String(content || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (!clean) return;
    chatHistory.push({ role, content: clean.slice(0, 700) });
    if (chatHistory.length > 20) chatHistory = chatHistory.slice(-20);
    scheduleCloudSync();
  }

  function resetChatThread() {
    const c = COPY[lang];
    const m = computeMetrics();
    chatHistory = [];
    document.getElementById("chat-messages").innerHTML = "";
    appendMsg("ai", c.welcomeHtml(data.businessName, fmtKzt(m.opResult)));
  }

  // ==================== PERSONALIZED AI ENGINE ====================
  function runAnalysis(id) {
    if (!requireSignedInForAction()) return;
    if (!data.sales.length && !data.expenses.length && !data.inventory.length) {
      const emptyMsg = lang === "KZ"
        ? "Жұмыс кеңістігі әзірге бос. Төмендегі скрепка арқылы Excel/CSV немесе чек жүктеңіз, не алғашқы сатылым/шығыныңызды жазыңыз — мен бірден нақты талдау жасаймын."
        : lang === "EN"
        ? "Your workspace is clean and ready. Attach an Excel/CSV file or receipt below, or type your first sale/expense — I'll run the analysis right away."
        : "Рабочее пространство пока чистое. Загрузите первую таблицу (Excel/CSV) или чек через скрепку ниже, либо напишите о продажах и расходах в чат — я сразу сделаю точный разбор.";
      return `<span class="ai-tag">Merux</span><div>${emptyMsg}</div>`;
    }
    const m = computeMetrics();
    const top = m.ranked[0];
    const worst = m.ranked[m.ranked.length - 1];
    const topExp = Object.entries(m.expByCat).sort((a, b) => b[1] - a[1])[0];

    if (id === "profit") {
      const title = lang === "KZ" ? "Толық пайда есебі" : lang === "EN" ? "Full Profit Report" : "Полный отчёт по прибыли";
      const insight = lang === "KZ"
        ? `Жалпы маржаңыз <strong>${m.grossMarginPct}%</strong> — микробизнес үшін өте жақсы көрсеткіш. Ең ірі шығын бабы: <strong>${esc(topExp?.[0] || "—")} (${fmtKzt(topExp?.[1] || 0)})</strong>.`
        : lang === "EN"
        ? `Your gross margin is <strong>${m.grossMarginPct}%</strong>, which is strong for a microbusiness. Your biggest operating expense is <strong>${esc(topExp?.[0] || "—")} (${fmtKzt(topExp?.[1] || 0)})</strong>.`
        : `Ваша валовая маржа — <strong>${m.grossMarginPct}%</strong>, это сильный показатель для микробизнеса. Крупнейшая статья расходов: <strong>${esc(topExp?.[0] || "—")} (${fmtKzt(topExp?.[1] || 0)})</strong>.`;
      return `
        <span class="ai-tag">${title}</span>
        <div class="ai-card-metrics">
          <div class="ai-metric"><span>Net Revenue</span><strong>${fmtKzt(m.netRev)}</strong></div>
          <div class="ai-metric"><span>Net COGS</span><strong>${fmtKzt(m.netCogs)}</strong></div>
          <div class="ai-metric"><span>Expenses + Fees</span><strong>${fmtKzt(m.paidExp + m.fees)}</strong></div>
          <div class="ai-metric"><span>Operating Result</span><strong class="pos">${fmtKzt(m.opResult)}</strong></div>
        </div>
        <div>${insight}</div>
      `;
    }

    if (id === "fees") {
      const title = lang === "KZ" ? "Төлем комиссиясы және қайтару аудиті" : lang === "EN" ? "Payment Fee & Refund Audit" : "Аудит комиссий и возвратов";
      const totalLeak = m.fees + m.refunds;
      const body = lang === "KZ"
        ? `QR төлемдер жалпы сатылымның <strong>${m.kaspiSharePct}%</strong>-ын құрайды. Тікелей комиссиялар мен қайтаруларға <strong>${fmtKzt(totalLeak)}</strong> кетті. Күтілудегі сатылымдар (<strong>${fmtKzt(m.pendingRev)}</strong>) әлі түсімге түспеген — клиенттерге еске салу жіберіңіз.`
        : lang === "EN"
        ? `QR payments account for <strong>${m.kaspiSharePct}%</strong> of your paid sales. Fees plus refunds reduced cash flow by <strong>${fmtKzt(totalLeak)}</strong>. You also have <strong>${fmtKzt(m.pendingRev)}</strong> in Pending sales—follow up to convert them.`
        : `QR-оплаты составляют <strong>${m.kaspiSharePct}%</strong> от всей выручки. На комиссии и возвраты ушло <strong>${fmtKzt(totalLeak)}</strong>. Плюс у вас зависло <strong>${fmtKzt(m.pendingRev)}</strong> в статусе «В ожидании» — напомните клиентам об оплате.`;
      return `
        <span class="ai-tag warn">${title}</span>
        <div class="ai-card-metrics">
          <div class="ai-metric"><span>Payment Fees</span><strong>${fmtKzt(m.fees)}</strong></div>
          <div class="ai-metric"><span>Refunds</span><strong class="warn">${fmtKzt(m.refunds)}</strong></div>
          <div class="ai-metric"><span>Pending Sales</span><strong>${fmtKzt(m.pendingRev)}</strong></div>
        </div>
        <div>${body}</div>
      `;
    }

    if (id === "products") {
      const title = lang === "KZ" ? "Топ және әлсіз тауарлар" : lang === "EN" ? "Top & Weak Products" : "Топ и слабые товары";
      const maxP = Math.max(1, ...m.ranked.map((p) => Math.max(0, p.profit)));
      const bars = m.ranked.map((p) => {
        const pct = Math.max(4, Math.round((Math.max(0, p.profit) / maxP) * 100));
        return `
          <div class="ai-bar-row">
            <span><strong>${esc(p.name)}</strong></span>
            <div class="ai-bar-track"><div class="ai-bar-fill" style="width:${pct}%"></div></div>
            <span class="ai-bar-val">${fmtKzt(p.profit)}</span>
          </div>
        `;
      }).join("");
      return `
        <span class="ai-tag">${title}</span>
        <div><strong>#1:</strong> ${esc(top.name)} (${fmtKzt(top.profit)}) · <strong>Lowest:</strong> ${esc(worst.name)} (${fmtKzt(worst.profit)})</div>
        <div class="ai-bars">${bars}</div>
      `;
    }

    if (id === "restock") {
      const title = lang === "KZ" ? "Қойма радары" : lang === "EN" ? "Inventory Restock Radar" : "Радар дозакупа склада";
      if (!m.lowStock.length) {
        return `<span class="ai-tag">${title}</span><div>All items are above their reorder threshold. Total stock value: <strong>${fmtKzt(m.stockVal)}</strong>.</div>`;
      }
      const list = m.lowStock.map((p) => `<li><strong>${esc(p.name)}</strong> — ${p.onHand} left (reorder level: ${p.reorder}). Suggested restock: <strong>+${Math.max(10, p.reorder * 2 - p.onHand)}</strong> units.</li>`).join("");
      return `
        <span class="ai-tag warn">${title}</span>
        <div class="ai-card-metrics">
          <div class="ai-metric"><span>Low Stock Alerts</span><strong class="warn">${m.lowStock.length}</strong></div>
          <div class="ai-metric"><span>Total Stock Value</span><strong>${fmtKzt(m.stockVal)}</strong></div>
        </div>
        <ul class="ai-list">${list}</ul>
      `;
    }

    // Default: Weekly action plan ("advice")
    const title = lang === "KZ" ? "Осы аптаға арналған 3 қадам" : lang === "EN" ? "3-Step Weekly Action Plan" : "План действий на эту неделю";
    return `
      <span class="ai-tag">${title}</span>
      <ul class="ai-list">
        <li><strong>Push your #1 margin winner:</strong> ${esc(top.name)} generated <strong>${fmtKzt(top.profit)}</strong> net profit. Feature it in 2 Reels/Stories this week.</li>
        <li><strong>Collect pending revenue:</strong> Follow up on <strong>${fmtKzt(m.pendingRev)}</strong> in pending orders to immediately boost cash flow.</li>
        <li><strong>Prevent stockouts:</strong> ${m.lowStock.length ? `Reorder <strong>${esc(m.lowStock[0].name)}</strong> (${m.lowStock[0].onHand} units remaining).` : "Your inventory levels are healthy across all SKUs."}</li>
      </ul>
    `;
  }

  function applyAiActions(actions) {
    if (!Array.isArray(actions) || !actions.length) return false;
    let changed = false;
    for (const act of actions) {
      if (act.type === "sale" && (act.qty > 0 || act.price > 0)) {
        const prod = data.inventory.find((p) => p.name.toLowerCase() === String(act.product || "").toLowerCase()) || data.inventory[0];
        const qty = Number(act.qty) || 1;
        const price = Number(act.price) || (prod ? prod.defaultPrice || prod.cost * 2 : 0);
        const discount = Number(act.discount) || 0;
        const method = act.method || "QR Payment";
        const net = qty * price - discount;
        const fee = act.fee !== undefined ? Number(act.fee) : (String(method).toLowerCase().includes("kaspi") ? Math.round(net * 0.0095) : 0);
        data.sales.push({
          date: act.date || new Date().toISOString().slice(0, 10),
          product: prod ? prod.name : String(act.product || "Item"),
          qty, price, discount, costOverride: null, fee, paid: true, method
        });
        changed = true;
      } else if (act.type === "update_last_sale" && data.sales.length) {
        const last = data.sales[data.sales.length - 1];
        if (act.price !== undefined) last.price = Number(act.price);
        if (act.qty !== undefined) last.qty = Number(act.qty);
        if (act.discount !== undefined) last.discount = Number(act.discount);
        if (act.fee !== undefined) last.fee = Number(act.fee);
        if (act.method) last.method = act.method;
        changed = true;
      } else if (act.type === "expense" && act.amount > 0) {
        data.expenses.push({ date: act.date || new Date().toISOString().slice(0, 10), cat: act.cat || "Other", amount: Number(act.amount), paid: true });
        changed = true;
      } else if (act.type === "update_last_expense" && data.expenses.length) {
        const last = data.expenses[data.expenses.length - 1];
        if (act.amount !== undefined) last.amount = Number(act.amount);
        if (act.cat) last.cat = act.cat;
        changed = true;
      } else if (act.type === "return" && act.amount >= 0) {
        const prod = data.inventory.find((p) => p.name.toLowerCase() === String(act.product || "").toLowerCase()) || data.inventory[0];
        data.returns.push({
          date: act.date || new Date().toISOString().slice(0, 10),
          product: prod ? prod.name : String(act.product || "Item"),
          qty: Number(act.qty) || 1,
          amount: Number(act.amount),
          restock: act.restock !== false
        });
        changed = true;
      }
    }
    if (changed) {
      saveData();
      renderSidebar();
      if (!document.getElementById("data-drawer").hidden) renderDrawer();
    }
    return changed;
  }

  async function handleUserMessage(rawText) {
    const text = rawText.trim();
    if (!text) return;
    if (!requireSignedInForAction()) {
      const chatIn = document.getElementById("chat-input");
      if (chatIn && !chatIn.value) chatIn.value = text;
      return;
    }
    appendMsg("user", esc(text));
    const priorHistory = chatHistory.slice(-10);
    pushHistory("user", text);

  let meruStateTimer = null;
  function setMeruState(state, autoResetMs = 0) {
    const el = document.getElementById("meru-mascot");
    if (!el) return;
    clearTimeout(meruStateTimer);
    el.setAttribute("data-state", state);
    if (autoResetMs > 0) {
      meruStateTimer = setTimeout(() => el.setAttribute("data-state", "idle"), autoResetMs);
    }
  }

  function formatAiReplyHtml(raw) {
    return esc(String(raw || ""))
      .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br/>");
  }

  function isZeroHighlightValue(val) {
    const s = String(val ?? "").trim();
    if (!s || s === "—" || s === "-" || /^n\/?a$/i.test(s)) return true;
    const stripped = s
      .replace(/[₸$€£%,+\-−\s\u00a0]/g, "")
      .replace(/(kzt|usd|eur|rub|тг|тенге|теңге|тиын)/gi, "");
    if (!stripped) return true;
    const num = Number(stripped);
    return Number.isFinite(num) && num === 0;
  }

  function buildHighlightsHtml(highlights) {
    if (!Array.isArray(highlights) || !highlights.length) return "";
    const meaningful = highlights.filter((h) => h && h.label && !isZeroHighlightValue(h.value));
    if (!meaningful.length) return "";
    return `<div class="ai-card-metrics">${meaningful.slice(0, 4).map((h) => `
      <div class="ai-metric"><span>${esc(h.label)}</span><strong class="${h.tone === "pos" ? "pos" : h.tone === "warn" ? "warn" : ""}">${esc(h.value)}</strong></div>
    `).join("")}</div>`;
  }

  // Try live Merux AI backend first when connected (progressive SSE streaming with JSON fallback)
    if (apiReady) {
      setMeruState("thinking");
      const lbl = lang === "KZ" ? "Талдау жүргізілуде..." : lang === "EN" ? "Analyzing..." : "Анализирую...";
      const node = appendMsg("ai", `<div class="thinking-line"><span class="thinking-bar" aria-hidden="true"></span><span>${lbl}</span></div>`);
      try {
        const res = await apiFetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "text/event-stream"
          },
          body: JSON.stringify({ message: text, lang, data, metrics: computeMetrics(), history: priorHistory, stream: true })
        });
        if (res.status === 401) {
          setMeruState("alert", 3500);
          node.remove();
          requireSignedInForAction();
          return;
        }
        if (res.status === 429) {
          setMeruState("alert", 4000);
          let errMsg = "";
          let needAuth = false;
          try {
            const j = await res.json();
            if (j.quota) { planQuota = j.quota; renderPlanQuota(); }
            if ((j.code === "quota_exceeded" || j.code === "guest_quota_exceeded") && j.error) errMsg = j.error;
            if (j.requireAuth || j.code === "guest_quota_exceeded") needAuth = true;
          } catch (_) {}
          if (errMsg) {
            node.querySelector(".msg-bubble").innerHTML = `<span class="ai-tag warn">Merux</span><div>${esc(errMsg)}</div>`;
          } else {
            node.remove();
          }
          if (needAuth) {
            promptGuestAuthForLimit("chat", errMsg);
          }
          return;
        }

        const ct = String(res.headers.get("content-type") || "");
        if (ct.includes("text/event-stream") && res.body) {
          const bubble = node.querySelector(".msg-bubble");
          const box = document.getElementById("chat-messages");
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let sseBuf = "";
          let streamedReply = "";
          let replyEl = null;
          let currentEvent = "message";
          let finalized = false;

          const ensureStreamDom = () => {
            if (!replyEl) {
              bubble.innerHTML = `<span class="ai-tag">Merux</span><div class="stream-highlights"></div><div class="stream-reply streaming-caret"></div>`;
              replyEl = bubble.querySelector(".stream-reply");
            }
          };

          const handleSsePacket = (evtName, rawData) => {
            let pkt = {};
            try { pkt = JSON.parse(rawData); } catch (_) { return; }

            if (evtName === "delta" && typeof pkt.delta === "string" && pkt.delta.length > 0) {
              ensureStreamDom();
              streamedReply += pkt.delta;
              replyEl.innerHTML = formatAiReplyHtml(streamedReply);
              const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 140;
              if (nearBottom) box.scrollTop = box.scrollHeight;
            } else if (evtName === "done") {
              finalized = true;
              if (pkt.quota) { planQuota = pkt.quota; renderPlanQuota(); }
              const finalReply = pkt.reply || streamedReply || "";
              const updated = applyAiActions(pkt.actions);
              const updatedTxt = lang === "KZ" ? "Деректер жаңартылды" : lang === "EN" ? "Data Updated" : "Данные обновлены";
              const tagText = updated ? `Merux · ${updatedTxt}` : "Merux";
              const hlHtml = buildHighlightsHtml(pkt.highlights);
              bubble.innerHTML = `<span class="ai-tag">${esc(tagText)}</span>${hlHtml}<div class="stream-reply">${formatAiReplyHtml(finalReply)}</div>`;
              const hasWarn = Array.isArray(pkt.highlights) && pkt.highlights.some((h) => h.tone === "warn");
              if (pkt.business_profile && typeof pkt.business_profile === "object") {
                data.business_profile = pkt.business_profile;
                saveData();
              }
              setMeruState(hasWarn ? "alert" : "positive", 3800);
              pushHistory("assistant", finalReply);
              box.scrollTop = box.scrollHeight;
              maybePromptOnGuestLimitReached(pkt.quota, "chat");
            } else if (evtName === "error") {
              finalized = true;
              setMeruState("alert", 4500);
              bubble.innerHTML = `<span class="ai-tag warn">Merux</span><div>${esc(pkt.error || "Service temporarily unavailable.")}</div>`;
            }
          };

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            sseBuf += decoder.decode(value, { stream: true });
            let nlIdx;
            while ((nlIdx = sseBuf.indexOf("\n")) !== -1) {
              const line = sseBuf.slice(0, nlIdx).replace(/\r$/, "");
              sseBuf = sseBuf.slice(nlIdx + 1);
              if (line.startsWith("event:")) {
                currentEvent = line.slice(6).trim();
              } else if (line.startsWith("data:")) {
                handleSsePacket(currentEvent, line.slice(5).trim());
                currentEvent = "message";
              }
            }
          }

          if (finalized) return;
          if (streamedReply) {
            if (replyEl) replyEl.classList.remove("streaming-caret");
            setMeruState("positive", 3800);
            pushHistory("assistant", streamedReply);
            return;
          }
          setMeruState("idle");
          node.remove();
          return;
        }

        const payload = await res.json();
        if (payload.quota) { planQuota = payload.quota; renderPlanQuota(); }
        if (payload.mode === "live") {
          if (payload.business_profile && typeof payload.business_profile === "object") {
            data.business_profile = payload.business_profile;
            saveData();
          }
          const updated = applyAiActions(payload.actions);
          const updatedTxt = lang === "KZ" ? "Деректер жаңартылды" : lang === "EN" ? "Data Updated" : "Данные обновлены";
          const tagText = updated ? `Merux · ${updatedTxt}` : "Merux";
          const hlHtml = buildHighlightsHtml(payload.highlights);
          const replyHtml = formatAiReplyHtml(payload.reply || "");
          node.querySelector(".msg-bubble").innerHTML = `<span class="ai-tag">${esc(tagText)}</span>${hlHtml}<div>${replyHtml}</div>`;
          const hasWarn = Array.isArray(payload.highlights) && payload.highlights.some((h) => h.tone === "warn");
          setMeruState(hasWarn ? "alert" : "positive", 3800);
          pushHistory("assistant", payload.reply || "");
          const box = document.getElementById("chat-messages");
          box.scrollTop = box.scrollHeight;
          maybePromptOnGuestLimitReached(payload.quota, "chat");
          return;
        }
        if (payload.mode === "error" || payload.mode === "unavailable") {
          setMeruState("alert", 4500);
          node.querySelector(".msg-bubble").innerHTML = `<span class="ai-tag warn">Merux</span><div>${esc(payload.error)}</div>`;
          return;
        }
        maybePromptOnGuestLimitReached(payload.quota, "chat");
        setMeruState("idle");
        node.remove();
      } catch (_) {
        setMeruState("idle");
        node.remove();
      }
    }

    const lower = text.toLowerCase();

    // 1. Detect natural-language SALE logging
    const isSale = /(продал|продаж|саттым|сатылым|sold|sale)/i.test(lower);
    const isExpense = /(расход|потратил|купил рекламу|шығын|жұмсадым|spent|expense|paid for)/i.test(lower);
    const isReturn = /(возврат|вернул|қайтару|қайтарды|return|refund)/i.test(lower);
    const nums = (text.match(/\d+(?:[.,]\d+)?/g) || []).map((n) => Number(n.replace(",", ".")));

    if (isSale && nums.length >= 1) {
      const matchedProd = data.inventory.find((p) =>
        p.name.toLowerCase().includes(lower) || p.aliases.some((a) => lower.includes(a))
      ) || data.inventory[1] || data.inventory[0];

      let qty = 1, price = matchedProd.defaultPrice || matchedProd.cost * 2, discount = 0;
      if (nums.length >= 2) {
        qty = nums[0] < 100 ? nums[0] : 1;
        price = nums[0] < 100 ? nums[1] : nums[0];
        if (nums.length >= 3 && /(скид|жеңіл|disc)/i.test(lower)) discount = nums[2];
      } else if (nums[0] < 100) {
        qty = nums[0];
      } else {
        price = nums[0];
      }

      const isKaspi = /kaspi|каспи|qr/i.test(lower);
      const net = qty * price - discount;
      const fee = isKaspi ? Math.round(net * 0.0095) : 0;
      const method = isKaspi ? "QR Payment" : (lang === "EN" ? "Cash" : lang === "KZ" ? "Қолма-қол" : "Наличные");

      data.sales.push({
        date: "2026-11-28",
        product: matchedProd.name,
        qty, price, discount, costOverride: null, fee, paid: true, method
      });
      saveData();
      renderSidebar();

      const dealProfit = net - qty * matchedProd.cost - fee;
      const tag = lang === "KZ" ? "Сатылым тіркелді" : lang === "EN" ? "Sale Logged" : "Продажа записана";
      appendMsg("ai", `
        <span class="ai-tag">${tag}</span>
        <div><strong>${esc(matchedProd.name)}</strong> × ${qty} (${esc(method)})</div>
        <div class="ai-card-metrics">
          <div class="ai-metric"><span>Net Sale</span><strong>${fmtKzt(net)}</strong></div>
          <div class="ai-metric"><span>Fee</span><strong>${fmtKzt(fee)}</strong></div>
          <div class="ai-metric"><span>Deal Profit</span><strong class="pos">+${fmtKzt(dealProfit)}</strong></div>
        </div>
        <div>Your live sidebar snapshot and inventory have been updated automatically.</div>
      `);
      return;
    }

    // 2. Detect natural-language EXPENSE logging
    if (isExpense && nums.length >= 1) {
      const amount = Math.max(...nums);
      const cat = /реклам|таргет|ads|market|жарнама/i.test(lower)
        ? (lang === "EN" ? "Marketing" : "Маркетинг")
        : /достав|курьер|жеткіз|deliver/i.test(lower)
        ? (lang === "EN" ? "Transport" : lang === "KZ" ? "Жеткізу" : "Доставка")
        : (lang === "EN" ? "Other" : lang === "KZ" ? "Басқа" : "Прочее");

      data.expenses.push({ cat, amount, paid: true });
      saveData();
      renderSidebar();
      const m = computeMetrics();
      const tag = lang === "KZ" ? "Шығын тіркелді" : lang === "EN" ? "Expense Logged" : "Расход записан";
      appendMsg("ai", `
        <span class="ai-tag warn">${tag}</span>
        <div>Added <strong>${fmtKzt(amount)}</strong> under <strong>${esc(cat)}</strong>.</div>
        <div class="ai-card-metrics">
          <div class="ai-metric"><span>New Operating Result</span><strong>${fmtKzt(m.opResult)}</strong></div>
          <div class="ai-metric"><span>Total Paid Expenses</span><strong>${fmtKzt(m.paidExp)}</strong></div>
        </div>
      `);
      return;
    }

    // 3. Detect natural-language RETURN logging
    if (isReturn && nums.length >= 1) {
      const matchedProd = data.inventory.find((p) =>
        p.aliases.some((a) => lower.includes(a))
      ) || data.inventory[2] || data.inventory[0];
      const qty = nums.length >= 2 && nums[0] < 50 ? nums[0] : 1;
      const amount = nums.length >= 2 ? nums[1] : (nums[0] >= 50 ? nums[0] : matchedProd.defaultPrice);

      data.returns.push({ date: "2026-11-28", product: matchedProd.name, qty, amount, restock: true });
      saveData();
      renderSidebar();
      const m = computeMetrics();
      const tag = lang === "KZ" ? "Қайтару тіркелді" : lang === "EN" ? "Return Logged" : "Возврат оформлен";
      appendMsg("ai", `
        <span class="ai-tag warn">${tag}</span>
        <div>Refunded <strong>${fmtKzt(amount)}</strong> for <strong>${esc(matchedProd.name)}</strong> (×${qty}) and restocked inventory automatically.</div>
        <div class="ai-card-metrics">
          <div class="ai-metric"><span>Net Revenue</span><strong>${fmtKzt(m.netRev)}</strong></div>
          <div class="ai-metric"><span>Operating Result</span><strong>${fmtKzt(m.opResult)}</strong></div>
        </div>
      `);
      return;
    }

    // 4. Route analytical questions
    if (/kaspi|каспи|комисс|fee|возврат|refund|теряю|жоғалт|losing/i.test(lower)) {
      appendAiWithThinking(runAnalysis("fees"));
    } else if (/склад|дозакуп|остат|қойма|тапсырыс|restock|inventory|low/i.test(lower)) {
      appendAiWithThinking(runAnalysis("restock"));
    } else if (/топ|лучш|слаб|товар|тауар|best|worst|product/i.test(lower)) {
      appendAiWithThinking(runAnalysis("products"));
    } else if (/совет|план|улучш|кеңес|fix|week|advice/i.test(lower)) {
      appendAiWithThinking(runAnalysis("advice"));
    } else {
      appendAiWithThinking(runAnalysis("profit"));
    }
  }

  // ==================== VIEW SWITCHING & EVENTS ====================
  function openChat(autoAction) {
    document.getElementById("view-landing").hidden = true;
    document.getElementById("view-chat").hidden = false;
    renderSidebar();
    trackEvent("chat_opened");
    if (!document.getElementById("chat-messages").children.length) {
      resetChatThread();
    }
    if (autoAction === "profit") {
      appendMsg("ai", runAnalysis("profit"));
    } else if (autoAction === "log") {
      document.getElementById("chat-input").value = COPY[lang].composerChips[0];
      document.getElementById("chat-input").focus();
    }
    window.scrollTo({ top: 0 });
  }

  function openLanding() {
    document.getElementById("view-chat").hidden = true;
    document.getElementById("view-landing").hidden = false;
    document.getElementById("chat-sidebar").classList.remove("open");
    renderLanding();
    window.scrollTo({ top: 0 });
  }

  function switchLanguage(newLang) {
    lang = newLang;
    data = loadData(lang);
    renderLanding();
    renderSidebar();
    if (!document.getElementById("view-chat").hidden) {
      resetChatThread();
    }
  }

  // ==================== LIVE EXPORT (.XLSX) ====================
  async function exportLiveWorkbook() {
    const btn = document.getElementById("btn-export-live");
    if (btn) btn.disabled = true;
    try {
      const res = await apiFetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, data, metrics: computeMetrics() })
      });
      if (res.status === 429) return;
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `merux_live_export_${lang}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      trackEvent("export_xlsx");
    } catch (_) {
      appendMsg("ai", `<span class="ai-tag warn">Merux</span><div>Could not generate .xlsx export. Please try again.</div>`);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // ==================== MULTIMODAL FILE UPLOAD ====================
  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || "");
        const comma = res.indexOf(",");
        resolve(comma !== -1 ? res.slice(comma + 1) : res);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function handleFileUpload(file) {
    if (!file) return;
    if (!requireSignedInForAction()) return;
    const c = COPY[lang];
    appendMsg("user", `${esc(file.name)} (${Math.max(1, Math.round(file.size / 1024))} KB)`);
    const lbl = lang === "KZ" ? "Файл өңделуде..." : lang === "EN" ? "Analyzing file..." : "Анализирую файл...";
    setMeruState("thinking");
    const node = appendMsg("ai", `<div class="thinking-line"><span class="thinking-bar" aria-hidden="true"></span><span>${lbl}</span></div>`);

    try {
      const fd = new FormData();
      fd.append("lang", lang);
      fd.append("data", JSON.stringify(data));
      fd.append("file", file, file.name);
      const res = await apiFetch("/api/upload", {
        method: "POST",
        body: fd
      });
      if (res.status === 401) {
        setMeruState("alert", 3500);
        node.remove();
        requireSignedInForAction();
        return;
      }
      if (res.status === 429 || res.status === 413 || res.status === 415) {
        setMeruState("alert", 4000);
        let errMsg = "";
        let needAuth = false;
        try {
          const j = await res.json();
          if (j.quota) { planQuota = j.quota; renderPlanQuota(); }
          if (j.error) errMsg = j.error;
          if (res.status === 429 && (j.requireAuth || j.code === "guest_quota_exceeded")) needAuth = true;
        } catch (_) {}
        if (errMsg) {
          node.querySelector(".msg-bubble").innerHTML = `<span class="ai-tag warn">Merux</span><div>${esc(errMsg)}</div>`;
        } else {
          node.remove();
        }
        if (needAuth) {
          promptGuestAuthForLimit("upload", errMsg);
        }
        return;
      }
      const payload = await res.json();
      if (payload.quota) {
        planQuota = payload.quota;
        renderPlanQuota();
      }
      if (!res.ok || payload.error) {
        setMeruState("alert", 4500);
        node.querySelector(".msg-bubble").innerHTML = `<span class="ai-tag warn">Merux</span><div>${esc(payload.error || "Upload failed")}</div>`;
        return;
      }
      if (payload.business_profile && typeof payload.business_profile === "object") {
        data.business_profile = payload.business_profile;
        saveData();
      }
      setMeruState(Array.isArray(payload.anomalies) && payload.anomalies.length ? "alert" : "positive", 4000);

      const actions = Array.isArray(payload.extracted_actions) ? payload.extracted_actions : [];
      const uid = `up-${uploadSeq++}`;
      if (actions.length) pendingUploads.set(uid, actions);

      const hlHtml = buildHighlightsHtml(payload.highlights);

      const listHtml = actions.length
        ? `<ul class="upload-actions-list">${actions.slice(0, 8).map((a) => {
            const desc = a.type === "sale"
              ? `${a.product || "Sale"} × ${a.qty || 1} (${a.method || "QR Payment"})`
              : a.type === "expense"
              ? `${a.cat || "Expense"}`
              : `Return: ${a.product || "Item"} × ${a.qty || 1}`;
            const amt = a.type === "sale" ? (Number(a.qty || 1) * Number(a.price || 0) - Number(a.discount || 0)) : Number(a.amount || 0);
            return `<li><span><strong>${esc(a.type.toUpperCase())}</strong> · ${esc(desc)}</span><strong class="ai-bar-val">${fmtKzt(amt)}</strong></li>`;
          }).join("")}${actions.length > 8 ? `<li><span>+${actions.length - 8} more items...</span><span></span></li>` : ""}</ul>`
        : "";

      const anomHtml = Array.isArray(payload.anomalies) && payload.anomalies.length
        ? payload.anomalies.map((an) => `<div class="upload-anomaly">${esc(an)}</div>`).join("")
        : "";

      const applyHtml = actions.length
        ? `<button type="button" class="btn-apply-upload" data-apply-upload="${uid}">${esc(c.applyBtn)} (${actions.length})</button>`
        : "";

      node.querySelector(".msg-bubble").innerHTML = `
        <span class="ai-tag">Merux · ${esc(file.name)}</span>
        ${hlHtml}
        <div>${esc(payload.summary || "").replace(/\n/g, "<br/>")}</div>
        ${listHtml}
        ${anomHtml}
        ${applyHtml}
      `;
      pushHistory("assistant", `Analyzed uploaded file ${file.name}: ${payload.summary || ""}`);
      const box = document.getElementById("chat-messages");
      box.scrollTop = box.scrollHeight;
      if (!firstUploadTracked) {
        firstUploadTracked = true;
        trackEvent("first_upload_completed");
      }
      maybePromptOnGuestLimitReached(payload.quota, "upload");
    } catch (_) {
      node.querySelector(".msg-bubble").innerHTML = `<span class="ai-tag warn">Merux</span><div>Could not process the uploaded file.</div>`;
    }
  }

  // ==================== TRANSACTIONS & CATALOG DRAWER ====================
  function openDrawer(tab = drawerTab) {
    drawerTab = tab;
    document.getElementById("drawer-backdrop").hidden = false;
    document.getElementById("data-drawer").hidden = false;
    renderDrawer();
  }

  function closeDrawer() {
    document.getElementById("drawer-backdrop").hidden = true;
    document.getElementById("data-drawer").hidden = true;
  }

  function renderDrawer() {
    document.querySelectorAll("[data-drawer-tab]").forEach((btn) => {
      btn.setAttribute("aria-selected", String(btn.dataset.drawerTab === drawerTab));
    });
    const body = document.getElementById("drawer-body");

    if (drawerTab === "tx") {
      const salesTitle = lang === "KZ" ? "Сатылымдар" : lang === "EN" ? "Sales" : "Продажи";
      const expTitle = lang === "KZ" ? "Шығындар" : lang === "EN" ? "Expenses" : "Расходы";
      const retTitle = lang === "KZ" ? "Қайтарулар" : lang === "EN" ? "Returns" : "Возвраты";

      const salesHtml = data.sales.map((s, i) => `
        <div class="drawer-row">
          <div class="drawer-row-top">
            <span>${esc(s.product)} <span class="hint">· ${esc(s.date || "")}</span></span>
            <button type="button" class="drawer-del" data-d-del="sale" data-idx="${i}" aria-label="Delete">✕</button>
          </div>
          <div class="drawer-row-fields">
            <label class="drawer-field">Qty <input class="drawer-input" type="number" step="any" min="0.01" value="${s.qty}" data-d-edit="sale-qty" data-idx="${i}" /></label>
            <label class="drawer-field">Price <input class="drawer-input" type="number" step="any" min="0" value="${s.price}" data-d-edit="sale-price" data-idx="${i}" /></label>
            <label class="drawer-field">Fee <input class="drawer-input" type="number" step="any" min="0" value="${s.fee || 0}" data-d-edit="sale-fee" data-idx="${i}" /></label>
            <label class="drawer-field"><input type="checkbox" ${s.paid ? "checked" : ""} data-d-edit="sale-paid" data-idx="${i}" /> Paid</label>
          </div>
        </div>
      `).join("");

      const expHtml = data.expenses.map((e, i) => `
        <div class="drawer-row">
          <div class="drawer-row-top">
            <input class="drawer-input drawer-input-text" type="text" value="${esc(e.cat)}" data-d-edit="exp-cat" data-idx="${i}" />
            <button type="button" class="drawer-del" data-d-del="exp" data-idx="${i}" aria-label="Delete">✕</button>
          </div>
          <div class="drawer-row-fields">
            <label class="drawer-field">Amount <input class="drawer-input" type="number" step="any" min="0" value="${e.amount}" data-d-edit="exp-amt" data-idx="${i}" /></label>
            <label class="drawer-field"><input type="checkbox" ${e.paid ? "checked" : ""} data-d-edit="exp-paid" data-idx="${i}" /> Paid</label>
          </div>
        </div>
      `).join("");

      const retHtml = data.returns.map((r, i) => `
        <div class="drawer-row">
          <div class="drawer-row-top">
            <span>${esc(r.product)} <span class="hint">· ×${r.qty}</span></span>
            <button type="button" class="drawer-del" data-d-del="ret" data-idx="${i}" aria-label="Delete">✕</button>
          </div>
          <div class="drawer-row-fields">
            <label class="drawer-field">Refund <input class="drawer-input" type="number" step="any" min="0" value="${r.amount}" data-d-edit="ret-amt" data-idx="${i}" /></label>
            <label class="drawer-field"><input type="checkbox" ${r.restock ? "checked" : ""} data-d-edit="ret-restock" data-idx="${i}" /> Restock</label>
          </div>
        </div>
      `).join("");

      body.innerHTML = `
        <div><div class="drawer-group-title">${salesTitle} (${data.sales.length})</div><div class="drawer-list">${salesHtml || "<div class='hint'>—</div>"}</div></div>
        <div><div class="drawer-group-title">${expTitle} (${data.expenses.length})</div><div class="drawer-list">${expHtml || "<div class='hint'>—</div>"}</div></div>
        <div><div class="drawer-group-title">${retTitle} (${data.returns.length})</div><div class="drawer-list">${retHtml || "<div class='hint'>—</div>"}</div></div>
      `;
    } else {
      const m = computeMetrics();
      const catHtml = m.products.map((p, i) => `
        <div class="drawer-row">
          <div class="drawer-row-top">
            <span>${esc(p.name)} <span class="hint">(${esc(p.sku)} · On hand: ${p.onHand})</span></span>
            <button type="button" class="drawer-del" data-d-del="inv" data-idx="${i}" aria-label="Delete">✕</button>
          </div>
          <div class="drawer-row-fields">
            <label class="drawer-field">Cost <input class="drawer-input" type="number" step="any" min="0" value="${p.cost}" data-d-edit="inv-cost" data-idx="${i}" /></label>
            <label class="drawer-field">Stock In <input class="drawer-input" type="number" step="any" min="0" value="${p.stockIn}" data-d-edit="inv-in" data-idx="${i}" /></label>
            <label class="drawer-field">Reorder <input class="drawer-input" type="number" step="any" min="0" value="${p.reorder}" data-d-edit="inv-reord" data-idx="${i}" /></label>
          </div>
        </div>
      `).join("");

      body.innerHTML = `
        <div>
          <div class="drawer-group-title">+ Add Product</div>
          <form id="drawer-add-prod" class="drawer-add-form">
            <input id="dp-name" type="text" placeholder="Product name" required />
            <input id="dp-cost" type="number" step="any" min="0" placeholder="Cost ₸" required />
            <input id="dp-open" type="number" step="any" min="0" placeholder="Stock" value="10" required />
            <button type="submit" class="btn-subtle">+</button>
          </form>
          <div class="drawer-list">${catHtml}</div>
        </div>
      `;
    }
  }

  // ==================== SUPABASE AUTH & CLOUD WORKSPACE ====================
  function openAuthModal(mode = "signin", customSub = "") {
    authMode = mode;
    updateAuthModalText(customSub);
    document.getElementById("auth-error").hidden = true;
    document.getElementById("auth-backdrop").hidden = false;
    document.getElementById("auth-modal").hidden = false;
    document.getElementById("auth-email").focus();
  }

  function closeAuthModal() {
    document.getElementById("auth-backdrop").hidden = true;
    document.getElementById("auth-modal").hidden = true;
  }

  function updateAuthModalText(customSub = "") {
    const c = COPY[lang];
    const isUp = authMode === "signup";
    document.getElementById("auth-modal-title").textContent = isUp ? c.authSignUpTitle : c.authSignInTitle;
    document.getElementById("auth-modal-sub").textContent = customSub || c.authSub;
    document.getElementById("btn-auth-submit").textContent = isUp ? c.signUp : c.signIn;
    document.getElementById("auth-switch-prompt").textContent = isUp ? c.authHaveAccount : c.authNoAccount;
    document.getElementById("btn-auth-mode-toggle").textContent = isUp ? c.signIn : c.signUp;
  }

  async function hydrateFromCloud() {
    if (!accessToken || !authUser) return;
    try {
      const res = await apiFetch("/api/workspace");
      if (!res.ok) return;
      const payload = await res.json();
      const ws = payload.workspace;
      cloudVersion = Number.isInteger(ws?.version) ? ws.version : null;
      if (ws && ws.data && Array.isArray(ws.data.inventory) && ws.data.inventory.length > 0) {
        if (ws.lang && ["RU", "KZ", "EN"].includes(ws.lang.toUpperCase())) {
          lang = ws.lang.toUpperCase();
        }
        data = ws.data;
        chatHistory = Array.isArray(ws.chat_history) ? ws.chat_history.slice(-20) : [];
        localStorage.setItem(storageKey(lang), JSON.stringify(data));
        renderLanding();
        renderSidebar();
        showToast(COPY[lang].cloudSynced);
      } else {
        // Cloud workspace is empty — offer to migrate current local data or start clean
        const c = COPY[lang];
        if (!document.getElementById("view-chat").hidden) {
          appendMsg("ai", `
            <span class="ai-tag">Merux · Cloud</span>
            <div>${esc(c.migratePrompt)}</div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:0.75rem;">
              <button type="button" class="btn-apply-upload" style="margin-top:0;" data-cloud-migrate="yes">${esc(c.migrateYes)}</button>
              <button type="button" class="btn-subtle" data-cloud-migrate="clean">${esc(c.migrateClean)}</button>
            </div>
          `);
        } else {
          scheduleCloudSync();
        }
      }
    } catch (_) {}
  }

  async function initAuth() {
    try {
      const res = await fetch("/api/config");
      if (!res.ok) return;
      const cfg = await res.json();
      if (cfg.turnstileSiteKey) {
        initTurnstile(cfg.turnstileSiteKey);
      }
      if (!cfg.supabaseUrl || !cfg.supabaseAnonKey || !window.supabase?.createClient) return;

      sbClient = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
      const { data: sessData } = await sbClient.auth.getSession();
      if (sessData?.session) {
        authUser = sessData.session.user;
        accessToken = sessData.session.access_token;
        renderAuthBanner();
        await hydrateFromCloud();
        await loadPlanLimits();
      }

      sbClient.auth.onAuthStateChange(async (_event, session) => {
        authUser = session?.user || null;
        accessToken = session?.access_token || null;
        if (!authUser) {
          sessionStorage.removeItem("merux_admin_k");
          isAdminOwner = false;
          closeAdminModal();
        }
        renderAuthBanner();
        if (authUser && accessToken) {
          await hydrateFromCloud();
        }
        await loadPlanLimits();
      });
    } catch (_) {}
  }

  async function checkApiStatus() {
    try {
      const res = await fetch("/api/status");
      if (res.ok) {
        const st = await res.json();
        apiReady = Boolean(st.ready);
        const sub = document.getElementById("chat-header-sub");
        if (!apiReady && sub) {
          const offlineNote = lang === "KZ"
            ? "Офлайн-режим (жергілікті есептеу)"
            : lang === "EN"
            ? "Offline mode (local engine active)"
            : "Офлайн-режим (работает локальный движок)";
          sub.textContent = offlineNote;
        }
      }
    } catch (_) {}
  }

  function init() {
    data = loadData(lang);
    renderLanding();
    renderAuthBanner();
    checkApiStatus();
    initAuth();

    document.addEventListener("click", async (e) => {
      const openBtn = e.target.closest("[data-open-chat]");
      if (openBtn) {
        openChat(openBtn.dataset.openChat || null);
        return;
      }

      const langBtn = e.target.closest(".lang-btn");
      if (langBtn) {
        switchLanguage(langBtn.dataset.lang);
        return;
      }

      const heroPromptBtn = e.target.closest("[data-hero-prompt]");
      if (heroPromptBtn) {
        const promptText = heroPromptBtn.dataset.heroPrompt;
        openChat(null);
        handleUserMessage(promptText);
        return;
      }

      const qTabBtn = e.target.closest("[data-qtab]");
      if (qTabBtn) {
        const targetIdx = qTabBtn.dataset.qtab;
        document.querySelectorAll("[data-qtab]").forEach((t) => t.setAttribute("aria-selected", String(t.dataset.qtab === targetIdx)));
        document.querySelectorAll("[data-qpanel]").forEach((p) => { p.hidden = p.dataset.qpanel !== targetIdx; });
        return;
      }

      const qaBtn = e.target.closest("[data-analysis]");
      if (qaBtn) {
        const qa = COPY[lang].quickActions.find((x) => x.id === qaBtn.dataset.analysis);
        appendMsg("user", esc(qa ? qa.label : qaBtn.dataset.analysis));
        appendAiWithThinking(runAnalysis(qaBtn.dataset.analysis));
        document.getElementById("chat-sidebar").classList.remove("open");
        return;
      }

      const sugBtn = e.target.closest("[data-suggest]");
      if (sugBtn) {
        handleUserMessage(sugBtn.dataset.suggest);
        return;
      }

      const applyBtn = e.target.closest("[data-apply-upload]");
      if (applyBtn) {
        const uid = applyBtn.dataset.applyUpload;
        const acts = pendingUploads.get(uid);
        if (acts) {
          applyAiActions(acts);
          pendingUploads.delete(uid);
          applyBtn.disabled = true;
          applyBtn.textContent = COPY[lang].appliedBtn;
        }
        return;
      }

      const dTab = e.target.closest("[data-drawer-tab]");
      if (dTab) {
        drawerTab = dTab.dataset.drawerTab;
        renderDrawer();
        return;
      }

      const dDel = e.target.closest("[data-d-del]");
      if (dDel) {
        const kind = dDel.dataset.dDel;
        const idx = Number(dDel.dataset.idx);
        if (kind === "sale") data.sales.splice(idx, 1);
        else if (kind === "exp") data.expenses.splice(idx, 1);
        else if (kind === "ret") data.returns.splice(idx, 1);
        else if (kind === "inv") data.inventory.splice(idx, 1);
        saveData();
        renderSidebar();
        renderDrawer();
        return;
      }

      if (e.target.closest("#btn-sidebar-auth") || e.target.closest("#btn-nav-auth")) {
        if (authUser) {
          openChat(null);
        } else {
          openAuthModal("signin");
        }
        return;
      }

      const legalBtn = e.target.closest("[data-legal]");
      if (legalBtn) {
        openLegalModal(legalBtn.dataset.legal);
        return;
      }

      const pricingBtn = e.target.closest("[data-pricing-cta]");
      if (pricingBtn) {
        const act = pricingBtn.dataset.pricingCta;
        trackEvent("pricing_viewed");
        if (act === "guest") {
          openChat(null);
        } else if (act === "standart") {
          if (authUser) openChat(null);
          else openAuthModal("signup");
        } else if (act === "pro") {
          openChat(null);
          const proHint =
            lang === "KZ"
              ? "Pro тарифін қосу үшін аккаунт ашып, Merux командасына хабарласыңыз."
              : lang === "EN"
              ? "Create your account and reach out to the Merux team to enable Pro limits."
              : "Создайте аккаунт и свяжитесь с командой Merux для активации тарифа Pro.";
          if (!authUser) openAuthModal("signup", proHint);
          else showToast(proHint);
        }
        return;
      }

      if (e.target.closest("#btn-sign-out")) {
        if (sbClient) await sbClient.auth.signOut();
        authUser = null;
        accessToken = null;
        sessionStorage.removeItem("merux_admin_k");
        isAdminOwner = false;
        closeAdminModal();
        renderAuthBanner();
        loadPlanLimits();
        showToast(COPY[lang].signOut);
        return;
      }

      const migBtn = e.target.closest("[data-cloud-migrate]");
      if (migBtn) {
        const choice = migBtn.dataset.cloudMigrate;
        if (choice === "clean") {
          data = { businessName: data.businessName, inventory: [], sales: [], returns: [], expenses: [] };
          chatHistory = [];
        }
        saveData();
        renderSidebar();
        showToast(COPY[lang].cloudSynced);
        migBtn.closest("div").remove();
      }
    });

    document.addEventListener("change", (e) => {
      const edit = e.target.dataset.dEdit;
      if (!edit) return;
      const idx = Number(e.target.dataset.idx);
      if (edit === "sale-qty") data.sales[idx].qty = Math.max(0.01, Number(e.target.value || 1));
      else if (edit === "sale-price") data.sales[idx].price = Math.max(0, Number(e.target.value || 0));
      else if (edit === "sale-fee") data.sales[idx].fee = Math.max(0, Number(e.target.value || 0));
      else if (edit === "sale-paid") data.sales[idx].paid = Boolean(e.target.checked);
      else if (edit === "exp-cat") data.expenses[idx].cat = e.target.value.trim() || "Other";
      else if (edit === "exp-amt") data.expenses[idx].amount = Math.max(0, Number(e.target.value || 0));
      else if (edit === "exp-paid") data.expenses[idx].paid = Boolean(e.target.checked);
      else if (edit === "ret-amt") data.returns[idx].amount = Math.max(0, Number(e.target.value || 0));
      else if (edit === "ret-restock") data.returns[idx].restock = Boolean(e.target.checked);
      else if (edit === "inv-cost") data.inventory[idx].cost = Math.max(0, Number(e.target.value || 0));
      else if (edit === "inv-in") data.inventory[idx].stockIn = Math.max(0, Number(e.target.value || 0));
      else if (edit === "inv-reord") data.inventory[idx].reorder = Math.max(0, Number(e.target.value || 0));
      saveData();
      renderSidebar();
      if (edit.startsWith("inv-")) renderDrawer();
    });

    document.addEventListener("submit", (e) => {
      if (e.target.id === "drawer-add-prod") {
        e.preventDefault();
        const name = document.getElementById("dp-name").value.trim();
        const cost = Number(document.getElementById("dp-cost").value || 0);
        const open = Number(document.getElementById("dp-open").value || 0);
        if (!name) return;
        const sku = `MB-${String(data.inventory.length + 1).padStart(3, "0")}`;
        data.inventory.push({ sku, name, aliases: [name.toLowerCase()], open, stockIn: 0, adj: 0, reorder: 5, cost, defaultPrice: cost * 2 });
        saveData();
        renderSidebar();
        renderDrawer();
      }
    });

    document.getElementById("btn-export-live").addEventListener("click", exportLiveWorkbook);
    const openDrawerBtn = document.getElementById("btn-open-drawer");
    if (openDrawerBtn) openDrawerBtn.addEventListener("click", () => openDrawer("tx"));
    document.getElementById("btn-close-drawer").addEventListener("click", closeDrawer);
    document.getElementById("drawer-backdrop").addEventListener("click", closeDrawer);
    document.getElementById("btn-close-auth").addEventListener("click", closeAuthModal);
    document.getElementById("auth-backdrop").addEventListener("click", closeAuthModal);
    document.getElementById("btn-close-legal")?.addEventListener("click", closeLegalModal);
    document.getElementById("legal-backdrop")?.addEventListener("click", closeLegalModal);
    document.getElementById("btn-delete-workspace")?.addEventListener("click", deleteCloudWorkspace);
    document.getElementById("btn-auth-mode-toggle").addEventListener("click", () => {
      authMode = authMode === "signin" ? "signup" : "signin";
      updateAuthModalText();
    });
    document.getElementById("auth-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("auth-error");
      errEl.hidden = true;
      if (!sbClient) {
        errEl.textContent = COPY[lang].authNotConfigured;
        errEl.hidden = false;
        return;
      }
      const email = document.getElementById("auth-email").value.trim();
      const password = document.getElementById("auth-password").value;
      const btn = document.getElementById("btn-auth-submit");
      btn.disabled = true;
      try {
        if (authMode === "signup") {
          const sRes = await fetch("/api/auth/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password, lang, meta: collectClientMeta() })
          });
          const sJson = await sRes.json().catch(() => ({}));
          if (!sRes.ok) {
            errEl.textContent = sJson.error || "Ошибка регистрации.";
            errEl.className = "auth-error";
            errEl.hidden = false;
            return;
          }
          // Auto sign-in so the user can browse all tabs immediately while awaiting approval
          const { data: signInData } = await sbClient.auth.signInWithPassword({ email, password });
          if (signInData?.session) {
            authUser = signInData.session.user;
            accessToken = signInData.session.access_token;
          }
          renderAuthBanner();
          await loadPlanLimits();
          errEl.textContent = sJson.message || pendingApprovalCopy().body;
          errEl.className = "auth-error auth-info";
          errEl.hidden = false;
          showToast(sJson.message || pendingApprovalCopy().title);
          setTimeout(() => closeAuthModal(), 2400);
          return;
        }

        const { data: resData, error } = await sbClient.auth.signInWithPassword({ email, password });
        if (error) {
          errEl.textContent = error.message;
          errEl.className = "auth-error";
          errEl.hidden = false;
        } else {
          if (resData?.session) {
            authUser = resData.session.user;
            accessToken = resData.session.access_token;
          }
          closeAuthModal();
          renderAuthBanner();
          loadPlanLimits();
          showToast(COPY[lang].cloudSynced);
        }
      } catch (err) {
        errEl.textContent = err.message || "Authentication failed.";
        errEl.hidden = false;
      } finally {
        btn.disabled = false;
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!document.getElementById("data-drawer").hidden) closeDrawer();
        if (!document.getElementById("auth-modal").hidden) closeAuthModal();
        if (!document.getElementById("admin-modal")?.hidden) closeAdminModal();
        if (!document.getElementById("legal-modal")?.hidden) closeLegalModal();
      }
    });

    const heroForm = document.getElementById("hero-omnibox");
    if (heroForm) {
      heroForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = document.getElementById("hero-omnibox-input");
        const val = input ? input.value.trim() : "";
        if (input) input.value = "";
        openChat(null);
        if (val) {
          handleUserMessage(val);
        }
      });
    }

    const triggerUploadFromLanding = () => {
      openChat(null);
      if (!requireSignedInForAction()) return;
      setTimeout(() => document.getElementById("chat-file-input")?.click(), 80);
    };
    document.getElementById("hero-upload-btn")?.addEventListener("click", triggerUploadFromLanding);
    document.getElementById("btn-panel-upload")?.addEventListener("click", triggerUploadFromLanding);

    const fileInput = document.getElementById("chat-file-input");
    document.getElementById("btn-upload-file").addEventListener("click", () => {
      if (!requireSignedInForAction()) return;
      fileInput.click();
    });
    fileInput.addEventListener("change", () => {
      if (fileInput.files && fileInput.files[0]) {
        handleFileUpload(fileInput.files[0]);
        fileInput.value = "";
      }
    });

    const chatMain = document.getElementById("chat-main");
    chatMain.addEventListener("dragover", (e) => {
      e.preventDefault();
      chatMain.classList.add("drag-over");
    });
    chatMain.addEventListener("dragleave", () => chatMain.classList.remove("drag-over"));
    chatMain.addEventListener("drop", (e) => {
      e.preventDefault();
      chatMain.classList.remove("drag-over");
      const file = e.dataTransfer?.files?.[0];
      if (file) handleFileUpload(file);
    });

    document.getElementById("btn-back-home").addEventListener("click", openLanding);
    document.getElementById("btn-home-text").addEventListener("click", openLanding);
    document.getElementById("btn-clear-thread").addEventListener("click", resetChatThread);
    document.getElementById("btn-reset-chat").addEventListener("click", () => {
      localStorage.removeItem(storageKey(lang));
      data = loadData(lang);
      renderSidebar();
      resetChatThread();
    });
    document.getElementById("btn-toggle-sidebar").addEventListener("click", () => {
      document.getElementById("chat-sidebar").classList.toggle("open");
    });

    // Scroll progress hairline
    const prog = document.getElementById("scroll-progress");
    window.addEventListener("scroll", () => {
      if (!prog || document.getElementById("view-landing").hidden) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      prog.style.width = `${Math.min(100, (window.scrollY / maxScroll) * 100).toFixed(1)}%`;
    }, { passive: true });

    // Subtle scroll reveal for showcase visual blocks
    const reveals = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && reveals.length) {
      reveals.forEach((el) => el.classList.add("pre-reveal"));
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

    document.getElementById("chat-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("chat-input");
      const val = input.value;
      input.value = "";
      handleUserMessage(val);
    });

    initMascotEyeTracking();
    refreshTabFavicon();
    initAdminModal();
    loadPlanLimits();
    trackEvent("landing_view");
  }

  function closeAdminModal() {
    const m = document.getElementById("admin-modal");
    const b = document.getElementById("admin-backdrop");
    if (m) m.hidden = true;
    if (b) b.hidden = true;
  }

  function initAdminModal() {
    const openBtn = document.getElementById("btn-open-admin");
    const closeBtn = document.getElementById("btn-close-admin");
    const backdrop = document.getElementById("admin-backdrop");
    const modal = document.getElementById("admin-modal");
    const form = document.getElementById("admin-key-form");
    const keyInput = document.getElementById("admin-key-input");
    const errEl = document.getElementById("admin-error");
    const dash = document.getElementById("admin-dashboard");
    const statsEl = document.getElementById("admin-stats");
    const listEl = document.getElementById("admin-users-list");
    if (!openBtn || !modal || !form) return;

    const fetchAdminOverview = async (adminKey) => {
      errEl.hidden = true;
      const res = await apiFetch("/api/admin/overview", {
        headers: { "X-Merux-Admin-Key": adminKey }
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        sessionStorage.removeItem("merux_admin_k");
        dash.hidden = true;
        form.hidden = false;
        errEl.textContent = j.error || "Доступ запрещён.";
        errEl.hidden = false;
        return;
      }
      sessionStorage.setItem("merux_admin_k", adminKey);
      form.hidden = true;
      dash.hidden = false;
      const st = j.stats || {};
      const fn = st.funnel || {};
      const pendingNum = Number(st.pendingUsers || 0);
      statsEl.innerHTML = `
        <div class="admin-stat-card${pendingNum > 0 ? " admin-stat-card--pending" : ""}"><span>Запросы</span><strong>${pendingNum}</strong></div>
        <div class="admin-stat-card"><span>Аккаунты</span><strong>${Number(st.totalUsers || 0)}</strong></div>
        <div class="admin-stat-card"><span>Тариф Pro</span><strong>${Number(st.proUsers || 0)}</strong></div>
        <div class="admin-stat-card"><span>Тариф Standart</span><strong>${Number(st.standartUsers || 0)}</strong></div>
      `;
      let funnelBox = document.getElementById("admin-funnel-box");
      if (!funnelBox) {
        funnelBox = document.createElement("div");
        funnelBox.id = "admin-funnel-box";
        funnelBox.className = "admin-funnel-box";
        statsEl.insertAdjacentElement("afterend", funnelBox);
      }
      funnelBox.innerHTML = `
        <div class="admin-funnel-title">Воронка за 7 дней (без ПДн)</div>
        <div class="admin-funnel-grid">
          <div class="admin-funnel-item"><span>Landing</span><strong>${Number(fn.landing_view || 0)}</strong></div>
          <div class="admin-funnel-item"><span>Открыли чат</span><strong>${Number(fn.chat_opened || 0)}</strong></div>
          <div class="admin-funnel-item"><span>Загрузки</span><strong>${Number(fn.first_upload_completed || 0)}</strong></div>
          <div class="admin-funnel-item"><span>Упор в лимит</span><strong>${Number(fn.guest_limit_hit || 0)}</strong></div>
          <div class="admin-funnel-item"><span>Регистрации</span><strong>${Number(fn.signup_completed || 0)}</strong></div>
          <div class="admin-funnel-item"><span>Экспорт XLSX</span><strong>${Number(fn.export_xlsx || 0)}</strong></div>
        </div>
      `;
      const users = Array.isArray(j.users) ? j.users : [];
      listEl.innerHTML = users.map((u) => {
        const isPending = u.tier === "pending";
        const isPro = u.tier === "pro";
        const dateStr = u.updatedAt ? String(u.updatedAt).slice(0, 10) : "";
        const badgeCls = isPro ? " pro" : isPending ? " pending" : "";
        const deleteBtnHtml = u.isOwner
          ? ""
          : `<button type="button" class="btn-plan-toggle btn-revoke-plan" data-delete-uid="${esc(u.id)}" data-delete-email="${esc(u.email)}">Удалить</button>`;
        const actionsHtml = isPending
          ? `
              <button type="button" class="btn-plan-toggle btn-approve-standart" data-uid="${esc(u.id)}" data-next-tier="standart">Одобрить Standart</button>
              <button type="button" class="btn-plan-toggle btn-approve-pro" data-uid="${esc(u.id)}" data-next-tier="pro">Одобрить Pro</button>
              ${deleteBtnHtml}
            `
          : `
              <button type="button" class="btn-plan-toggle" data-uid="${esc(u.id)}" data-next-tier="${isPro ? "standart" : "pro"}">${isPro ? "На Standart" : "Включить Pro"}</button>
              ${u.isOwner ? "" : `<button type="button" class="btn-plan-toggle" data-uid="${esc(u.id)}" data-next-tier="pending">Отключить</button>`}
              ${deleteBtnHtml}
            `;
        return `
          <div class="admin-user-row${isPending ? " admin-user-row--pending" : ""}">
            <div class="admin-user-meta">
              <div class="admin-user-email">${esc(u.email)}</div>
              <div class="admin-user-sub">${esc(u.lang || "RU")} · ${esc(dateStr)}${isPending ? " · Запрос на активацию" : ""}</div>
            </div>
            <div class="admin-user-actions">
              <span class="plan-badge${badgeCls}">${esc(u.plan)}</span>
              ${actionsHtml}
            </div>
          </div>
        `;
      }).join("");

      listEl.querySelectorAll("[data-uid]").forEach((b) => {
        b.addEventListener("click", async () => {
          b.disabled = true;
          const uid = b.getAttribute("data-uid");
          const tier = b.getAttribute("data-next-tier");
          const r = await apiFetch("/api/admin/set-plan", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Merux-Admin-Key": adminKey
            },
            body: JSON.stringify({ userId: uid, tier })
          });
          if (r.ok) {
            await fetchAdminOverview(adminKey);
            await loadPlanLimits();
            const lbl = tier === "pro" ? "Pro" : tier === "standart" ? "Standart" : "Ожидает одобрения";
            showToast(`Статус обновлён: ${lbl}`);
          } else {
            b.disabled = false;
          }
        });
      });

      listEl.querySelectorAll("[data-delete-uid]").forEach((b) => {
        b.addEventListener("click", async () => {
          const uid = b.getAttribute("data-delete-uid");
          const email = b.getAttribute("data-delete-email") || uid;
          if (!window.confirm(`Удалить аккаунт ${email} навсегда из базы данных?`)) return;
          b.disabled = true;
          const r = await apiFetch("/api/admin/delete-user", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Merux-Admin-Key": adminKey
            },
            body: JSON.stringify({ userId: uid })
          });
          if (r.ok) {
            await fetchAdminOverview(adminKey);
            showToast(`Аккаунт удалён: ${email}`);
          } else {
            const errJ = await r.json().catch(() => ({}));
            showToast(errJ.error || "Не удалось удалить аккаунт.", true);
            b.disabled = false;
          }
        });
      });
    };

    openBtn.addEventListener("click", () => {
      if (!isAdminOwner) return;
      errEl.hidden = true;
      modal.hidden = false;
      backdrop.hidden = false;
      const savedSessionKey = sessionStorage.getItem("merux_admin_k");
      if (savedSessionKey) {
        fetchAdminOverview(savedSessionKey);
      } else {
        dash.hidden = true;
        form.hidden = false;
        keyInput.value = "";
        keyInput.focus();
      }
    });

    closeBtn?.addEventListener("click", closeAdminModal);
    backdrop?.addEventListener("click", closeAdminModal);

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const val = keyInput.value.trim();
      if (!val) return;
      keyInput.value = "";
      await fetchAdminOverview(val);
    });
  }

  function refreshTabFavicon() {
    const head = document.head;
    if (!head) return;
    head.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]').forEach((el) => el.remove());
    const svgIcon = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">',
      '<rect width="32" height="32" rx="8" fill="#064E3B"/>',
      '<polygon points="16,2 19.2,4.8 16,7.2 12.8,4.8" fill="#A7F3D0"/>',
      '<rect x="4" y="7" width="24" height="20.5" rx="6.5" fill="#10B981" stroke="#A7F3D0" stroke-width="1.2"/>',
      '<rect x="7.5" y="12" width="17" height="10.5" rx="4.2" fill="#022C22"/>',
      '<rect x="11" y="14.9" width="3.1" height="4.6" rx="1.55" fill="#6EE7B7"/>',
      '<rect x="17.9" y="14.9" width="3.1" height="4.6" rx="1.55" fill="#6EE7B7"/>',
      '<rect x="12.5" y="24.2" width="7" height="1.5" rx="0.75" fill="#A7F3D0"/>',
      "</svg>"
    ].join("");
    const icons = [
      { rel: "icon", type: "image/svg+xml", sizes: "any", href: "data:image/svg+xml," + encodeURIComponent(svgIcon) },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/merux-bot-32.png?v=7" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/merux-bot-16.png?v=7" },
      { rel: "icon", type: "image/png", sizes: "64x64", href: "/merux-bot-64.png?v=7" },
      { rel: "shortcut icon", type: "image/x-icon", sizes: "any", href: "/merux-bot-v6.ico?v=7" }
    ];
    for (const ic of icons) {
      const link = document.createElement("link");
      link.rel = ic.rel;
      link.type = ic.type;
      link.sizes = ic.sizes;
      link.href = ic.href;
      head.appendChild(link);
    }
  }

  function initMascotEyeTracking() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const mascots = Array.from(document.querySelectorAll(".meru-mascot"));
    if (!mascots.length) return;

    let pointerX = null;
    let pointerY = null;
    let rafId = 0;

    const applyGaze = () => {
      rafId = 0;
      for (const svg of mascots) {
        const eyes = svg.querySelector(".meru-eyes");
        if (!eyes) continue;
        const visor = svg.querySelector(".meru-visor");
        const glints = svg.querySelectorAll(".meru-glint");

        if (pointerX === null || pointerY === null) {
          eyes.style.transform = "translate(0px, 0px)";
          if (visor) visor.style.transform = "translate(0px, 0px)";
          glints.forEach((g) => { g.style.transform = "translate(0px, 0px)"; });
          continue;
        }

        const rect = svg.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;

        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.485;
        const dx = pointerX - cx;
        const dy = pointerY - cy;
        const dist = Math.hypot(dx, dy);

        if (dist < 1) continue;
        const intensity = Math.min(1, dist / 210);
        const ux = dx / dist;
        const uy = dy / dist;

        // Keep eyes strictly inside the rounded obsidian visor (SVG 56x56 coordinate space)
        const tx = (ux * 2.45 * intensity).toFixed(2);
        const ty = (uy * 1.65 * intensity).toFixed(2);
        const vx = (ux * 0.65 * intensity).toFixed(2);
        const vy = (uy * 0.45 * intensity).toFixed(2);
        const gx = (ux * 0.55 * intensity).toFixed(2);
        const gy = (uy * 0.40 * intensity).toFixed(2);

        eyes.style.transform = `translate(${tx}px, ${ty}px)`;
        if (visor) visor.style.transform = `translate(${vx}px, ${vy}px)`;
        glints.forEach((g) => { g.style.transform = `translate(${gx}px, ${gy}px)`; });
      }
    };

    const scheduleGaze = (x, y) => {
      pointerX = x;
      pointerY = y;
      if (!rafId) rafId = window.requestAnimationFrame(applyGaze);
    };

    window.addEventListener("pointermove", (e) => {
      scheduleGaze(e.clientX, e.clientY);
    }, { passive: true });

    document.documentElement.addEventListener("mouseleave", () => {
      scheduleGaze(null, null);
    });

    ["hero-omnibox-input", "chat-input"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("focus", () => {
        const r = el.getBoundingClientRect();
        if (r.width > 0) scheduleGaze(r.left + r.width * 0.35, r.top + r.height * 0.5);
      });
    });
  }

  init();
})();
