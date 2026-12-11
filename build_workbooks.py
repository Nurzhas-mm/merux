#!/usr/bin/env python3
"""
Profit Analytics — MicroBiz Tracker v1.1 Generator
Builds both English (EN) and Russian (RU) KZT editions with identical formula logic,
1,000-row Sales/Expenses capacity, 200-product Inventory capacity, Returns/Refunds,
Historical COGS Override, Platform/Kaspi Fee tracking, dynamic Top-10 Dashboard,
and live QA Tests.
"""

from datetime import date
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule, CellIsRule
from openpyxl.chart import BarChart, Reference

# Palette (preserved from v1.0)
NAVY_DARK = "15263D"
NAVY_MID = "203A57"
INPUT_BLUE = "EEF5FF"
FORMULA_GREY = "F3F6FA"
MINT_ACCENT = "DDF4EF"
WARN_RED_BG = "FDE8E8"
WARN_RED_TXT = "9B1C1C"
WARN_AMBER_BG = "FEF3C7"
WARN_AMBER_TXT = "92400E"
OK_GREEN_BG = "DEF7EC"
OK_GREEN_TXT = "03543F"
BORDER_COLOR = "CBD5E1"
WHITE = "FFFFFF"
TEXT_DARK = "0F172A"
TEXT_MUTED = "475569"

SALES_ROWS = 1000
EXPENSE_ROWS = 1000
RETURN_ROWS = 500
INVENTORY_ROWS = 200

FONT_FAMILY = "Calibri"


def thin_border():
    side = Side(style="thin", color=BORDER_COLOR)
    return Border(left=side, right=side, top=side, bottom=side)


def make_styles():
    return {
        "banner_fill": PatternFill("solid", fgColor=NAVY_DARK),
        "section_fill": PatternFill("solid", fgColor=NAVY_MID),
        "input_fill": PatternFill("solid", fgColor=INPUT_BLUE),
        "formula_fill": PatternFill("solid", fgColor=FORMULA_GREY),
        "mint_fill": PatternFill("solid", fgColor=MINT_ACCENT),
        "white_fill": PatternFill("solid", fgColor=WHITE),
        "banner_font": Font(name=FONT_FAMILY, size=14, bold=True, color=WHITE),
        "subtitle_font": Font(name=FONT_FAMILY, size=10, italic=True, color=TEXT_MUTED),
        "section_font": Font(name=FONT_FAMILY, size=10, bold=True, color=WHITE),
        "header_font": Font(name=FONT_FAMILY, size=10, bold=True, color=WHITE),
        "body_font": Font(name=FONT_FAMILY, size=10, color=TEXT_DARK),
        "bold_font": Font(name=FONT_FAMILY, size=10, bold=True, color=TEXT_DARK),
        "kpi_font": Font(name=FONT_FAMILY, size=16, bold=True, color=NAVY_DARK),
        "kpi_small_font": Font(name=FONT_FAMILY, size=13, bold=True, color=NAVY_DARK),
        "border": thin_border(),
        "left": Alignment(horizontal="left", vertical="center", wrap_text=True),
        "center": Alignment(horizontal="center", vertical="center", wrap_text=True),
        "right": Alignment(horizontal="right", vertical="center", wrap_text=True),
    }


