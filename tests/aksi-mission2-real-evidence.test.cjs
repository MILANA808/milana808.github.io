"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const real = require("../modules/real-source-evidence.js");
const passportApi = require("../modules/evidence-passport.js");
const signed = require("../modules/signed-evidence-passport.js");
const claimEvidence = require("../modules/claim-evidence.js");


async function makeReviewedPassport(reviewer = "reviewer") {
  const passage = "A reviewed source states the sample value is 42.";
  const assessment = claimEvidence.assess({ id: "signed-claim", text: "Sample value is 42" }, [{
    relation: "supports",
    passage,
    quote: "sample value is 42",
    url: "https://example.org/reviewed",
    title: "Reviewed source",
    reviewedBy: reviewer,
    reviewedAt: "2026-12-23T12:00:00.000Z"
  }]);
  return passportApi.create({
    request: assessment.claim.text,
    answer: "Reviewer assessment recorded.",
    sources: [{ title: "Reviewed source", url: "https://example.org/reviewed", text: passage }],
    evidenceAssessment: assessment
  });
}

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
  const { webcrypto: wc } = require("node:crypto");
  const pair = await wc.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const publicJwk = await wc.subtle.exportKey("jwk", pair.publicKey);
  const privateKey = await wc.subtle.importKey("jwk", await wc.subtle.exportKey("jwk", pair.privateKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const provider = {
    sign: async (keyId, data) => ({ keyId, publicJwk, signature: await wc.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, new TextEncoder().encode(data)) }),
    verify: async (data, signature, jwk) => wc.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, await wc.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, true, ["verify"]), signature, new TextEncoder().encode(data))
  };
  const signedPassport = await signed.signPassport(passport, "reviewer-label", { passportApi, cryptoProvider: provider });
  assert.equal((await signed.verifyPassport(signedPassport, { passportApi, cryptoProvider: provider })).valid, true);
  const changedUrl = structuredClone(signedPassport);
  changedUrl.sources[0].url = "https://attacker.example/forged";
  changedUrl.integrity.digest = await passportApi.sha256(Object.fromEntries(Object.entries(changedUrl).filter(([k]) => k !== "integrity")));
  const urlCheck = await signed.verifyPassport(changedUrl, { passportApi, cryptoProvider: provider });
  assert.equal(urlCheck.valid, false);
  assert.equal(urlCheck.reason, "signed_payload_digest_mismatch");
  const changedQuote = structuredClone(signedPassport);
  changedQuote.evidence_assessment.evidence[0].quote = "different quote";
  changedQuote.integrity.digest = await passportApi.sha256(Object.fromEntries(Object.entries(changedQuote).filter(([k]) => k !== "integrity")));
  assert.equal((await signed.verifyPassport(changedQuote, { passportApi, cryptoProvider: provider })).valid, false);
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
  const passport = await makeReviewedPassport("reviewer-01");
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
  const passport = await makeReviewedPassport("reviewer");
  const sealed = await signed.signPassport(passport, "reviewer", { passportApi, cryptoProvider: provider });
  const changed = structuredClone(sealed);
  changed.answer = "Changed answer";
  changed.integrity.digest = await passportApi.sha256(Object.fromEntries(Object.entries(changed).filter(([k]) => k !== "integrity")));
  const check = await signed.verifyPassport(changed, { passportApi, cryptoProvider: provider });
  assert.equal(check.valid, false);
  assert.equal(check.reason, "signed_payload_digest_mismatch");
});


test("invalid URL is rejected before network access", async () => {
  const result = await real.fetchPage({ url: "javascript:alert(1)", text: "not a source" }, {});
  assert.equal(result.retrieval_status, "invalid_url");
  assert.equal(result.source_available, false);
});

test("successful search result and page fetch remain separately represented", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => mockResponse({ text: "Fetched page body with a distinct statement." });
  try {
    const result = await real.gather("fixture query", {
      searchApi: { gather: async () => ({ ok: true, version: "fixture-search/1", evidence: [
        { title: "Fixture", url: "https://example.org/page", text: "Search snippet only", source: "fixture-search" }
      ] }) }
    });
    assert.equal(result.search_status, "results_returned");
    assert.equal(result.fetched_count, 1);
    assert.equal(result.evidence[0].source_status, "page_fetched");
    assert.match(result.evidence[0].page_excerpt, /Fetched page body/);
    assert.equal(result.evidence[0].search_result_excerpt, "Search snippet only");
  } finally { globalThis.fetch = originalFetch; }
});

