/* AKSI Evidence Loop v1 — retrieval candidates, human review, and integrity passport. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.AKSIEvidenceLoop = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function dependencies() {
    const claimEvidence = globalThis.AKSIClaimEvidence;
    const passport = globalThis.AKSIEvidencePassport;
    if (!claimEvidence || typeof claimEvidence.prepareCandidates !== "function" ||
        typeof claimEvidence.assess !== "function") {
      throw new Error("AKSI Claim Evidence is unavailable.");
    }
    if (!passport || typeof passport.create !== "function" ||
        typeof passport.verify !== "function") {
      throw new Error("AKSI Evidence Passport is unavailable.");
    }
    return { claimEvidence, passport };
  }

  function prepareCandidates(query, evidence, id) {
    const { claimEvidence } = dependencies();
    return claimEvidence.prepareCandidates({
      id: String(id || "query-" + Date.now().toString(36)),
      text: String(query || "").slice(0, 4000)
    }, Array.isArray(evidence) ? evidence : []);
  }

  function assessManually(claim, assessments) {
    const { claimEvidence } = dependencies();
    return claimEvidence.assess(claim, assessments);
  }

  function summarizeReview(review) {
    if (!review || typeof review !== "object") {
      return {
        schema: "aksi-evidence-review-summary/1.0",
        status: "not_available",
        reason: "No retrieval review object was supplied.",
        candidate_count: 0,
        candidates: []
      };
    }
    return {
      schema: "aksi-evidence-review-summary/1.0",
      status: String(review.status || "insufficient"),
      reason: String(review.reason || "Manual review has not been completed."),
      candidate_count: Array.isArray(review.candidates) ? review.candidates.length : 0,
      candidates: (Array.isArray(review.candidates) ? review.candidates : []).slice(0, 8).map(item => ({
        candidate_id: String(item.candidate_id || ""),
        title: String(item.source && item.source.title || "").slice(0, 300),
        url: String(item.source && item.source.url || "").slice(0, 2000),
        requested_url: String(item.source && item.source.requested_url || item.source && item.source.url || "").slice(0, 2000),
        final_url: item.source && item.source.final_url ? String(item.source.final_url).slice(0, 2000) : null,
        retrieved_at: item.source && item.source.retrieved_at ? String(item.source.retrieved_at).slice(0, 80) : null,
        retrieval_status: String(item.source && item.source.retrieval_status || item.retrieval || "search_result_only"),
        source_available: Boolean(item.source && item.source.source_available),
        http_status: item.source && Number.isFinite(Number(item.source.http_status)) ? Number(item.source.http_status) : null,
        retrieval_method: String(item.source && item.source.retrieval_method || "search-provider-snippet"),
        excerpt_sha256: item.source && item.source.excerpt_sha256 ? String(item.source.excerpt_sha256).slice(0, 64) : null,
        retrieval: String(item.retrieval || "unverified"),
        review_status: String(item.review_status || "not_reviewed"),
        lexical_screen: item.lexical_screen ? {
          method: String(item.lexical_screen.method || ""),
          coverage: Number(item.lexical_screen.coverage || 0),
          is_probability: false,
          is_entailment_check: false
        } : null
      })),
      interpretation: "Retrieval and lexical overlap are candidate discovery only; neither establishes truth or entailment."
    };
  }

  function summarizeAssessment(assessment) {
    if (!assessment || typeof assessment !== "object") {
      return {
        schema: "aksi-manual-evidence-assessment/1.0",
        status: "insufficient",
        claim: null,
        assessment_basis: "manual_review_required",
        evidence_count: 0,
        evidence: [],
        note: "No human-reviewed exact quotations were supplied."
      };
    }
    return {
      schema: "aksi-manual-evidence-assessment/1.0",
      status: String(assessment.status || "insufficient"),
      claim: assessment.claim ? { id: String(assessment.claim.id || "").slice(0, 120), text: String(assessment.claim.text || "").slice(0, 4000) } : null,
      assessment_basis: String(assessment.assessment_basis || "human-reviewed exact quotations"),
      evidence_count: Array.isArray(assessment.evidence) ? assessment.evidence.length : 0,
      evidence: Array.isArray(assessment.evidence) ? assessment.evidence.slice(0, 30) : [],
      note: "This status summarizes reviewer-entered relations; it is not objective proof of truth."
    };
  }

  async function createPassport(input) {
    input = input || {};
    const { passport } = dependencies();
    const assessment = input.assessments && input.assessments.length
      ? assessManually(input.claim || { id: "request", text: input.request || "" }, input.assessments)
      : null;
    return passport.create({
      request: input.request,
      answer: input.answer,
      provider: input.provider,
      model: input.model,
      providerVersion: input.providerVersion,
      sources: input.sources,
      atomicClaims: input.atomicClaims,
      trace: input.trace,
      evidenceReview: summarizeReview(input.evidenceReview),
      evidenceAssessment: summarizeAssessment(assessment)
    });
  }

  async function verifyPassport(value) {
    return dependencies().passport.verify(value);
  }

  return {
    version: "1.0.0",
    prepareCandidates,
    assessManually,
    summarizeReview,
    summarizeAssessment,
    createPassport,
    verifyPassport
  };
});
