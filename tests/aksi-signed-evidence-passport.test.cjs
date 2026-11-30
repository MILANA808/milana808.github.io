const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");

globalThis.crypto = webcrypto;
globalThis.AKSIEvidencePassport = require("../modules/evidence-passport.js");

let keyPair;
const provider = {
  async sign(keyId, data) {
    const signature = await webcrypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" }, keyPair.privateKey,
      new TextEncoder().encode(data)
    );
    return { signature, publicJwk: await webcrypto.subtle.exportKey("jwk", keyPair.publicKey), keyId };
  },
  async verify(data, signature, publicJwk) {
    const publicKey = await webcrypto.subtle.importKey(
      "jwk", publicJwk, { name: "ECDSA", namedCurve: "P-256" }, true, ["verify"]
    );
    return webcrypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" }, publicKey, signature,
      new TextEncoder().encode(data)
    );
  }
};
globalThis.AKSICryptoProvider = provider;
const signedApi = require("../modules/aksi-signed-evidence-passport.js");

(async () => {
  keyPair = await webcrypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]
  );
  const passport = await globalThis.AKSIEvidencePassport.create({
    request: "What is 2+2?",
    answer: "2+2 = 4",
    provider: "AKSI deterministic calculator"
  });

  const signed = await signedApi.sign(passport, { keyId: "test-key-1" });
  const verified = await signedApi.verify(signed);
  assert.equal(verified.valid, true);
  assert.equal(verified.integrity_valid, true);
  assert.equal(verified.signature_valid, true);
  assert.equal(verified.status, "verified");
  assert.equal(verified.key_id, "test-key-1");

  const changedAnswer = { ...signed, answer: "2+2 = 5" };
  const changedAnswerResult = await signedApi.verify(changedAnswer);
  assert.equal(changedAnswerResult.valid, false);
  assert.equal(changedAnswerResult.integrity_valid, false);

  const changedSignature = {
    ...signed,
    signature: { ...signed.signature, signature_base64: Buffer.from("tampered").toString("base64") }
  };
  const changedSignatureResult = await signedApi.verify(changedSignature);
  assert.equal(changedSignatureResult.valid, false);
  assert.equal(changedSignatureResult.integrity_valid, true);
  assert.equal(changedSignatureResult.signature_valid, false);

  const unsignedResult = await signedApi.verify(passport);
  assert.equal(unsignedResult.valid, false);
  assert.equal(unsignedResult.integrity_valid, true);
  assert.equal(unsignedResult.status, "unsigned");

  const alteredDigest = { ...signed, integrity: { ...signed.integrity, digest: "0".repeat(64) } };
  const alteredDigestResult = await signedApi.verify(alteredDigest);
  assert.equal(alteredDigestResult.valid, false);
  assert.equal(alteredDigestResult.integrity_valid, false);

  const malformed = { ...signed, signature: { ...signed.signature, algorithm: "RSA-SHA256" } };
  const malformedResult = await signedApi.verify(malformed);
  assert.equal(malformedResult.valid, false);
  assert.equal(malformedResult.status, "malformed_signature");

  console.log("AKSI signed evidence passport tests: OK");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
