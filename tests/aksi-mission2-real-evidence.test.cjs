"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
globalThis.crypto = globalThis.crypto || webcrypto;

const real = require("../modules/real-source-evidence.js");
const passportApi = require("../modules/evidence-passport.js");
const signed = require("../modules/signed-evidence-passport.js");
const claimEvidence = require("../modules/claim-evidence.js");

function mockResponse({ status = 200, url = "https://example.org/final", text = "<html><body>Primary source states the sample value is 42.</body></html>", contentType = "text/html" } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    url,
    headers: { get: key => key.toLowerCase() === "content-type" ? contentType : null },
    text: async () => text
  };
}

test("real retrieval captures final URL, HTTP status, timestamp, excerpt and SHA-256", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => mockResponse();
  try {
    const result = await real.fetchPage({ url: "https://example.org/start", title: "Fixture source", source: "fixture-search", text: "search snippet" }, {});
    assert.equal(result.retrieval_status, "fetched");
    assert.equal(result.source_available, true);
    assert.equal(result.requested_url, "https://example.org/start");
    assert.equal(result.final_url, "https://example.org/final");
    assert.equal(result.http_status, 200);
    assert.ok(Date.parse(result.retrieved_at));
    assert.match(result.excerpt_sha256, /^[a-f0-9]{64}$/);
    assert.match(result.page_excerpt, /sample value is 42/);
  } finally { globalThis.fetch = originalFetch; }
});

test("HTTP failure is not represented as a successful source fetch", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => mockResponse({ status: 503, text: "unavailable" });
  try {
    const result = await real.fetchPage({ url: "https://example.org/down", text: "search-only snippet" }, {});
    assert.equal(result.retrieval_status, "http_error");
    assert.equal(result.source_available, false);
    assert.equal(result.page_excerpt, "");
    assert.equal(result.search_result_excerpt, "search-only snippet");
    assert.equal(result.excerpt_sha256, null);
  } finally { globalThis.fetch = originalFetch; }
});

test("CORS/network failure retains only explicitly labelled search snippet", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new TypeError("Failed to fetch"); };
  try {
    const result = await real.fetchPage({ url: "https://example.org/cors", text: "provider snippet" }, {});
    assert.equal(result.retrieval_status, "unavailable");
    assert.equal(result.source_available, false);
    assert.equal(result.page_excerpt, "");
    assert.equal(result.search_result_excerpt, "provider snippet");
  } finally { globalThis.fetch = originalFetch; }
});

test("retrieval wrapper reports provider failures without fabricating source records", async () => {
  const result = await real.gather("test query", { searchApi: { gather: async () => ({ ok: false, evidence: [], errors: ["offline"] }) } });
  assert.equal(result.search_status, "failed");
  assert.equal(result.evidence.length, 0);
});

test("sentence extraction emits unreviewed candidates and disclaims semantic atomicity", () => {
  const claims = real.extractClaimCandidates("First factual sentence. Second possible claim! Third.");
  assert.equal(claims.length, 2);
  assert.equal(claims[0].verification_status, "unreviewed");
  assert.equal(claims[0].extraction_status, "candidate_not_verified");
  assert.match(claims[0].note, /not semantic atomicity/i);
});

