"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { runDemo } = require("../scripts/aksi-evidence-public-demo.cjs");

test("public demonstrator executes all five evidence and integrity cases", async () => {
  const result = await runDemo();
  assert.equal(result.cases.supporting.actual, "supported");
  assert.equal(result.cases.contradicting.actual, "contradicted");
  assert.equal(result.cases.no_reviewed_evidence.actual, "insufficient");
  assert.equal(result.cases.causal_inference.actual, "insufficient");
  assert.equal(result.cases.passport_tampering.actual, "invalid");
  assert.equal(result.passport.intact_verification, true);
  assert.equal(result.passport.reviewer_quote_persisted, true);
  assert.equal(result.passport.reviewer_identity_persisted, true);
  assert.match(result.fixture_notice, /synthetic/i);
});

test("demonstrator explicitly limits SHA-256 claims to record integrity", async () => {
  const result = await runDemo();
  assert.match(result.passport.scope.proves, /integrity/i);
  assert.ok(result.passport.scope.does_not_prove.includes("truth of the answer"));
  assert.ok(result.passport.scope.does_not_prove.includes("identity of the model operator"));
});
