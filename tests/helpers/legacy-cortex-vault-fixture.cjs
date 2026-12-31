"use strict";
const { webcrypto } = require("node:crypto");

async function makeLegacyVaultEntry(text, password, id = "legacy-fixture-01") {
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const base = await webcrypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]
  );
  const key = await webcrypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]
  );
  const ciphertext = await webcrypto.subtle.encrypt(
    { name: "AES-GCM", iv }, key, new TextEncoder().encode(text)
  );
  const stateFlat = new Array(128).fill(0);
  stateFlat[0] = 1;
  return {
    id,
    ts: 1767139200000,
    saltB64: Buffer.from(salt).toString("base64"),
    ivB64: Buffer.from(iv).toString("base64"),
    ctB64: Buffer.from(ciphertext).toString("base64"),
    stateFlat,
    previewHash: "0123456789abcdef",
    chars: text.length
  };
}

module.exports = { makeLegacyVaultEntry };
