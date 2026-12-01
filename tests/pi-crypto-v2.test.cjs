const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const { webcrypto } = require("node:crypto");
const { TextEncoder, TextDecoder } = require("node:util");

function loadCrypto() {
  const window = {
    crypto: webcrypto,
    TextEncoder,
    TextDecoder,
    btoa: (s) => Buffer.from(s, "binary").toString("base64"),
    atob: (s) => Buffer.from(s, "base64").toString("binary")
  };
  vm.runInNewContext(fs.readFileSync("pi-crypto.js", "utf8"), {
    window, crypto: webcrypto, TextEncoder, TextDecoder,
    Uint8Array, ArrayBuffer, DataView, Promise, Math, JSON, String, Error,
    btoa: window.btoa, atob: window.atob
  });
  return window.PiFractalCrypto;
}

async function legacySalt(password) {
  const digest = new Uint8Array(await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode(password)));
  let acc = 0;
  for (let i = 0; i < 8; i++) acc = acc * 256 + digest[i];
  const unit = acc / Math.pow(2, 64);
  const angle = unit * 2 * Math.PI;
  const salt = new Uint8Array(16);
  const view = new DataView(salt.buffer);
  view.setFloat32(0, Math.sin(angle), true);
  view.setFloat32(4, Math.cos(angle), true);
  view.setFloat32(8, Math.sin(angle * Math.PI), true);
  view.setFloat32(12, Math.cos(angle * Math.PI), true);
  for (let k = 0; k < 16; k++) salt[k] ^= digest[(k + 8) % 32];
  return salt;
}

async function makeLegacyCipher(password, plaintext) {
  const salt = await legacySalt(password);
  const base = await webcrypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  const key = await webcrypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]
  );
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await webcrypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(plaintext)));
  return Buffer.concat([Buffer.from([1]), Buffer.from(iv), Buffer.from(ct)]).toString("base64");
}

test("PiFractalCrypto v2 uses fresh random salts and round-trips", async () => {
  const PiFractalCrypto = loadCrypto();
  const crypto = new PiFractalCrypto();
  const a = Buffer.from(await crypto.encrypt("same plaintext", "same password"), "base64");
  const b = Buffer.from(await crypto.encrypt("same plaintext", "same password"), "base64");
  assert.equal(a[0], 2);
  assert.equal(b[0], 2);
  const saltA = a.subarray(1, 17);
  const saltB = b.subarray(1, 17);
  assert.notDeepEqual(saltA, saltB, "salt must be freshly generated for each encryption");
  assert.equal(await crypto.decrypt(a.toString("base64"), "same password"), "same plaintext");
});

test("PiFractalCrypto v2 rejects modified ciphertext", async () => {
  const PiFractalCrypto = loadCrypto();
  const crypto = new PiFractalCrypto();
  const packed = Buffer.from(await crypto.encrypt("authenticated", "password"), "base64");
  packed[packed.length - 1] ^= 1;
  await assert.rejects(() => crypto.decrypt(packed.toString("base64"), "password"));
});

test("PiFractalCrypto keeps v1 deterministic-pi-salt decrypt compatibility", async () => {
  const PiFractalCrypto = loadCrypto();
  const crypto = new PiFractalCrypto();
  const legacy = await makeLegacyCipher("legacy password", "legacy payload");
  assert.equal(await crypto.decrypt(legacy, "legacy password"), "legacy payload");
});
