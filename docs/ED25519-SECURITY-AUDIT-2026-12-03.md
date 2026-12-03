# AKSI Ed25519 and cryptographic security audit

**Audit date:** 2026-12-03  
**Scope:** read-only source review of the public product repository and backend repository, plus one independent RFC 8032 test-vector experiment.  
**Product repository snapshot inspected:** `MILANA808/milana808.github.io`, source links resolved at commit `621712e00e94e4e9f065e27820e701c2a110b613`.  
**Backend snapshot inspected:** `MILANA808/Milana-backend`, source links resolved at commit `d2ab12c427c836a4295b89de7d3cfe45e16ae677`.  
**Status:** preliminary engineering audit; not a penetration test, formal cryptographic proof, certification, or complete review of every historical branch/deployment.

## Executive summary

AKSI contains real Ed25519 implementations using browser Web Crypto and Python's `cryptography` library. The Ed25519 primitive itself passed one independent RFC 8032 known-answer test in the audit environment. The main risks found are not a demonstrated break of Ed25519; they concern trust anchors, private-key lifecycle, inconsistent receipt formats, canonicalization, and the difference between self-verification and independent verification.

**No conclusion that the whole AKSI system is cryptographically secure is justified yet.** The product should not be used for high-value authorization, money movement, regulated secrets, or production identity until the critical findings below are fixed and independently tested.

## 1. Inventory of existing cryptographic work

### Product repository

| Path | Observed implementation | Current boundary |
|---|---|---|
| `aksi-crypto-provider.js` | Shared Web Crypto key provider; stores non-extractable private `CryptoKey` objects in IndexedDB; refuses plaintext fallback when IndexedDB is unavailable | Reduces plaintext JWK persistence; does not prevent same-origin malicious scripts from invoking signing |
| `tests/aksi-crypto-provider.test.js` | Tests non-extractable key storage, fail-closed behavior, consumer migration, and one Ed25519 legacy-key import/sign/verify case | Does not yet provide a complete RFC 8032 vector suite or adversarial protocol tests |
| `aksi-rec-core.js` | Ed25519 local signing and verification; migrates a legacy PKCS#8 key into the shared provider | Browser-local identity; depends on provider and browser origin security |
| `aksi-receipt.js` | Ed25519 Decision Receipt generation, verification, and chain checks | Currently accepts the public key embedded in the receipt when no external key is supplied; see Critical finding 1 |
| `aksi-vai-receipts.js` | AKSI-VAI/1 records signed with Ed25519; embeds public JWK in each record | Generates an extractable key in memory; no durable identity/trust anchor in this module |
| `tools/aksi-seal.mjs` | Node.js CLI: SHA-256 file digest, Ed25519 signature, domain-separated envelope, key fingerprint, optional expected fingerprint on verification | Strongest existing portable-signature foundation; verifier must be given the independently trusted fingerprint to authenticate signer identity |
| `tools/aksi-seal.test.mjs` | Tests key generation, file signing/verification, exact-byte SHA-256, canonical key ordering, and changed-file rejection | Does not yet test wrong pinned fingerprints, altered receipt metadata, or key-file permission behavior |
| `seal/aksi-seal-browser.js`, `seal/aksi-seal-browser.test.cjs` | Separate browser AKSI Seal path using ECDSA P-256, SHA-256 and a fingerprint trust pin | This browser Seal path is ECDSA, not Ed25519; it should not be conflated with the Ed25519 CLI |
| `aksi-seal.js`, `aksi-trust.js` | Product Seal and Trust Compiler use ECDSA P-256; product Seal's experimental hash commitment explicitly says it is not post-quantum | These are additional classical signing paths, not Ed25519 implementations or PQ algorithms |
| `trust/README.md`, `trust/TEST-VECTORS.md`, `trust/index.html` | Identity, delegation, scope, revocation, replay-protection design and browser prototype | Documentation explicitly says this is not a production authorization gateway |
| `aksi-pq.js` | Classical ECDH P-256 + ECDSA P-256 + HKDF + AES-GCM; persistent ML-KEM identity is disabled and PQ secret persistence is intentionally withheld | Not a post-quantum security guarantee; do not describe the classical mode as PQ |
| `aksi-trust-vault.js`, `matrix/crypto/vault.js`, `pi-crypto.js`, `protocol/graph-db.js` | AES-GCM vault/encryption variants using PBKDF2-SHA-256 | Multiple versions and KDF settings require consolidation and a separate vault audit |
| `ATTESTATION.md`, `ATTESTATION.json`, `proof/proof.json`, `DECISION-RECEIPT.md`, `AKSI-VAI.md`, `TECHNOLOGY.md`, `AKSI-SYSTEM-MAP.md`, `AKSI-2025-AUDIT.md`, `AKSI-OPEN-SOURCE-RESEARCH.md`, `AKSI-PROOF-PRODUCT.md`, `crypto/AKSI-SEAL-PRODUCT.md` | Historical claims, protocols, architecture notes, security boundaries, product definition | Documents describe different generations and must not be treated as proof that all capabilities are deployed |

