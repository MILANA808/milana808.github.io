# AKSI Ed25519 Security Research Dossier

**Date:** 2026-12-03  
**Status:** research baseline; not a security certification, proof of the AKSI deployment, or a claim that Ed25519 is unbreakable.  
**Repositories reviewed:** `MILANA808/milana808.github.io` and `MILANA808/Milana-backend`.  
**Frontend base commit:** `da2fb50b75eddf203ca80bbdbe28eb559cedd616`.  
**Backend security changes:** PRs #78 and #79 merged; see links below.

## 1. What “prove Ed25519 security” can mean

There is no unconditional mathematical proof that a practical cryptographic algorithm cannot be broken. The meaningful research target is a conditional security theorem for a precisely specified signature scheme, plus evidence that the implementation and protocol meet that scheme's assumptions and requirements.

The central signature notions are:

- **EUF-CMA:** existential unforgeability under chosen-message attack.
- **SUF-CMA:** strong unforgeability; even a different signature for a previously signed message should not be forgeable.
- **Key-substitution resistance:** an honest signature should not become valid under an attacker-substituted key.
- **Message binding / unique-message properties:** a signature must not ambiguously authenticate multiple messages under hostile key encodings.
- **Implementation security:** strict parsing, canonical encodings, constant-time secret operations where relevant, safe key custody, and protocol-level replay/trust controls.

A theorem about the abstract signature algorithm does not automatically prove that a browser, Python package, OpenSSL build, server configuration, key store, or AKSI receipt protocol is secure.

## 2. Published cryptographic results — the important finding

### Brendel, Cremers, Jackson, Zhao — “The Provable Security of Ed25519: Theory and Practice”

Paper: https://zisc.ethz.ch/wp-content/uploads/2020/11/ed25519-SP.pdf

This work supplies detailed security proofs that had previously been missing from the literature:

- Ed25519-Original: EUF-CMA security under the paper's assumptions.
- Ed25519-IETF (RFC-style strict scalar check): SUF-CMA security, assuming the underlying EUF-CMA result.
- Key-substitution resistance for the studied Ed25519 schemes.
- Additional uniqueness/binding properties under extra small-order public-key rejection conditions.

The proof is conditional, not absolute. Its Fiat–Shamir argument models the hash as a random oracle; its reduction relies on the elliptic-curve discrete-logarithm problem being hard. This is a genuine published mathematical security analysis, not a proof that every library or application implementation is correct.

The paper also makes an important distinction: the original variant and the standardized IETF variant do not have identical guarantees. The strict check that decoded scalar S is less than the subgroup order L is necessary for the stated SUF-CMA result. Rejecting small-order public keys adds stronger message-binding properties in the studied construction.

Useful paper locations:
- Security notions and games: Sections III, pp. 3–5.
- Exact variant comparison: Table I.
- EUF-CMA and SUF-CMA results: Section V.
- Theorem 4: Ed25519-IETF SUF-CMA.
- Small-subgroup and message-binding results: Theorems 5–7.

### “Taming the many EdDSAs” — Chalkias, Garillot, Nikolaenko

Paper: https://eprint.iacr.org/2020/1244  
Adversarial vector generator: https://github.com/novifinancial/ed25519-speccheck

This work demonstrates why “it uses Ed25519” is not a sufficient security statement. Verification implementations differ on small-order points, mixed-order points, non-canonical point encodings, scalar bounds, and cofactored versus cofactorless equations. The paper supplies 12 edge-case vectors designed to reveal those differences.

W3C's EdDSA cryptosuite security guidance also recommends conformance testing against these vectors and explains the importance of rejecting small-order public keys for stronger binding properties:
- https://www.w3.org/TR/2025/REC-vc-di-eddsa-20250515/
- https://w3c.github.io/vc-di-eddsa/

### Standards

