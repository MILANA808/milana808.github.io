"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { scanSecrets, scanClaims, scanSecretFiles, scanClaimFiles } = require("../tools/aksi-public-hygiene.cjs");

test("claims scanner rejects unsupported absolute-security and consciousness claims", () => {
  assert.ok(scanClaims("AKSI криптографически непробиваем").length > 0);
  assert.ok(scanClaims("Мы доказываем сознание").length > 0);
  assert.ok(scanClaims("This system is proven secure").length > 0);
  assert.ok(scanClaims("Опционально ML-KEM").length > 0);
  assert.ok(scanClaims("Пост-квантовая защита включена").length > 0);
});

test("claims scanner permits explicit limitations", () => {
  assert.deepEqual(scanClaims("ML-KEM экспериментальный модуль отключён; пост-квантовой защиты нет."), []);
  assert.deepEqual(scanClaims("Мы не заявляем AGI; это ограниченный прототип."), []);
});

test("secret scanner detects a deliberately planted test secret", () => {
  const fixture = "AKSI_TEST_SECRET_1234567890ABCDEF";
  assert.deepEqual(scanSecrets(fixture), ["AKSI test secret"]);
});

test("secret scanner scans allowlisted public product files", () => {
  const root = path.join(__dirname, "..");
  const findings = scanSecretFiles(root, ["aksi-ai.js", "protocol/runtime.js", "README.md", "AKSI-PROOF-PRODUCT.md", "bot.html"]);
  assert.deepEqual(findings, []);
  const claimFindings = scanClaimFiles(root, ["aksi-ai.js", "protocol/runtime.js", "README.md", "AKSI-PROOF-PRODUCT.md", "bot.html"]);
  assert.deepEqual(claimFindings, []);
});

test("secret scanner detects a planted secret in a temporary public file", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aksi-hygiene-"));
  try {
    fs.writeFileSync(path.join(root, "fixture.txt"), "AKSI_TEST_SECRET_1234567890ABCDEF");
    assert.equal(scanSecretFiles(root, ["fixture.txt"]).length, 1);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
