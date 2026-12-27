"use strict";

const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const pageErrors = [];
    const failedRequests = [];
    const backendRequests = [];
    const backendBodies = [];
    let backendMode = "offline";
    page.on("pageerror", error => pageErrors.push(error.message));
    page.on("requestfailed", request => {
      if (request.url().startsWith("http://127.0.0.1:4173/")) failedRequests.push({
        url: request.url(),
        error: request.failure()?.errorText || "request_failed"
      });
    });
    await page.route("**/*", route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin === "http://127.0.0.1:4173") return route.continue();
      if (url.origin === "https://aksi-backend-ym4b.onrender.com") {
        backendRequests.push({ path: url.pathname, method: request.method() });
        if (url.pathname === "/health") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: "healthy" }) });
        if (url.pathname === "/api/chat/status") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ mode: backendMode, paid_api_providers_enabled: backendMode === "auto", local_ollama_enabled: backendMode === "ollama", free_of_paid_api_dependencies: backendMode !== "auto", model_generation_configured: backendMode !== "offline" }) });
        if (url.pathname === "/api/chat" && request.method() === "POST") { backendBodies.push(request.postDataJSON()); return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ answer: "Ответ от локальной Ollama для E2E.", did: "did:aksi:test", signature: "unverified-test-signature" }) }); }
      }
      return route.abort();
    });

    await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() =>
      window.AKSIAnswerRouter &&
      window.AKSI_UNIFIED_CORE &&
      window.AKSI_DNA_TOPOLOGY &&
      window.AKSIMemoryHub && typeof window.AKSIMemoryHub.search === "function" &&
      typeof window.AKSI_UNIFIED_CORE.answer === "function"
    );

    await page.locator("#aksiRememberTurns").check();
    await page.evaluate(() => {
      window.__aksiMemorySearchCalls = [];
      window.AKSIMemoryHub = {
        search: async (query, options) => {
          window.__aksiMemorySearchCalls.push({ query, options });
          return { items: query.toLowerCase().startsWith("напомни") ? [] : [{ kind: "fact", provenance: "user", source: "browser-e2e", text: "MemoryHub context for AKSI." }] };
        }
      };
    });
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
    const memoryCalls = await page.evaluate(() => window.__aksiMemorySearchCalls);
    assert.ok(memoryCalls.some(x => x.query === query), "main chat must retrieve relevant shared Memory Hub context");
    assert.equal(backendRequests.some(x => x.path === "/api/chat" && x.method === "POST"), false, "backend may receive health/status probes but no chat content without explicit opt-in");

    const recallQuery = "Что ты помнишь о проекте AKSI?";
    await page.locator("#chatInput").fill(recallQuery);
    const botCountBeforeRecall = await page.locator("#chatlog .bubble.bot").count();
    await page.locator("#chatForm").evaluate(form => form.requestSubmit());
    await page.waitForFunction(before => {
      const nodes = document.querySelectorAll("#chatlog .bubble.bot");
      return nodes.length > before && nodes[nodes.length - 1].textContent.includes("MemoryHub context for AKSI");
    }, botCountBeforeRecall);
    const recallText = await page.locator("#chatlog .bubble.bot").last().textContent();
    assert.match(recallText, /происхождение: user/);
    assert.match(recallText, /истинности/);

    const sessionRecallQuery = "Напомни, какой объект я просила исследовать?";
    await page.locator("#chatInput").fill(sessionRecallQuery);
    const botCountBeforeSessionRecall = await page.locator("#chatlog .bubble.bot").count();
    await page.locator("#chatForm").evaluate(form => form.requestSubmit());
    await page.waitForFunction(before => {
      const nodes = document.querySelectorAll("#chatlog .bubble.bot");
      return nodes.length > before && nodes[nodes.length - 1].textContent.includes("qzxv7419");
    }, botCountBeforeSessionRecall);
    const sessionRecallText = await page.locator("#chatlog .bubble.bot").last().textContent();
    assert.match(sessionRecallText, /current-session-history/);
    assert.equal(backendRequests.some(x => x.path === "/api/chat" && x.method === "POST"), false,
      "local memory recall must not send chat content to backend without opt-in");

    await page.locator("#aksiUseBackend").check();
    await page.locator("#chatInput").fill("Проверь серверный режим без платной модели.");
    const botCountBeforeOffline = await page.locator("#chatlog .bubble.bot").count();
    await page.locator("#chatForm").evaluate(form => form.requestSubmit());
    await page.waitForFunction(before => {
      const nodes = document.querySelectorAll("#chatlog .bubble.bot");
      return nodes.length > before && !nodes[nodes.length - 1].textContent.includes("Анализирую");
    }, botCountBeforeOffline);
    assert.ok(backendRequests.some(x => x.path === "/api/chat/status" && x.method === "GET"));
    assert.equal(backendRequests.some(x => x.path === "/api/chat" && x.method === "POST"), false, "offline backend mode must not receive chat content");
    backendMode = "ollama";
    await page.locator("#chatInput").fill("Ответь через тестовую локальную Ollama.");
    const botCountBeforeOllama = await page.locator("#chatlog .bubble.bot").count();
    await page.locator("#chatForm").evaluate(form => form.requestSubmit());
    await page.waitForFunction(before => {
      const nodes = document.querySelectorAll("#chatlog .bubble.bot");
      return nodes.length > before && nodes[nodes.length - 1].textContent.includes("Ответ от локальной Ollama");
    }, botCountBeforeOllama);
    assert.match(await page.locator("#chatlog .bubble.bot").last().textContent(), /Ответ от локальной Ollama/);
    assert.ok(backendRequests.some(x => x.path === "/api/chat" && x.method === "POST"));
    assert.ok(backendBodies[0] && backendBodies[0].memory.includes("MemoryHub context for AKSI"), "shared memory context must reach the backend only after opt-in");
    assert.deepEqual(pageErrors, [], "homepage must not raise uncaught JavaScript errors");
    assert.deepEqual(failedRequests, [], "offline homepage test must not need external requests");

    console.log("AKSI homepage browser E2E: Memory Hub context + local default + explicit backend opt-in + offline/paid-mode gate + mocked Ollama — passed");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