### Backend repository

| Path / endpoint | Observed implementation | Current boundary |
|---|---|---|
| `app/core/crypto.py` | Python Ed25519 key generation/loading, signing, verification, DID from public-key fingerprint, SHA-256 payload seal | Key can be ephemeral; file persistence writes an unencrypted PEM; canonical JSON profile is custom |
| `main.py: GET /aksi/proof`, `app/api_phase1.py: GET /api/identity/proof` | Generates proof records with the active signer; the main proof route verifies with that same signer instance | Self-test, not independent identity verification |
| `app/middleware/aksi_seal.py` | Adds an Ed25519 seal to JSON responses under `/api/`, `/aksi/`, `/v1/` and `/v2/` | Recipients still need a pinned key; custom canonical JSON has no explicit version/domain prefix in this middleware path |
| `app/api_phase1.py` | Publishes DID/public key and signs agent registration certificates and handshakes | Agent public-key ownership is not proven by the server signing its registration certificate |
| `main.py: GET /aksi/seal/public` | Publishes active public key, DID and key ID | Publication alone does not establish that a client trusts the key |
| `main.py: POST /aksi/seal/verify` | Verifies using the server's currently active key | Not a general verifier for arbitrary externally trusted signers |
| `main.py: POST /aksi/crypto/record-key`, `GET /aksi/crypto/keys` | Hashes submitted public-key text and stores a record in process memory | No proof-of-possession, durable registry, or authentication dependency is visible on these route definitions |
| `backend/proof.py` | Separate SHA-256 + optional Ed25519 proof-record implementation | Uses a different environment variable and accepts the public key embedded in the proof; not a shared verifier contract |
| `tests/test_security_contract.py`, `tests/test_backend_contract.py` | Positive proof-signature test and signing-mode test | Current proof test checks a signature against the public key returned in the same response; it does not pin an expected identity or test hostile substitutions |
| `render.yaml`, `.env.example`, `README.md` | `AKSI_PRIVATE_KEY_B64` secret configuration and warning about ephemeral identity | Repository configuration does not prove that the live deployment secret has been set |

## 2. Findings

### CRITICAL — receipt verification can accept a self-selected signer key

In `aksi-receipt.js`, `verify(receipt, publicKeyOrHex)` falls back to `receipt.public_key` when the caller does not supply an expected public key. `verifyChain` calls `verify(r)` without a pinned key. Therefore a newly generated attacker key can sign a newly generated receipt and pass cryptographic verification. This proves only that the signature matches the public key packaged with that receipt; it does not prove that the signer is AKSI.

The same trust limitation appears in `aksi-vai-receipts.js`: the record contains its own public JWK, and verification imports that JWK from the record. The result should distinguish at least:
- `signature_valid`: signature mathematics checks out;
- `signer_key_fingerprint`: fingerprint of the key used;
- `signer_trusted`: key matches an independently configured trust anchor;
- `identity_status`: trusted, unknown, revoked, or expired.

Do not display a self-contained signature check as proof of signer identity.

### HIGH — server proof endpoint verifies with the same signer that created the proof

`GET /aksi/proof` calls `get_crypto().get_proof()`, then verifies the signature using `signer.verify_message(...)` on the same in-process key. This is a useful signing smoke-test. It is not an independent verification test and does not establish that a recipient can authenticate the server identity. A recipient must verify against a previously trusted public-key fingerprint or an authenticated key registry.

