"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "aksi-vault.js"), "utf8");

test("vault status never treats PQ module presence as PQ-enabled storage", () => {
  assert.match(source, /pq: false/);
  assert.match(source, /pqRuntimeAvailable: !!G\.AKSI_PQ/);
  assert.doesNotMatch(source, /pq:\s*!!\(G\.AKSI_PQ/);
});

test("vault status exposes plaintext and encrypted entry counts", () => {
  assert.match(source, /encryptedEntries: encrypted/);
  assert.match(source, /plaintextEntries: items\.length - encrypted/);
  assert.match(source, /Entries are plaintext unless put\(\)\/learn\(\) receives a non-empty password/);
});

test("vault documentation does not claim unconditional encryption", () => {
  assert.match(source.split("\n").slice(0, 5).join("\n"), /encrypted only when a password is supplied/);
});
