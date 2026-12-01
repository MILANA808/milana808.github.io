"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "aksi-pq.js"), "utf8");

test("embedded-key signature verification is not reported as sender authentication", () => {
  assert.match(source, /signatureValid: true, senderAuthenticated: false, verified: false/);
  assert.doesNotMatch(source, /verified: true/);
});