### HIGH — server signing identity may be ephemeral

`app/core/crypto.py` creates a new Ed25519 key if neither `AKSI_PRIVATE_KEY_B64` nor a persistent key file is present. The Render Blueprint declares `AKSI_PRIVATE_KEY_B64` as `sync: false`; that only requests a manually configured secret. It does not prove the secret exists in the live service. Until a live health response confirms `signing_key_mode=environment` or an appropriately protected persistent key mode, identity continuity remains unverified.

When the file path is used, the private key is written as an unencrypted PEM with no explicit restrictive mode in this code path. File permissions, ownership, disk persistence, backup, rotation and recovery need explicit controls. Prefer a secret manager/KMS/HSM where available; otherwise require restrictive directory/file permissions and a documented operational procedure. The current source creates a new key and does not persist it unless `AKSI_PRIVATE_KEY_B64`, `AKSI_KEY_DIR`, or `AKSI_PERSIST_KEYS=1` is configured; the live service's effective mode has not been inspected.

### HIGH — several receipt and key protocols coexist

The product contains multiple signing paths: Ed25519 Decision Receipt, AKSI-VAI receipt, recursive-core Ed25519, Node.js AKSI Seal, backend Ed25519 proof, plus ECDSA P-256 browser Seal and Trust Compiler paths. They differ in serialization, key storage, trust-anchor behavior, identity naming, and verification semantics. A successful test in one path must not be generalized to all others. The static proof metadata also explicitly refutes universal Ed25519 support in all browsers; feature detection and fail-closed behavior are required.

### HIGH — custom canonical JSON is not yet a cross-language conformance standard

Python `json.dumps(sort_keys=True, separators=...)`, JavaScript custom sorted-key serializers, and the Node CLI serializer are similar for ordinary JSON objects but are not a complete cross-language canonicalization specification for all JSON values. Number formatting, non-finite numbers, Unicode/key ordering, duplicate keys at parse time, and unsupported values need a normative profile and shared conformance vectors. Adopt RFC 8785 JCS or a narrowly defined typed encoding; reject values outside that profile.

### HIGH — key registry endpoint does not establish key ownership

The backend `/aksi/crypto/record-key` hashes the submitted public-key text and appends a record to an in-memory list. The visible route does not verify a proof-of-possession signature, authenticate the registrant, bind the key to an independently authenticated identity, persist the registry, or define revocation/rotation. A hash of a public key is not proof that the submitter controls its private key.

### MEDIUM — browser non-extractable keys are not hardware-backed custody

The shared provider stores non-extractable CryptoKey objects in IndexedDB and refuses plaintext fallback. This is an improvement over keeping private JWKs in localStorage. However, non-extractable does not stop same-origin XSS or malicious dependencies from asking the browser to sign. IndexedDB is not a hardware security module and does not itself protect against a compromised browser profile. Apply a strict CSP, minimize third-party scripts, pin dependencies, and consider WebAuthn/platform-backed credentials or server-side KMS for high-value signing.

### MEDIUM — Ed25519 is not post-quantum

Ed25519 is a classical elliptic-curve signature scheme. The project must not claim quantum resistance for Ed25519. Any post-quantum profile must use standardized, maintained implementations such as ML-DSA for signatures and a separately specified key-establishment design; do not combine primitives in an ad hoc hybrid.

### MEDIUM — vault parameters are inconsistent

The browser vault variants use PBKDF2-SHA-256 with different iteration counts (including 120,000 and 150,000), and one path accepts a passphrase as short as four characters. This needs a separate password-based encryption review, stronger passphrase policy, versioned KDF parameters, migration behavior, and test vectors. AES-GCM nonce uniqueness and authenticated metadata must be tested across every vault implementation.

## 3. Independent experiment performed

RFC 8032, Ed25519 Test 1 (empty message) was checked using Python's installed `cryptography` implementation:

- public key matched the RFC vector exactly (32 bytes);
- signature matched the RFC vector exactly (64 bytes);
- a one-byte mutation of the signature was rejected.

Result: **PASS for this single known-answer vector and local library build.** This does not test AKSI receipt canonicalization, browser behavior, backend deployment, key storage, side channels, or the complete Ed25519 implementation space.

