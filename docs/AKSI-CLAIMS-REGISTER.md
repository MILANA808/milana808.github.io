# AKSI Claims Register

**Status:** engineering draft, 2026-12-03.  
**Scope:** claims visible in the primary public repository. This register is not a certification and does not replace a complete repository-wide audit.

Statuses: **OK (bounded)** = implementation or test supports only the stated narrow claim; **QUALIFY** = true only with an explicit limitation; **REMOVE** = do not publish; **UNVERIFIED** = evidence has not been collected.

## Cryptography

| ID | Claim | Status | Approved wording / boundary |
|---|---|---|---|
| C1 | Decision Receipt uses Ed25519 | OK (bounded) | The receipt is signed with Ed25519. Signer trust requires an independently pinned fingerprint. A valid signature alone does not establish identity. |
| C2 | AKSI-VAI/1 uses Ed25519 and a non-extractable local key | OK (bounded) | The current browser path signs with Ed25519 and stores a non-extractable key through the shared provider. Same-origin script compromise can still invoke signing. |
| C3 | Browser Seal uses ECDSA P-256 | OK (bounded) | Explicitly label this path ECDSA P-256; do not call it Ed25519. |
| C4 | Node Seal uses SHA-256 and Ed25519 | QUALIFY | State the exact tested CLI path and require an independently pinned fingerprint for signer trust. Wrong-pin and metadata-tamper coverage remains incomplete. |
| C5 | RFC 8032 conformance | QUALIFY | Report the exact RFC known-answer vector(s) and strict-profile vector matrix actually run. Do not claim the entire RFC suite unless every vector is tested. |
| C6 | AKSI-PQ-COMMIT-v1 | QUALIFY | Non-standard experimental hash commitment only; not a post-quantum signature, KEM, or security guarantee. |
| C7 | “Hybrid Post-Quantum Attestation” | REMOVE | Prohibited product wording. |
| C8 | ML-KEM availability | QUALIFY | ML-KEM code is experimental and disabled in the active identity path; no post-quantum protection is provided. |
| C9 | Protocol seed contains post-quantum keywords | REMOVE | Do not seed the assistant with ambiguous algorithm keywords that imply availability. |
| C10 | `aksi-pq.js` protects keys | REMOVE | Describe it as an experimental envelope; do not market it as a protected key vault. |
| C11 | Non-extractable keys prevent theft | QUALIFY | Key material is not exportable through the CryptoKey API; XSS and compromised same-origin code may still request signatures. |
| C12 | Backend `/aksi/proof` proves identity | QUALIFY | It is a signer self-check, not independent identity authentication. |
| C13 | Persistent production server identity | UNVERIFIED | Do not claim persistence until live key mode and restart/rotation behavior are independently checked. |
| C14 | `/aksi/crypto/record-key` is a trusted key registry | REMOVE | It is a record/log endpoint unless proof of possession, durable storage, and independent trust validation are implemented. |
| C15 | JSON canonicalization is identical in JS, Node, and Python | UNVERIFIED | Do not claim RFC 8785/JCS conformance until shared cross-language vectors pass. |
| C16 | Strict Ed25519 profile | OK (bounded) | Strict libsodium-backed verification is integrated in the named Decision Receipt and AKSI-VAI paths. This does not cover every crypto path or formally verify the WASM/C implementation. |
| C17 | AES-GCM/PBKDF2 vaults are secure | QUALIFY | State the exact module and parameters; separate audit of KDF strength, nonce lifecycle, recovery, and XSS remains required. |
| C18 | “Unbreakable”, “proven secure”, or absolute system security | REMOVE | No such claim is supported. |

## AI, quantum, and training

| ID | Claim | Status | Approved wording / boundary |
|---|---|---|---|
| Q1 | AKSI Quantum is a simulator | OK (bounded) | Classical state-vector / circuit simulation; not a physical QPU. |
| Q2 | Quantum-like calibration gives an advantage | REMOVE | No advantage over a properly matched classical baseline has been established. Keep experimental or remove from MVP path. |
| Q3 | AKSI proves consciousness | REMOVE | No operational definition or evidence supports this statement. |
| Q4 | “First cryptographically signed AGI” | REMOVE | Not a verified AKSI capability or independently established priority claim. |
| Q5 | “First living quantum AI” | REMOVE | Unsupported. |
| Q6 | Training model is an AKSI neural network | QUALIFY | The report describes a small character-level one-hidden-layer MLP. Metrics are next-character prediction on a five-entry holdout, not factual accuracy, reasoning, or general intelligence. |
| Q7 | Confidence percentage in UI | QUALIFY | Do not show a truth-confidence percentage until calibration data, ECE, and held-out evaluation are published. |

## Mathematical and scientific evidence

| ID | Claim | Status | Approved wording / boundary |
|---|---|---|---|
| S1 | Polynomial Proof proves identities | OK (bounded) | Exact sparse-polynomial normalization over rational coefficients proves identities within the documented grammar. The JavaScript implementation is not formally verified. |
| S2 | Scientific foundations document | OK (bounded) | It describes a research map and explicitly does not claim a new discovery. |
| S3 | “Proved” in UI or docs | QUALIFY | Name the exact theorem, assumptions, checker/version, and evidence. A finite test only proves the tested cases. |

## Publication rule

A statement may use “proved” only when the exact proposition and proof boundary are named. Acceptable evidence is a machine-checked proof with assumptions, a reviewed mathematical proof, or a deterministic finite test described strictly as a test over its stated inputs. Hashes and signatures establish integrity/provenance under their trust assumptions; they do not establish mathematical correctness or factual truth.