LOCALES = {
    "EN": {
        "filename": "profit_analytics_microbiz_tracker_v1.1_EN.xlsx",
        "lang_label": "English",
        "currency_code": "KZT",
        "qa_expected": {
            "qa01": 6300,
            "qa02": 49300,
            "qa04": 1700,
            "qa05": 2100,
            "qa10": 16190,
            "qa01_note": "3 x 2,200 - 300",
            "qa04_note": "Overrides 1,800 Inventory cost",
            "qa10_note": "47,200 - 16,700 - 14,310 = 16,190",
        },
        "sheets": {
            "start": "Start Here",
            "setup": "Business Setup",
            "dash": "Dashboard",
            "sales": "Sales",
            "returns": "Returns",
            "expenses": "Expenses",
            "inventory": "Inventory",
            "lists": "Lists",
            "qa": "QA Tests",
            "dict": "Data Dictionary",
        },
        "kzt_fmt": '"₸"#,##0.00;[RED]-"₸"#,##0.00',
        "num_fmt": "#,##0.00;[RED]-#,##0.00",
        "int_fmt": "#,##0",
        "date_fmt": "DD-MMM-YYYY",
        "status_paid": "Paid",
        "status_pending": "Pending",
        "status_cancelled": "Cancelled",
        "yes": "Yes",
        "no": "No",
        "ret_completed": "Completed",
        "ret_pending": "Pending",
        "reorder": "REORDER",
        "ok": "OK",
        "warn_add_inv": "ADD TO INVENTORY",
        "warn_discount": "CHECK DISCOUNT",
        "warn_cost": "CHECK UNIT COST",
        "warn_dup": "DUPLICATE LINE",
        "expense_cats": [
            "Rent", "Utilities", "Supplies", "Marketing",
            "Transport", "Payment Fees", "Maintenance", "Other",
        ],
        "product_cats": [
            "Products", "Services", "Food & Beverage", "Accessories",
            "Gifts", "Household", "Other",
        ],
        "pay_methods": [
            "Cash", "Card", "Bank Transfer", "QR / Kaspi", "Other",
        ],
        "demo_business": "Demo Microbusiness",
        "demo_products": [
            ("MB-001", "Reusable Water Bottle", "Accessories", 40, 20, -1, 10, 1500),
            ("MB-002", "Handmade Candle", "Gifts", 25, 10, 0, 8, 1800),
            ("MB-003", "Gift Box", "Gifts", 15, 5, -1, 5, 750),
            ("MB-004", "Coffee Beans 250g", "Food & Beverage", 30, 10, 0, 8, 1800),
            ("MB-005", "Canvas Tote Bag", "Accessories", 4, 2, 0, 8, 2100),
        ],
        "demo_sales": [
            (date(2026, 11, 1), "ORD-1001", "Reusable Water Bottle", 2, 4500, 0, None, 90, "Paid", "QR / Kaspi", "Demo sale"),
            (date(2026, 11, 2), "ORD-1002", "Handmade Candle", 1, 6500, 0, 1700, 0, "Paid", "Cash", "Locked historical cost override (₸1,700)"),
            (date(2026, 11, 3), "ORD-1003", "Gift Box", 3, 2200, 300, None, 60, "Paid", "Card", "Discount applied"),
            (date(2026, 11, 4), "ORD-1004", "Coffee Beans 250g", 2, 3500, 0, None, 0, "Paid", "Bank Transfer", "Demo sale"),
            (date(2026, 11, 5), "ORD-1005", "Reusable Water Bottle", 1, 4500, 0, None, 0, "Paid", "Cash", "Demo sale"),
            (date(2026, 11, 6), "ORD-1006", "Handmade Candle", 2, 6500, 500, None, 125, "Paid", "QR / Kaspi", "Bundle discount + Kaspi fee"),
            (date(2026, 11, 7), "ORD-1007", "Gift Box", 2, 2200, 0, None, 0, "Pending", "Card", "Pending payment; excluded from totals"),
            (date(2026, 11, 30), "ORD-1008", "Coffee Beans 250g", 1, 3500, 0, None, 35, "Paid", "QR / Kaspi", "End-of-period inclusive date test"),
        ],
        "demo_returns": [
            (date(2026, 11, 10), "RET-001", "ORD-1003", "Gift Box", 1, 2100, "Yes", "Completed", "Customer returned 1 unopened box"),
        ],
        "demo_expenses": [
            (date(2026, 11, 1), "EXP-001", "Rent", "Small workspace rent allocation", 5000, "Paid", "Bank Transfer", "Demo expense"),
            (date(2026, 11, 2), "EXP-002", "Supplies", "Packaging materials", 2500, "Paid", "Cash", "Demo expense"),
            (date(2026, 11, 3), "EXP-003", "Transport", "Local delivery and travel", 1200, "Paid", "Cash", "Demo expense"),
            (date(2026, 11, 5), "EXP-004", "Utilities", "Internet and utilities allocation", 4500, "Paid", "Bank Transfer", "Demo expense"),
            (date(2026, 11, 6), "EXP-005", "Marketing", "Instagram Reels promotion", 3000, "Pending", "Card", "Pending; excluded from Dashboard"),
            (date(2026, 11, 7), "EXP-006", "Payment Fees", "Monthly POS terminal fee", 800, "Paid", "Bank Transfer", "Demo expense"),
        ],
        "ui": {
            "start_title": "PROFIT ANALYTICS | MICROBIZ TRACKER v1.1",
            "start_sub": "Sales, returns, expenses & inventory workbook for microbusinesses. Preformatted for 1,000 sales, 1,000 expenses, 500 returns & 200 products.",
            "quick_start": "QUICK START — 6 STEPS",
            "steps": [
                ("1", "Review Business Setup", "Enter your business name and reporting dates. Values are formatted in KZT (₸)."),
                ("2", "Set Up Inventory", "Replace demo items with your catalog (up to 200 products), opening stock, reorder levels and unit costs."),
                ("3", "Record Sales", "Select a product—Category and Unit Cost fill automatically. Optional: enter Cost Override to lock historical cost, or Platform/Kaspi Fee."),
                ("4", "Record Returns (If Any)", "Log refunds in the Returns tab instead of editing past sales. Choose Yes under Restock to add units back to inventory."),
                ("5", "Record Expenses", "Enter operating expenses only (rent, ads, delivery). Record stock purchases in Inventory → Stock In to avoid double-counting."),
                ("6", "Read Dashboard", "Review Net Revenue, Refunds, COGS, Operating Result, Top 10 Products, Payment Methods and Reorder Alerts."),
            ],
            "whats_new": "WHAT'S NEW IN VERSION 1.1",
            "new_items": [
                ("1,000+ Row Capacity", "Sales & Expenses support 1,000 rows, Returns 500 rows, Inventory 200 products — all preformatted and validated."),
                ("Auto Category & Historical COGS", "Sales auto-fills Category from Inventory and includes an optional Unit Cost Override column to preserve past margins."),
                ("Returns & Refunds Tab", "Dedicated refund register that reduces Net Revenue and optionally restocks returned units and COGS."),
                ("Kaspi / Platform Fees", "Track payment/marketplace commissions right inside Sales without cluttering operating expenses."),
                ("Dynamic Top-10 Dashboard", "Automatically ranks your Top 10 products across all 200 catalog items and links Expense Categories live to Lists."),
            ],
            "rules_hdr": "IMPORTANT RULES & LIMITATIONS",
            "rules": [
                ("Demo data", "Rows already populated are illustrative only. Delete or replace them before entering real business data."),
                ("Accounting note", "This is an operational management workbook, not statutory accounting, tax or payroll software."),
                ("Hidden dev tabs", "QA Tests and Data Dictionary are hidden by default to keep your workspace clean. Right-click any sheet tab → Unhide to view them."),
            ],
            "setup_title": "BUSINESS SETUP",
            "setup_sub": "Edit the light blue cells. Dashboard KPIs automatically filter to the inclusive date range below.",
            "setup_headers": ["Setting", "Your Value", "Instructions"],
            "setup_rows": [
                ("Business Name", "demo_business", "Displayed at the top of the Dashboard."),
                ("Currency Code", "KZT", "Formatted in Kazakhstani Tenge (₸)."),
                ("Report Start Date", date(2026, 11, 1), "First inclusive date in Dashboard totals."),
                ("Report End Date", date(2026, 11, 30), "Last inclusive date in Dashboard totals."),
                ("Edition Language", "English", "Localized edition language."),
                ("Costing Method", "Inventory lookup + optional sale-level override", "Uses Inventory Unit Cost unless overridden in Sales → Unit Cost Override."),
            ],
            "dash_title": "PROFIT ANALYTICS | BUSINESS DASHBOARD",
            "dash_sub": "Live operational overview for the reporting period in Business Setup. Currency: KZT (₸).",
            "period_prefix": "Period: ",
            "period_to": " to ",
            "kpi1": ["GROSS PAID REVENUE", "COMPLETED REFUNDS", "NET REVENUE", "EST. COGS (NET)"],
            "kpi2": ["GROSS PROFIT", "EXPENSES + FEES", "OPERATING RESULT", "REORDER ALERTS"],
            "kpi3": ["PENDING SALES VALUE", "PAID SALE LINES", "PLATFORM / KASPI FEES", "CURRENT STOCK VALUE"],
            "exp_sec": "PAID EXPENSES BY CATEGORY (LINKED TO LISTS)",
            "exp_cols": ["Expense Category", "Paid Amount (₸)"],
            "top_sec": "TOP 10 PRODUCTS BY NET SALES (ALL 200 ITEMS)",
            "top_cols": ["Product / Service", "Units Sold", "Net Sales (₸)"],
            "pm_sec": "PAID SALES BY PAYMENT METHOD",
            "pm_cols": ["Payment Method", "Sale Lines", "Net Sales (₸)"],
            "chart_exp": "Paid Expenses by Category",
            "chart_prod": "Top 10 Products by Net Sales",
            "sales_title": "SALES REGISTER (1,000 ROWS)",
            "sales_sub": "Light blue = inputs; grey = automatic formulas. Multiple items can share one Order ID. Leave Cost Override blank to use Inventory cost.",
            "sales_cols": [
                "Date", "Order ID", "Product / Service", "Category", "Qty",
                "Unit Price (₸)", "Discount (₸)", "Gross Sales (₸)", "Net Sales (₸)",
                "Cost Override (₸)", "Applied Unit Cost (₸)", "Est. COGS (₸)",
                "Platform Fee (₸)", "Payment Status", "Payment Method", "Notes", "Row Check",
            ],
            "ret_title": "RETURNS & REFUNDS REGISTER (500 ROWS)",
            "ret_sub": "Record refunds here instead of deleting historical sales. Completed returns reduce Net Revenue; Restock = Yes adds units back to Inventory.",
            "ret_cols": [
                "Date", "Return ID", "Original Order ID", "Product / Service",
                "Qty Returned", "Refund Amount (₸)", "Restock?", "Status",
                "Restocked COGS (₸)", "Reason / Notes",
            ],
            "exp_title": "OPERATING EXPENSES REGISTER (1,000 ROWS)",
            "exp_sub": "Record operating expenses (rent, ads, delivery, supplies). Record stock purchases in Inventory → Stock In to avoid double-counting COGS.",
            "exp_cols": [
                "Date", "Expense ID", "Category", "Description",
                "Amount (₸)", "Payment Status", "Payment Method", "Notes",
            ],
            "inv_title": "INVENTORY & PRODUCT CATALOG (200 PRODUCTS)",
            "inv_sub": "Add each product once. Light blue = inputs; grey = automatic formulas. Units Sold and Units Restocked update automatically.",
            "inv_cols": [
                "SKU", "Product / Service", "Category", "Opening Stock", "Stock In",
                "Units Sold", "Units Restocked", "Adjustment (+/-)", "Stock on Hand",
                "Reorder Level", "Unit Cost (₸)", "Stock Value (₸)", "Stock Status",
                "Period Net Sales (Helper)", "Rank Key (Helper)",
            ],
            "lists_title": "DROPDOWN LISTS & REFERENCE VALUES",
            "lists_sub": "Dashboard expense categories and payment methods link directly here. Keep Status rows in their original positions.",
            "lists_cols": [
                "Expense Category", "Product Category", "Payment Status",
                "Payment Method", "Restock Options", "Return Status",
            ],
            "qa_title": "LIVE QUALITY ASSURANCE TESTS (DEVELOPER TAB)",
            "qa_sub": "All 10 tests check live workbook cells and formulas (not hardcoded math). Hidden by default for end users.",
            "qa_cols": ["Test ID", "Live Check Scenario", "Expected", "Actual", "Result", "Notes"],
            "dict_title": "PRODUCT SPECIFICATION | DATA DICTIONARY (v1.1)",
            "dict_sub": "Reference documentation for all v1.1 sheets, columns and formula rules. Hidden by default for end users.",
            "dict_cols": ["Sheet", "Field", "Type", "Formula / Purpose", "Rule / Guidance"],
        },
    },
    "RU": {
        "filename": "profit_analytics_microbiz_tracker_v1.1_RU.xlsx",
        "lang_label": "Русский",
        "currency_code": "KZT",
        "qa_expected": {
            "qa01": 6300,
            "qa02": 49300,
            "qa04": 1700,
            "qa05": 2100,
            "qa10": 16190,
            "qa01_note": "3 x 2,200 - 300",
            "qa04_note": "Overrides 1,800 Inventory cost",
            "qa10_note": "47,200 - 16,700 - 14,310 = 16,190",
        },
        "sheets": {
            "start": "Начало работы",
            "setup": "Настройки бизнеса",
            "dash": "Дашборд",
            "sales": "Продажи",
            "returns": "Возвраты",
            "expenses": "Расходы",
            "inventory": "Склад и товары",
            "lists": "Справочники",
            "qa": "QA Тесты",
            "dict": "Словарь данных",
        },
        "kzt_fmt": '"₸"#,##0.00;[RED]-"₸"#,##0.00',
        "num_fmt": "#,##0.00;[RED]-#,##0.00",
        "int_fmt": "#,##0",
        "date_fmt": "DD.MM.YYYY",
        "status_paid": "Оплачено",
        "status_pending": "В ожидании",
        "status_cancelled": "Отменено",
        "yes": "Да",
        "no": "Нет",
        "ret_completed": "Завершён",
        "ret_pending": "В ожидании",
        "reorder": "ДОЗАКУП",
        "ok": "OK",
        "warn_add_inv": "ДОБАВИТЬ НА СКЛАД",
        "warn_discount": "ПРОВЕРИТЬ СКИДКУ",
        "warn_cost": "ПРОВЕРИТЬ СЕБЕСТ.",
        "warn_dup": "ДУБЛЬ СТРОКИ",
        "expense_cats": [
            "Аренда", "Коммунальные", "Упаковка и расходники", "Маркетинг",
            "Доставка и транспорт", "Комиссии и эквайринг", "Обслуживание", "Прочее",
        ],
        "product_cats": [
            "Товары", "Услуги", "Еда и напитки", "Аксессуары",
            "Подарки", "Для дома", "Прочее",
        ],
        "pay_methods": [
            "Наличные", "Карта", "Перевод", "Kaspi QR / Pay", "Прочее",
        ],
        "demo_business": "Демо Микробизнес",
        "demo_products": [
            ("MB-001", "Многоразовая бутылка", "Аксессуары", 40, 20, -1, 10, 1500),
            ("MB-002", "Свеча ручной работы", "Подарки", 25, 10, 0, 8, 1800),
            ("MB-003", "Подарочная коробка", "Подарки", 15, 5, -1, 5, 750),
            ("MB-004", "Кофе в зёрнах 250г", "Еда и напитки", 30, 10, 0, 8, 1800),
            ("MB-005", "Шоппер из хлопка", "Аксессуары", 4, 2, 0, 8, 2100),
        ],
        "demo_sales": [
            (date(2026, 11, 1), "ORD-1001", "Многоразовая бутылка", 2, 4500, 0, None, 90, "Оплачено", "Kaspi QR / Pay", "Демо-продажа"),
            (date(2026, 11, 2), "ORD-1002", "Свеча ручной работы", 1, 6500, 0, 1700, 0, "Оплачено", "Наличные", "Фиксация исторической себестоимости (₸1 700)"),
            (date(2026, 11, 3), "ORD-1003", "Подарочная коробка", 3, 2200, 300, None, 60, "Оплачено", "Карта", "Применена скидка"),
            (date(2026, 11, 4), "ORD-1004", "Кофе в зёрнах 250г", 2, 3500, 0, None, 0, "Оплачено", "Перевод", "Демо-продажа"),
            (date(2026, 11, 5), "ORD-1005", "Многоразовая бутылка", 1, 4500, 0, None, 0, "Оплачено", "Наличные", "Демо-продажа"),
            (date(2026, 11, 6), "ORD-1006", "Свеча ручной работы", 2, 6500, 500, None, 125, "Оплачено", "Kaspi QR / Pay", "Скидка на набор + комиссия Kaspi"),
            (date(2026, 11, 7), "ORD-1007", "Подарочная коробка", 2, 2200, 0, None, 0, "В ожидании", "Карта", "Ожидает оплаты; не входит в выручку"),
            (date(2026, 11, 30), "ORD-1008", "Кофе в зёрнах 250г", 1, 3500, 0, None, 35, "Оплачено", "Kaspi QR / Pay", "Проверка последнего дня периода"),
        ],
        "demo_returns": [
            (date(2026, 11, 10), "RET-001", "ORD-1003", "Подарочная коробка", 1, 2100, "Да", "Завершён", "Клиент вернул 1 нераспечатанную коробку"),
        ],
        "demo_expenses": [
            (date(2026, 11, 1), "EXP-001", "Аренда", "Аренда небольшого помещения", 5000, "Оплачено", "Перевод", "Демо-расход"),
            (date(2026, 11, 2), "EXP-002", "Упаковка и расходники", "Коробки и пакеты", 2500, "Оплачено", "Наличные", "Демо-расход"),
            (date(2026, 11, 3), "EXP-003", "Доставка и транспорт", "Курьерская доставка по городу", 1200, "Оплачено", "Наличные", "Демо-расход"),
            (date(2026, 11, 5), "EXP-004", "Коммунальные", "Интернет и связь", 4500, "Оплачено", "Перевод", "Демо-расход"),
            (date(2026, 11, 6), "EXP-005", "Маркетинг", "Таргет в Instagram Reels", 3000, "В ожидании", "Карта", "Не оплачено; не входит в Дашборд"),
            (date(2026, 11, 7), "EXP-006", "Комиссии и эквайринг", "Обслуживание POS-терминала", 800, "Оплачено", "Перевод", "Демо-расход"),
        ],
        "ui": {
            "start_title": "PROFIT ANALYTICS | MICROBIZ TRACKER v1.1 (RU)",
            "start_sub": "Учёт продаж, возвратов, расходов и склада для микробизнеса в KZT (₸). Рассчитан на 1 000 продаж, 1 000 расходов, 500 возвратов и 200 товаров.",
            "quick_start": "БЫСТРЫЙ СТАРТ — 6 ШАГОВ",
            "steps": [
                ("1", "Заполните Настройки бизнеса", "Укажите название бизнеса и даты отчётного периода. Валюта таблицы — тенге (₸)."),
                ("2", "Заполните Склад и товары", "Замените демо-товары на свой каталог (до 200 позиций), остатки, пороги дозакупа и себестоимость."),
                ("3", "Вносите Продажи", "Выберите товар — категория и себестоимость подтянутся сами. При желании укажите комиссию Kaspi/площадки."),
                ("4", "Фиксируйте Возвраты", "Вносите возвраты на листе «Возвраты», не удаляя прошлые продажи. При «Да» товар вернётся на склад."),
                ("5", "Вносите Расходы", "Записывайте только операционные расходы (аренда, реклама, доставка). Закуп товара вносите в «Приход» на складе."),
                ("6", "Смотрите Дашборд", "Контролируйте чистую выручку, возвраты, себестоимость, операционный результат, Топ-10 товаров и остатки."),
            ],
            "whats_new": "ЧТО НОВОГО В ВЕРСИИ 1.1",
            "new_items": [
                ("Запас на 1 000+ строк", "Продажи и Расходы расширены до 1 000 строк, Возвраты — до 500, Склад — до 200 товаров со сквозным форматированием."),
                ("Автокатегория и история себестоимости", "Категория подтягивается сама, а поле «Своя себестоимость» позволяет зафиксировать прошлую закупочную цену."),
                ("Отдельный лист «Возвраты»", "Возвраты автоматически уменьшают чистую выручку и (при выборе «Да») возвращают товар на склад."),
                ("Комиссии Kaspi / площадок", "Учитывайте комиссию Kaspi QR/Red/Магазин прямо в строке продажи."),
                ("Динамический Дашборд (Топ-10)", "Автоматически ранжирует Топ-10 товаров среди всех 200 позиций и динамически связан со Справочниками."),
            ],
            "rules_hdr": "ВАЖНЫЕ ПРАВИЛА И ОГРАНИЧЕНИЯ",
            "rules": [
                ("Демо-данные", "Примеры строк добавлены для ознакомления. Удалите или замените их своими данными перед началом работы."),
                ("Не бухгалтерский учёт", "Таблица предназначена для управленческого учёта и не заменяет налоговую или официальную бухгалтерию."),
                ("Скрытые технические листы", "Листы «QA Тесты» и «Словарь данных» скрыты для удобства. Чтобы открыть их, нажмите правой кнопкой по вкладке → Показать."),
            ],
            "setup_title": "НАСТРОЙКИ БИЗНЕСА",
            "setup_sub": "Редактируйте голубые ячейки. Показатели Дашборда автоматически рассчитываются за выбранный период (включительно).",
            "setup_headers": ["Параметр", "Ваше значение", "Пояснение"],
            "setup_rows": [
                ("Название бизнеса", "demo_business", "Отображается в шапке Дашборда."),
                ("Код валюты", "KZT", "Форматирование в тенге (₸)."),
                ("Дата начала периода", date(2026, 11, 1), "Первый день, включаемый в Дашборд."),
                ("Дата конца периода", date(2026, 11, 30), "Последний день, включаемый в Дашборд."),
                ("Язык версии", "Русский", "Язык локализации книги."),
                ("Метод себестоимости", "Из Склада + ручная фиксация в продаже", "Берётся со Склада, если не указана в столбце «Своя себестоимость»."),
            ],
            "dash_title": "PROFIT ANALYTICS | БИЗНЕС-ДАШБОРД",
            "dash_sub": "Автоматическая сводка за период, указанный в «Настройках бизнеса». Валюта: KZT (₸).",
            "period_prefix": "Период: ",
            "period_to": " — ",
            "kpi1": ["ОПЛАЧЕННАЯ ВЫРУЧКА", "ВОЗВРАТЫ (ЗАВЕРШ.)", "ЧИСТАЯ ВЫРУЧКА", "СЕБЕСТОИМОСТЬ (НЕТТО)"],
            "kpi2": ["ВАЛОВАЯ ПРИБЫЛЬ", "РАСХОДЫ + КОМИССИИ", "ОПЕРАЦ. РЕЗУЛЬТАТ", "ТОВАРЫ К ДОЗАКУПУ"],
            "kpi3": ["ОЖИДАЕМЫЕ ПРОДАЖИ", "ОПЛАЧЕННЫХ СТРОК", "КОМИССИИ KASPI / ОПЛАТ", "СТОИМОСТЬ СКЛАДА"],
            "exp_sec": "ОПЛАЧЕННЫЕ РАСХОДЫ ПО КАТЕГОРИЯМ",
            "exp_cols": ["Категория расхода", "Сумма (₸)"],
            "top_sec": "ТОП-10 ТОВАРОВ ПО ЧИСТЫМ ПРОДАЖАМ (ИЗ 200)",
            "top_cols": ["Товар / Услуга", "Продано шт.", "Выручка (₸)"],
            "pm_sec": "ОПЛАЧЕННЫЕ ПРОДАЖИ ПО СПОСОБАМ ОПЛАТЫ",
            "pm_cols": ["Способ оплаты", "Кол-во строк", "Выручка (₸)"],
            "chart_exp": "Расходы по категориям (₸)",
            "chart_prod": "Топ-10 товаров по выручке (₸)",
            "sales_title": "ЖУРНАЛ ПРОДАЖ (1 000 СТРОК)",
            "sales_sub": "Голубые столбцы — ввод данных; серые — формулы. Один номер заказа можно использовать для нескольких товаров.",
            "sales_cols": [
                "Дата", "ID заказа", "Товар / Услуга", "Категория", "Кол-во",
                "Цена за шт. (₸)", "Скидка (₸)", "Сумма без скидки (₸)", "Чистая продажа (₸)",
                "Своя себест. (₸)", "Примен. себест. (₸)", "Расч. COGS (₸)",
                "Комиссия (₸)", "Статус оплаты", "Способ оплаты", "Комментарий", "Проверка",
            ],
            "ret_title": "ЖУРНАЛ ВОЗВРАТОВ (500 СТРОК)",
            "ret_sub": "Вносите возвраты здесь вместо удаления прошлых продаж. Завершённые возвраты уменьшают выручку; при «Да» товар возвращается на склад.",
            "ret_cols": [
                "Дата", "ID возврата", "ID исходного заказа", "Товар / Услуга",
                "Кол-во возврата", "Сумма возврата (₸)", "Вернуть на склад?", "Статус",
                "Возврат COGS (₸)", "Причина / Комментарий",
            ],
            "exp_title": "ЖУРНАЛ ОПЕРАЦИОННЫХ РАСХОДОВ (1 000 СТРОК)",
            "exp_sub": "Учитывайте операционные расходы (аренда, реклама, доставка). Закуп товара вносите в «Склад и товары» → «Приход».",
            "exp_cols": [
                "Дата", "ID расхода", "Категория", "Описание",
                "Сумма (₸)", "Статус оплаты", "Способ оплаты", "Комментарий",
            ],
            "inv_title": "СКЛАД И КАТАЛОГ ТОВАРОВ (200 ПОЗИЦИЙ)",
            "inv_sub": "Добавляйте каждый товар один раз. Голубые столбцы — ввод; серые — авторасчёт продаж, возвратов и остатка.",
            "inv_cols": [
                "Артикул (SKU)", "Товар / Услуга", "Категория", "Нач. остаток", "Приход",
                "Продано", "Возвращено на склад", "Корректировка (+/-)", "Текущий остаток",
                "Порог дозакупа", "Себестоимость (₸)", "Стоимость остатка (₸)", "Статус склада",
                "Продажи за период (служебн.)", "Ключ рейтинга (служебн.)",
            ],
            "lists_title": "СПРАВОЧНИКИ И ВЫПАДАЮЩИЕ СПИСКИ",
            "lists_sub": "Категории расходов и способы оплаты на Дашборде связаны с этим листом. Не меняйте порядок статусов в столбцах C, E и F.",
            "lists_cols": [
                "Категории расходов", "Категории товаров", "Статус оплаты",
                "Способ оплаты", "Возврат на склад", "Статус возврата",
            ],
            "qa_title": "АВТОПРОВЕРКА ФОРМУЛ — QA ТЕСТЫ (СЛУЖЕБНЫЙ ЛИСТ)",
            "qa_sub": "Все 10 тестов проверяют живые ячейки и формулы книги. Лист скрыт по умолчанию.",
            "qa_cols": ["ID теста", "Проверяемый сценарий", "Ожидается", "Факт", "Статус", "Комментарий"],
            "dict_title": "СПЕЦИФИКАЦИЯ | СЛОВАРЬ ДАННЫХ (v1.1)",
            "dict_sub": "Описание всех листов, столбцов и формул версии 1.1. Лист скрыт по умолчанию.",
            "dict_cols": ["Лист", "Поле", "Тип", "Формула / Назначение", "Правило / Рекомендация"],
        },
    },
    "KZ": {
        "filename": "profit_analytics_microbiz_tracker_v1.1_KZ.xlsx",
        "lang_label": "Қазақша",
        "currency_code": "KZT",
        "qa_expected": {
            "qa01": 6300,
            "qa02": 49300,
            "qa04": 1700,
            "qa05": 2100,
            "qa10": 16190,
            "qa01_note": "3 x 2 200 - 300",
            "qa04_note": "Қоймадағы 1 800 орнына 1 700 бекітілді",
            "qa10_note": "47 200 - 16 700 - 14 310 = 16 190",
        },
        "sheets": {
            "start": "Бастау",
            "setup": "Бизнес баптауы",
            "dash": "Дашборд",
            "sales": "Сатылымдар",
            "returns": "Қайтарулар",
            "expenses": "Шығындар",
            "inventory": "Қойма және тауар",
            "lists": "Анықтамалық",
            "qa": "QA Тесттер",
            "dict": "Деректер сөздігі",
        },
        "kzt_fmt": '"₸"#,##0.00;[RED]-"₸"#,##0.00',
        "num_fmt": "#,##0.00;[RED]-#,##0.00",
        "int_fmt": "#,##0",
        "date_fmt": "DD.MM.YYYY",
        "status_paid": "Төленді",
        "status_pending": "Күтуде",
        "status_cancelled": "Бас тартылды",
        "yes": "Иә",
        "no": "Жоқ",
        "ret_completed": "Аяқталды",
        "ret_pending": "Күтуде",
        "reorder": "ТАПСЫРЫС",
        "ok": "OK",
        "warn_add_inv": "ҚОЙМАҒА ҚОСУ",
        "warn_discount": "ЖЕҢІЛДІКТІ ТЕКСЕР",
        "warn_cost": "ӨЗІНДІК ҚҰН ЖОҚ",
        "warn_dup": "ҚАЙТАЛАНҒАН ЖОЛ",
        "expense_cats": [
            "Жалдау ақысы", "Коммуналдық", "Қаптама және шығын", "Маркетинг",
            "Жеткізу және көлік", "Комиссия және төлем", "Қызмет көрсету", "Басқа",
        ],
        "product_cats": [
            "Тауарлар", "Қызметтер", "Тамақ және сусын", "Аксессуарлар",
            "Сыйлықтар", "Үйге арналған", "Басқа",
        ],
        "pay_methods": [
            "Қолма-қол", "Карта", "Аударым", "Kaspi QR / Pay", "Басқа",
        ],
        "demo_business": "Демо Микробизнес",
        "demo_products": [
            ("MB-001", "Көп реттік бөтелке", "Аксессуарлар", 40, 20, -1, 10, 1500),
            ("MB-002", "Қолдан жасалған шам", "Сыйлықтар", 25, 10, 0, 8, 1800),
            ("MB-003", "Сыйлық қорабы", "Сыйлықтар", 15, 5, -1, 5, 750),
            ("MB-004", "Кофе дәндері 250г", "Тамақ және сусын", 30, 10, 0, 8, 1800),
            ("MB-005", "Мақта шоппер", "Аксессуарлар", 4, 2, 0, 8, 2100),
        ],
        "demo_sales": [
            (date(2026, 11, 1), "ORD-1001", "Көп реттік бөтелке", 2, 4500, 0, None, 90, "Төленді", "Kaspi QR / Pay", "Демо сатылым"),
            (date(2026, 11, 2), "ORD-1002", "Қолдан жасалған шам", 1, 6500, 0, 1700, 0, "Төленді", "Қолма-қол", "Тарихи өзіндік құнды бекіту (₸1 700)"),
            (date(2026, 11, 3), "ORD-1003", "Сыйлық қорабы", 3, 2200, 300, None, 60, "Төленді", "Карта", "Жеңілдік қолданылды"),
            (date(2026, 11, 4), "ORD-1004", "Кофе дәндері 250г", 2, 3500, 0, None, 0, "Төленді", "Аударым", "Демо сатылым"),
            (date(2026, 11, 5), "ORD-1005", "Көп реттік бөтелке", 1, 4500, 0, None, 0, "Төленді", "Қолма-қол", "Демо сатылым"),
            (date(2026, 11, 6), "ORD-1006", "Қолдан жасалған шам", 2, 6500, 500, None, 125, "Төленді", "Kaspi QR / Pay", "Жинақ жеңілдігі + Kaspi комиссиясы"),
            (date(2026, 11, 7), "ORD-1007", "Сыйлық қорабы", 2, 2200, 0, None, 0, "Күтуде", "Карта", "Төлем күтілуде; түсімге кірмейді"),
            (date(2026, 11, 30), "ORD-1008", "Кофе дәндері 250г", 1, 3500, 0, None, 35, "Төленді", "Kaspi QR / Pay", "Кезеңнің соңғы күнін тексеру"),
        ],
        "demo_returns": [
            (date(2026, 11, 10), "RET-001", "ORD-1003", "Сыйлық қорабы", 1, 2100, "Иә", "Аяқталды", "Клиент 1 ашылмаған қорапты қайтарды"),
        ],
        "demo_expenses": [
            (date(2026, 11, 1), "EXP-001", "Жалдау ақысы", "Шағын орынды жалдау", 5000, "Төленді", "Аударым", "Демо шығын"),
            (date(2026, 11, 2), "EXP-002", "Қаптама және шығын", "Қораптар мен пакеттер", 2500, "Төленді", "Қолма-қол", "Демо шығын"),
            (date(2026, 11, 3), "EXP-003", "Жеткізу және көлік", "Қала ішінде курьермен жеткізу", 1200, "Төленді", "Қолма-қол", "Демо шығын"),
            (date(2026, 11, 5), "EXP-004", "Коммуналдық", "Интернет және байланыс", 4500, "Төленді", "Аударым", "Демо шығын"),
            (date(2026, 11, 6), "EXP-005", "Маркетинг", "Instagram Reels жарнамасы", 3000, "Күтуде", "Карта", "Төленбеген; Дашбордқа кірмейді"),
            (date(2026, 11, 7), "EXP-006", "Комиссия және төлем", "POS-терминал қызметі", 800, "Төленді", "Аударым", "Демо шығын"),
        ],
        "ui": {
            "start_title": "PROFIT ANALYTICS | MICROBIZ TRACKER v1.1 (KZ)",
            "start_sub": "Микробизнеске арналған сатылым, қайтару, шығын және қойма есебі (KZT ₸). 1 000 сатылым, 1 000 шығын, 500 қайтару және 200 тауарға арналған.",
            "quick_start": "ЖЫЛДАМ БАСТАУ — 6 ҚАДАМ",
            "steps": [
                ("1", "Бизнес баптауын толтырыңыз", "Бизнес атауын және есеп беру кезеңін енгізіңіз. Валюта — теңге (₸)."),
                ("2", "Қойма және тауарды толтырыңыз", "Демо тауарларды өз каталогыңызға ауыстырыңыз (200 тауарға дейін), қалдық пен өзіндік құнды енгізіңіз."),
                ("3", "Сатылымдарды тіркеңіз", "Тауарды таңдаңыз — санат пен өзіндік құн автоматты түрде толтырылады. Қаласаңыз Kaspi комиссиясын енгізіңіз."),
                ("4", "Қайтаруларды тіркеңіз", "Өткен сатылымды өшірмей, «Қайтарулар» парағына жазыңыз. «Иә» таңдалса, тауар қоймаға оралады."),
                ("5", "Шығындарды енгізіңіз", "Тек операциялық шығындарды жазыңыз (жалдау, жарнама, жеткізу). Тауар сатып алуды «Қойма» → «Кіріс» бөліміне жазыңыз."),
                ("6", "Дашбордты қараңыз", "Таза түсім, қайтарулар, өзіндік құн, операциялық нәтиже, Топ-10 тауар және тапсырыс ескертулерін бақылаңыз."),
            ],
            "whats_new": "1.1 НҰСҚАСЫНДАҒЫ ЖАҢАЛЫҚТАР",
            "new_items": [
                ("1 000+ жол сыйымдылығы", "Сатылымдар мен Шығындар 1 000 жолға, Қайтарулар 500 жолға, Қойма 200 тауарға дейін форматталған."),
                ("Автосанат және тарихи өзіндік құн", "Санат автоматты түрде алынады, ал «Жеке өзіндік құн» бағаны бұрынғы маржаны сақтауға мүмкіндік береді."),
                ("Бөлек «Қайтарулар» парағы", "Аяқталған қайтарулар таза түсімді азайтады және тауарды қоймаға автоматты түрде қайтарады."),
                ("Kaspi / төлем комиссиялары", "Kaspi QR/Red/Магазин комиссиясын тікелей сатылым жолында есепке алыңыз."),
                ("Динамикалық Топ-10 Дашборд", "Барлық 200 тауар арасынан Топ-10 тауарды автоматты іріктейді және Анықтамалықпен тікелей байланысқан."),
            ],
            "rules_hdr": "МАҢЫЗДЫ ЕРЕЖЕЛЕР МЕН ШЕКТЕУЛЕР",
            "rules": [
                ("Демо деректер", "Мысал жолдар тек танысу үшін берілген. Нақты жұмыс алдында оларды өшіріңіз немесе ауыстырыңыз."),
                ("Бухгалтерия ескертуі", "Бұл кесте басқарушылық есепке арналған және ресми бухгалтерлік немесе салықтық есепті алмастырмайды."),
                ("Жасырын техникалық парақтар", "«QA Тесттер» және «Деректер сөздігі» ыңғайлылық үшін жасырылған. Көру үшін парақ атауын оң жақпен басып → Көрсету таңдаңыз."),
            ],
            "setup_title": "БИЗНЕС БАПТАУЫ",
            "setup_sub": "Көкшіл ұяшықтарды өңдеңіз. Дашборд көрсеткіштері төмендегі күндер аралығы бойынша автоматты есептеледі.",
            "setup_headers": ["Параметр", "Сіздің мәніңіз", "Түсіндірме"],
            "setup_rows": [
                ("Бизнес атауы", "demo_business", "Дашбордтың жоғарғы жағында көрсетіледі."),
                ("Валюта коды", "KZT", "Теңгемен (₸) форматталған."),
                ("Кезеңнің басталу күні", date(2026, 11, 1), "Дашбордқа кіретін бірінші күн (қоса алғанда)."),
                ("Кезеңнің аяқталу күні", date(2026, 11, 30), "Дашбордқа кіретін соңғы күн (қоса алғанда)."),
                ("Нұсқа тілі", "Қазақша", "Кестенің тілі."),
                ("Өзіндік құн әдісі", "Қоймадан алу + сатылымда бекіту", "Егер «Жеке өзіндік құн» бос болса, Қоймадағы баға алынады."),
            ],
            "dash_title": "PROFIT ANALYTICS | БИЗНЕС-ДАШБОРД",
            "dash_sub": "«Бизнес баптауы» парағындағы кезең бойынша автоматты жиынтық. Валюта: KZT (₸).",
            "period_prefix": "Кезең: ",
            "period_to": " — ",
            "kpi1": ["ТӨЛЕНГЕН ТҮСІМ", "ҚАЙТАРУЛАР (АЯҚТ.)", "ТАЗА ТҮСІМ", "ӨЗІНДІК ҚҰН (НЕТТО)"],
            "kpi2": ["ЖАЛПЫ ПАЙДА", "ШЫҒЫНДАР + КОМИССИЯ", "ОПЕРАЦ. НӘТИЖЕ", "ТАПСЫРЫС ЕСКЕРТУІ"],
            "kpi3": ["КҮТІЛУДЕГІ САТЫЛЫМ", "ТӨЛЕНГЕН ЖОЛДАР", "KASPI / ТӨЛЕМ КОМИССИЯСЫ", "ҚОЙМА ҚҰНЫ"],
            "exp_sec": "САНАТТАР БОЙЫНША ТӨЛЕНГЕН ШЫҒЫНДАР",
            "exp_cols": ["Шығын санаты", "Сома (₸)"],
            "top_sec": "ТАЗА САТЫЛЫМ БОЙЫНША ТОП-10 ТАУАР (200 ІШІНЕН)",
            "top_cols": ["Тауар / Қызмет", "Сатылды дана", "Түсім (₸)"],
            "pm_sec": "ТӨЛЕМ ӘДІСТЕРІ БОЙЫНША САТЫЛЫМДАР",
            "pm_cols": ["Төлем әдісі", "Жол саны", "Түсім (₸)"],
            "chart_exp": "Санаттар бойынша шығындар (₸)",
            "chart_prod": "Топ-10 тауар (₸)",
            "sales_title": "САТЫЛЫМДАР ЖУРНАЛЫ (1 000 ЖОЛ)",
            "sales_sub": "Көкшіл бағандар — дерек енгізу; сұр — формулалар. Бір тапсырыс нөмірін бірнеше тауарға қолдануға болады.",
            "sales_cols": [
                "Күні", "Тапсырыс ID", "Тауар / Қызмет", "Санат", "Саны",
                "Бағасы (₸)", "Жеңілдік (₸)", "Жалпы сома (₸)", "Таза сатылым (₸)",
                "Жеке өзінд. құн (₸)", "Қолдан. өзінд. құн (₸)", "Есепт. COGS (₸)",
                "Комиссия (₸)", "Төлем мәртебесі", "Төлем әдісі", "Түсініктеме", "Тексеру",
            ],
            "ret_title": "ҚАЙТАРУЛАР ЖУРНАЛЫ (500 ЖОЛ)",
            "ret_sub": "Өткен сатылымды өшірмей, қайтаруды осында жазыңыз. Аяқталған қайтару түсімді азайтады; «Иә» тауарды қоймаға қайтарады.",
            "ret_cols": [
                "Күні", "Қайтару ID", "Бастапқы тапсырыс ID", "Тауар / Қызмет",
                "Қайтарылған сан", "Қайтару сомасы (₸)", "Қоймаға қайтару?", "Мәртебесі",
                "Қайтарылған COGS (₸)", "Себебі / Түсініктеме",
            ],
            "exp_title": "ОПЕРАЦИЯЛЫҚ ШЫҒЫНДАР ЖУРНАЛЫ (1 000 ЖОЛ)",
            "exp_sub": "Операциялық шығындарды жазыңыз (жалдау, жарнама, жеткізу). Тауар сатып алуды «Қойма және тауар» → «Кіріс» бағанына енгізіңіз.",
            "exp_cols": [
                "Күні", "Шығын ID", "Санат", "Сипаттама",
                "Сома (₸)", "Төлем мәртебесі", "Төлем әдісі", "Түсініктеме",
            ],
            "inv_title": "ҚОЙМА ЖӘНЕ ТАУАР КАТАЛОГЫ (200 ТАУАР)",
            "inv_sub": "Әр тауарды бір рет қосыңыз. Көкшіл бағандар — енгізу; сұр — сатылым, қайтару және қалдықты автоесептеу.",
            "inv_cols": [
                "Артикул (SKU)", "Тауар / Қызмет", "Санат", "Бастапқы қалдық", "Кіріс",
                "Сатылды", "Қоймаға қайтарылды", "Түзету (+/-)", "Ағымдағы қалдық",
                "Тапсырыс шегі", "Өзіндік құн (₸)", "Қалдық құны (₸)", "Қойма мәртебесі",
                "Кезең сатылымы (қосымша)", "Рейтинг кілті (қосымша)",
            ],
            "lists_title": "АНЫҚТАМАЛЫҚ ЖӘНЕ ТІЗІМДЕР",
            "lists_sub": "Дашбордтағы шығын санаттары мен төлем әдістері осы параққа байланған. C, E, F бағандарындағы мәртебелер ретін өзгертпеңіз.",
            "lists_cols": [
                "Шығын санаттары", "Тауар санаттары", "Төлем мәртебесі",
                "Төлем әдісі", "Қоймаға қайтару", "Қайтару мәртебесі",
            ],
            "qa_title": "АВТОТЕКСЕРУ — QA ТЕСТТЕР (ҚЫЗМЕТТІК ПАРАҚ)",
            "qa_sub": "Барлық 10 тест кітаптың нақты ұяшықтары мен формулаларын тексереді. Әдепкі бойынша жасырылған.",
            "qa_cols": ["Тест ID", "Тексерілетін сценарий", "Күтілетін мән", "Нақты мән", "Нәтиже", "Түсініктеме"],
            "dict_title": "СПЕЦИФИКАЦИЯ | ДЕРЕКТЕР СӨЗДІГІ (v1.1)",
            "dict_sub": "1.1 нұсқасының барлық парақтары, бағандары және формулалары. Әдепкі бойынша жасырылған.",
            "dict_cols": ["Парақ", "Өріс", "Түрі", "Формула / Мақсаты", "Ереже / Нұсқаулық"],
        },
    },
    "US": {
        "filename": "profit_analytics_microbiz_tracker_v1.1_US_Etsy.xlsx",
        "lang_label": "English (USD)",
        "currency_code": "USD",
        "qa_expected": {
            "qa01": 34,
            "qa02": 240,
            "qa04": 8.5,
            "qa05": 11,
            "qa10": 58.5,
            "qa01_note": "3 x $12 - $2 = $34",
            "qa04_note": "Overrides $9.00 Inventory cost",
            "qa10_note": "$229.00 - $85.50 - $85.00 = $58.50",
        },
        "sheets": {
            "start": "Start Here",
            "setup": "Business Setup",
            "dash": "Dashboard",
            "sales": "Sales",
            "returns": "Returns",
            "expenses": "Expenses",
            "inventory": "Inventory",
            "lists": "Lists",
            "qa": "QA Tests",
            "dict": "Data Dictionary",
        },
        "kzt_fmt": '"$"#,##0.00;[RED]-"$"#,##0.00',
        "num_fmt": "#,##0.00;[RED]-#,##0.00",
        "int_fmt": "#,##0",
        "date_fmt": "DD-MMM-YYYY",
        "status_paid": "Paid",
        "status_pending": "Pending",
        "status_cancelled": "Cancelled",
        "yes": "Yes",
        "no": "No",
        "ret_completed": "Completed",
        "ret_pending": "Pending",
        "reorder": "REORDER",
        "ok": "OK",
        "warn_add_inv": "ADD TO INVENTORY",
        "warn_discount": "CHECK DISCOUNT",
        "warn_cost": "CHECK UNIT COST",
        "warn_dup": "DUPLICATE LINE",
        "expense_cats": [
            "Rent", "Utilities", "Supplies", "Marketing",
            "Shipping & Delivery", "Payment Fees", "Software & Tools", "Other",
        ],
        "product_cats": [
            "Products", "Services", "Food & Beverage", "Accessories",
            "Gifts", "Home Goods", "Other",
        ],
        "pay_methods": [
            "Cash", "Card", "Bank Transfer", "Stripe / PayPal", "Other",
        ],
        "demo_business": "Studio Craft Demo Shop",
        "demo_products": [
            ("MB-001", "Reusable Water Bottle", "Accessories", 40, 20, -1, 10, 8),
            ("MB-002", "Handmade Soy Candle", "Gifts", 25, 10, 0, 8, 9),
            ("MB-003", "Curated Gift Box", "Gifts", 15, 5, -1, 5, 4),
            ("MB-004", "Roasted Coffee Beans 250g", "Food & Beverage", 30, 10, 0, 8, 9),
            ("MB-005", "Canvas Tote Bag", "Accessories", 4, 2, 0, 8, 11),
        ],
        "demo_sales": [
            (date(2026, 11, 1), "ORD-1001", "Reusable Water Bottle", 2, 22, 0, None, 1.5, "Paid", "Stripe / PayPal", "Demo online order"),
            (date(2026, 11, 2), "ORD-1002", "Handmade Soy Candle", 1, 30, 0, 8.5, 0, "Paid", "Cash", "Locked historical cost override ($8.50)"),
            (date(2026, 11, 3), "ORD-1003", "Curated Gift Box", 3, 12, 2, None, 1.0, "Paid", "Card", "Discount applied"),
            (date(2026, 11, 4), "ORD-1004", "Roasted Coffee Beans 250g", 2, 18, 0, None, 0, "Paid", "Bank Transfer", "Demo order"),
            (date(2026, 11, 5), "ORD-1005", "Reusable Water Bottle", 1, 22, 0, None, 0, "Paid", "Cash", "Local market sale"),
            (date(2026, 11, 6), "ORD-1006", "Handmade Soy Candle", 2, 30, 4, None, 2.0, "Paid", "Stripe / PayPal", "Bundle discount + processing fee"),
            (date(2026, 11, 7), "ORD-1007", "Curated Gift Box", 2, 12, 0, None, 0, "Pending", "Card", "Pending payment; excluded from totals"),
            (date(2026, 11, 30), "ORD-1008", "Roasted Coffee Beans 250g", 1, 18, 0, None, 0.5, "Paid", "Stripe / PayPal", "End-of-period inclusive date check"),
        ],
        "demo_returns": [
            (date(2026, 11, 10), "RET-001", "ORD-1003", "Curated Gift Box", 1, 11, "Yes", "Completed", "Customer returned 1 unopened box"),
        ],
        "demo_expenses": [
            (date(2026, 11, 1), "EXP-001", "Rent", "Studio workspace allocation", 30, "Paid", "Bank Transfer", "Demo expense"),
            (date(2026, 11, 2), "EXP-002", "Supplies", "Shipping boxes & labels", 15, "Paid", "Cash", "Demo expense"),
            (date(2026, 11, 3), "EXP-003", "Shipping & Delivery", "Postage & courier pickup", 8, "Paid", "Card", "Demo expense"),
            (date(2026, 11, 5), "EXP-004", "Utilities", "Internet & studio utilities", 22, "Paid", "Bank Transfer", "Demo expense"),
            (date(2026, 11, 6), "EXP-005", "Marketing", "Social media ad test", 18, "Pending", "Card", "Pending; excluded from Dashboard"),
            (date(2026, 11, 7), "EXP-006", "Payment Fees", "Monthly card reader fee", 5, "Paid", "Bank Transfer", "Demo expense"),
        ],
        "ui": {
            "start_title": "PROFIT ANALYTICS | MICROBIZ TRACKER v1.1 (USD)",
            "start_sub": "Small business sales, returns, expenses & inventory tracker in USD ($). Preformatted for 1,000 sales, 1,000 expenses, 500 returns & 200 products.",
            "quick_start": "QUICK START — 6 STEPS",
            "steps": [
                ("1", "Review Business Setup", "Enter your shop name and reporting dates. Values are formatted in USD ($)."),
                ("2", "Set Up Inventory", "Replace demo items with your catalog (up to 200 products), opening stock, reorder levels and unit costs."),
                ("3", "Record Sales", "Pick a product—Category and Unit Cost fill automatically. Optional: enter Cost Override to lock historical cost, or Platform/Processing Fee."),
                ("4", "Record Returns (If Any)", "Log refunds in the Returns tab instead of editing past sales. Choose Yes under Restock to add units back to inventory."),
                ("5", "Record Expenses", "Enter operating expenses only (rent, ads, shipping). Record stock purchases in Inventory → Stock In to avoid double-counting."),
                ("6", "Read Dashboard", "Review Net Revenue, Refunds, COGS, Operating Result, Top 10 Products, Payment Methods and Reorder Alerts."),
            ],
            "whats_new": "KEY FEATURES IN VERSION 1.1",
            "new_items": [
                ("1,000+ Row Capacity", "Sales & Expenses support 1,000 rows, Returns 500 rows, Inventory 200 products — all preformatted and validated."),
                ("Auto Category & Historical COGS", "Sales auto-fills Category from Inventory and includes an optional Unit Cost Override column to preserve past margins."),
                ("Returns & Refunds Tab", "Dedicated refund register that reduces Net Revenue and optionally restocks returned units and COGS."),
                ("Platform & Payment Fees", "Track Etsy/Stripe/PayPal/card fees right inside Sales without cluttering operating expenses."),
                ("Dynamic Top-10 Dashboard", "Automatically ranks your Top 10 products across all 200 catalog items and links Expense Categories live to Lists."),
            ],
            "rules_hdr": "IMPORTANT RULES & LIMITATIONS",
            "rules": [
                ("Demo data", "Rows already populated are illustrative only. Delete or replace them before entering real business data."),
                ("Accounting note", "This is an operational management workbook, not statutory accounting, tax or payroll software."),
                ("Hidden dev tabs", "QA Tests and Data Dictionary are hidden by default to keep your workspace clean. Right-click any sheet tab → Unhide to view them."),
            ],
            "setup_title": "BUSINESS SETUP",
            "setup_sub": "Edit the light blue cells. Dashboard KPIs automatically filter to the inclusive date range below.",
            "setup_headers": ["Setting", "Your Value", "Instructions"],
            "setup_rows": [
                ("Business Name", "demo_business", "Displayed at the top of the Dashboard."),
                ("Currency Code", "USD", "Formatted in US Dollars ($)."),
                ("Report Start Date", date(2026, 11, 1), "First inclusive date in Dashboard totals."),
                ("Report End Date", date(2026, 11, 30), "Last inclusive date in Dashboard totals."),
                ("Edition Language", "English (USD)", "International Etsy edition."),
                ("Costing Method", "Inventory lookup + optional sale-level override", "Uses Inventory Unit Cost unless overridden in Sales → Cost Override."),
            ],
            "dash_title": "PROFIT ANALYTICS | BUSINESS DASHBOARD",
            "dash_sub": "Live operational overview for the reporting period in Business Setup. Currency: USD ($).",
            "period_prefix": "Period: ",
            "period_to": " to ",
            "kpi1": ["GROSS PAID REVENUE", "COMPLETED REFUNDS", "NET REVENUE", "EST. COGS (NET)"],
            "kpi2": ["GROSS PROFIT", "EXPENSES + FEES", "OPERATING RESULT", "REORDER ALERTS"],
            "kpi3": ["PENDING SALES VALUE", "PAID SALE LINES", "PLATFORM / PAYMENT FEES", "CURRENT STOCK VALUE"],
            "exp_sec": "PAID EXPENSES BY CATEGORY (LINKED TO LISTS)",
            "exp_cols": ["Expense Category", "Paid Amount ($)"],
            "top_sec": "TOP 10 PRODUCTS BY NET SALES (ALL 200 ITEMS)",
            "top_cols": ["Product / Service", "Units Sold", "Net Sales ($)"],
            "pm_sec": "PAID SALES BY PAYMENT METHOD",
            "pm_cols": ["Payment Method", "Sale Lines", "Net Sales ($)"],
            "chart_exp": "Paid Expenses by Category ($)",
            "chart_prod": "Top 10 Products by Net Sales ($)",
            "sales_title": "SALES REGISTER (1,000 ROWS)",
            "sales_sub": "Light blue = inputs; grey = automatic formulas. Multiple items can share one Order ID. Leave Cost Override blank to use Inventory cost.",
            "sales_cols": [
                "Date", "Order ID", "Product / Service", "Category", "Qty",
                "Unit Price ($)", "Discount ($)", "Gross Sales ($)", "Net Sales ($)",
                "Cost Override ($)", "Applied Unit Cost ($)", "Est. COGS ($)",
                "Platform Fee ($)", "Payment Status", "Payment Method", "Notes", "Row Check",
            ],
            "ret_title": "RETURNS & REFUNDS REGISTER (500 ROWS)",
            "ret_sub": "Record refunds here instead of deleting historical sales. Completed returns reduce Net Revenue; Restock = Yes adds units back to Inventory.",
            "ret_cols": [
                "Date", "Return ID", "Original Order ID", "Product / Service",
                "Qty Returned", "Refund Amount ($)", "Restock?", "Status",
                "Restocked COGS ($)", "Reason / Notes",
            ],
            "exp_title": "OPERATING EXPENSES REGISTER (1,000 ROWS)",
            "exp_sub": "Record operating expenses (rent, ads, shipping, supplies). Record stock purchases in Inventory → Stock In to avoid double-counting COGS.",
            "exp_cols": [
                "Date", "Expense ID", "Category", "Description",
                "Amount ($)", "Payment Status", "Payment Method", "Notes",
            ],
            "inv_title": "INVENTORY & PRODUCT CATALOG (200 PRODUCTS)",
            "inv_sub": "Add each product once. Light blue = inputs; grey = automatic formulas. Units Sold and Units Restocked update automatically.",
            "inv_cols": [
                "SKU", "Product / Service", "Category", "Opening Stock", "Stock In",
                "Units Sold", "Units Restocked", "Adjustment (+/-)", "Stock on Hand",
                "Reorder Level", "Unit Cost ($)", "Stock Value ($)", "Stock Status",
                "Period Net Sales (Helper)", "Rank Key (Helper)",
            ],
            "lists_title": "DROPDOWN LISTS & REFERENCE VALUES",
            "lists_sub": "Dashboard expense categories and payment methods link directly here. Keep Status rows in their original positions.",
            "lists_cols": [
                "Expense Category", "Product Category", "Payment Status",
                "Payment Method", "Restock Options", "Return Status",
            ],
            "qa_title": "LIVE QUALITY ASSURANCE TESTS (DEVELOPER TAB)",
            "qa_sub": "All 10 tests check live workbook cells and formulas (not hardcoded math). Hidden by default for end users.",
            "qa_cols": ["Test ID", "Live Check Scenario", "Expected", "Actual", "Result", "Notes"],
            "dict_title": "PRODUCT SPECIFICATION | DATA DICTIONARY (v1.1)",
            "dict_sub": "Reference documentation for all v1.1 sheets, columns and formula rules. Hidden by default for end users.",
            "dict_cols": ["Sheet", "Field", "Type", "Formula / Purpose", "Rule / Guidance"],
        },
    },
}


