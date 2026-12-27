"use strict";

const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const pageErrors = [];
    const failedRequests = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    page.on("requestfailed", request => {
      if (request.url().startsWith("http://127.0.0.1:4173/")) failedRequests.push({
        url: request.url(),
        error: request.failure()?.errorText || "request_failed"
      });
    });
    await page.route("**/*", route => {
      const url = route.request().url();
      if (url.startsWith("http://127.0.0.1:4173/")) return route.continue();
      return route.abort();
    });

    await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() =>
      window.AKSIAnswerRouter &&
      window.AKSI_UNIFIED_CORE &&
      window.AKSI_DNA_TOPOLOGY &&
      typeof window.AKSI_UNIFIED_CORE.answer === "function"
    );

    const query = "Исследуй неизвестный объект qzxv7419 flomb и предложи проверяемые гипотезы.";
    await page.locator("#chatInput").fill(query);
    await page.locator("#chatForm").evaluate(form => form.requestSubmit());

    const answer = page.locator("#chatlog .bubble.bot").last();
    await answer.waitFor();
    await page.waitForFunction(() =>
      document.querySelector("#chatStatus")?.textContent.includes("Единое локальное ядро")
    );
    const answerText = await answer.textContent();
    assert.match(answerText, /собственным локальным генератором/i);
    assert.match(answerText, /надёжного знания.*недостаточно/i);
    assert.match(await page.locator("#chatStatus").textContent(), /честное воздержание/i);
    assert.deepEqual(pageErrors, [], "homepage must not raise uncaught JavaScript errors");
    assert.deepEqual(failedRequests, [], "offline homepage test must not need external requests");

    console.log("AKSI homepage browser E2E: main chat -> answer router -> unified core -> native generator -> honest abstention — passed");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
