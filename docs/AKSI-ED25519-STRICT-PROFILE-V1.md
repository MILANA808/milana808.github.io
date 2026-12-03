# AKSI Ed25519 Strict Verification Profile v1 (proposed)

**Status:** proposed security policy; not yet implemented by the production verifier.

**Purpose:** define one unambiguous acceptance policy for AKSI signatures before changing runtime behavior. Existing SpecCheck CI records implementation compatibility; it does not itself define a secure policy.

## 1. Selected profile

AKSI proposes a strict, cofactorless verification profile with these requirements:

1. Signature encoding is exactly 64 bytes and public-key encoding exactly 32 bytes.
2. The scalar component is canonical: 0 ≤ S < L, where L = 2^252 + 27742317777372353535851937790883648493.
3. Encoded public key A and signature point R must be canonical encodings of valid points on Edwards25519.
4. Reject small-order public keys A and small-order signature points R.
5. Verify the cofactorless equation [S]B = R + [k]A, where k = SHA-512(R || A || M) mod L, using the exact RFC 8032 Ed25519 transcript.
6. Trust signer identity only if the public-key fingerprint matches an independently provisioned trust anchor. A valid signature under a key included in the same receipt is not identity authentication.

This profile is intentionally aligned with the strict-verification behavior exposed by ed25519-dalek's verify_strict API. It is not a claim that WebCrypto, OpenSSL, PyCA, or every browser implements these checks.

## 2. SpecCheck expected behavior

The 12 upstream Ed25519 SpecCheck vectors distinguish small-order points, mixed-order points, cofactor handling, non-canonical encodings, and out-of-range scalars.

For the selected strict Dalek-style profile, the expected acceptance bitmap is:

`X X X V X X X X X X X X`

Only vector 3 is expected to pass. It contains mixed-order points (nonzero prime-subgroup and torsion components), which this profile does not reject merely for being mixed-order. Small-order points, non-canonical encodings, non-canonical scalars, and the cofactored-only vector are rejected.

This expected bitmap is a policy target, not a result from the current AKSI production verifier. Existing Node/OpenSSL and Python/PyCA characterization tests remain separate from this policy assertion.

## 3. What is required before enforcement

- Select and pin a maintained, independently reviewed implementation that demonstrably enforces this exact profile in each runtime. Do not write custom curve arithmetic or point-decompression code for production.
- Run the upstream 12 vectors and RFC 8032 known-answer tests against that implementation.
- Add negative tests for malformed lengths, invalid curve encodings, non-canonical A/R/S, small-order A/R, wrong keys, altered messages, and wrong trust pins.
- Test actual supported browsers separately. Node WebCrypto results are not browser certification.
- Version the protocol and reject unknown algorithm/profile identifiers; never silently downgrade to a permissive verifier.
- Record dependency versions and runtime versions in CI.

Until these conditions are met, existing WebCrypto Ed25519 verification must be described as runtime-provided verification with characterized behavior, not as AKSI Strict v1.

## 4. Formalization plan for Lean 4

Formalize small, auditable claims first, without pretending that an abstract theorem proves the production library:

- canonical scalar uniqueness: two integers in [0,L) congruent modulo prime L are equal;
- signature transcript/domain separation and exact byte-length preconditions;
- trust-anchor rule: Trusted(pk, pin) iff SHA256(pk) = pin, with signature validity kept as a separate proposition;
- refinement statement: an implementation accepted input must satisfy the profile predicate, once the concrete verifier and its assumptions are specified.

A full reduction proving Ed25519 EUF-CMA/SUF-CMA from the elliptic-curve discrete-log assumption is a separate, much larger project. Published proofs are conditional on their stated model and assumptions; AKSI will cite them rather than claim to have reproduced them in Lean.

## 5. References

- RFC 8032: https://www.rfc-editor.org/rfc/rfc8032
- Brendel, Cremers, Jackson, Zhao, The Provable Security of Ed25519: Theory and Practice, IEEE S&P 2021, DOI 10.1109/SP40001.2021.00042.
- Chalkias, Garillot, Nikolaenko, Taming the many EdDSAs, IACR ePrint 2020/1244.
- Upstream adversarial vectors and implementation behavior matrix: https://github.com/novifinancial/ed25519-speccheck
- ed25519-dalek strict verification API: https://docs.rs/ed25519-dalek/latest/ed25519_dalek/struct.VerifyingKey.html

## 6. Claims explicitly not made

This document does not prove that Ed25519 is unbreakable, that AKSI has no vulnerabilities, that the live deployment uses this profile, or that the current WebCrypto implementation enforces it. The profile remains proposed until implementation and independent conformance evidence exist.
