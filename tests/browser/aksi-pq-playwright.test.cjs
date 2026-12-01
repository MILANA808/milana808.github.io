"use strict";

const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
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
    console.log(JSON.stringify({
      ok: true,
      browser: browser.version(),
      profile: parsed.result.profile,
      kemSecretMatch: parsed.result.kemSecretMatch,
      signatureValid: parsed.result.signatureValid,
      tamperRejected: parsed.result.tamperRejected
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
