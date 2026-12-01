"use strict";

const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { webcrypto } = require("node:crypto");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "../..");
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };

async function main() {
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url, "http://127.0.0.1").pathname;
    const relative = pathname === "/" ? "tests/browser/aksi-pq-runtime.html" : pathname.replace(/^\/+/, "");
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep)) {
      res.writeHead(403).end("Forbidden");
      return;
    }
    fs.readFile(file, (error, body) => {
      if (error) {
        res.writeHead(404).end("Not found");
        return;
      }
      res.writeHead(200, {
        "Content-Type": mime[path.extname(file)] || "application/octet-stream",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
      });
      res.end(body);
    });
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto(`http://127.0.0.1:${address.port}/`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Run browser self-test" }).click();
    await page.waitForFunction(() => {
      const result = document.querySelector("#result");
      return result && (result.dataset.result === "pass" || result.dataset.result === "fail");
    }, { timeout: 120000 });
    const result = await page.locator("#result").evaluate((node) => ({
      status: node.dataset.result,
      text: node.textContent
    }));
    assert.equal(result.status, "pass", `Browser PQ self-test failed: ${result.text}`);
    const parsed = JSON.parse(result.text);
    assert.equal(parsed.result.ok, true);
    assert.equal(parsed.result.kemSecretMatch, true);
    assert.equal(parsed.result.signatureValid, true);
    assert.equal(parsed.result.tamperRejected, true);
    assert.deepEqual(pageErrors, [], `Browser page errors: ${pageErrors.join("; ")}`);

    // Exercise two independent page realms sharing one origin-scoped IndexedDB.
    const raceContext = await browser.newContext();
    const pageA = await raceContext.newPage();
    const pageB = await raceContext.newPage();
    const raceErrors = [];
    pageA.on("pageerror", (error) => raceErrors.push(error.message));
    pageB.on("pageerror", (error) => raceErrors.push(error.message));
    const base = `http://127.0.0.1:${address.port}`;
    await Promise.all([
      pageA.goto(`${base}/tests/browser/aksi-key-provider-race.html`, { waitUntil: "load" }),
      pageB.goto(`${base}/tests/browser/aksi-key-provider-race.html`, { waitUntil: "load" })
    ]);
    const imported = await webcrypto.subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]
    );
    const privateJwk = await webcrypto.subtle.exportKey("jwk", imported.privateKey);
    const publicJwk = await webcrypto.subtle.exportKey("jwk", imported.publicKey);
    const raceId = "aksi-cross-tab-race-" + Date.now();
    const algorithm = { name: "ECDSA", namedCurve: "P-256" };
    const [createdOutcome, importOutcome] = await Promise.allSettled([
      pageA.evaluate(async ({ id, algorithm }) => {
        const pair = await window.AKSICryptoProvider.getKeyPair(id, { algorithm, privateUsages: ["sign"] });
        return { x: pair.publicJwk.x, y: pair.publicJwk.y, extractable: pair.privateKey.extractable };
      }, { id: raceId, algorithm }),
      pageB.evaluate(async ({ id, algorithm, privateJwk, publicJwk }) => {
        const pair = await window.AKSICryptoProvider.importKeyPair(id, privateJwk, publicJwk, { algorithm, privateUsages: ["sign"] });
        return { x: pair.publicJwk.x, y: pair.publicJwk.y, extractable: pair.privateKey.extractable };
      }, { id: raceId, algorithm, privateJwk, publicJwk })
    ]);
    assert.equal(createdOutcome.status, "fulfilled");
    const created = createdOutcome.value;
    assert.equal(created.extractable, false);
    let conflictingImportRejected = false;
    if (importOutcome.status === "fulfilled") {
      const importedResult = importOutcome.value;
      assert.deepEqual({ x: created.x, y: created.y }, { x: importedResult.x, y: importedResult.y },
        "if import wins, both pages must observe the imported key");
      assert.deepEqual({ x: importedResult.x, y: importedResult.y }, { x: publicJwk.x, y: publicJwk.y });
      assert.equal(importedResult.extractable, false);
    } else {
      assert.match(String(importOutcome.reason), /already belongs to a different public key/);
      conflictingImportRejected = true;
    }
    await pageA.reload({ waitUntil: "load" });
    const afterReload = await pageA.evaluate(async ({ id, algorithm }) => {
      const pair = await window.AKSICryptoProvider.getKeyPair(id, { algorithm, privateUsages: ["sign"] });
      return { x: pair.publicJwk.x, y: pair.publicJwk.y, extractable: pair.privateKey.extractable };
    }, { id: raceId, algorithm });
    assert.deepEqual({ x: afterReload.x, y: afterReload.y }, { x: created.x, y: created.y },
      "the winning key must survive page reload");
    assert.equal(afterReload.extractable, false);
    assert.deepEqual(raceErrors, [], `Cross-page errors: ${raceErrors.join("; ")}`);
    await raceContext.close();

    console.log(JSON.stringify({
      ok: true,
      browser: browser.version(),
      profile: parsed.result.profile,
      kemSecretMatch: parsed.result.kemSecretMatch,
      signatureValid: parsed.result.signatureValid,
      tamperRejected: parsed.result.tamperRejected,
      crossPageKeyMatch: true,
      conflictingImportRejected,
      keySurvivesReload: true
    }, null, 2));
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
