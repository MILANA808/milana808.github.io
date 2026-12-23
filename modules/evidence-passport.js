(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.AKSIEvidencePassport = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function canonical(value) {
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
    return "{" + Object.keys(value).sort().map((key) =>
      JSON.stringify(key) + ":" + canonical(value[key])
    ).join(",") + "}";
  }

  function hex(buffer) {
    return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  async function sha256(value) {
    if (!globalThis.crypto?.subtle) throw new Error("WebCrypto SHA-256 недоступен в этом контексте.");
    return hex(await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical(value))));
  }

  function snapshotAssessmentEvidence(items) {
    return (Array.isArray(items) ? items : []).slice(0, 30).map((item) => ({
      claim_id: String(item.claim_id || "").slice(0, 120),
      relation: String(item.relation || "unclear").slice(0, 20),
      source: {
        title: String(item.source && item.source.title || "").slice(0, 300),
        url: String(item.source && item.source.url || "").slice(0, 2000),
        retrieved_at: item.source && item.source.retrieved_at ? String(item.source.retrieved_at).slice(0, 80) : null,
      },
      passage: String(item.passage || "").slice(0, 12000),
      quote: String(item.quote || "").slice(0, 2000),
      review: {
        reviewer: String(item.review && item.review.reviewer || "").slice(0, 200),
        reviewed_at: item.review && item.review.reviewed_at ? String(item.review.reviewed_at).slice(0, 80) : null,
      },
    }));
  }

  async function create(input = {}) {
    const payload = {
      schema: "aksi-evidence-passport/1.0",
      created_at: new Date().toISOString(),
      request: String(input.request || "").slice(0, 8000),
      answer: String(input.answer || "").slice(0, 20000),
      execution: {
        provider: String(input.provider || "unknown"),
        model: input.model ? String(input.model) : null,
        provider_version: input.providerVersion ? String(input.providerVersion) : null,
        app_version: String(input.appVersion || "AKSI MATRIX"),
      },
      sources: Array.isArray(input.sources) ? await Promise.all(input.sources.slice(0, 30).map(async (source) => {
        const excerpt = String(source.text || source.snippet || source.summary || "").slice(0, 1200);
        return {
          title: String(source.title || "").slice(0, 300),
          url: String(source.url || "").slice(0, 2000),
          requested_url: String(source.requested_url || source.url || "").slice(0, 2000),
          final_url: source.final_url ? String(source.final_url).slice(0, 2000) : null,
          provider: String(source.provider || source.source || "").slice(0, 120),
          retrieved_at: source.retrieved_at || null,
          retrieval_status: String(source.retrieval_status || "search_result_only"),
          source_available: source.source_available === true,
          http_status: Number.isFinite(Number(source.http_status)) ? Number(source.http_status) : null,
          retrieval_method: String(source.retrieval_method || "search-provider-snippet"),
          search_result_excerpt: String(source.search_result_excerpt || "").slice(0, 1200),
          excerpt,
          canonical_excerpt_sha256: excerpt ? await sha256(excerpt) : null,
          source_excerpt_sha256: source.excerpt_sha256 ? String(source.excerpt_sha256).slice(0, 64) : null,
        };
      })) : [],
      atomic_claims: Array.isArray(input.atomicClaims) ? input.atomicClaims.slice(0, 30).map((claim, index) => ({
        id: String(claim.id || ("claim-" + (index + 1))).slice(0, 120),
        text: String(claim.text || "").slice(0, 4000),
        extraction_method: String(claim.extraction_method || "unspecified"),
        extraction_status: String(claim.extraction_status || "candidate_not_verified"),
        verification_status: String(claim.verification_status || "unreviewed"),
      })) : [],
      evidence_review: input.evidenceReview && typeof input.evidenceReview === "object" ? {
        schema: String(input.evidenceReview.schema || "aksi-evidence-review-summary/1.0"),
        status: String(input.evidenceReview.status || "insufficient"),
        reason: String(input.evidenceReview.reason || "Manual review required."),
        candidate_count: Number.isFinite(Number(input.evidenceReview.candidate_count)) ? Number(input.evidenceReview.candidate_count) : 0,
        candidates: Array.isArray(input.evidenceReview.candidates) ? input.evidenceReview.candidates.slice(0, 8).map((item) => ({
          candidate_id: String(item.candidate_id || "").slice(0, 160),
          title: String(item.title || "").slice(0, 300),
          url: String(item.url || "").slice(0, 2000),
          retrieval: String(item.retrieval || "unverified"),
          review_status: String(item.review_status || "not_reviewed"),
          lexical_screen: item.lexical_screen ? {
            method: String(item.lexical_screen.method || ""),
            coverage: Number(item.lexical_screen.coverage || 0),
            is_probability: false,
            is_entailment_check: false,
          } : null,
        })) : [],
        interpretation: "Retrieval and lexical overlap identify candidates only; they do not establish truth or entailment.",
      } : {
        schema: "aksi-evidence-review-summary/1.0",
        status: "not_available",
        reason: "No evidence review was supplied.",
        candidate_count: 0,
        candidates: [],
        interpretation: "No independent verification is implied.",
      },
      evidence_assessment: input.evidenceAssessment && typeof input.evidenceAssessment === "object" ? {
        schema: String(input.evidenceAssessment.schema || "aksi-manual-evidence-assessment/1.0"),
        status: String(input.evidenceAssessment.status || "insufficient"),
        claim: input.evidenceAssessment.claim && typeof input.evidenceAssessment.claim === "object" ? {
          id: String(input.evidenceAssessment.claim.id || "").slice(0, 120),
          text: String(input.evidenceAssessment.claim.text || "").slice(0, 4000),
        } : null,
        assessment_basis: String(input.evidenceAssessment.assessment_basis || "manual_review_required"),
        evidence_count: input.evidenceAssessment.evidence_count == null
          ? (Array.isArray(input.evidenceAssessment.evidence) ? input.evidenceAssessment.evidence.length : 0)
          : (Number.isFinite(Number(input.evidenceAssessment.evidence_count)) ? Number(input.evidenceAssessment.evidence_count) : 0),
        evidence: snapshotAssessmentEvidence(input.evidenceAssessment.evidence),
        note: String(input.evidenceAssessment.note || "Reviewer-entered assessment; not objective proof."),
      } : {
        schema: "aksi-manual-evidence-assessment/1.0",
        status: "insufficient",
        claim: null,
        assessment_basis: "manual_review_required",
        evidence_count: 0,
        evidence: [],
        note: "No human-reviewed exact quotations were supplied.",
      },
      observed_steps: Array.isArray(input.trace) ? input.trace.slice(-50).map((step) => ({
        sequence: Number.isFinite(Number(step.sequence)) ? Number(step.sequence) : null,
        type: String(step.type || "event").slice(0, 100),
        generator: String(step.generator || "").slice(0, 100),
        mode: step.mode ? String(step.mode).slice(0, 100) : null,
        candidate_count: Number.isFinite(Number(step.candidateCount)) ? Number(step.candidateCount) : null,
        abstained: typeof step.abstained === "boolean" ? step.abstained : null,
        receipt_hash: step.receiptHash ? String(step.receiptHash).slice(0, 128) : null,
        core_version: step.coreVersion ? String(step.coreVersion).slice(0, 100) : null,
        evidence_status: String(step.evidenceStatus || step.evidence_status || "").slice(0, 100),
        at: step.at || null,
      })) : [],
      verification_scope: {
        digest: "SHA-256 over canonical passport payload",
        proves: "integrity of this exported record after creation",
        does_not_prove: ["truth of the answer", "correctness of reasoning", "identity of the model operator"],
      },
      reasoning: {
        included: false,
        note: "Private internal chain-of-thought is not collected. This passport records observable inputs, output, provider metadata and source references only.",
      },
    };
    return { ...payload, integrity: { algorithm: "SHA-256", digest: await sha256(payload) } };
  }

  async function verify(passport) {
    if (!passport || !passport.integrity || passport.integrity.algorithm !== "SHA-256") {
      return { valid: false, reason: "Unsupported or missing integrity record." };
    }
    const payload = { ...passport };
    delete payload.integrity;
    const digest = await sha256(payload);
    return { valid: digest === passport.integrity.digest, expected: passport.integrity.digest, actual: digest };
  }

  return { canonical, sha256, create, verify, version: "1.0.0" };
});
