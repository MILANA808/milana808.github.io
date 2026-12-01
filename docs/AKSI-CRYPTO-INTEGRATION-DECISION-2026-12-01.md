# AKSI cryptography integration decision record

**Date:** 2026-12-01  
**Status:** Approved engineering direction; implementation not yet enabled  
**Branch:** `aksi/pi-pq-crypto-audit-0.1`

## Decision

AKSI will compose established cryptographic primitives and protocol components. It will not invent a lattice KEM, signature scheme, hybrid combiner, or password KDF.

### Selected components

| Need | Component | Role | Boundary |
|---|---|---|---|
| Hybrid key establishment | `@noble/post-quantum` `ml_kem768_p256` preset | ML-KEM-768 + P-256 hybrid KEM | Experimental protocol profile; pin exact release and test interoperability |
| PQ signatures | `ml_dsa65` | FIPS 204 post-quantum signatures | Separate signing identity and lifecycle |
| Classical signatures during migration | WebCrypto ECDSA P-256 | Compatibility / transition | Must not be labelled PQ |
| Message encryption | WebCrypto AES-256-GCM | Authenticated symmetric encryption | Unique 96-bit nonce per derived key; complete transcript/header as AAD |
| Key derivation | HKDF-SHA-256 (or profile-required KDF) | Derive AEAD key from hybrid shared secret | Domain-separated and bound to protocol transcript |
| Password-protected local vault | Existing WebCrypto primitives; KDF choice benchmarked separately | Protect private identity material at rest | IndexedDB alone is not encryption |
| Randomness | WebCrypto CSPRNG | Salts, nonces where specified, key-generation entropy | Never derive entropy from π |

## Library version finding

The existing `aksi-pq.js` dynamically imports `@noble/post-quantum@0.4.1`. The current upstream release observed on 2026-12-01 is **0.7.1**. The upstream README documents `ml_kem768_p256` as a named hybrid preset combining ML-KEM-768 and P-256, with a specified combiner; it explicitly warns against using the low-level ECDH adapter as a standalone KEM or inventing a combiner.

The upstream project states that it has not received an independent security audit. It also does not claim constant-time execution for its pure JavaScript implementation. This must remain visible in AKSI's threat model; upstream self-review and test-vector reproducibility are not equivalent to independent certification.

References:
- https://github.com/paulmillr/noble-post-quantum/releases/tag/0.7.1
- https://github.com/paulmillr/noble-post-quantum/blob/0.7.1/README.md
- https://github.com/paulmillr/noble-post-quantum/blob/0.7.1/src/hybrid.ts
- https://csrc.nist.gov/pubs/fips/203/final
- https://csrc.nist.gov/pubs/fips/204/final

## Target AKSI message profile (design; not yet implemented)

1. Recipient publishes a versioned key package containing the hybrid KEM public key and ML-DSA-65 verification key.
2. The package is authenticated through an explicit trust mechanism: verified fingerprint, signed directory, or out-of-band verification. A self-supplied public key inside a message is not proof of identity.
3. Sender encapsulates to the recipient's hybrid KEM public key using the named `ml_kem768_p256` preset. The returned shared secret is never serialized or logged.
4. HKDF derives an AES-256-GCM key using a fresh CSPRNG salt and a domain-separated, canonical transcript binding protocol/version, algorithm identifiers, sender and recipient key fingerprints, KEM ciphertext, and message context.
5. AES-GCM authenticates the canonical envelope header as AAD. The nonce is unique for each derived key. The envelope is versioned and rejects unknown/duplicate fields.
6. Sender signs the canonical transcript and ciphertext with ML-DSA-65. During migration, ECDSA may be carried as a separate compatibility signature; the UI reports PQ and classical verification separately.
7. Receiver checks the trusted sender-key binding, verifies the ML-DSA signature, decapsulates, derives the same key, and authenticates/decrypts AES-GCM. It never labels a sender authenticated solely because a signature verifies under a key embedded in the same envelope.
8. Identity lifecycle includes protected persistence, backup/recovery, rotation, revocation, key expiry, and multi-device semantics. Secret key material must not be stored as plaintext base64 in localStorage or IndexedDB.
9. Tests cover NIST known-answer vectors where applicable, upstream hybrid test vectors, two independent browser contexts, reload persistence, wrong recipient key, spoofed DID, tampered transcript fields, replay policy, malformed/oversized inputs, and dependency integrity.

