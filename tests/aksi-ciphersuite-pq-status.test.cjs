const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const { webcrypto } = require("node:crypto");
const { TextEncoder, TextDecoder } = require("node:util");

test("Cipher Suite never reports hybrid PQ when it only performs ECDH-P256", async () => {
  const window = {
    crypto: webcrypto, TextEncoder, TextDecoder,
    btoa: (s) => Buffer.from(s, "binary").toString("base64"),
    atob: (s) => Buffer.from(s, "base64").toString("binary")
  };
  vm.runInNewContext(fs.readFileSync("aksi-ciphersuite.js", "utf8"), {
    window, crypto: webcrypto, TextEncoder, TextDecoder,
    Uint8Array, ArrayBuffer, Promise, Date, JSON, Object, String, Error,
    btoa: window.btoa, atob: window.atob
  });
  const boot = await window.AKSI_CRYPTO.boot({ tryPq: true });
  assert.equal(boot.pq, false);
  assert.match(boot.pqNote, /not integrated/i);
  assert.deepEqual(Array.from(boot.identity.algorithms.kem), ["ECDH-P256"]);
  const envelope = await window.AKSI_CRYPTO.encryptToSelf("PQ status must not be a claim");
  assert.equal(envelope.hybrid, false);
  assert.equal(await window.AKSI_CRYPTO.decryptSelf(envelope), "PQ status must not be a claim");
});