test("empty successful HTTP response is not treated as a usable evidence passage", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => mockResponse({ text: "   " });
  try {
    const result = await real.fetchPage({ url: "https://example.org/empty" }, {});
    assert.equal(result.retrieval_status, "fetched_empty");
    assert.equal(result.source_available, true);
    assert.equal(result.page_excerpt, "");
    assert.equal(result.excerpt_sha256, null);
  } finally { globalThis.fetch = originalFetch; }
});

test("independent verifier detects modified source snapshot even when outer SHA is recomputed", async () => {
  const passage = "A stable fetched source passage with a verifiable excerpt digest.";
  const passport = await passportApi.create({
    request: "Source snapshot integrity",
    answer: "Stored source passage",
    sources: [{
      title: "Snapshot source",
      url: "https://example.org/snapshot",
      text: passage,
      excerpt_sha256: await real.digestText(passage),
      retrieval_status: "fetched",
      source_available: true,
      retrieved_at: "2026-12-23T12:00:00.000Z"
    }]
  });
  const tampered = structuredClone(passport);
  tampered.sources[0].excerpt = "A substituted source passage.";
  tampered.integrity.digest = await passportApi.sha256(Object.fromEntries(Object.entries(tampered).filter(([key]) => key !== "integrity")));
  const result = await signed.verifyPassport(tampered);
  assert.equal(result.valid, false);
  assert.equal(result.reason, "raw_source_excerpt_digest_mismatch");
});

test("conflicting source assessments are recomputed as mixed, not silently supported", async () => {
  const supportText = "Primary source states the sample value is 42.";
  const contradictText = "Another source states the sample value is 17.";
  const assessment = claimEvidence.assess({ id: "conflict", text: "The sample value is 42" }, [
    { relation: "supports", passage: supportText, quote: "sample value is 42", url: "https://example.org/a", title: "A", reviewedBy: "reviewer", reviewedAt: "2026-12-23T12:00:00.000Z" },
    { relation: "contradicts", passage: contradictText, quote: "sample value is 17", url: "https://example.org/b", title: "B", reviewedBy: "reviewer", reviewedAt: "2026-12-23T12:00:00.000Z" }
  ]);
  assert.equal(assessment.status, "mixed");
  const passport = await passportApi.create({
    request: assessment.claim.text, answer: "Conflicting evidence", sources: [
      { title: "A", url: "https://example.org/a", text: supportText },
      { title: "B", url: "https://example.org/b", text: contradictText }
    ], evidenceAssessment: assessment
  });
  assert.equal((await signed.verifyPassport(passport)).valid, true);
  const tampered = structuredClone(passport);
  tampered.evidence_assessment.status = "supported";
  tampered.integrity.digest = await passportApi.sha256(Object.fromEntries(Object.entries(tampered).filter(([key]) => key !== "integrity")));
  const result = await signed.verifyPassport(tampered);
  assert.equal(result.valid, false);
  assert.equal(result.reason, "assessment_status_mismatch");
});


test("signing without a recorded reviewer decision is refused", async () => {
  const passport = await passportApi.create({ request: "No review", answer: "Unreviewed" });
  await assert.rejects(signed.signPassport(passport, "reviewer", {
    passportApi,
    cryptoProvider: { sign: async () => { throw new Error("must not be called"); } }
  }), /without a recorded reviewer assessment/);
});