## π and AKSI naming

π may remain a public protocol/domain label or a mathematical visualization input. It is not secret entropy, a KDF substitute, a KEM, or a post-quantum primitive. All cryptographic randomness comes from the platform CSPRNG. Keep the existing random-salt PiFractalCrypto v2 behavior; do not reintroduce deterministic π-derived salts.

## Release gate

PQ messaging remains **disabled** until the full sender/receiver lifecycle, authenticated identity binding, persistence/recovery, test vectors, browser interoperability, and independent review are complete. A passing CI suite is necessary but does not constitute a cryptographic audit or certification.


## Implementation checkpoint — session adapters (2026-12-01)

The browser module now pins Noble Post-Quantum **0.7.1** and loads the named `ml_kem768_p256` hybrid KEM plus `ml_dsa65` signature API. It exposes explicit session-only operations:
- `createPqSessionIdentity()` generates a hybrid KEM identity and an ML-DSA-65 signing identity in memory.
- `signPqSession()` and `verifyPqSession()` exercise the ML-DSA-65 API.
- The private PQ material is deliberately not written to IndexedDB or localStorage. It is lost on reload.
- Status reports `pqPersistent: false`; the existing envelope `seal/open` flow has **not** been switched to this new hybrid API.

This is a real library/API integration checkpoint, not a production messaging feature. It does not yet solve identity authentication, protected persistence/recovery, envelope transcript binding, replay policy, or browser-to-browser interoperability. PQ messaging remains disabled.

A source-contract regression test was added and included in the repository test command. It verifies pinned version/API names and the session-only non-persistence boundary; it is not a cryptographic known-answer test and does not replace execution tests against the actual library.


## Runtime primitive self-test added

Added `AKSI_PQ.selfTestPrimitives()`. When run in a browser with the pinned modules reachable, it performs:
1. ML-KEM-768 + P-256 hybrid KEM key generation.
2. Sender encapsulation and recipient decapsulation.
3. Exact equality check of both derived shared secrets.
4. ML-DSA-65 key generation and valid-message signature verification.
5. Tampered-message rejection.

This is a runtime self-test callable by a browser harness; the repository CI currently validates its source contract, not execution of the external CDN modules. Until a real browser run records a successful result, the runtime cryptographic behavior remains **unverified**. The self-test does not enable PQ envelope messaging or persistent keys.


## Threat-intelligence update — structured lattice cryptanalysis (2026-12-01)

Anthropic has released AI-assisted research describing a quantum quasi-polynomial-time algorithm for certain structured module-lattice problems, including some Ring-LWE and Module-LWE instances. The result is asymptotic and exploits algebraic structure over power-of-two cyclotomic rings. The Cryptography Incident Review Group's initial assessment says that for current ML-KEM and ML-DSA parameter sets the estimated resource cost is vastly beyond practical reach; the asymptotic speedup is in the component degree n, while standardized ML-KEM/ML-DSA keep n=256 fixed and increase rank k.

**Decision:** retain the current named-standard implementation direction, but explicitly treat structured-lattice security as a monitored long-term risk. Do not disable or downgrade ML-KEM on the basis of this result, and do not claim unconditional quantum security. Do not substitute an unspecified "generic LWE" scheme. Add algorithm agility and mathematical diversity to the roadmap. Keep PQ messaging disabled until the existing lifecycle, trust, transcript, interoperability and independent-review gates pass.

A classical X25519 component in a hybrid profile is not post-quantum and remains independently vulnerable to a sufficiently capable Shor quantum computer. Hybrid security depends on the exact specified combiner and protocol; it is not achieved by simply concatenating secrets. PQ signatures require a separate ML-DSA/SLH-DSA lifecycle and trust model.

Full assessment: [AKSI-POSTQUANTUM-THREAT-UPDATE-ANTHROPIC-2026-12-01.md](AKSI-POSTQUANTUM-THREAT-UPDATE-ANTHROPIC-2026-12-01.md).

Primary external assessment: https://cirg.org/statements/1/