- RFC 8032: https://www.rfc-editor.org/rfc/rfc8032.html
- NIST FIPS 186-5: https://csrc.nist.gov/pubs/fips/186-5/final
- NIST SP 800-186: https://csrc.nist.gov/pubs/sp/800/186/final
- Project Wycheproof: https://github.com/C2SP/wycheproof

RFC 8032 describes Ed25519 as targeting approximately 128-bit classical security and notes that sufficiently capable quantum computers would break it. Ed25519 is not post-quantum.

## 3. Attacks and failure classes that must be covered

This research must not confuse attacks on a cryptographic implementation or device with a mathematical break of the Ed25519 primitive.

1. **Malformed / non-canonical encodings:** public key A, nonce point R, and scalar S must be checked according to the chosen verification profile.
2. **Small-order and mixed-order points:** test the exact verifier policy and distinguish strict/cofactorless from cofactored verification.
3. **Malleability:** reject out-of-range S values; do not assume all historical Ed25519 implementations enforce the same checks.
4. **Side channels:** timing, cache, power and electromagnetic leakage can expose secret-dependent behavior in particular implementations.
5. **Fault injection:** published work demonstrates key recovery/signature forgery against particular faultable EdDSA implementations; this is not a break of the abstract algorithm.
6. **Key compromise / XSS:** a non-extractable browser CryptoKey prevents straightforward export, but same-origin malicious code may still request signatures.
7. **Trust-anchor substitution:** a self-contained public key and signature prove internal consistency, not the identity of the signer.
8. **Replay / protocol confusion:** valid signatures can be replayed unless the application binds audience, purpose, nonce, expiry and/or monotonic state.
9. **Serialization ambiguity:** different JSON implementations may encode numbers, Unicode, duplicate keys and unsupported values differently.

Fault-attack reference: https://doi.org/10.1109/FDTC.2017.12

## 4. Inventory of AKSI cryptographic assets found

### Ed25519 paths

| Asset | What exists | What it establishes / limitation |
|---|---|---|
| `aksi-crypto-provider.js` | Shared browser key provider; IndexedDB storage of non-extractable private CryptoKey; refuses plaintext fallback if IndexedDB is unavailable | Better key-at-rest handling; not hardware-backed and not XSS-proof |
| `aksi-rec-core.js` | Browser Ed25519 signing, verification and legacy-key migration through the shared provider | Browser-origin identity; must be evaluated with the provider and browser threat model |
| `aksi-receipt.js` | Decision Receipt v0.2: Ed25519, canonical JSON, SHA-256 receipt ID, hash-linked chain | Signature validity and signer trust are separate; callers must inspect both |
| `aksi-vai-receipts.js` | AKSI-VAI/1: Ed25519 signature over record ID, record hash, public JWK and fingerprint | A record's embedded JWK is not an independent trust anchor |
| `tools/aksi-seal.mjs` | Node CLI AKSI Seal v1; SHA-256 file digest; Ed25519 signature over `AKSI-SEAL:FILE:V1\\n` plus canonical envelope; optional pinned fingerprint | Strongest portable Ed25519 envelope currently found; its pin must come from an independent channel |
| Backend `app/core/crypto.py` | Python `cryptography` Ed25519 keys, signing, verification, DID, response seals, independent pinned-key verifier | Correctly separates independent-key verification now; legacy payload seal lacks a signed domain/version prefix and replay contract |
| Backend `app/middleware/aksi_seal.py` | Middleware signs selected JSON responses | Client still needs independently pinned public key; timestamp is seal metadata, not part of the signed canonical payload |
| Backend proof routes | Signed identity/proof records and published public-key endpoint | A self-check by the same signer is only a smoke test, not independent identity proof |

### Adjacent cryptography — not Ed25519

