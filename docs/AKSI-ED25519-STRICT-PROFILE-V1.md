# AKSI Ed25519 Strict Verification Profile v1

**Status (2026-12-03):** the strict verifier component is implemented and integrated into Decision Receipt and AKSI-VAI verification. The proposed profile below has passed the repository's current 12-vector SpecCheck compatibility target and RFC 8032 known-answer tests in Chromium, Firefox, and WebKit. It is **not** a formal proof of the concrete library, a complete certification of every encoding edge case, or a proof of Ed25519 cryptographic strength.

## 1. Runtime implementation

- `aksi-ed25519-strict.js` exposes profile identifier `AKSI-Ed25519-Strict-v1`.
- It loads the locally vendored libsodium.js 0.8.4 browser distribution and checks that the runtime libsodium version is `1.0.22`.
- It rejects inputs unless the signature is exactly 64 bytes and the public key exactly 32 bytes.
- It delegates detached verification to `crypto_sign_verify_detached`. Load failures, malformed inputs, and verification errors fail closed; these flows do not fall back to WebCrypto verification.
- Decision Receipt (`aksi-receipt.js`) and AKSI-VAI (`aksi-vai-receipts.js`) use this strict verifier for signature verification. Their signing operations still use WebCrypto Ed25519.
- Signer identity remains a separate decision: a signature may be cryptographically valid while the signer is untrusted. Trust requires a fingerprint supplied independently of the signed receipt/record.

This is a runtime integration claim about these two flows only. It does not imply that every Ed25519 path in the repository uses this verifier.

## 2. Current conformance evidence

The vendored verifier test asserts the following acceptance bitmap for the 12 upstream Ed25519 SpecCheck vectors:

`X X X V X X X X X X X X`

It also checks RFC 8032 Test 1, altered-signature and altered-message negatives, and receipt/VAI integration including non-extractable signing keys.

The dedicated GitHub Actions workflow passed all three browser jobs (Chromium, Firefox, WebKit) on:
- PR #372 merge commit `047599bd4608212cda73fd62d14e2cc62b6eeecc` — [workflow run 47105005912](https://github.com/MILANA808/milana808.github.io/actions/runs/47105005912)
- PR #373 merge commit `9817d1113ccdb189914d38c9c7625d0c845e8073` — [workflow run 47106348350](https://github.com/MILANA808/milana808.github.io/actions/runs/47106348350)

The bitmap is finite test evidence, not proof for every possible byte string or a complete independent audit of libsodium internals.

## 3. Intended strict acceptance policy

AKSI's intended strict policy is:

1. Signature encoding is exactly 64 bytes and public-key encoding exactly 32 bytes.
2. Scalar component is canonical: (0 \le S < L), where (L = 2^{252} + 27742317777372353535851937790883648493).
3. Encoded public key (A) and signature point (R) are canonical encodings of valid Edwards25519 points.
4. Small-order public keys (A) and small-order signature points (R) are rejected.
5. Verification follows the exact RFC 8032 Ed25519 transcript and the selected strict verification equation.
6. Signer trust is established only through an independently provisioned fingerprint; a key embedded in the same receipt is not an identity trust anchor.

The observed SpecCheck bitmap is consistent with the selected Dalek-style strict policy for the supplied vectors. It does not by itself prove every item above for all inputs. In particular, AKSI has not formally verified libsodium's point decoding or group arithmetic in Lean.

## 4. Remaining verification work

- Add direct tests for malformed lengths, non-canonical (A), (R), and (S), all known small-order encodings, wrong keys, altered messages, and wrong trust pins, beyond the existing 12-vector fixture.
- The exact libsodium 1.0.22 source review is recorded in section 7; formally verifying the concrete C/WASM implementation remains open.
- The vendored bundle's Git blob identity is checked in CI against the reviewed upstream blob. The runtime version-string check alone is not a content-integrity check.
- Keep actual browser tests separate from Node/WebCrypto characterization.
- Formalize small claims in Lean first: canonical scalar uniqueness, trust-anchor logic, transcript construction, and a refinement contract for a specified verifier. A Lean theorem about abstract Ed25519 arithmetic would not automatically prove the compiled libsodium binary correct.
- Audit other repository cryptographic flows individually; this profile does not automatically cover ECDSA P-256 seals, AES-GCM vaults, backend signing, or legacy verification code.
- The current Decision Receipt and AKSI-VAI formats bind their protocol/version fields, but do not carry a separate explicit `verification_profile` field. Their current verification paths select the strict verifier in code and fail closed; future profile changes should be bound to a signed profile identifier or a protocol-version change.

## 5. Published security results and assumptions

The security of Ed25519 is supported by published, conditional analyses, including Brendel, Cremers, Jackson, and Zhao, *The Provable Security of Ed25519: Theory and Practice*, and Chalkias, Garillot, and Nikolaenko, *Taming the many EdDSAs*. Their theorems depend on the exact EdDSA variant, security notion, and stated assumptions/models (including discrete-log hardness and random-oracle modeling where specified). They are not an unconditional proof that every implementation is unbreakable.

References:
- [RFC 8032](https://www.rfc-editor.org/rfc/rfc8032)
- [Brendel et al., The Provable Security of Ed25519: Theory and Practice](https://zisc.ethz.ch/wp-content/uploads/2020/11/ed25519-SP.pdf)
- [Chalkias et al., Taming the many EdDSAs](https://eprint.iacr.org/2020/1244)
- [Upstream Ed25519 SpecCheck vectors](https://github.com/novifinancial/ed25519-speccheck)
- [ed25519-dalek strict verification API](https://docs.rs/ed25519-dalek/latest/ed25519_dalek/struct.VerifyingKey.html)

## 6. Claims explicitly not made

This document does not prove that Ed25519 is unbreakable, that AKSI has no vulnerabilities, that every AKSI cryptographic path uses this verifier, that the live deployment has a particular key-custody configuration, or that a finite conformance suite proves all possible verifier behavior.


## 7. Exact upstream source audit

The verifier implementation was checked against the exact upstream libsodium tag `1.0.22`, not only the moving `master` branch:

- `src/libsodium/crypto_sign/ed25519/ref10/open.c`, upstream Git blob `b5280a7d45af88f6f09a19d6682a242743274773`.
- `src/libsodium/crypto_core/ed25519/ref10/ed25519_ref10.c`, upstream Git blob `788781995dd8f59b9590647a8a57cecb37f2c420`.

In `open.c`, the verification path checks canonical `S` with `sc25519_is_canonical(sig + 32)`; checks canonical public-key encoding with `ge25519_is_canonical(pk)`; rejects small-order `R` and `A` using `ge25519_has_small_order`; decodes `A`; computes the double-scalar multiplication; serializes the computed point; and compares it to the supplied `R` bytes. This is the cofactorless equality check required by the intended profile.

The upstream `ge25519_has_small_order` implementation uses a seven-entry blacklist of small-order encodings. The `open.c` code also rejects invalid public-key decoding, while equality against the computed canonical point prevents a non-canonical or invalid `R` encoding from being accepted.

The checked-in browser bundle's Git blob SHA-1 is `3ec431497855847a470fa48725ed87dd5eef9232`, identical to the upstream release blob. A CI regression test recomputes the Git blob ID and passed in Chromium, Firefox, and WebKit in workflow run 47152071054. This ties the checked-in bytes to the upstream file; it does not prove the correctness of the upstream C implementation, the Emscripten compiler, or every browser execution path.

This source audit closes the documentation task of mapping the intended checks to the exact upstream implementation. It does not replace formal verification of the C/WASM implementation or broaden the finite conformance vectors into a proof for all inputs.
