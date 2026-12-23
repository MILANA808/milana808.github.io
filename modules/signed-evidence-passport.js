/* AKSI Signed Evidence Passport — ECDSA reviewer-key possession proof, not identity proof. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.AKSISignedEvidencePassport = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function bytesToBase64(value) {
    const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
    let binary = "";
    bytes.forEach(byte => { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }
  function base64ToBytes(value) {
    const binary = atob(String(value || ""));
    return Uint8Array.from(binary, char => char.charCodeAt(0));
  }
  function withoutFields(value, fields) {
    const copy = JSON.parse(JSON.stringify(value));
    fields.forEach(field => { delete copy[field]; });
    return copy;
  }
  function signatureMessage(digest, reviewerLabel) {
    return "AKSI-EVIDENCE-REVIEW/1\n" + digest + "\n" + reviewerLabel;
  }
  function expectedStatus(evidence) {
    const supports = evidence.some(item => item.relation === "supports");
    const contradicts = evidence.some(item => item.relation === "contradicts");
    return supports && contradicts ? "mixed" : supports ? "supported" : contradicts ? "contradicted" : "insufficient";
  }
  async function sealIntegrity(passport, passportApi) {
    const payload = withoutFields(passport, ["integrity"]);
    return { ...payload, integrity: { algorithm: "SHA-256", digest: await passportApi.sha256(payload) } };
  }

  async function signPassport(passport, reviewerLabel, options) {
    options = options || {};
    const passportApi = options.passportApi || globalThis.AKSIEvidencePassport;
    const provider = options.cryptoProvider || globalThis.AKSICryptoProvider;
    if (!passportApi || !provider || typeof provider.sign !== "function") throw new Error("Passport or shared Crypto Provider unavailable");
    const label = String(reviewerLabel || "").trim().slice(0, 200);
    if (!label) throw new TypeError("Reviewer label is required");
    const originalCheck = await verifyPassport(passport, { passportApi, cryptoProvider: provider });
    if (!originalCheck.valid) throw new Error("Refusing to sign an invalid or inconsistent passport");
    const reviewedEvidence = passport.evidence_assessment && Array.isArray(passport.evidence_assessment.evidence) ? passport.evidence_assessment.evidence : [];
    if (!reviewedEvidence.length) throw new Error("Refusing to sign a passport without a recorded reviewer assessment");
    if (reviewedEvidence.some(item => String(item.review && item.review.reviewer || "") !== label)) throw new Error("Reviewer label must match the reviewer recorded on every assessment");
    const unsigned = withoutFields(passport, ["integrity", "reviewer_signature"]);
    const signedPayloadDigest = await passportApi.sha256(unsigned);
    const keyId = String(options.keyId || "aksi:evidence-review:ecdsa-p256:v1");
    const message = signatureMessage(signedPayloadDigest, label);
    const result = await provider.sign(keyId, message, {
      algorithm: { name: "ECDSA", namedCurve: "P-256" },
      signAlgorithm: { name: "ECDSA", hash: "SHA-256" },
      privateUsages: ["sign"]
    });
    const signed = {
      ...unsigned,
      reviewer_signature: {
        schema: "aksi-reviewer-signature/1.0",
        algorithm: "ECDSA-P256-SHA256",
        key_id: result.keyId || keyId,
        reviewer_label: label,
        public_key_jwk: result.publicJwk,
        signed_payload_sha256: signedPayloadDigest,
        signature_base64: bytesToBase64(result.signature),
        trust_model: "self-asserted-key-possession; identity_not_authenticated"
      }
    };
    return sealIntegrity(signed, passportApi);
  }

  async function verifyPassport(passport, options) {
    options = options || {};
    const passportApi = options.passportApi || globalThis.AKSIEvidencePassport;
    const provider = options.cryptoProvider || globalThis.AKSICryptoProvider;
    if (!passportApi || !passport || typeof passport !== "object") return { valid: false, reason: "invalid_passport" };
    const digestCheck = await passportApi.verify(passport);
    if (!digestCheck.valid) return { valid: false, reason: "passport_digest_mismatch", digest: digestCheck };
    const sourceByUrl = new Map((Array.isArray(passport.sources) ? passport.sources : []).flatMap(source =>
      [source.url, source.requested_url, source.final_url].filter(Boolean).map(url => [url, source])
    ));
    for (const source of (Array.isArray(passport.sources) ? passport.sources : [])) {
      if (source.excerpt && source.source_excerpt_sha256) {
        const rawDigest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(source.excerpt));
        const rawHex = Array.from(new Uint8Array(rawDigest), byte => byte.toString(16).padStart(2, "0")).join("");
        if (rawHex !== source.source_excerpt_sha256) return { valid: false, reason: "raw_source_excerpt_digest_mismatch", source: source.url };
      }
      if (source.excerpt && source.canonical_excerpt_sha256) {
        const actual = await passportApi.sha256(source.excerpt);
        if (actual !== source.canonical_excerpt_sha256) return { valid: false, reason: "source_excerpt_digest_mismatch", source: source.url };
      }
    }
    const assessment = passport.evidence_assessment || {};
    const evidence = Array.isArray(assessment.evidence) ? assessment.evidence : [];
    if (evidence.length && (!assessment.claim || !assessment.claim.id || !assessment.claim.text)) return { valid: false, reason: "reviewed_claim_missing" };
    for (const item of evidence) {
      if (item.claim_id !== assessment.claim.id) return { valid: false, reason: "evidence_claim_id_mismatch", claim_id: item.claim_id };
      if (!["supports", "contradicts", "unclear"].includes(item.relation)) return { valid: false, reason: "invalid_evidence_relation", claim_id: item.claim_id };
      if (!item.quote || !item.passage || !item.passage.includes(item.quote)) return { valid: false, reason: "quote_not_in_passage", claim_id: item.claim_id };
      const source = sourceByUrl.get(item.source && item.source.url);
      if (!source) return { valid: false, reason: "evidence_source_not_in_passport", source: item.source && item.source.url };
      const retainedText = String(source.excerpt || "") + "\\n" + String(source.search_result_excerpt || "");
      if (!retainedText.includes(item.quote)) {
        return { valid: false, reason: "quote_not_in_source_snapshot", source: item.source.url };
      }
    }
    if (Number(assessment.evidence_count || 0) !== evidence.length) return { valid: false, reason: "evidence_count_mismatch" };
    const recomputedStatus = expectedStatus(evidence);
    if (assessment.status !== recomputedStatus) return { valid: false, reason: "assessment_status_mismatch", expected: recomputedStatus, actual: assessment.status };

    const signature = passport.reviewer_signature;
    if (!signature) return {
      valid: true,
      digest_valid: true,
      evidence_consistent: true,
      signature_present: false,
      signer_trusted: false,
      note: "Passport integrity and evidence structure verified; reviewer signature absent."
    };
    if (!provider || typeof provider.verify !== "function") return { valid: false, reason: "crypto_provider_unavailable" };
    if (signature.algorithm !== "ECDSA-P256-SHA256" || !signature.public_key_jwk || !signature.signature_base64) {
      return { valid: false, reason: "unsupported_signature" };
    }
    const unsigned = withoutFields(passport, ["integrity", "reviewer_signature"]);
    const signedPayloadDigest = await passportApi.sha256(unsigned);
    if (signedPayloadDigest !== signature.signed_payload_sha256) return { valid: false, reason: "signed_payload_digest_mismatch" };
    const reviewerLabels = [...new Set(evidence.map(item => String(item.review && item.review.reviewer || "")).filter(Boolean))];
    if (reviewerLabels.some(label => label !== String(signature.reviewer_label || ""))) return { valid: false, reason: "reviewer_label_mismatch" };
    const message = signatureMessage(signedPayloadDigest, String(signature.reviewer_label || ""));
    let signatureValid = false;
    try { signatureValid = await provider.verify(message, base64ToBytes(signature.signature_base64), signature.public_key_jwk, {
      algorithm: { name: "ECDSA", namedCurve: "P-256" },
      signAlgorithm: { name: "ECDSA", hash: "SHA-256" }
    }); } catch (_) { signatureValid = false; }
    if (!signatureValid) return { valid: false, reason: "signature_invalid" };
    const fingerprint = await passportApi.sha256(signature.public_key_jwk);
    const signerTrusted = Boolean(options.expectedPublicKeyFingerprint && options.expectedPublicKeyFingerprint === fingerprint);
    return {
      valid: true,
      digest_valid: true,
      evidence_consistent: true,
      signature_present: true,
      signature_valid: true,
      signer_trusted: signerTrusted,
      signer_fingerprint: fingerprint,
      reviewer_label: signature.reviewer_label,
      note: signerTrusted ? "Signature verified and public key matches the externally pinned fingerprint." : "Signature proves possession of the included private key only; reviewer identity and key trust are not authenticated."
    };
  }

  return { signPassport, verifyPassport, expectedStatus, version: "1.0.0" };
});
