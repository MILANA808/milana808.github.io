const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "aksi-pq.js"), "utf8");

test("experimental hybrid recipient packs are rejected before sealing", () => {
  assert.match(source, /if \(recipientPubPack\.pqPub\)\s*\{\s*throw new Error\("Гибридный PQ-конверт пока отключён/);
  assert.doesNotMatch(source, /var mixed = sharedPq \? concat\(sharedCl, sharedPq\) : sharedCl/);
});

test("experimental or legacy PQ envelopes are rejected before decryption", () => {
  assert.match(source, /if \(envelope\.pqCt \|\| \(header && header\.pq\)\)\s*\{\s*throw new Error\("PQ-конверт этой экспериментальной версии отклонён/);
  assert.doesNotMatch(source, /var mixed = sharedPq \? concat\(sharedCl, sharedPq\) : sharedCl/);
});
