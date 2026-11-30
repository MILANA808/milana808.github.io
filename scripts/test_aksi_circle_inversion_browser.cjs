const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".md": "text/markdown; charset=utf-8" };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
  const target = path.resolve(root, "." + pathname);
  if (!target.startsWith(root + path.sep) && target !== root) { res.writeHead(403).end(); return; }
  fs.stat(target, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404).end("Not found"); return; }
    res.writeHead(200, { "content-type": mime[path.extname(target)] || "application/octet-stream" });
    fs.createReadStream(target).pipe(res);
  });
});

(async () => {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  try {
    await page.goto(`http://127.0.0.1:${address.port}/research/circle-inversion-lab.html`);
    await page.locator("#status").waitFor();

    // Default example: (1,0), R=2 -> (4,0); check visible outputs and SVG.
    await page.locator("#image").getByText("(4, 0)").waitFor();
    assert.equal(await page.locator("#product").innerText(), "4");
    assert.equal(await page.locator("#drawing circle").count(), 4, "circle, center, source point, and image point should render");

    // Change the point and verify that the output updates live.
    await page.locator("#px").fill("2");
    await page.locator("#image").getByText("(2, 0)").waitFor();
    assert.equal(await page.locator("#product").innerText(), "4");

    // Preset translated center: c=(5,-2), z=(9,-2), R=2 -> (6,-2).
    await page.locator("#translated").click();
    await page.locator("#image").getByText("(6, -2)").waitFor();
    assert.match(await page.locator("#status").innerText(), /Инвариант выполняется/);

    // Center singularity is surfaced, not rendered as a finite point.
    await page.locator("#px").fill("5");
    await page.locator("#py").fill("-2");
    await page.locator("#status").getByText(/Точка совпала с центром/).waitFor();
    assert.equal(await page.locator("#image").innerText(), "∞ / особый случай");

    // Invalid radius produces a readable validation message.
    await page.locator("#px").fill("9");
    await page.locator("#radius").fill("0");
    await page.locator("#status").getByText(/Радиус должен быть больше нуля/).waitFor();

    // Reset restores the default example.
    await page.locator("#reset").click();
    await page.locator("#image").getByText("(4, 0)").waitFor();

    // Transfer exercise accepts the correct answer and rejects a wrong one.
    await page.locator("#answer").fill("1.5");
    await page.locator("#check").click();
    await page.locator("#quizResult").getByText(/Верно/).waitFor();
    await page.locator("#answer").fill("2");
    await page.locator("#check").click();
    await page.locator("#quizResult").getByText(/Пока не совпало/).waitFor();

    assert.deepEqual(pageErrors, [], "browser console must not contain uncaught page errors");
    console.log("AKSI circle-inversion lab browser interaction tests passed (Chromium).");
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
