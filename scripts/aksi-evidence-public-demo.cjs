#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
globalThis.crypto = globalThis.crypto || webcrypto;

const claimEvidence = require("../modules/claim-evidence.js");
const passportApi = require("../modules/evidence-passport.js");
require("../modules/aksi-evidence-loop.js");

const REVIEWED_AT = "2026-12-23T12:00:00.000Z";
const FIXTURE_URL = "https://aksi-fixture.invalid/evidence";

function review(claim, relation, passage, quote) {
  return claimEvidence.assess(claim, [{
    relation,
    passage,
    quote,
    url: FIXTURE_URL,
    title: "SYNTHETIC FIXTURE — not a real source",
    retrievedAt: REVIEWED_AT,
    reviewedBy: "demo-reviewer (fixture identity; not authenticated)",
    reviewedAt: REVIEWED_AT
  }]);
}

async function runDemo() {
  const supportingClaim = { id: "fixture-support", text: "Synthetic fixture states the sample value is 42." };
  const supportingPassage = "SYNTHETIC FIXTURE: the sample value is 42.";
  const supported = review(supportingClaim, "supports", supportingPassage, "the sample value is 42");

  const contradictingClaim = { id: "fixture-conflict", text: "Synthetic fixture states the sample value is 42." };
  const contradictingPassage = "SYNTHETIC FIXTURE: the sample value is 17.";
  const contradicted = review(contradictingClaim, "contradicts", contradictingPassage, "the sample value is 17");

  const insufficient = claimEvidence.assess(
    { id: "fixture-missing", text: "A claim with no reviewed evidence." },
    []
  );

  const causalClaim = { id: "fixture-causality", text: "Synthetic observation proves that X causes Y." };
  const causalPassage = "SYNTHETIC FIXTURE: X and Y were observed together; this observation does not establish that X causes Y.";
  const causal = review(causalClaim, "unclear", causalPassage, "does not establish that X causes Y");

  const passport = await globalThis.AKSIEvidenceLoop.createPassport({
    request: supportingClaim.text,
    answer: "Manual review status: supported (synthetic fixture only).",
    provider: "AKSI public demonstrator",
    claim: supportingClaim,
    assessments: [{
      relation: "supports",
      passage: supportingPassage,
      quote: "the sample value is 42",
      url: FIXTURE_URL,
      title: "SYNTHETIC FIXTURE — not a real source",
      retrievedAt: REVIEWED_AT,
      reviewedBy: "demo-reviewer (fixture identity; not authenticated)",
      reviewedAt: REVIEWED_AT
    }],
    sources: [{
      title: "SYNTHETIC FIXTURE — not a real source",
      url: FIXTURE_URL,
      provider: "fixture",
      text: supportingPassage,
      retrieved_at: REVIEWED_AT
    }]
  });
  const intact = await passportApi.verify(passport);
  const tampered = structuredClone(passport);
  tampered.sources[0].excerpt += " [tampered]";
  const tamperCheck = await passportApi.verify(tampered);

  const result = {
    fixture_notice: "All passages and URLs in this demonstration are synthetic. No external factual proposition is asserted.",
    cases: {
      supporting: { expected: "supported", actual: supported.status },
      contradicting: { expected: "contradicted", actual: contradicted.status },
      no_reviewed_evidence: { expected: "insufficient", actual: insufficient.status },
      causal_inference: { expected: "insufficient", actual: causal.status },
      passport_tampering: { expected: "invalid", actual: tamperCheck.valid ? "valid" : "invalid" }
    },
    passport: {
      intact_verification: intact.valid,
      digest_algorithm: passport.integrity.algorithm,
      reviewer_quote_persisted: passport.evidence_assessment.evidence[0]?.quote === "the sample value is 42",
      reviewer_identity_persisted: Boolean(passport.evidence_assessment.evidence[0]?.review?.reviewer),
      scope: passport.verification_scope
    }
  };

  assert.equal(supported.status, "supported");
  assert.equal(contradicted.status, "contradicted");
  assert.equal(insufficient.status, "insufficient");
  assert.equal(causal.status, "insufficient");
  assert.equal(intact.valid, true);
  assert.equal(tamperCheck.valid, false);
  assert.equal(result.passport.reviewer_quote_persisted, true);
  assert.equal(result.passport.reviewer_identity_persisted, true);
  return result;
}

if (require.main === module) {
  runDemo().then((result) => {
    console.log(JSON.stringify(result, null, 2));
    console.log("\nAKSI Evidence Demonstrator: PASS");
  }).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { runDemo };
