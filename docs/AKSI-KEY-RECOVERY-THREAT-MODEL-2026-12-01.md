# AKSI Key Recovery — Threat Model and Design Gate

Date: 2026-12-01  
Status: DESIGN ONLY — no backup, restore, rotation, or revocation implementation is enabled.  
Scope: browser-held classical identity keys managed by `aksi-crypto-provider.js`. This document does not specify persistent ML-KEM/ML-DSA identity storage.

## 1. Current verified state

- Classical private `CryptoKey` objects are stored in IndexedDB and are expected to be non-extractable.
- Key creation/import uses a first-writer-wins IndexedDB transaction. A Chromium Playwright test exercises two independent pages racing creation against import, compares the winning public key, checks non-extractability, and verifies persistence after reload.
- There is no supported backup/export, restore/import-from-backup, key rotation, revocation, or recovery API.
- Browser profile loss, storage eviction, or manual IndexedDB deletion can therefore make the private key unavailable permanently.
- Same-origin script execution (including XSS or compromised dependencies) can invoke signing even when the private key is non-extractable. Non-extractability is not an XSS boundary.
- IndexedDB is not itself encrypted storage. The current provider's CryptoKey persistence is not a user-controlled encrypted backup.

## 2. Security goals

1. A backup file must never contain plaintext private-key material.
2. Restore must authenticate the complete backup before accepting key material.
3. Restored private keys must be imported as non-extractable and must pass a private/public correspondence check.
4. Wrong passwords, modified files, unsupported versions, malformed metadata, and algorithm/curve mismatches must fail closed.
5. Backup and restore must be explicit user actions. No silent plaintext fallback, cloud upload, telemetry, or automatic export.
6. Existing keys must not be overwritten silently during restore.
7. The UI must distinguish local storage protection, encrypted backup, sender authentication, and post-quantum capability; none implies the others.

## 3. Threats and limits

| Threat | Intended control | Residual limitation |
|---|---|---|
| Device/profile loss or IndexedDB deletion | User-held encrypted backup and tested restore | No backup means no recovery; forgotten backup password means no recovery |
| Backup file theft | Password-based KDF + authenticated encryption | Weak/reused password remains guessable offline; KDF cost must be calibrated |
| Backup tampering | AEAD authentication with versioned associated data | Does not prove who created the backup |
| Accidental restore over a live identity | Refuse overwrite by default; require explicit new identity or deliberate replacement flow | UI mistakes remain possible |
| Same-origin XSS / compromised dependency | CSP, dependency pinning, minimized script surface, security review | Browser JavaScript can still ask the provider to sign; non-extractability does not prevent misuse |
| Rollback to an old backup | External monotonic checkpoint or trusted peer policy | A standalone backup cannot reliably detect rollback by itself |
| Old key compromised | Rotation and signed revocation records | Revocation only works if peers receive and enforce the revocation |
| Browser storage eviction | Exportable encrypted backup under user control | Browser storage durability is not guaranteed |
| Password loss | Clear warning and recovery UX | There is no password reset that preserves secrecy without another recovery factor |

Out of scope for the first backup version: recovery against a malicious operating system, compromised browser binary, hardware compromise, coercion, or an attacker who controls the unlocked browser session.

## 4. Backup format requirements (proposal; not implemented)

Use a versioned, strict schema. Reject unknown critical fields, duplicate JSON keys where parser support permits, invalid lengths, unsupported algorithms, and oversized inputs before expensive KDF work.

The authenticated header should bind at least:
- format identifier and schema version;
- key identifier, key algorithm, curve/parameter set, key usages, creation time;
- public-key fingerprint and public JWK;
- KDF identifier and exact parameters;
- AEAD identifier, random salt, random nonce, and ciphertext length.

The authenticated ciphertext should contain the private-key representation plus any required non-secret metadata. The complete canonical header must be supplied as AEAD associated data. A SHA-256 fingerprint is an identifier/check, not proof of identity or trust.

### Cryptographic construction gate

- Use a well-reviewed password KDF supported by the target runtime. For a browser-only first version, PBKDF2-HMAC-SHA-256 is available through Web Crypto but is not memory-hard; parameters must be benchmarked on supported low-end devices and documented. Do not claim Argon2id unless a pinned, reviewed implementation is actually integrated.
- Use AES-256-GCM with a fresh cryptographically random 96-bit nonce for every encryption under a given key; use a fresh random salt per backup. Enforce strict bounds on KDF parameters to prevent malicious backup files from causing resource exhaustion.
- Derive a backup encryption key using domain-separated, versioned parameters. Never reuse the derived key for application data encryption.
- Do not invent a custom cipher, KDF, hybrid combiner, or key-wrapping scheme.
- Do not persist the password or derived key. Minimize plaintext key lifetime in JavaScript memory; acknowledge that JavaScript cannot guarantee zeroization.

The precise KDF parameters and envelope encoding are not finalized. They require test vectors, interoperability review, and a documented performance/security rationale before implementation.

## 5. Restore requirements

1. Parse and validate the bounded envelope before KDF execution.
2. Derive the decryption key from the user-entered password and authenticated KDF parameters.
3. Decrypt with AES-GCM using the exact canonical header as associated data. Any authentication failure must stop restore.
4. Validate key type, curve/algorithm, usages, JWK fields, key ID, and public-key fingerprint.
5. Import private key as non-extractable; verify that it signs a fixed domain-separated challenge accepted by the supplied public key.
6. If the key ID already exists, refuse by default. Never silently replace an existing identity.
7. Commit the restored record atomically; on transaction failure, leave the prior record unchanged.
8. Read back the committed record and verify non-extractability and correspondence before reporting success.
9. Add negative tests for wrong password, one-bit ciphertext/header tampering, malformed/oversized envelope, unsupported versions, mismatched key pair, duplicate key ID, quota/abort, and interrupted restore.
10. Test on supported browsers, separate profiles, reload, and a clean profile. Document what happens when storage is cleared after restore.

## 6. Rotation and revocation are separate protocol work

Backup/restore alone does not provide key rotation or revocation.

Before claiming either feature, define:
- immutable key version identifiers and a trusted identity-to-key binding;
- a rotation statement signed by the previous key and accepted only under explicit trust policy;
- recovery/compromise rotation when the previous key is unavailable (requires an independently authenticated recovery authority or out-of-band verification);
- signed revocation statements, reason/time, distribution, persistence, expiry, and peer-side enforcement;
- anti-rollback policy and behavior when peers are offline or have stale revocation state;
- tests for replay, downgrade, conflicting rotations, revoked-key acceptance, and loss of the old key.

A signature under a newly supplied key does not authenticate a real-world person. A self-signed revocation statement is not trustworthy unless its authority is already bound to the identity.

## 7. Release gates

Do not enable backup/restore or make recovery claims until all are true:
- format and threat model reviewed;
- cryptographic choices and parameters independently reviewed;
- deterministic test vectors and negative tests committed;
- browser integration tests pass on supported engines;
- restore is atomic and refuses overwrite;
- UI clearly explains password-loss and device-loss consequences;
- no plaintext fallback or secret telemetry exists;
- independent security review has no unresolved critical/high findings.

Do not enable persistent PQ identity or PQ messaging as part of this classical-key backup work. ML-KEM decapsulation keys and ML-DSA signing keys need their own format, lifecycle, interoperability vectors, trust binding, and independent review.

## 8. Current disposition

**No backup/recovery capability is implemented. No key recovery guarantee exists.**  
This document is a design gate and threat-model record, not a security certification or implementation claim.
