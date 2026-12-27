"use strict";

const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ serviceWorkers: "block" });
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.route("**/*", route => {
      const url = route.request().url();
      if (url.startsWith("http://127.0.0.1:4173/")) return route.continue();
      return route.abort();
    });

    await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.AKSIMemoryHub && window.AKSI_Q_BROWSER);
    const saved = await page.evaluate(async () =>
      window.AKSIMemoryHub.rememberNote("homepage-e2e", "cross-page-marker-homepage; AKSI project context: mathematical intelligence", ["homepage-e2e"])
    );
    assert.equal(saved.ok, true, "homepage note must persist to shared IndexedDB");

    await page.goto("http://127.0.0.1:4173/math-ai.html", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.AKSIMemoryHub && window.AKSI_Q_BROWSER);
    const shared = await page.evaluate(async () => window.AKSIMemoryHub.search("cross-page-marker-homepage"));
    assert.ok(shared.items.some(item => item.kind === "note" && item.key === "homepage-e2e"),
      "Math AI must read the note created by the homepage");

    await page.locator("#question").fill("Что ты помнишь о проекте AKSI?");
    await page.locator("#send").click();
    await page.waitForFunction(() => document.querySelector("#chat")?.textContent.includes("cross-page-marker-homepage"));
    const recallText = await page.locator("#chat").textContent();
    assert.match(recallText, /происхождение: user_saved/);
    assert.match(recallText, /истинности/);

    await page.locator("#question").fill("math-ai-shared-note-marker");
    await page.locator("#save").click();
    await page.waitForFunction(async () => {
      const result = await window.AKSIMemoryHub.search("math-ai-shared-note-marker");
      return result.items.some(item => item.kind === "note" && (item.tags || []).includes("math-ai"));
    });

    // Visit the homepage once so the old core mirror contains the Math AI note.
    await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
    await page.evaluate(async () => window.AKSIMemoryHub.ready);
    const mirrored = await page.evaluate(() => window.AKSI_UNIFIED_CORE.listNotes());
    assert.ok(mirrored.some(item => item.value.includes("math-ai-shared-note-marker")),
      "homepage bridge should mirror the shared Math AI note into the unified core");

    await page.goto("http://127.0.0.1:4173/math-ai.html", { waitUntil: "domcontentloaded" });
    await page.evaluate(async () => window.AKSIMemoryHub.ready);
    page.on("dialog", dialog => dialog.accept());
    await page.locator("#forget").click();
    await page.waitForFunction(async () => {
      const result = await window.AKSIMemoryHub.search("math-ai-shared-note-marker");
      return !result.items.some(item => item.kind === "note" && (item.tags || []).includes("math-ai"));
    });

    // Reload the homepage: tombstones must remove the stale core mirror too.
    await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
    await page.evaluate(async () => window.AKSIMemoryHub.ready);
    const afterDelete = await page.evaluate(async () => ({
      deleted: await window.AKSIMemoryHub.search("math-ai-shared-note-marker"),
      preserved: await window.AKSIMemoryHub.search("cross-page-marker-homepage"),
      core: window.AKSI_UNIFIED_CORE.listNotes()
    }));
    assert.ok(!afterDelete.deleted.items.some(item => item.kind === "note" && item.key.includes("Math AI")),
      "deleted Math AI note must not reappear in shared memory search");
    assert.ok(!afterDelete.core.some(item => item.value.includes("math-ai-shared-note-marker")),
      "deleted Math AI note must be removed from the stale unified-core mirror");
    assert.ok(afterDelete.preserved.items.some(item => item.kind === "note" && item.key === "homepage-e2e"),
      "Math AI scoped forget must preserve homepage notes");
    assert.deepEqual(pageErrors, [], "shared memory pages must not raise uncaught JavaScript errors");

    console.log("AKSI shared memory browser E2E: homepage -> Math AI read/write -> scoped delete — passed");
    await context.close();
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