- Browser Seal / Product Seal / Trust Compiler include ECDSA P-256 paths.
- AES-GCM vault/encryption paths and PBKDF2-derived keys exist in multiple modules.
- ECDH P-256 is present in the classical key-exchange path.
- Experimental `AKSI-PQ-COMMIT-v1` is explicitly a non-standard hash commitment, not ML-DSA, ML-KEM or post-quantum cryptography.
- A 2025 archive Ed25519 public-key field is documented as a placeholder, not a real historical production key.

Do not count ECDSA, AES-GCM, ECDH or the custom PQ commitment as additional Ed25519 implementations or as proof of Ed25519 security.

## 5. Existing AKSI remediation and test evidence

### Frontend

- PR #361 merged: https://github.com/MILANA808/milana808.github.io/pull/361
  - separates `signature_valid` from `signer_trusted`;
  - trusted signer requires an independently supplied SHA-256 fingerprint;
  - private Decision Receipt key is non-extractable;
  - RFC 8032 Test 1 and trust-pin/tamper tests added.
- PR #362 merged: https://github.com/MILANA808/milana808.github.io/pull/362
  - AKSI-VAI uses the shared non-extractable IndexedDB key provider;
  - adds continuity, tamper and trust-chain tests.

### Backend

- PR #78 merged: https://github.com/MILANA808/Milana-backend/pull/78
  - adds independent pinned-public-key verification;
  - checks wrong key, payload tampering, malformed inputs, DID/key-ID substitution;
  - includes RFC 8032 Test Vector 1.
- PR #79 merged: https://github.com/MILANA808/Milana-backend/pull/79
  - POSIX key directory 0700 and private file 0600;
  - atomic key publication;
  - continuity and fail-closed tests;
  - adds opt-in `AKSI_REQUIRE_PERSISTENT_SIGNING_KEY=1`.

These PRs improve the application implementation and its tests. They do not prove Ed25519's mathematical security, nor do they establish that the live Render service has a stable key configured.

## 6. Important current gaps

1. The AKSI test corpus contains RFC 8032 Test 1, but the upstream 12 adversarial `ed25519-speccheck` vectors have not yet been integrated and run against each concrete verification backend.
2. The browser test currently tests WebCrypto through Node's `webcrypto`; it does not prove that every user's browser/OS implementation has identical strict-verification behavior.
3. The Python verifier delegates curve arithmetic and encoding checks to the installed `cryptography` backend. AKSI must record the exact package/OpenSSL versions and run the same adversarial vectors against that runtime.
4. Backend JSON canonicalization is Python-specific and not a normative cross-language profile.
5. Backend `seal_payload` signs canonical payload bytes but does not add a cryptographic domain/version prefix. The seal timestamp is not inside the signed payload; no replay/expiry policy is enforced by this primitive.
6. Decision Receipt and AKSI-VAI verification may return a mathematically valid signature without an authenticated signer if no independent fingerprint is supplied. The UI now labels this state, but all callers must be audited so `ok` is never treated as equivalent to trusted identity.
7. Browser non-extractable keys do not defend against malicious same-origin JavaScript. CSP, dependency governance, and a higher-assurance custody option remain necessary.
8. Production key continuity is not yet established from live runtime evidence. Do not rotate or overwrite the active key until its current fingerprint and deployment mode are known.
9. The formal proof of Ed25519 is external published research; AKSI has not yet machine-checked that proof in Lean 4.

## 7. Research plan and acceptance gates

### Phase A — reproducible library conformance

- Import the upstream 12 `ed25519-speccheck` cases and the applicable Wycheproof EdDSA vectors, preserving upstream provenance and license.
- Run each case against:
  - Python `cryptography` backend used by AKSI backend;
  - Node.js/OpenSSL Ed25519 verifier used by AKSI CLI;
  - WebCrypto implementation available in CI;
  - real browser matrix (Chromium, Firefox, WebKit) where automation is available.
- Record exact runtime, library and OS versions.
- Expected outcomes must follow a named profile (RFC 8032 / FIPS 186-5 / stricter small-order rejection), not be guessed from one library.
- Fail CI if an implementation's behavior differs from the selected profile.