def qname(sheet_name):
    return f"'{sheet_name}'" if " " in sheet_name else sheet_name


def style_banner(ws, max_col, title, subtitle, st):
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=max_col)
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=max_col)
    c1 = ws.cell(1, 1, title)
    c1.fill = st["banner_fill"]
    c1.font = st["banner_font"]
    c1.alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[1].height = 30

    c2 = ws.cell(2, 1, subtitle)
    c2.fill = st["formula_fill"]
    c2.font = st["subtitle_font"]
    c2.alignment = Alignment(horizontal="left", vertical="center", indent=1, wrap_text=True)
    ws.row_dimensions[2].height = 22
    ws.row_dimensions[3].height = 10


def build_workbook(locale_code, out_dir):
    cfg = LOCALES[locale_code]
    s = cfg["sheets"]
    ui = cfg["ui"]
    st = make_styles()

    wb = openpyxl.Workbook()
    # Remove default sheet
    wb.remove(wb.active)

    ws_start = wb.create_sheet(s["start"])
    ws_setup = wb.create_sheet(s["setup"])
    ws_dash = wb.create_sheet(s["dash"])
    ws_sales = wb.create_sheet(s["sales"])
    ws_ret = wb.create_sheet(s["returns"])
    ws_exp = wb.create_sheet(s["expenses"])
    ws_inv = wb.create_sheet(s["inventory"])
    ws_lists = wb.create_sheet(s["lists"])
    ws_qa = wb.create_sheet(s["qa"])
    ws_dict = wb.create_sheet(s["dict"])

    for ws in wb.worksheets:
        ws.views.sheetView[0].showGridLines = True

    sn_setup = qname(s["setup"])
    sn_dash = qname(s["dash"])
    sn_sales = qname(s["sales"])
    sn_ret = qname(s["returns"])
    sn_exp = qname(s["expenses"])
    sn_inv = qname(s["inventory"])
    sn_lists = qname(s["lists"])

    # ------------------------------------------------------------------
    # 1. LISTS
    # ------------------------------------------------------------------
    style_banner(ws_lists, 6, ui["lists_title"], ui["lists_sub"], st)
    ws_lists.freeze_panes = "A5"
    for col_idx, h in enumerate(ui["lists_cols"], 1):
        c = ws_lists.cell(4, col_idx, h)
        c.fill = st["section_fill"]
        c.font = st["header_font"]
        c.alignment = st["center"]
        c.border = st["border"]
    ws_lists.row_dimensions[4].height = 24

    list_columns = [
        cfg["expense_cats"],
        cfg["product_cats"],
        [cfg["status_paid"], cfg["status_pending"], cfg["status_cancelled"]],
        cfg["pay_methods"],
        [cfg["yes"], cfg["no"]],
        [cfg["ret_completed"], cfg["ret_pending"]],
    ]
    for col_idx, items in enumerate(list_columns, 1):
        for r_offset, val in enumerate(items):
            cell = ws_lists.cell(5 + r_offset, col_idx, val)
            cell.fill = st["input_fill"] if col_idx in (1, 2, 4) else st["formula_fill"]
            cell.font = st["body_font"]
            cell.alignment = st["left"]
            cell.border = st["border"]
    for col_idx, w in enumerate([24, 22, 18, 20, 18, 18], 1):
        ws_lists.column_dimensions[get_column_letter(col_idx)].width = w

    # ------------------------------------------------------------------
    # 2. BUSINESS SETUP
    # ------------------------------------------------------------------
    style_banner(ws_setup, 4, ui["setup_title"], ui["setup_sub"], st)
    ws_setup.freeze_panes = "A5"
    for col_idx, h in enumerate(ui["setup_headers"], 1):
        c = ws_setup.cell(4, col_idx, h)
        c.fill = st["section_fill"]
        c.font = st["header_font"]
        c.alignment = st["left"]
        c.border = st["border"]
    ws_setup.row_dimensions[4].height = 24

    for idx, (label, val, instr) in enumerate(ui["setup_rows"], start=5):
        actual_val = cfg["demo_business"] if val == "demo_business" else val
        c1 = ws_setup.cell(idx, 1, label)
        c2 = ws_setup.cell(idx, 2, actual_val)
        c3 = ws_setup.cell(idx, 3, instr)
        c1.fill = st["formula_fill"]
        c1.font = st["bold_font"]
        c1.alignment = st["left"]
        c1.border = st["border"]

        c2.fill = st["input_fill"] if idx in (5, 7, 8) else st["formula_fill"]
        c2.font = st["bold_font"]
        c2.alignment = st["left"]
        c2.border = st["border"]
        if isinstance(actual_val, date):
            c2.number_format = cfg["date_fmt"]

        c3.fill = st["white_fill"]
        c3.font = st["body_font"]
        c3.alignment = st["left"]
        c3.border = st["border"]
        ws_setup.row_dimensions[idx].height = 22

    # Date validation: End Date >= Start Date
    dv_end = DataValidation(type="date", operator="greaterThanOrEqual", formula1="=$B$7", allow_blank=False)
    ws_setup.add_data_validation(dv_end)
    dv_end.add("B8")

    for col_idx, w in enumerate([26, 36, 56, 8], 1):
        ws_setup.column_dimensions[get_column_letter(col_idx)].width = w

    # ------------------------------------------------------------------
    # 3. INVENTORY (200 rows: 5..204)
    # ------------------------------------------------------------------
    inv_end = 4 + INVENTORY_ROWS
    sales_end = 4 + SALES_ROWS
    ret_end = 4 + RETURN_ROWS
    exp_end = 4 + EXPENSE_ROWS

    style_banner(ws_inv, 13, ui["inv_title"], ui["inv_sub"], st)
    ws_inv.freeze_panes = "A5"
    for col_idx, h in enumerate(ui["inv_cols"], 1):
        c = ws_inv.cell(4, col_idx, h)
        c.fill = st["section_fill"]
        c.font = st["header_font"]
        c.alignment = st["center"]
        c.border = st["border"]
    ws_inv.row_dimensions[4].height = 28

    inv_input_cols = {1, 2, 3, 4, 5, 8, 10, 11}
    inv_formula_cols = {6, 7, 9, 12, 13, 14, 15}

    for r in range(5, inv_end + 1):
        # Formulas
        ws_inv.cell(r, 6, f'=IF(B{r}="","",SUMIFS({sn_sales}!$E$5:$E${sales_end},{sn_sales}!$C$5:$C${sales_end},B{r},{sn_sales}!$N$5:$N${sales_end},{sn_lists}!$C$5))')
        ws_inv.cell(r, 7, f'=IF(B{r}="","",SUMIFS({sn_ret}!$E$5:$E${ret_end},{sn_ret}!$D$5:$D${ret_end},B{r},{sn_ret}!$G$5:$G${ret_end},{sn_lists}!$E$5,{sn_ret}!$H$5:$H${ret_end},{sn_lists}!$F$5))')
        ws_inv.cell(r, 9, f'=IF(B{r}="","",IF(D{r}="",0,D{r})+IF(E{r}="",0,E{r})+G{r}+IF(H{r}="",0,H{r})-F{r})')
        ws_inv.cell(r, 12, f'=IF(B{r}="","",I{r}*IF(K{r}="",0,K{r}))')
        ws_inv.cell(r, 13, f'=IF(B{r}="","",IF(I{r}<=IF(J{r}="",0,J{r}),"{cfg["reorder"]}","{cfg["ok"]}"))')
        # Hidden helper cols N (14) & O (15) for dynamic Top-10 ranking across all 200 items
        ws_inv.cell(r, 14, f'=IF(B{r}="",0,SUMIFS({sn_sales}!$I$5:$I${sales_end},{sn_sales}!$C$5:$C${sales_end},B{r},{sn_sales}!$A$5:$A${sales_end},">="&{sn_setup}!$B$7,{sn_sales}!$A$5:$A${sales_end},"<="&{sn_setup}!$B$8,{sn_sales}!$N$5:$N${sales_end},{sn_lists}!$C$5))')
        ws_inv.cell(r, 15, f'=IF(N{r}<=0,0,N{r}+({inv_end + 1}-ROW())/1000000)')

        for col_idx in range(1, 16):
            cell = ws_inv.cell(r, col_idx)
            cell.font = st["body_font"]
            cell.border = st["border"]
            cell.fill = st["input_fill"] if col_idx in inv_input_cols else st["formula_fill"]
            if col_idx in (4, 5, 6, 7, 8, 9, 10):
                cell.number_format = cfg["num_fmt"]
                cell.alignment = st["right"]
            elif col_idx in (11, 12, 14):
                cell.number_format = cfg["kzt_fmt"]
                cell.alignment = st["right"]
            elif col_idx in (1, 13):
                cell.alignment = st["center"]
            else:
                cell.alignment = st["left"]

    # Populate demo inventory
    for i, (sku, name, cat, op_st, st_in, adj, reord, ucost) in enumerate(cfg["demo_products"], start=5):
        ws_inv.cell(i, 1, sku)
        ws_inv.cell(i, 2, name)
        ws_inv.cell(i, 3, cat)
        ws_inv.cell(i, 4, op_st)
        ws_inv.cell(i, 5, st_in)
        ws_inv.cell(i, 8, adj)
        ws_inv.cell(i, 10, reord)
        ws_inv.cell(i, 11, ucost)

    # Hide helper cols N & O
    ws_inv.column_dimensions["N"].hidden = True
    ws_inv.column_dimensions["O"].hidden = True

    # Validations for all 200 Inventory rows
    dv_inv_cat = DataValidation(type="list", formula1=f"={sn_lists}!$B$5:$B$11", allow_blank=True)
    ws_inv.add_data_validation(dv_inv_cat)
    dv_inv_cat.add(f"C5:C{inv_end}")

    dv_nonneg = DataValidation(type="decimal", operator="greaterThanOrEqual", formula1="0", allow_blank=True)
    ws_inv.add_data_validation(dv_nonneg)
    dv_nonneg.add(f"D5:E{inv_end}")
    dv_nonneg.add(f"J5:K{inv_end}")

    # Conditional formatting on Inventory
    ws_inv.conditional_formatting.add(
        f"M5:M{inv_end}",
        CellIsRule(operator="equal", formula=[f'"{cfg["reorder"]}"'], fill=PatternFill("solid", fgColor=WARN_AMBER_BG), font=Font(color=WARN_AMBER_TXT, bold=True)),
    )
    ws_inv.conditional_formatting.add(
        f"M5:M{inv_end}",
        CellIsRule(operator="equal", formula=[f'"{cfg["ok"]}"'], fill=PatternFill("solid", fgColor=OK_GREEN_BG), font=Font(color=OK_GREEN_TXT, bold=True)),
    )
    ws_inv.conditional_formatting.add(
        f"I5:I{inv_end}",
        CellIsRule(operator="lessThan", formula=["0"], fill=PatternFill("solid", fgColor=WARN_RED_BG), font=Font(color=WARN_RED_TXT, bold=True)),
    )
    ws_inv.conditional_formatting.add(
        f"B5:B{inv_end}",
        FormulaRule(formula=[f'AND(B5<>"",COUNTIF($B$5:$B${inv_end},B5)>1)'], fill=PatternFill("solid", fgColor=WARN_RED_BG), font=Font(color=WARN_RED_TXT, bold=True)),
    )

    for col_idx, w in enumerate([13, 28, 18, 14, 13, 13, 16, 15, 15, 14, 16, 18, 14, 14, 14], 1):
        ws_inv.column_dimensions[get_column_letter(col_idx)].width = w

    # ------------------------------------------------------------------
    # 4. SALES (1,000 rows: 5..1004)
    # ------------------------------------------------------------------
    style_banner(ws_sales, 17, ui["sales_title"], ui["sales_sub"], st)
    ws_sales.freeze_panes = "A5"
    for col_idx, h in enumerate(ui["sales_cols"], 1):
        c = ws_sales.cell(4, col_idx, h)
        c.fill = st["section_fill"]
        c.font = st["header_font"]
        c.alignment = st["center"]
        c.border = st["border"]
    ws_sales.row_dimensions[4].height = 28

    sales_input_cols = {1, 2, 3, 5, 6, 7, 10, 13, 14, 15, 16}
    for r in range(5, sales_end + 1):
        ws_sales.cell(r, 4, f'=IF(C{r}="","",IFERROR(VLOOKUP(C{r},{sn_inv}!$B$5:$C${inv_end},2,FALSE),""))')
        ws_sales.cell(r, 8, f'=IF(OR(E{r}="",F{r}=""),"",E{r}*F{r})')
        ws_sales.cell(r, 9, f'=IF(H{r}="","",H{r}-IF(G{r}="",0,G{r}))')
        ws_sales.cell(r, 11, f'=IF(C{r}="","",IF(J{r}<>"",J{r},IFERROR(VLOOKUP(C{r},{sn_inv}!$B$5:$K${inv_end},10,FALSE),0)))')
        ws_sales.cell(r, 12, f'=IF(OR(E{r}="",K{r}=""),"",E{r}*K{r})')
        ws_sales.cell(
            r, 17,
            f'=IF(C{r}="","",IF(COUNTIF({sn_inv}!$B$5:$B${inv_end},C{r})=0,"{cfg["warn_add_inv"]}",'
            f'IF(AND(H{r}<>"",IF(G{r}="",0,G{r})>H{r}),"{cfg["warn_discount"]}",'
            f'IF(K{r}=0,"{cfg["warn_cost"]}",'
            f'IF(AND(B{r}<>"",COUNTIFS($B$5:$B${sales_end},B{r},$C$5:$C${sales_end},C{r})>1),"{cfg["warn_dup"]}","{cfg["ok"]}")))))'
        )
        for col_idx in range(1, 18):
            cell = ws_sales.cell(r, col_idx)
            cell.font = st["body_font"]
            cell.border = st["border"]
            cell.fill = st["input_fill"] if col_idx in sales_input_cols else st["formula_fill"]
            if col_idx == 1:
                cell.number_format = cfg["date_fmt"]
                cell.alignment = st["center"]
            elif col_idx == 5:
                cell.number_format = cfg["num_fmt"]
                cell.alignment = st["right"]
            elif col_idx in (6, 7, 8, 9, 10, 11, 12, 13):
                cell.number_format = cfg["kzt_fmt"]
                cell.alignment = st["right"]
            elif col_idx in (2, 14, 15, 17):
                cell.alignment = st["center"]
            else:
                cell.alignment = st["left"]

    for i, row_data in enumerate(cfg["demo_sales"], start=5):
        dt, oid, prod, qty, price, disc, ovr, fee, status, method, notes = row_data
        ws_sales.cell(i, 1, dt)
        ws_sales.cell(i, 2, oid)
        ws_sales.cell(i, 3, prod)
        ws_sales.cell(i, 5, qty)
        ws_sales.cell(i, 6, price)
        ws_sales.cell(i, 7, disc)
        if ovr is not None:
            ws_sales.cell(i, 10, ovr)
        ws_sales.cell(i, 13, fee)
        ws_sales.cell(i, 14, status)
        ws_sales.cell(i, 15, method)
        ws_sales.cell(i, 16, notes)

    # Validations across all 1,000 rows
    dv_prod = DataValidation(type="list", formula1=f"={sn_inv}!$B$5:$B${inv_end}", allow_blank=True)
    ws_sales.add_data_validation(dv_prod)
    dv_prod.add(f"C5:C{sales_end}")

    dv_status = DataValidation(type="list", formula1=f"={sn_lists}!$C$5:$C$7", allow_blank=True)
    ws_sales.add_data_validation(dv_status)
    dv_status.add(f"N5:N{sales_end}")

    dv_pm = DataValidation(type="list", formula1=f"={sn_lists}!$D$5:$D$9", allow_blank=True)
    ws_sales.add_data_validation(dv_pm)
    dv_pm.add(f"O5:O{sales_end}")

    dv_gt0 = DataValidation(type="decimal", operator="greaterThan", formula1="0", allow_blank=True)
    ws_sales.add_data_validation(dv_gt0)
    dv_gt0.add(f"E5:E{sales_end}")

    dv_s_nonneg = DataValidation(type="decimal", operator="greaterThanOrEqual", formula1="0", allow_blank=True)
    ws_sales.add_data_validation(dv_s_nonneg)
    dv_s_nonneg.add(f"F5:G{sales_end}")
    dv_s_nonneg.add(f"J5:J{sales_end}")
    dv_s_nonneg.add(f"M5:M{sales_end}")

    ws_sales.conditional_formatting.add(
        f"Q5:Q{sales_end}",
        CellIsRule(operator="equal", formula=[f'"{cfg["ok"]}"'], fill=PatternFill("solid", fgColor=OK_GREEN_BG), font=Font(color=OK_GREEN_TXT, bold=True)),
    )
    ws_sales.conditional_formatting.add(
        f"Q5:Q{sales_end}",
        FormulaRule(formula=[f'AND(Q5<>"",Q5<>"{cfg["ok"]}")'], fill=PatternFill("solid", fgColor=WARN_RED_BG), font=Font(color=WARN_RED_TXT, bold=True)),
    )

    for col_idx, w in enumerate([13, 13, 26, 18, 10, 15, 14, 16, 16, 15, 16, 15, 15, 15, 17, 30, 19], 1):
        ws_sales.column_dimensions[get_column_letter(col_idx)].width = w

    # ------------------------------------------------------------------
    # 5. RETURNS (500 rows: 5..504)
    # ------------------------------------------------------------------
    style_banner(ws_ret, 10, ui["ret_title"], ui["ret_sub"], st)
    ws_ret.freeze_panes = "A5"
    for col_idx, h in enumerate(ui["ret_cols"], 1):
        c = ws_ret.cell(4, col_idx, h)
        c.fill = st["section_fill"]
        c.font = st["header_font"]
        c.alignment = st["center"]
        c.border = st["border"]
    ws_ret.row_dimensions[4].height = 28

    ret_input_cols = {1, 2, 3, 4, 5, 6, 7, 8, 10}
    for r in range(5, ret_end + 1):
        ws_ret.cell(
            r, 9,
            f'=IF(OR(D{r}="",E{r}=""),"",IF(AND(G{r}={sn_lists}!$E$5,H{r}={sn_lists}!$F$5),'
            f'E{r}*IFERROR(VLOOKUP(D{r},{sn_inv}!$B$5:$K${inv_end},10,FALSE),0),0))'
        )
        for col_idx in range(1, 11):
            cell = ws_ret.cell(r, col_idx)
            cell.font = st["body_font"]
            cell.border = st["border"]
            cell.fill = st["input_fill"] if col_idx in ret_input_cols else st["formula_fill"]
            if col_idx == 1:
                cell.number_format = cfg["date_fmt"]
                cell.alignment = st["center"]
            elif col_idx == 5:
                cell.number_format = cfg["num_fmt"]
                cell.alignment = st["right"]
            elif col_idx in (6, 9):
                cell.number_format = cfg["kzt_fmt"]
                cell.alignment = st["right"]
            elif col_idx in (2, 3, 7, 8):
                cell.alignment = st["center"]
            else:
                cell.alignment = st["left"]

    for i, row_data in enumerate(cfg["demo_returns"], start=5):
        dt, rid, oid, prod, qty, amt, restock, status, notes = row_data
        ws_ret.cell(i, 1, dt)
        ws_ret.cell(i, 2, rid)
        ws_ret.cell(i, 3, oid)
        ws_ret.cell(i, 4, prod)
        ws_ret.cell(i, 5, qty)
        ws_ret.cell(i, 6, amt)
        ws_ret.cell(i, 7, restock)
        ws_ret.cell(i, 8, status)
        ws_ret.cell(i, 10, notes)

    dv_r_prod = DataValidation(type="list", formula1=f"={sn_inv}!$B$5:$B${inv_end}", allow_blank=True)
    ws_ret.add_data_validation(dv_r_prod)
    dv_r_prod.add(f"D5:D{ret_end}")

    dv_r_yesno = DataValidation(type="list", formula1=f"={sn_lists}!$E$5:$E$6", allow_blank=True)
    ws_ret.add_data_validation(dv_r_yesno)
    dv_r_yesno.add(f"G5:G{ret_end}")

    dv_r_status = DataValidation(type="list", formula1=f"={sn_lists}!$F$5:$F$6", allow_blank=True)
    ws_ret.add_data_validation(dv_r_status)
    dv_r_status.add(f"H5:H{ret_end}")

    for col_idx, w in enumerate([13, 13, 18, 26, 15, 18, 16, 15, 18, 34], 1):
        ws_ret.column_dimensions[get_column_letter(col_idx)].width = w

    # ------------------------------------------------------------------
    # 6. EXPENSES (1,000 rows: 5..1004)
    # ------------------------------------------------------------------
    style_banner(ws_exp, 8, ui["exp_title"], ui["exp_sub"], st)
    ws_exp.freeze_panes = "A5"
    for col_idx, h in enumerate(ui["exp_cols"], 1):
        c = ws_exp.cell(4, col_idx, h)
        c.fill = st["section_fill"]
        c.font = st["header_font"]
        c.alignment = st["center"]
        c.border = st["border"]
    ws_exp.row_dimensions[4].height = 28

    for r in range(5, exp_end + 1):
        for col_idx in range(1, 9):
            cell = ws_exp.cell(r, col_idx)
            cell.font = st["body_font"]
            cell.border = st["border"]
            cell.fill = st["input_fill"]
            if col_idx == 1:
                cell.number_format = cfg["date_fmt"]
                cell.alignment = st["center"]
            elif col_idx == 5:
                cell.number_format = cfg["kzt_fmt"]
                cell.alignment = st["right"]
            elif col_idx in (2, 6, 7):
                cell.alignment = st["center"]
            else:
                cell.alignment = st["left"]

    for i, row_data in enumerate(cfg["demo_expenses"], start=5):
        dt, eid, cat, desc, amt, status, method, notes = row_data
        ws_exp.cell(i, 1, dt)
        ws_exp.cell(i, 2, eid)
        ws_exp.cell(i, 3, cat)
        ws_exp.cell(i, 4, desc)
        ws_exp.cell(i, 5, amt)
        ws_exp.cell(i, 6, status)
        ws_exp.cell(i, 7, method)
        ws_exp.cell(i, 8, notes)

    dv_e_cat = DataValidation(type="list", formula1=f"={sn_lists}!$A$5:$A$12", allow_blank=True)
    ws_exp.add_data_validation(dv_e_cat)
    dv_e_cat.add(f"C5:C{exp_end}")

    dv_e_status = DataValidation(type="list", formula1=f"={sn_lists}!$C$5:$C$7", allow_blank=True)
    ws_exp.add_data_validation(dv_e_status)
    dv_e_status.add(f"F5:F{exp_end}")

    dv_e_pm = DataValidation(type="list", formula1=f"={sn_lists}!$D$5:$D$9", allow_blank=True)
    ws_exp.add_data_validation(dv_e_pm)
    dv_e_pm.add(f"G5:G{exp_end}")

    dv_e_gt0 = DataValidation(type="decimal", operator="greaterThan", formula1="0", allow_blank=True)
    ws_exp.add_data_validation(dv_e_gt0)
    dv_e_gt0.add(f"E5:E{exp_end}")

    for col_idx, w in enumerate([13, 13, 22, 34, 16, 15, 17, 30], 1):
        ws_exp.column_dimensions[get_column_letter(col_idx)].width = w

    # ------------------------------------------------------------------
    # 7. DASHBOARD
    # ------------------------------------------------------------------
    style_banner(ws_dash, 13, ui["dash_title"], ui["dash_sub"], st)
    ws_dash.freeze_panes = "A4"

    ws_dash.merge_cells("A3:C3")
    ws_dash.merge_cells("D3:G3")
    c_bn = ws_dash.cell(3, 1, f"={sn_setup}!B5")
    c_bn.fill = st["mint_fill"]
    c_bn.font = st["bold_font"]
    c_bn.alignment = st["left"]

    date_txt_fmt = "dd-mmm-yyyy" if locale_code in ("EN", "US") else "dd.mm.yyyy"
    c_per = ws_dash.cell(
        3, 4,
        f'="{ui["period_prefix"]}"&TEXT({sn_setup}!B7,"{date_txt_fmt}")&"{ui["period_to"]}"&TEXT({sn_setup}!B8,"{date_txt_fmt}")'
    )
    c_per.fill = st["formula_fill"]
    c_per.font = st["bold_font"]
    c_per.alignment = st["left"]
    ws_dash.row_dimensions[3].height = 22
    ws_dash.row_dimensions[4].height = 8

    def add_kpi_row(hdr_row, val_row, labels, formulas, fmts, font_key="kpi_font"):
        spans = [(1, 3), (4, 6), (7, 9), (10, 13)]
        ws_dash.row_dimensions[hdr_row].height = 20
        ws_dash.row_dimensions[val_row].height = 22
        ws_dash.row_dimensions[val_row + 1].height = 14
        for (c_start, c_end), lbl, fml, nf in zip(spans, labels, formulas, fmts):
            ws_dash.merge_cells(start_row=hdr_row, start_column=c_start, end_row=hdr_row, end_column=c_end)
            ws_dash.merge_cells(start_row=val_row, start_column=c_start, end_row=val_row + 1, end_column=c_end)
            ch = ws_dash.cell(hdr_row, c_start, lbl)
            ch.fill = st["section_fill"]
            ch.font = st["section_font"]
            ch.alignment = st["center"]
            cv = ws_dash.cell(val_row, c_start, fml)
            cv.fill = st["formula_fill"]
            cv.font = st[font_key]
            cv.alignment = st["center"]
            cv.number_format = nf
            for rr in range(hdr_row, val_row + 2):
                for cc in range(c_start, c_end + 1):
                    ws_dash.cell(rr, cc).border = st["border"]

    # KPI Row 1 (rows 5..7)
    add_kpi_row(
        5, 6, ui["kpi1"],
        [
            f'=SUMIFS({sn_sales}!$I$5:$I${sales_end},{sn_sales}!$A$5:$A${sales_end},">="&{sn_setup}!$B$7,{sn_sales}!$A$5:$A${sales_end},"<="&{sn_setup}!$B$8,{sn_sales}!$N$5:$N${sales_end},{sn_lists}!$C$5)',
            f'=SUMIFS({sn_ret}!$F$5:$F${ret_end},{sn_ret}!$A$5:$A${ret_end},">="&{sn_setup}!$B$7,{sn_ret}!$A$5:$A${ret_end},"<="&{sn_setup}!$B$8,{sn_ret}!$H$5:$H${ret_end},{sn_lists}!$F$5)',
            "=A6-D6",
            f'=SUMIFS({sn_sales}!$L$5:$L${sales_end},{sn_sales}!$A$5:$A${sales_end},">="&{sn_setup}!$B$7,{sn_sales}!$A$5:$A${sales_end},"<="&{sn_setup}!$B$8,{sn_sales}!$N$5:$N${sales_end},{sn_lists}!$C$5)-SUMIFS({sn_ret}!$I$5:$I${ret_end},{sn_ret}!$A$5:$A${ret_end},">="&{sn_setup}!$B$7,{sn_ret}!$A$5:$A${ret_end},"<="&{sn_setup}!$B$8,{sn_ret}!$H$5:$H${ret_end},{sn_lists}!$F$5)',
        ],
        [cfg["kzt_fmt"]] * 4,
    )
    ws_dash.row_dimensions[8].height = 8

    # KPI Row 2 (rows 9..11)
    add_kpi_row(
        9, 10, ui["kpi2"],
        [
            "=G6-J6",
            f'=SUMIFS({sn_exp}!$E$5:$E${exp_end},{sn_exp}!$A$5:$A${exp_end},">="&{sn_setup}!$B$7,{sn_exp}!$A$5:$A${exp_end},"<="&{sn_setup}!$B$8,{sn_exp}!$F$5:$F${exp_end},{sn_lists}!$C$5)+G14',
            "=A10-D10",
            f'=COUNTIF({sn_inv}!$M$5:$M${inv_end},"{cfg["reorder"]}")',
        ],
        [cfg["kzt_fmt"], cfg["kzt_fmt"], cfg["kzt_fmt"], cfg["int_fmt"]],
    )
    ws_dash.row_dimensions[12].height = 8

    # KPI Row 3 (rows 13..15)
    add_kpi_row(
        13, 14, ui["kpi3"],
        [
            f'=SUMIFS({sn_sales}!$I$5:$I${sales_end},{sn_sales}!$A$5:$A${sales_end},">="&{sn_setup}!$B$7,{sn_sales}!$A$5:$A${sales_end},"<="&{sn_setup}!$B$8,{sn_sales}!$N$5:$N${sales_end},{sn_lists}!$C$6)',
            f'=COUNTIFS({sn_sales}!$A$5:$A${sales_end},">="&{sn_setup}!$B$7,{sn_sales}!$A$5:$A${sales_end},"<="&{sn_setup}!$B$8,{sn_sales}!$N$5:$N${sales_end},{sn_lists}!$C$5)',
            f'=SUMIFS({sn_sales}!$M$5:$M${sales_end},{sn_sales}!$A$5:$A${sales_end},">="&{sn_setup}!$B$7,{sn_sales}!$A$5:$A${sales_end},"<="&{sn_setup}!$B$8,{sn_sales}!$N$5:$N${sales_end},{sn_lists}!$C$5)',
            f'=SUM({sn_inv}!$L$5:$L${inv_end})',
        ],
        [cfg["kzt_fmt"], cfg["int_fmt"], cfg["kzt_fmt"], cfg["kzt_fmt"]],
        font_key="kpi_small_font",
    )
    ws_dash.row_dimensions[16].height = 10

    # Expenses by Category (A18:B27) — dynamically linked to Lists!A5:A12
    ws_dash.merge_cells("A18:B18")
    c_eh = ws_dash.cell(18, 1, ui["exp_sec"])
    c_eh.fill = st["section_fill"]
    c_eh.font = st["section_font"]
    c_eh.alignment = st["left"]
    for idx, col_h in enumerate(ui["exp_cols"], 1):
        c = ws_dash.cell(19, idx, col_h)
        c.fill = st["mint_fill"]
        c.font = st["bold_font"]
        c.alignment = st["left"] if idx == 1 else st["right"]
        c.border = st["border"]

    for i in range(8):
        r = 20 + i
        c_cat = ws_dash.cell(r, 1, f'=IF({sn_lists}!A{5+i}="","",{sn_lists}!A{5+i})')
        c_amt = ws_dash.cell(
            r, 2,
            f'=IF(A{r}="","",SUMIFS({sn_exp}!$E$5:$E${exp_end},{sn_exp}!$C$5:$C${exp_end},A{r},{sn_exp}!$A$5:$A${exp_end},">="&{sn_setup}!$B$7,{sn_exp}!$A$5:$A${exp_end},"<="&{sn_setup}!$B$8,{sn_exp}!$F$5:$F${exp_end},{sn_lists}!$C$5))'
        )
        c_cat.font = st["body_font"]
        c_cat.alignment = st["left"]
        c_cat.border = st["border"]
        c_amt.font = st["body_font"]
        c_amt.alignment = st["right"]
        c_amt.number_format = cfg["kzt_fmt"]
        c_amt.border = st["border"]

    # Top 10 Products (D18:F29) — dynamic across ALL 200 Inventory rows
    ws_dash.merge_cells("D18:F18")
    c_th = ws_dash.cell(18, 4, ui["top_sec"])
    c_th.fill = st["section_fill"]
    c_th.font = st["section_font"]
    c_th.alignment = st["left"]
    for idx, col_h in enumerate(ui["top_cols"], 4):
        c = ws_dash.cell(19, idx, col_h)
        c.fill = st["mint_fill"]
        c.font = st["bold_font"]
        c.alignment = st["left"] if idx == 4 else st["right"]
        c.border = st["border"]

    for k in range(1, 11):
        r = 19 + k
        c_p = ws_dash.cell(
            r, 4,
            f'=IF(LARGE({sn_inv}!$O$5:$O${inv_end},{k})=0,"",INDEX({sn_inv}!$B$5:$B${inv_end},MATCH(LARGE({sn_inv}!$O$5:$O${inv_end},{k}),{sn_inv}!$O$5:$O${inv_end},0)))'
        )
        c_u = ws_dash.cell(
            r, 5,
            f'=IF(D{r}="","",SUMIFS({sn_sales}!$E$5:$E${sales_end},{sn_sales}!$C$5:$C${sales_end},D{r},{sn_sales}!$A$5:$A${sales_end},">="&{sn_setup}!$B$7,{sn_sales}!$A$5:$A${sales_end},"<="&{sn_setup}!$B$8,{sn_sales}!$N$5:$N${sales_end},{sn_lists}!$C$5))'
        )
        c_s = ws_dash.cell(
            r, 6,
            f'=IF(D{r}="","",SUMIFS({sn_sales}!$I$5:$I${sales_end},{sn_sales}!$C$5:$C${sales_end},D{r},{sn_sales}!$A$5:$A${sales_end},">="&{sn_setup}!$B$7,{sn_sales}!$A$5:$A${sales_end},"<="&{sn_setup}!$B$8,{sn_sales}!$N$5:$N${sales_end},{sn_lists}!$C$5))'
        )
        c_p.font = st["body_font"]
        c_p.alignment = st["left"]
        c_p.border = st["border"]
        c_u.font = st["body_font"]
        c_u.alignment = st["right"]
        c_u.number_format = cfg["num_fmt"]
        c_u.border = st["border"]
        c_s.font = st["body_font"]
        c_s.alignment = st["right"]
        c_s.number_format = cfg["kzt_fmt"]
        c_s.border = st["border"]

    # Payment Method Breakdown (A31:C37)
    ws_dash.merge_cells("A31:C31")
    c_pmh = ws_dash.cell(31, 1, ui["pm_sec"])
    c_pmh.fill = st["section_fill"]
    c_pmh.font = st["section_font"]
    c_pmh.alignment = st["left"]
    for idx, col_h in enumerate(ui["pm_cols"], 1):
        c = ws_dash.cell(32, idx, col_h)
        c.fill = st["mint_fill"]
        c.font = st["bold_font"]
        c.alignment = st["left"] if idx == 1 else st["right"]
        c.border = st["border"]

    for i in range(5):
        r = 33 + i
        c1 = ws_dash.cell(r, 1, f'=IF({sn_lists}!D{5+i}="","",{sn_lists}!D{5+i})')
        c2 = ws_dash.cell(
            r, 2,
            f'=IF(A{r}="","",COUNTIFS({sn_sales}!$O$5:$O${sales_end},A{r},{sn_sales}!$A$5:$A${sales_end},">="&{sn_setup}!$B$7,{sn_sales}!$A$5:$A${sales_end},"<="&{sn_setup}!$B$8,{sn_sales}!$N$5:$N${sales_end},{sn_lists}!$C$5))'
        )
        c3 = ws_dash.cell(
            r, 3,
            f'=IF(A{r}="","",SUMIFS({sn_sales}!$I$5:$I${sales_end},{sn_sales}!$O$5:$O${sales_end},A{r},{sn_sales}!$A$5:$A${sales_end},">="&{sn_setup}!$B$7,{sn_sales}!$A$5:$A${sales_end},"<="&{sn_setup}!$B$8,{sn_sales}!$N$5:$N${sales_end},{sn_lists}!$C$5))'
        )
        c1.font = st["body_font"]
        c1.alignment = st["left"]
        c1.border = st["border"]
        c2.font = st["body_font"]
        c2.alignment = st["right"]
        c2.number_format = cfg["int_fmt"]
        c2.border = st["border"]
        c3.font = st["body_font"]
        c3.alignment = st["right"]
        c3.number_format = cfg["kzt_fmt"]
        c3.border = st["border"]

    # Charts (H18:M31 & H33:M46)
    ch1 = BarChart()
    ch1.type = "bar"
    ch1.title = ui["chart_exp"]
    ch1.legend = None
    ch1.width = 16
    ch1.height = 7.5
    ch1.add_data(Reference(ws_dash, min_col=2, min_row=19, max_row=27), titles_from_data=True)
    ch1.set_categories(Reference(ws_dash, min_col=1, min_row=20, max_row=27))
    ws_dash.add_chart(ch1, "H18")

    ch2 = BarChart()
    ch2.type = "bar"
    ch2.title = ui["chart_prod"]
    ch2.legend = None
    ch2.width = 16
    ch2.height = 8.0
    ch2.add_data(Reference(ws_dash, min_col=6, min_row=19, max_row=29), titles_from_data=True)
    ch2.set_categories(Reference(ws_dash, min_col=4, min_row=20, max_row=29))
    ws_dash.add_chart(ch2, "H33")

    for col_idx, w in enumerate([22, 16, 16, 26, 13, 16, 4, 14, 14, 14, 14, 14, 14], 1):
        ws_dash.column_dimensions[get_column_letter(col_idx)].width = w

    # ------------------------------------------------------------------
    # 8. START HERE
    # ------------------------------------------------------------------
    style_banner(ws_start, 6, ui["start_title"], ui["start_sub"], st)
    ws_start.freeze_panes = "A3"
    r_cur = 4
    ws_start.merge_cells(start_row=r_cur, start_column=1, end_row=r_cur, end_column=6)
    ch = ws_start.cell(r_cur, 1, ui["quick_start"])
    ch.fill = st["section_fill"]
    ch.font = st["section_font"]
    ch.alignment = st["left"]
    ws_start.row_dimensions[r_cur].height = 22
    r_cur += 1

    for num, title, desc in ui["steps"]:
        ws_start.merge_cells(start_row=r_cur, start_column=3, end_row=r_cur, end_column=6)
        c1 = ws_start.cell(r_cur, 1, num)
        c2 = ws_start.cell(r_cur, 2, title)
        c3 = ws_start.cell(r_cur, 3, desc)
        c1.fill = st["mint_fill"]
        c1.font = st["bold_font"]
        c1.alignment = st["center"]
        c2.fill = st["formula_fill"]
        c2.font = st["bold_font"]
        c2.alignment = st["left"]
        c3.fill = st["white_fill"]
        c3.font = st["body_font"]
        c3.alignment = st["left"]
        for cc in range(1, 7):
            ws_start.cell(r_cur, cc).border = st["border"]
        ws_start.row_dimensions[r_cur].height = 26
        r_cur += 1

    r_cur += 1
    ws_start.merge_cells(start_row=r_cur, start_column=1, end_row=r_cur, end_column=6)
    ch2_hdr = ws_start.cell(r_cur, 1, ui["whats_new"])
    ch2_hdr.fill = st["section_fill"]
    ch2_hdr.font = st["section_font"]
    ch2_hdr.alignment = st["left"]
    ws_start.row_dimensions[r_cur].height = 22
    r_cur += 1

    for title, desc in ui["new_items"]:
        ws_start.merge_cells(start_row=r_cur, start_column=1, end_row=r_cur, end_column=2)
        ws_start.merge_cells(start_row=r_cur, start_column=3, end_row=r_cur, end_column=6)
        c1 = ws_start.cell(r_cur, 1, title)
        c2 = ws_start.cell(r_cur, 3, desc)
        c1.fill = st["formula_fill"]
        c1.font = st["bold_font"]
        c1.alignment = st["left"]
        c2.fill = st["white_fill"]
        c2.font = st["body_font"]
        c2.alignment = st["left"]
        for cc in range(1, 7):
            ws_start.cell(r_cur, cc).border = st["border"]
        ws_start.row_dimensions[r_cur].height = 26
        r_cur += 1

    r_cur += 1
    ws_start.merge_cells(start_row=r_cur, start_column=1, end_row=r_cur, end_column=6)
    ch3_hdr = ws_start.cell(r_cur, 1, ui["rules_hdr"])
    ch3_hdr.fill = st["section_fill"]
    ch3_hdr.font = st["section_font"]
    ch3_hdr.alignment = st["left"]
    ws_start.row_dimensions[r_cur].height = 22
    r_cur += 1

    for title, desc in ui["rules"]:
        ws_start.merge_cells(start_row=r_cur, start_column=1, end_row=r_cur, end_column=2)
        ws_start.merge_cells(start_row=r_cur, start_column=3, end_row=r_cur, end_column=6)
        c1 = ws_start.cell(r_cur, 1, title)
        c2 = ws_start.cell(r_cur, 3, desc)
        c1.fill = st["formula_fill"]
        c1.font = st["bold_font"]
        c1.alignment = st["left"]
        c2.fill = st["white_fill"]
        c2.font = st["body_font"]
        c2.alignment = st["left"]
        for cc in range(1, 7):
            ws_start.cell(r_cur, cc).border = st["border"]
        ws_start.row_dimensions[r_cur].height = 26
        r_cur += 1

    for col_idx, w in enumerate([8, 28, 22, 22, 22, 22], 1):
        ws_start.column_dimensions[get_column_letter(col_idx)].width = w

    # ------------------------------------------------------------------
    # 9. LIVE QA TESTS (Hidden by default)
    # ------------------------------------------------------------------
    style_banner(ws_qa, 6, ui["qa_title"], ui["qa_sub"], st)
    ws_qa.freeze_panes = "A5"
    for col_idx, h in enumerate(ui["qa_cols"], 1):
        c = ws_qa.cell(4, col_idx, h)
        c.fill = st["section_fill"]
        c.font = st["header_font"]
        c.alignment = st["center"]
        c.border = st["border"]
    ws_qa.row_dimensions[4].height = 24

    exp_cat_1 = cfg["demo_products"][0][2]  # Accessories / Аксессуары / Аксессуарлар
    qe = cfg["qa_expected"]
    qa_rows = [
        ("QA-01", "Live Net Sales with discount (Sales!I7)", qe["qa01"], f"={sn_sales}!I7", cfg["kzt_fmt"], qe["qa01_note"]),
        ("QA-02", "Live Gross Paid Revenue excludes Pending (Dashboard!A6)", qe["qa02"], f"={sn_dash}!A6", cfg["kzt_fmt"], "ORD-1007 Pending excluded"),
        ("QA-03", "Live Auto-Category lookup (Sales!D5)", exp_cat_1, f"={sn_sales}!D5", "@", "Auto-filled from Inventory"),
        ("QA-04", "Live Historical COGS Override (Sales!K6)", qe["qa04"], f"={sn_sales}!K6", cfg["kzt_fmt"], qe["qa04_note"]),
        ("QA-05", "Live Completed Refunds (Dashboard!D6)", qe["qa05"], f"={sn_dash}!D6", cfg["kzt_fmt"], "RET-001 Gift Box refund"),
        ("QA-06", "Live Restocked Inventory count (Inventory!G7)", 1, f"={sn_inv}!G7", cfg["int_fmt"], "RET-001 Restock=Yes"),
        ("QA-07", "Live Stock on Hand after sale & restock (Inventory!I7)", 17, f"={sn_inv}!I7", cfg["int_fmt"], "15 + 5 + 1 - 1 - 3 = 17"),
        ("QA-08", "Live Inclusive End-Date (30-Nov) included in Paid count", 7, f"={sn_dash}!D14", cfg["int_fmt"], "Fixed integer format (not 1899 date)"),
        ("QA-09", "Live Reorder Alert count (Dashboard!J10)", 1, f"={sn_dash}!J10", cfg["int_fmt"], "MB-005 stock 6 <= reorder 8"),
        ("QA-10", "Live Operating Result (Net Rev - Net COGS - Exp - Fees)", qe["qa10"], f"={sn_dash}!G10", cfg["kzt_fmt"], qe["qa10_note"]),
    ]

    for idx, (tid, scen, exp_v, act_fml, nf, note) in enumerate(qa_rows, start=5):
        c1 = ws_qa.cell(idx, 1, tid)
        c2 = ws_qa.cell(idx, 2, scen)
        c3 = ws_qa.cell(idx, 3, exp_v)
        c4 = ws_qa.cell(idx, 4, act_fml)
        c5 = ws_qa.cell(idx, 5, f'=IF(D{idx}=C{idx},"PASS","FAIL")')
        c6 = ws_qa.cell(idx, 6, note)
        c3.number_format = nf
        c4.number_format = nf
        for col_i, cell in enumerate((c1, c2, c3, c4, c5, c6), 1):
            cell.font = st["bold_font"] if col_i in (1, 5) else st["body_font"]
            cell.border = st["border"]
            cell.alignment = st["center"] if col_i in (1, 5) else (st["right"] if col_i in (3, 4) else st["left"])
            cell.fill = st["formula_fill"] if col_i in (4, 5) else st["white_fill"]
    ws_qa.conditional_formatting.add(
        "E5:E14",
        CellIsRule(operator="equal", formula=['"PASS"'], fill=PatternFill("solid", fgColor=OK_GREEN_BG), font=Font(color=OK_GREEN_TXT, bold=True)),
    )
    ws_qa.conditional_formatting.add(
        "E5:E14",
        CellIsRule(operator="equal", formula=['"FAIL"'], fill=PatternFill("solid", fgColor=WARN_RED_BG), font=Font(color=WARN_RED_TXT, bold=True)),
    )
    for col_idx, w in enumerate([10, 44, 16, 16, 10, 34], 1):
        ws_qa.column_dimensions[get_column_letter(col_idx)].width = w
    ws_qa.sheet_state = "hidden"

    # ------------------------------------------------------------------
    # 10. DATA DICTIONARY (Hidden by default)
    # ------------------------------------------------------------------
    style_banner(ws_dict, 5, ui["dict_title"], ui["dict_sub"], st)
    ws_dict.freeze_panes = "A5"
    for col_idx, h in enumerate(ui["dict_cols"], 1):
        c = ws_dict.cell(4, col_idx, h)
        c.fill = st["section_fill"]
        c.font = st["header_font"]
        c.alignment = st["center"]
        c.border = st["border"]
    ws_dict.row_dimensions[4].height = 24

    dict_entries = [
        (s["sales"], ui["sales_cols"][3], "Formula", "VLOOKUP from Inventory", "Auto-fills product category."),
        (s["sales"], ui["sales_cols"][9], "Input", "Optional unit cost snapshot", "Locks historical COGS if Inventory cost changes later."),
        (s["sales"], ui["sales_cols"][10], "Formula", "IF(Override<>'', Override, VLOOKUP Inventory)", "Used to compute Est. COGS."),
        (s["sales"], ui["sales_cols"][12], "Input", "Kaspi / card / marketplace fee", "Included in Dashboard Expenses + Fees."),
        (s["returns"], ui["ret_cols"][5], "Input", "Refund Amount (KZT)", "Completed returns reduce Net Revenue."),
        (s["returns"], ui["ret_cols"][6], "Input", "Restock? (Yes/No)", "Yes adds Qty Returned back to Inventory Stock on Hand."),
        (s["inventory"], ui["inv_cols"][6], "Formula", "SUMIFS of Completed + Restocked returns", "Automatically increases Stock on Hand."),
        (s["dash"], ui["top_sec"], "Formula", "INDEX/MATCH + LARGE across all 200 items", "Classic Excel + Google Sheets compatible."),
        (s["dash"], ui["exp_sec"], "Formula", "Linked to Lists!A5:A12", "Renaming a category in Lists updates Dashboard automatically."),
    ]
    for idx, row_vals in enumerate(dict_entries, start=5):
        for col_i, val in enumerate(row_vals, 1):
            cell = ws_dict.cell(idx, col_i, val)
            cell.font = st["body_font"]
            cell.border = st["border"]
            cell.alignment = st["left"]
            cell.fill = st["white_fill"]
    for col_idx, w in enumerate([20, 26, 12, 38, 44], 1):
        ws_dict.column_dimensions[get_column_letter(col_idx)].width = w
    ws_dict.sheet_state = "hidden"

    out_path = f"{out_dir}/{cfg['filename']}"
    wb.save(out_path)
    return out_path


if __name__ == "__main__":
    import os
    out_dir = "/Users/nurzhas/Project"
    os.makedirs(out_dir, exist_ok=True)
    for code in ("EN", "RU", "KZ", "US"):
        p = build_workbook(code, out_dir)
        print(f"Generated: {p}")
