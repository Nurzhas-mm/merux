#!/usr/bin/env node
/**
 * Merux Regression Suite:
 * 1) Layer 1 Business-Only Scope Guardrail (zero false positives on SMB/intro/greetings)
 * 2) Layer 2 System Prompt Rule 7 presence in server.mjs
 * 3) Repeated Cloud Migration Prompt fix invariants in site/app.js
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { detectOffTopicQuery, buildOffTopicRefusal } from "../lib/taskRouter.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");

let pass = 0;
let fail = 0;

function check(name, cond, detail = "") {
  if (cond) {
    pass++;
    console.log(`PASS ${name}`);
  } else {
    fail++;
    console.log(`FAIL ${name}${detail ? " — " + detail : ""}`);
  }
}

console.log("=== MERUX SCOPE GUARD & CLOUD HYDRATION REGRESSION SUITE ===\n");

// 1. Off-topic MUST be blocked (RU / KZ / EN)
const offTopicCases = [
  "Дай рецепт борща",
  "Как приготовить плов дома",
  "Какая погода в Алматы сегодня?",
  "Ауа райы қандай?",
  "Посоветуй фильм на вечер",
  "Кто выиграл матч вчера?",
  "Расскажи анекдот",
  "Напиши стихотворение про осень",
  "Гороскоп на завтра для Овна",
  "Как похудеть за неделю?",
  "Столица Франции какая?",
  "Реши интеграл sin(x) dx",
  "Напиши игру змейку на Python",
  "Tell me a joke about cats",
  "Recommend a good anime to watch",
  "Write a Python script for bubble sort",
  "Әзіл айтшы"
];

for (const msg of offTopicCases) {
  const res = detectOffTopicQuery({ message: msg });
  check(`block off-topic: "${msg}"`, res.isOffTopic === true, `got ${JSON.stringify(res)}`);
}

// 2. Legitimate greetings, self-intro, business & finance MUST pass (0 false positives)
const allowedCases = [
  "Привет",
  "Сәлем!",
  "Hello",
  "ping",
  "Коротко представься в двух предложениях",
  "Кто ты и что ты умеешь?",
  "What can you do?",
  "Посчитай чистую прибыль и Cash Flow за месяц",
  "Как посчитать себестоимость борща в моём кафе?",
  "Как расчитывается налог по форме 910.00 в Астане?",
  "Комиссия Kaspi QR съедает маржу, что делать?",
  "Проверь выгрузку 1С в формате CSV",
  "У меня не сходятся остатки на складе",
  "Стоит ли делать скидку 15% на товар?",
  "Таза пайданы есептеп берші",
  "Explain FIFO vs LIFO inventory accounting",
  "Как рассчитать точку безубыточности для салона красоты?",
  "Нужно ли брать кредит на закупку товара в юанях?"
];

for (const msg of allowedCases) {
  const res = detectOffTopicQuery({ message: msg });
  check(`allow business/intro: "${msg}"`, res.isOffTopic === false, `got ${JSON.stringify(res)}`);
}

// 3. Verified metrics always bypass off-topic check
check(
  "allow with verifiedMetrics",
  detectOffTopicQuery({ message: "Разбери рецепт роста", verifiedMetrics: { rev: 1000 } }).isOffTopic === false
);

// 4. Localized refusals non-empty and redirect to business
for (const l of ["RU", "KZ", "EN"]) {
  const r = buildOffTopicRefusal(l);
  check(`refusal localized (${l})`, typeof r === "string" && r.length > 40 && /910\.00/.test(r));
}

// 5. Server wiring invariants
const srv = fs.readFileSync(path.join(ROOT, "server.mjs"), "utf8");
check("server.mjs Rule 7 present", srv.includes("STRICT BUSINESS-ONLY SCOPE"));
check("server.mjs wires detectOffTopicQuery", srv.includes("detectOffTopicQuery(") && srv.includes("buildOffTopicRefusal("));

// 6. Client cloud hydration guard invariants
const appJs = fs.readFileSync(path.join(ROOT, "site", "app.js"), "utf8");
const indexHtml = fs.readFileSync(path.join(ROOT, "site", "index.html"), "utf8");
check("app.js hydratedUserId guard", appJs.includes("let hydratedUserId = null;") && appJs.includes("authUser.id === hydratedUserId"));
check("app.js cloudMigrationPrompted guard", appJs.includes("let cloudMigrationPrompted = false;") && appJs.includes("!cloudMigrationPrompted && !alreadyRendered"));
check("app.js hasWorkspaceRecords check", appJs.includes("function hasWorkspaceRecords(d)"));
check("app.js skips TOKEN_REFRESHED/USER_UPDATED", appJs.includes('event === "TOKEN_REFRESHED"') && appJs.includes('event === "USER_UPDATED"'));
check("index.html bumped to app.js?v=rebuild9", indexHtml.includes("app.js?v=rebuild9"));

console.log(`\nSCOPE & HYDRATION SUITE SUMMARY: ${pass} PASS / ${fail} FAIL`);
if (fail > 0) process.exit(1);