## 4. Standards and references

- RFC 8032 — EdDSA / Ed25519 algorithm description and test vectors: https://www.rfc-editor.org/rfc/rfc8032
- NIST FIPS 186-5 — Digital Signature Standard, including EdDSA: https://csrc.nist.gov/pubs/fips/186-5/final
- NIST FIPS 204 — ML-DSA post-quantum digital signature standard: https://csrc.nist.gov/pubs/fips/204/final
- OWASP HTML5 Security Cheat Sheet — IndexedDB and client-side secret-storage limits: https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html
- RFC 8785 — JSON Canonicalization Scheme: https://www.rfc-editor.org/rfc/rfc8785

## 5. Required acceptance plan

1. **One verifier contract:** separate signature validity from signer trust; require an externally trusted key/fingerprint for identity claims.
2. **RFC 8032 suite:** run all Ed25519 test vectors in Python, Node.js and browser Web Crypto where supported; record runtime/library versions.
3. **Negative tests:** modified message, signature, public key, algorithm label, key ID, receipt version, chain parent, duplicate/ambiguous JSON fields, malformed base64/hex, truncated and oversized inputs.
4. **Trust-anchor tests:** unknown key must not be reported as trusted; wrong pinned fingerprint must fail; revoked and expired keys must fail; key rotation must preserve verifiable history.
5. **Cross-runtime canonicalization:** shared vectors for Russian/Unicode text, supplementary-plane characters, integer and fractional numbers, negative zero, nested arrays/objects, and boundary values.
6. **Server lifecycle:** verify stable key mode on the live deployment; test restart continuity, rotation, revocation, backup and recovery. Do not expose private material in logs or health responses.
7. **Key registry:** authenticated enrollment, proof of possession, durable storage, identity binding, rate limits, revocation and append-only audit events.
8. **Browser threat model:** CSP, dependency pinning, XSS tests, origin isolation, legacy-key migration and user-visible key identity/fingerprint confirmation.
9. **Independent review:** have a cryptography/security specialist review the protocol and implementation before high-value production use.

## 6. Claims allowed today

- AKSI contains working Ed25519 signing/verification code paths.
- One RFC 8032 Ed25519 known-answer vector passed in the audit environment.
- The Node.js AKSI Seal CLI provides a useful local file-signing foundation and supports expected-fingerprint checking.
- The shared browser key provider uses non-extractable CryptoKey persistence in IndexedDB where supported.

## 7. Claims not justified today

- “AKSI is cryptographically unbreakable” or “proven secure.”
- “Every AKSI receipt proves the real identity of its signer.”
- “The live backend always retains the same signing identity.”
- “The browser key store is protected against XSS or device compromise.”
- “Ed25519 is post-quantum.”
- “The full product has been independently audited or formally verified.”

## Follow-up remediation after the audited snapshot

After this audit snapshot, PR [#361](https://github.com/MILANA808/milana808.github.io/pull/361) was merged to `main` at commit `561b82e4fe035b16e4ddb6703182f83f24446cc7`. It fixes the Decision Receipt verifier's trust-labeling issue: verification now distinguishes mathematical signature validity from signer trust, requires an independently supplied SHA-256 fingerprint for a trusted-signer result, updates the offline verifier UI, makes generated/imported Decision Receipt private keys non-extractable, hardens hex parsing, and adds RFC 8032 / trust-anchor regression tests. All eight workflows on the exact PR head passed before merge.

This remediation applies to the Decision Receipt path only. The separate AKSI-VAI receipt path, backend key registry, backend deployment key continuity, canonicalization profile, and broader key lifecycle remain open audit items. The findings above describe the source snapshot identified at the top of this document; use the follow-up note when assessing current `main`.

A second follow-up, PR [#362](https://github.com/MILANA808/milana808.github.io/pull/362), was merged at commit `f7a22321aa1a840a0b327e19134806c2ed28465c`. It applies the same trust distinction to AKSI-VAI/1, moves its signing identity to the shared non-extractable Ed25519 provider in IndexedDB, and adds continuity/tamper/trust-chain tests. All eight workflows on the exact PR head passed before merge.
