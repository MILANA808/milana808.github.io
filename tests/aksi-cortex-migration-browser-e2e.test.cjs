"use strict";
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { makeLegacyVaultEntry } = require("./helpers/legacy-cortex-vault-fixture.cjs");

const BASE = "http://127.0.0.1:4173";
const STORAGE_KEY = "aksi:cortex:vault:v1";
const OLD_PASSWORD = "legacy-browser-password";
const NEW_PASSWORD = "new-browser-password-2026";
const SOURCE = "Legacy browser migration fixture: confidential project note.";

async function seedLegacyPage(browser, entry) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  await page.addInitScript(
    ({ key, vault }) => localStorage.setItem(key, JSON.stringify(vault)),
    { key: STORAGE_KEY, vault: [entry] }
  );
  await page.route("**/*", route => {
    if (route.request().url().startsWith(BASE + "/")) return route.continue();
    return route.abort();
  });
  await page.goto(BASE + "/bot.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.AKSI_BOT && window.AKSI_CORTEX_KERNEL);
  return { context, page, errors };
}

async function startMigration(page, oldPassword, newPassword) {
  await page.locator("#q").fill("кортекс миграция");
  await page.locator("#go").click();
  let dialog = page.locator('[role="dialog"] input[type="password"]');
  await dialog.waitFor();
  await dialog.fill(oldPassword);
  await page.locator('[role="dialog"] button[type="submit"]').click();
  dialog = page.locator('[role="dialog"] input[type="password"]');
  await dialog.waitFor();
  await dialog.fill(newPassword);
  await page.locator('[role="dialog"] button[type="submit"]').click();
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const entry = await makeLegacyVaultEntry(SOURCE, OLD_PASSWORD);
    const success = await seedLegacyPage(browser, entry);
    try {
      const legacySearch = await success.page.evaluate(async ({ query, password }) => {
        try {
          await window.AKSI_STACK.vaultSearch(query, password);
          return { blocked: false };
        } catch (error) {
          return { blocked: true, message: String(error.message || error) };
        }
      }, { query: SOURCE, password: OLD_PASSWORD });
      assert.equal(legacySearch.blocked, true);
      assert.match(legacySearch.message, /legacy plaintext metadata detected.*explicit 'кортекс миграция'/);
      assert.equal(await success.page.evaluate(key => localStorage.getItem(key), STORAGE_KEY), JSON.stringify([entry]));
      await startMigration(success.page, OLD_PASSWORD, NEW_PASSWORD);
      await success.page.locator(".msg.bot").filter({ hasText: "Миграция завершена." }).last().waitFor();
      const stored = await success.page.evaluate(key => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
      assert.equal(stored.length, 1);
      assert.ok(stored[0].metaIvB64 && stored[0].metaCtB64);
      assert.equal(Object.hasOwn(stored[0], "stateFlat"), false);
      assert.equal(Object.hasOwn(stored[0], "previewHash"), false);
      assert.equal(Object.hasOwn(stored[0], "chars"), false);
      const allStorage = await success.page.evaluate(() =>
        Object.keys(localStorage).map(key => localStorage.getItem(key)).join("\\n") +
        Object.keys(sessionStorage).map(key => sessionStorage.getItem(key)).join("\\n")
      );
      assert.equal(allStorage.includes(OLD_PASSWORD), false);
      assert.equal(allStorage.includes(NEW_PASSWORD), false);
      assert.equal(await success.page.evaluate(() => sessionStorage.getItem("aksi_cortex_pw")), null);
      assert.deepEqual(await success.page.evaluate(async text => {
        const result = await window.AKSI_STACK.vaultSearch(text, window.AKSI_CORTEX_KERNEL._password);
        return { ok: result.ok, hit: result.hit && result.hit.text, ranked: result.ranked.length };
      }, SOURCE), { ok: true, hit: SOURCE, ranked: 1 });
      assert.deepEqual(success.errors, []);
    } finally {
      await success.context.close();
    }

    const failed = await seedLegacyPage(browser, entry);
    try {
      const before = await failed.page.evaluate(key => localStorage.getItem(key), STORAGE_KEY);
      await startMigration(failed.page, "wrong-legacy-password", NEW_PASSWORD);
      await failed.page.locator(".msg.bot").filter({ hasText: "Миграция не завершена; старые данные сохранены." }).last().waitFor();
      const after = await failed.page.evaluate(key => localStorage.getItem(key), STORAGE_KEY);
      assert.equal(after, before, "failed browser migration must leave the legacy vault byte-for-byte unchanged");
      assert.deepEqual(failed.errors, []);
    } finally {
      await failed.context.close();
    }

    console.log("AKSI browser migration E2E: successful legacy re-encryption, encrypted metadata, authenticated search/rank, no password persistence, and atomic wrong-password failure — passed");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
