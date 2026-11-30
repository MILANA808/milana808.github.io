const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");

function loadReceipt() {
  const sandbox = { crypto: webcrypto, TextEncoder, Uint8Array, Array, Object, String, Number, Math, Date, JSON, Promise, Error };
  sandbox.self = sandbox;
  vm.runInNewContext(fs.readFileSync("aksi-receipt.js", "utf8"), sandbox);
  return sandbox.AKSI_RECEIPT;
}

test("receipt signing key is non-extractable and not returned as PKCS8", async () => {
  const receipt = loadReceipt();
  const pair = await receipt.generateKeyPair();
  assert.equal(pair.privateKey.extractable, false);
  assert.equal(Object.hasOwn(pair, "privHex"), false);
  const sealed = await receipt.seal({ query: "test", final_answer: "integrity" }, pair.privateKey, pair.pubHex);
  assert.equal((await receipt.verify(sealed)).ok, true);
});

test("imported receipt signing keys are non-extractable", async () => {
  const receipt = loadReceipt();
  const generated = await webcrypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const pub = Buffer.from(await webcrypto.subtle.exportKey("raw", generated.publicKey)).toString("hex");
  const priv = Buffer.from(await webcrypto.subtle.exportKey("pkcs8", generated.privateKey)).toString("hex");
  const pair = await receipt.importKeys(pub, priv);
  assert.equal(pair.privateKey.extractable, false);
});
