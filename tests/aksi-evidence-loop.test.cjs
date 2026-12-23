const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");

const claimSource = fs.readFileSync("modules/claim-evidence.js", "utf8");
const passportSource = fs.readFileSync("modules/evidence-passport.js", "utf8");
const loopSource = fs.readFileSync("modules/aksi-evidence-loop.js", "utf8");
const routerSource = fs.readFileSync("aksi-answer-router.js", "utf8");

function runtime() {
  const sandbox = {
    URL, Date, Math, Object, Array, String, Number, Set, Error, TypeError,
    Promise, TextEncoder, Uint8Array, JSON, crypto: webcrypto,
    AKSI_INTERNET: {
      async gather(query) {
        return {
          ok: true,
          query,
          errors: [],
          evidence: [{
            title: "Synthetic fixture — retrieval contract only",
            text: "Synthetic fixture passage for testing candidate preparation; it is not a real-world source or factual confirmation.",
            url: "https://fixture.invalid/retrieval-contract",
            source: "test-fixture"
          }]
        };
      }
    }
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(claimSource, sandbox, { filename: "claim-evidence.js" });
  vm.runInNewContext(passportSource, sandbox, { filename: "evidence-passport.js" });
  vm.runInNewContext(loopSource, sandbox, { filename: "aksi-evidence-loop.js" });
  vm.runInNewContext(routerSource, sandbox, { filename: "aksi-answer-router.js" });
  return sandbox;
}

test("full evidence loop retrieves candidates, abstains from automatic truth claims, and seals sources in passport", async () => {
  const env = runtime();
  const query = "Find evidence for a test assertion";
  const routed = await env.AKSIAnswerRouter.answer(query, { useWeb: true });
  assert.equal(routed.handled, true);
  assert.equal(routed.route, "web-evidence");
  assert.equal(routed.evidence.length, 1);
  assert.equal(routed.evidenceReview.status, "insufficient");
  assert.equal(routed.evidenceReview.candidates[0].review_status, "not_reviewed");
  assert.equal(routed.evidenceReview.candidates[0].lexical_screen.is_entailment_check, false);

  const passport = await env.AKSIEvidenceLoop.createPassport({
    request: query,
    answer: routed.text,
    provider: "aksi-answer-router",
    sources: routed.evidence,
    evidenceReview: routed.evidenceReview
  });
  assert.equal(passport.sources.length, 1);
  assert.match(passport.sources[0].excerpt, /Synthetic fixture passage/);
  assert.match(passport.sources[0].canonical_excerpt_sha256, /^[0-9a-f]{64}$/);
  assert.equal(passport.evidence_review.status, "insufficient");
  assert.equal(passport.evidence_assessment.status, "insufficient");
  assert.equal(passport.evidence_assessment.assessment_basis, "manual_review_required");
  assert.equal((await env.AKSIEvidenceLoop.verifyPassport(passport)).valid, true);

  const tampered = { ...passport, answer: "tampered" };
  assert.equal((await env.AKSIEvidenceLoop.verifyPassport(tampered)).valid, false);
});

test("manual reviewer assessment requires exact quote, URL, reviewer, and timestamp", () => {
  const env = runtime();
  const claim = { id: "manual-1", text: "A sample statement" };
  const reviewedAt = "2026-12-23T09:00:00.000Z";
  const assessment = env.AKSIEvidenceLoop.assessManually(claim, [{
    relation: "supports",
    passage: "The exact quoted passage is preserved here.",
    quote: "exact quoted passage",
    url: "https://example.org/primary-source",
    title: "Reviewer-supplied source",
    reviewedBy: "test-reviewer",
    reviewedAt
  }]);
  assert.equal(assessment.status, "supported");
  assert.equal(assessment.assessment_basis, "human-reviewed exact quotations; retrieval rank is not treated as truth");
});


test("homepage captures routed evidence and review before creating the final passport", () => {
  const html = fs.readFileSync("index.html", "utf8");
  const passportScript = html.indexOf('/modules/evidence-passport.js');
  const loopScript = html.indexOf('/modules/aksi-evidence-loop.js');
  assert.ok(passportScript >= 0 && loopScript > passportScript, "evidence loop must load after passport");
  assert.match(html, /lastEvidenceSources=Array\.isArray\(routed\.evidence\)\?routed\.evidence:\[\]/);
  assert.match(html, /lastEvidenceReview=routed\.evidenceReview\|\|null/);
  assert.match(html, /sources:lastEvidenceSources\.map\(x=>\(\{title:x\.title,url:x\.url,text:/);
  assert.match(html, /evidenceReview:lastEvidenceReview/);
});

test("manual assessment rejects fabricated quotation not present in the retained passage", () => {
  const env = runtime();
  assert.throws(() => env.AKSIEvidenceLoop.assessManually(
    { id: "manual-2", text: "A sample statement" },
    [{
      relation: "supports",
      passage: "The retained passage contains other words.",
      quote: "a quotation not present",
      url: "https://example.org/source",
      title: "Reviewer-supplied source",
      reviewedBy: "test-reviewer",
      reviewedAt: "2026-12-23T09:00:00.000Z"
    }]
  ), /Цитата должна дословно присутствовать/);
});