test("invalid ECDSA signature is rejected even when outer integrity digest is recomputed", async () => {
  const { webcrypto: wc } = require("node:crypto");
  const pair = await wc.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const publicJwk = await wc.subtle.exportKey("jwk", pair.publicKey);
  const privateKey = await wc.subtle.importKey("jwk", await wc.subtle.exportKey("jwk", pair.privateKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const provider = {
    sign: async (keyId, data) => ({ keyId, publicJwk, signature: await wc.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, new TextEncoder().encode(data)) }),
    verify: async (data, signature, jwk) => wc.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, await wc.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, true, ["verify"]), signature, new TextEncoder().encode(data))
  };
  const passport = await makeReviewedPassport("reviewer");
  const sealed = await signed.signPassport(passport, "reviewer", { passportApi, cryptoProvider: provider });
  const tampered = structuredClone(sealed);
  const bytes = tampered.reviewer_signature.signature_base64;
  tampered.reviewer_signature.signature_base64 = (bytes[0] === "A" ? "B" : "A") + bytes.slice(1);
  tampered.integrity.digest = await passportApi.sha256(Object.fromEntries(Object.entries(tampered).filter(([key]) => key !== "integrity")));
  const result = await signed.verifyPassport(tampered, { passportApi, cryptoProvider: provider });
  assert.equal(result.valid, false);
  assert.equal(result.reason, "signature_invalid");
});

test("browser route and homepage wire real retrieval, claim candidates, manual review and signature", () => {
  const fs = require("node:fs");
  const router = fs.readFileSync("aksi-answer-router.js", "utf8");
  const html = fs.readFileSync("index.html", "utf8");
  assert.match(router, /AKSIRealSourceEvidence/);
  assert.match(router, /extractClaimCandidates/);
  assert.match(html, /modules\/real-source-evidence\.js/);
  assert.match(html, /modules\/signed-evidence-passport\.js/);
  assert.match(html, /aksiReviewClaimText/);
  assert.match(html, /aksiRecordReview/);
  assert.match(html, /aksiSignPassport/);
  assert.match(html, /verifyPassport\(lastEvidencePassport\)/);
});

test("passport retains retrieval metadata and both raw and canonical excerpt digests", async () => {
  const passage = "A live-fetch adapter retained this exact source passage.";
  const passport = await passportApi.create({
    request: "Source metadata",
    answer: "A source record",
    sources: [{
      title: "Snapshot",
      url: "https://example.org/snapshot",
      requested_url: "https://example.org/start",
      final_url: "https://example.org/snapshot",
      provider: "AKSI_INTERNET/fixture",
      retrieved_at: "2026-12-23T12:00:00.000Z",
      retrieval_status: "fetched",
      source_available: true,
      http_status: 200,
      retrieval_method: "direct-browser-fetch-cors",
      text: passage,
      excerpt_sha256: await real.digestText(passage)
    }]
  });
  const source = passport.sources[0];
  assert.equal(source.requested_url, "https://example.org/start");
  assert.equal(source.final_url, "https://example.org/snapshot");
  assert.equal(source.retrieval_status, "fetched");
  assert.equal(source.source_available, true);
  assert.match(source.canonical_excerpt_sha256, /^[a-f0-9]{64}$/);
  assert.match(source.source_excerpt_sha256, /^[a-f0-9]{64}$/);
  assert.equal((await signed.verifyPassport(passport)).valid, true);
});

test("reviewed claim identity and exact text are retained and cross-checked", async () => {
  const passport = await makeReviewedPassport("reviewer");
  assert.equal(passport.evidence_assessment.claim.id, "signed-claim");
  assert.equal(passport.evidence_assessment.claim.text, "Sample value is 42");
  assert.equal((await signed.verifyPassport(passport)).valid, true);
  const tampered = structuredClone(passport);
  tampered.evidence_assessment.evidence[0].claim_id = "another-claim";
  tampered.integrity.digest = await passportApi.sha256(Object.fromEntries(Object.entries(tampered).filter(([key]) => key !== "integrity")));
  const result = await signed.verifyPassport(tampered);
  assert.equal(result.valid, false);
  assert.equal(result.reason, "evidence_claim_id_mismatch");
});

test("real-source fetch rejects localhost and private IPv4 targets before fetch", async () => {
  for (const url of ["http://localhost/admin", "http://127.0.0.1/", "http://192.168.1.1/"]) {
    const result = await real.fetchPage({ url }, {});
    assert.equal(result.retrieval_status, "invalid_url", url);
  }
});

test("oversized source responses fail closed", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => mockResponse({ text: "x".repeat(300) });
  try {
    const result = await real.fetchPage({ url: "https://example.org/large" }, { maxResponseBytes: 128 });
    assert.equal(result.retrieval_status, "body_too_large");
    assert.equal(result.source_available, false);
    assert.equal(result.page_excerpt, "");
  } finally { globalThis.fetch = originalFetch; }
});