**Acceptance:** machine-readable result table for every vector and every tested runtime; all discrepancies explained; no silently skipped vectors.

### Phase B — protocol-level AKSI hardening

- Define a versioned, domain-separated envelope for backend seals.
- Specify a single cross-language canonical representation (evaluate RFC 8785 JCS; reject duplicate keys and values outside the profile).
- Bind protocol, version, purpose, audience, key ID, timestamp, expiry and nonce into the signed bytes.
- Define replay-state handling, clock skew, key rotation and revocation.
- Maintain backward-compatible verification for legacy seals while making new issuance use the versioned profile.
- Add an independent verifier that receives the trust anchor out of band and does not invoke the signer instance.

**Acceptance:** positive and negative cross-language conformance vectors, replay rejection, wrong-domain rejection, wrong-audience rejection, stale/expired rejection, key-substitution rejection, and migration tests.

### Phase C — formalization

Use Lean 4 to formalize and machine-check selected mathematical lemmas and the verification contract:
- field/scalar bounds and modular arithmetic;
- point encoding/decoding invariants;
- group equation correctness for the chosen verification profile;
- scalar canonicality and rejection conditions;
- signature verification soundness relative to the abstract group axioms;
- protocol-envelope binding and replay-state invariants.

Do not claim a Lean proof of the discrete-logarithm assumption or a computational security theorem merely by formalizing arithmetic. A full computational reduction in Lean is a separate, substantial research project. The published reduction remains conditional on ECDLP hardness and the random-oracle model.

**Acceptance:** proof files compile in a pinned Lean/Mathlib environment; theorem statements match the cited paper and chosen variant; no `sorry`, axioms added to bypass the result, or unreviewed assumptions hidden in helper definitions.

### Phase D — operational assurance

- Confirm the active production key mode and independently record its public-key fingerprint.
- Confirm key continuity across restart and redeploy without exposing private material.
- Set fail-closed production policy only after the stable key is confirmed.
- Establish backup, rotation, revocation and incident-response procedures.
- Review CSP and third-party script/dependency exposure for browser-held signing keys.

**Acceptance:** signed deployment evidence, public fingerprint continuity evidence, and a documented recovery/rotation drill.

## 8. What may be claimed after each phase

| Evidence | Permitted claim | Not permitted |
|---|---|---|
| RFC 8032 known-answer test | Implementation matches one standard vector | Ed25519 is unbreakable |
| Adversarial vector suite | Tested implementation conforms to the selected edge-case profile for tested inputs | No unknown implementation bugs exist |
| Published EUF-CMA/SUF-CMA proof | Security is established under the paper's stated assumptions for the exact modeled variant | Every library and protocol inherits the theorem automatically |
| Lean arithmetic/verification lemmas | The formalized mathematical statements hold in the checked Lean environment | Discrete logarithms are hard; whole implementation is secure |
| Independent pinned-key verification | Signature is valid under a separately trusted public key | Signer is a named person without authenticated key binding |
| Hash/signature/attestation | Artifact integrity and/or key provenance, subject to trust setup | Mathematical correctness or cryptographic strength by themselves |

## 9. Primary references

1. Brendel et al., *The Provable Security of Ed25519: Theory and Practice*: https://zisc.ethz.ch/wp-content/uploads/2020/11/ed25519-SP.pdf
2. Chalkias et al., *Taming the many EdDSAs*, IACR ePrint 2020/1244: https://eprint.iacr.org/2020/1244
3. RFC 8032, *Edwards-Curve Digital Signature Algorithm (EdDSA)*: https://www.rfc-editor.org/rfc/rfc8032.html
4. NIST FIPS 186-5, *Digital Signature Standard*: https://csrc.nist.gov/pubs/fips/186-5/final
5. W3C, *Data Integrity EdDSA Cryptosuites v1.0*: https://www.w3.org/TR/2025/REC-vc-di-eddsa-20250515/
6. Wycheproof test vectors: https://github.com/C2SP/wycheproof
7. Romailler & Pelissier, *Practical Fault Attack against the Ed25519 and EdDSA Signature Schemes*: https://doi.org/10.1109/FDTC.2017.12

