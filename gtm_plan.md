# Profit Analytics — Dual-Track Go-to-Market Plan

To avoid mixing languages, currencies, and buyer expectations, split your launch into **two separate tracks**. Run **Track A first** (faster feedback, zero listing fees, direct Kaspi demand), then launch **Track B** once v1.1 is battle-tested.

---

## Track A — Kazakhstan & CIS Local Launch (Priority #1)

- **Product:** `profit_analytics_microbiz_tracker_v1.1_RU.xlsx` (+ Kazakh edition once RU validates)
- **Currency:** KZT (₸)
- **Target Buyers:** Instagram/WhatsApp sellers, Kaspi micro-sellers, home bakers, flower/gift shops, small kiosks.
- **Pricing Ladder (One-time payment, no subscription):**
  - **Lite (MicroBiz Tracker v1.1):** `3 490 ₸` – `3 990 ₸` (~$6.99)
  - **Launch Promo (First 20 buyers):** `2 490 ₸` in exchange for a short review/screenshot
  - **Bonus Upsell:** Add a 3-minute screen-recorded Russian setup video (Loom/CapCut) — boosts conversion more than extra spreadsheet features.

### Distribution Funnel (Zero Ad Budget)
1. **Traffic:** Short vertical videos (20–40 sec) on **Instagram Reels, TikTok, and Threads** showing the actual spreadsheet in action on screen.
2. **Lead Magnet / Hook:** End every video with: *"Напишите слово «УЧЁТ» в комментариях / Директ — скину обзор таблицы и демо-версию."*
3. **Checkout:** Telegram channel/bot or Instagram DM → payment via **Kaspi QR / Kaspi Pay** (with parent/guardian account if under 18) → instant delivery of `.xlsx` + Google Sheets link + 3-min video guide.

### 5 Ready-to-Film Reels / TikTok Hooks (Russian)
1. **Kaspi Margin Shock:** *"Думаешь, заработал 50 000 ₸ с продаж в Instagram? А теперь вычти себестоимость, комиссию Kaspi и возврат — вот сколько реально осталось."* (Show Dashboard updating live.)
2. **Notebook vs. Dashboard:** *"Если ты всё ещё ведёшь учёт продаж в тетради или заметках телефона — посмотри, как за 2 минуты видеть чистую прибыль и товары к дозакупу."*
3. **Top-10 Bestsellers:** *"Многие малые магазины не знают, какой товар реально приносит деньги, а какой просто лежит мёртвым грузом. Я сделал таблицу, которая сама считает Топ-10."*
4. **No Subscriptions:** *"Не хочешь платить 15 000 ₸ каждый месяц за сложную CRM? Вот простая таблица в Excel/Google Таблицах за один платёж."*
5. **Behind the Build:** *"Мне [возраст], и я собрал аналитику для малого бизнеса в Казахстане с учётом тенге, возвратов и комиссий Kaspi. Оцените дизайн от 1 до 10."* (Builder stories perform exceptionally well on KZ TikTok/Threads.)

---

## Track B — International Etsy Launch (Priority #2)

**Do NOT list the KZT version on Etsy.** Create a dedicated English USD/multi-currency copy from `build_workbooks.py` (change `kzt_fmt` to `"$"#,##0.00;[RED]-"$"#,##0.00` and rename `QR / Kaspi` to `PayPal / Stripe / QR`).

### Etsy Positioning & Differentiation
Generic "Small Business Bookkeeping Spreadsheet" is heavily saturated on Etsy. Niche your listing title and thumbnail around specific high-intent buyer searches:
- **Stronger Etsy Titles:**
  - *Small Business Inventory & Profit Tracker Spreadsheet | Excel & Google Sheets | Returns, COGS & Reorder Alerts*
  - *Handmade & Craft Seller Profit Calculator | Sales, Fees, Inventory & Monthly Dashboard*
- **Pricing on Etsy:**
  - List at **\$9.99** and run a **30% launch sale (\$6.99)** — Etsy's algorithm and buyers respond much better to a discounted \$9.99 listing than a flat \$6.99 listing.
- **Visual Listing Assets (5 Required Images):**
  1. Hero mockup: Clean laptop + tablet frame showing the `Dashboard` tab with crisp KPI cards and charts.
  2. "What's Included" overview: 6 clean tabs (`Dashboard`, `Sales`, `Returns`, `Expenses`, `Inventory`, `Setup`).
  3. Close-up of **Auto-Inventory & Reorder Alerts** (green `OK` vs amber `REORDER`).
  4. Close-up of **Returns & Historical Cost Override** (real differentiator vs cheap templates).
  5. "Works in Excel & Google Sheets — Instant Download + Quick-Start Guide" badge slide.
- **Compliance Reminder:** Ensure the Etsy shop and Payoneer payout account are owned and supervised by a parent/guardian per Etsy's under-18 policy.

---

## 14-Day Execution Schedule

| Days | Action | Deliverable |
|---|---|---|
| **Days 1–2** | Import both v1.1 `.xlsx` files into Google Sheets; verify charts, dropdowns, and `QA Tests` (unhide to check 10/10 PASS, then re-hide). | Verified Excel + Google Sheets master links |
| **Days 3–6** | Run `validation_kit.md` with 3–5 local Kazakhstan sellers. | Notes on top 3 friction points + price feedback |
| **Days 7–8** | Apply tester fixes in `build_workbooks.py` and regenerate v1.2 (plus Kazakh `KZ` locale if requested). | Launch-ready RU (+ KZ) workbook |
| **Days 9–14** | Record 3-min walkthrough + post 5 Reels/TikToks for Track A; prepare USD copy + 5 mockup images for Track B. | First real sales & validated conversion data |
