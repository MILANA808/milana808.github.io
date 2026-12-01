"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "aksi-vault.js"), "utf8");

test("vault status never treats PQ module presence as PQ-enabled storage", () => {
  assert.match(source, /pq: false/);
  assert.match(source, /pqRuntimeAvailable: !!G\\.AKSI_PQ/);
  assert.doesNotMatch(source, /pq:\\s*!!\\(G\\.AKSI_PQ/);
});

test("vault status counts every stored record, not only the latest 500", () => {
  assert.match(source, /async function entryStats\\(\\)/);
  assert.match(source, /objectStore\\(STORE\\)\\.openCursor\\(\\)/);
  assert.match(source, /encryptedEntries: stats\\.encryptedEntries/);
  assert.match(source, /plaintextEntries: stats\\.plaintextEntries/);
  assert.match(source, /Counts scan all stored entries/);
});

test("vault documentation does not claim unconditional encryption", () => {
  assert.match(source.split("\\n").slice(0, 5).join("\\n"), /encrypted only when a password is supplied/);
  assert.match(source, /Entries are plaintext unless put\\(\\)\\/learn\\(\\) receives a non-empty password/);
});