---

**Research conclusion (2026-12-03):** There are published conditional proofs for important security properties of the standardized Ed25519-IETF variant. AKSI's current work has verified basic interoperability and improved key trust/storage, but has not yet run the decisive adversarial conformance suite across its concrete runtimes, formally checked the paper's reduction in Lean, or established production key continuity. The next technically justified milestone is Phase A, not a claim that Ed25519 has been proven unbreakable.


## 10. Initial upstream adversarial-vector experiment (local environment)

**Run date:** 2026-12-03  
**Vector source:** `novifinancial/ed25519-speccheck`, `cases.json`, upstream file SHA `8686dcb7eef8b6abe36ca8fa9bb10de112e63774`.  
**Test API:** Python `cryptography` `Ed25519PublicKey.verify`.  
**Observed local versions:** `cryptography 46.0.4`, `OpenSSL 3.5.5 27 Jan 2026`.  
**Scope warning:** this is a local environment experiment. It is not evidence that the Render production runtime has these versions or behaves identically.

Observed results for the 12 upstream vectors:

| Vector | Result | Interpretation |
|---:|---|---|
| 0 | ACCEPT | small-order public key case |
| 1 | ACCEPT | small-order public key case |
| 2 | ACCEPT | small-order R case |
| 3 | ACCEPT | mixed-order A/R case |
| 4 | REJECT | cofactorless/cofactored discriminator; behavior is cofactorless |
| 5 | REJECT | non-reduced hash-scalar edge case |
| 6 | REJECT | out-of-range S rejected |
| 7 | REJECT | very large S rejected |
| 8 | REJECT | non-canonical R encoding rejected |
| 9 | REJECT | non-canonical R encoding rejected |
| 10 | REJECT | non-canonical A encoding |
| 11 | ACCEPT | non-canonical A encoding; A is not reduced before hashing |

The pattern matches the PyCA behavior reported in Table 5 of *Taming the many EdDSAs* for the historical PyCA/OpenSSL versions tested by that paper: cofactorless verification, canonical S enforcement, rejection of non-canonical R, but acceptance of small-order public keys and one non-canonical A representation. This is not a newly discovered break of Ed25519. It is a concrete implementation-profile result that matters if AKSI needs the stronger properties (especially strong binding/SBS) rather than only basic signature verification.

**Security interpretation:**
- Rejecting vectors 6 and 7 is positive evidence for the strict scalar-bound check required for SUF-CMA in the cited proof.
- Accepting vectors 0 and 1 means this verifier does not enforce the extra small-order-public-key rejection required for the strongest binding property in the cited Algorithm 2 / W3C guidance.
- Accepting vector 11 means this verifier's behavior does not match the paper's strongest Algorithm 2, which rejects non-canonical A encodings.
- The API's cofactorless behavior is not automatically a security failure; it is a policy choice that must be consistent across all AKSI verifiers and protocol participants.

**Immediate follow-up:**
1. Pin exact backend dependencies and record the OpenSSL version in CI/runtime diagnostics.
2. Run this exact corpus inside the backend's own CI image and on the live service runtime (without exposing private key material).
3. Run equivalent vectors through Node/OpenSSL CLI and supported browsers' WebCrypto implementations.
4. Decide and document the target profile. For high-assurance AKSI receipts, evaluate an audited strict verifier that rejects small-order A and all non-canonical A/R/S encodings, rather than silently relying on whatever the platform API happens to accept.
5. Keep compatibility verification separate from strict issuance/verification, with explicit protocol versioning if the acceptance set changes.

No runtime behavior was changed by this experiment.