test("independent verifier detects source URL substitution and quote substitution", async () => {
  const passage = "The source explicitly states the sample value is 42.";
  const assessment = claimEvidence.assess({ id: "c1", text: "Sample value is 42" }, [{
    relation: "supports", passage, quote: "sample value is 42", url: "https://example.org/source",
    title: "Source", reviewedBy: "reviewer-label", reviewedAt: "2026-12-23T12:00:00.000Z"
  }]);
  const passport = await passportApi.create({
    request: assessment.claim.text, answer: "Claim recorded.", provider: "test",
    sources: [{ title: "Source", url: "https://example.org/source", text: passage, retrieved_at: "2026-12-23T12:00:00.000Z" }],
    evidenceAssessment: assessment
  });
  assert.equal((await signed.verifyPassport(passport)).valid, true);
  const changedUrl = structuredClone(passport);
  changedUrl.sources[0].url = "https://attacker.example/forged";
  changedUrl.integrity.digest = await passportApi.sha256(Object.fromEntries(Object.entries(changedUrl).filter(([k]) => k !== "integrity")));
  assert.equal((await signed.verifyPassport(changedUrl)).valid, false);
  assert.equal((await signed.verifyPassport(passport)).valid, true);
  const changedQuote = structuredClone(passport);
  changedQuote.evidence_assessment.evidence[0].quote = "different quote";
  changedQuote.integrity.digest = await passportApi.sha256(Object.fromEntries(Object.entries(changedQuote).filter(([k]) => k !== "integrity")));
  assert.equal((await signed.verifyPassport(changedQuote)).valid, false);
});

test("reviewer signature verifies key possession and does not claim identity authentication", async () => {
  const { webcrypto: wc } = require("node:crypto");
  const pair = await wc.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const publicJwk = await wc.subtle.exportKey("jwk", pair.publicKey);
  const privateKey = await wc.subtle.importKey("jwk", await wc.subtle.exportKey("jwk", pair.privateKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const provider = {
    sign: async (keyId, data) => ({
      keyId, publicJwk,
      signature: await wc.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, new TextEncoder().encode(data))
    }),
    verify: async (data, signature, jwk) => {
      const key = await wc.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, true, ["verify"]);
      return wc.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, signature, new TextEncoder().encode(data));
    }
  };
  const passport = await passportApi.create({ request: "No evidence", answer: "Insufficient", sources: [] });
  const sealed = await signed.signPassport(passport, "reviewer-01", { passportApi, cryptoProvider: provider });
  const verified = await signed.verifyPassport(sealed, { passportApi, cryptoProvider: provider });
  assert.equal(verified.valid, true);
  assert.equal(verified.signature_valid, true);
  assert.equal(verified.signer_trusted, false);
  const pinned = await signed.verifyPassport(sealed, { passportApi, cryptoProvider: provider, expectedPublicKeyFingerprint: verified.signer_fingerprint });
  assert.equal(pinned.signer_trusted, true);
  const tampered = structuredClone(sealed);
  tampered.reviewer_signature.reviewer_label = "different reviewer";
  tampered.integrity.digest = await passportApi.sha256(Object.fromEntries(Object.entries(tampered).filter(([k]) => k !== "integrity")));
  assert.equal((await signed.verifyPassport(tampered, { passportApi, cryptoProvider: provider })).valid, false);
});

test("signature is rejected when the signed payload changes even if the outer digest is recomputed", async () => {
  const { webcrypto: wc } = require("node:crypto");
  const pair = await wc.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const publicJwk = await wc.subtle.exportKey("jwk", pair.publicKey);
  const privateKey = await wc.subtle.importKey("jwk", await wc.subtle.exportKey("jwk", pair.privateKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const provider = {
    sign: async (keyId, data) => ({ keyId, publicJwk, signature: await wc.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, new TextEncoder().encode(data)) }),
    verify: async (data, signature, jwk) => wc.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, await wc.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, true, ["verify"]), signature, new TextEncoder().encode(data))
  };
  const passport = await passportApi.create({ request: "Original", answer: "Original answer" });
  const sealed = await signed.signPassport(passport, "reviewer", { passportApi, cryptoProvider: provider });
  const changed = structuredClone(sealed);
  changed.answer = "Changed answer";
  changed.integrity.digest = await passportApi.sha256(Object.fromEntries(Object.entries(changed).filter(([k]) => k !== "integrity")));
  const check = await signed.verifyPassport(changed, { passportApi, cryptoProvider: provider });
  assert.equal(check.valid, false);
  assert.equal(check.reason, "signed_payload_digest_mismatch");
});
