# AKSI cryptography audit — π salt and post-quantum paths
**Date:** 2026-12-01  
**Scope:** `pi-crypto.js`, `aksi-vault.js`, `aksi-pq.js`, `aksi-ciphersuite.js`, `aksi-seal.js`, `crypto/index.html`.

## Executive conclusion

- The former PiFractalCrypto v1 salt was deterministic: it was derived from SHA-256(password), transformed through trigonometric functions involving π, then XORed with digest bytes. Reusing the same password therefore reused the same salt. π and floating-point transforms do not add secret entropy or post-quantum resistance.
- PiFractalCrypto v2 now generates a fresh 16-byte salt with WebCrypto CSPRNG for every encryption and stores it in the versioned ciphertext. AES-GCM still uses a fresh 12-byte IV. v1 ciphertexts remain decryptable through a legacy-only derivation path.
- The Cipher Suite previously treated successful import of an ML-KEM JavaScript module as evidence that the suite was hybrid-PQ. Its self-encryption path still derived its key only from P-256 ECDH. It could therefore set a misleading `pq/hybrid` status without using an ML-KEM shared secret. The suite now reports classical-only until a real, tested hybrid protocol is integrated.
- `aksi-pq.js` does not currently provide a complete persistent ML-KEM identity lifecycle. The public identity deliberately advertises `pqPub: null`; no local persistent PQ secret key is available to decrypt an ML-KEM envelope. This remains experimental/disabled, not production PQ encryption.
- `aksi-seal.js` uses ECDSA P-256 for its signature. Its custom SHA-256/SHA-512 commitment is not ML-DSA, SLH-DSA, ML-KEM, or a standardized post-quantum construction.

## A-09 — PiFractalCrypto v1 deterministic salt

**Severity:** Medium for password-encrypted vault entries  
**Before:** `_generatePiSalt(password)` computed SHA-256(password), mapped digest bits through sin/cos with π, encoded four float32 values, and XORed digest bytes. The resulting salt was deterministic for a given password. This does not meet the normal unique-random-salt design for password-based key derivation and provides no additional entropy. It also reveals whether two ciphertexts use the same password-derived salt.

**Change:** new encryption uses format v2:
`version(1) || randomSalt(16) || randomIV(12) || AES-GCM ciphertext+tag`.
The key is derived with PBKDF2-HMAC-SHA-256 and the stored random salt. v1 is decrypt-only for backward compatibility. The product name retains π, but π is now explicitly described as a theme/domain label, not a source of entropy or a security primitive.

**Tests:** two encryptions of the same plaintext with the same password must have different salts; v2 round-trip succeeds; ciphertext tampering fails; legacy v1 ciphertext decrypts.

## A-10 — False-positive PQ status in Cipher Suite

**Severity:** High for security claims; no evidence that the affected self-encryption path was actually PQ-protected  
**Before:** the suite marked `s.pq=true` when an external ML-KEM module imported successfully. But `encryptToSelf` used only P-256 ECDH to derive the AES-GCM key. The output's `hybrid` field could therefore be true without a PQ secret contributing to the key.

**Change:** suite status is explicitly classical-only; ML-KEM availability alone cannot set a hybrid flag. A regression test checks the status, advertised KEM list, and self-encryption envelope.

## Current PQ implementation status

| Capability | Current evidence | Status |
|---|---|---|
| PiFractalCrypto | PBKDF2-HMAC-SHA-256 + AES-256-GCM; random v2 salt | Classical symmetric encryption; not PQ |
| `aksi-pq.js` ML-KEM-768 | Experimental dynamic import; no persistent local PQ identity/key lifecycle | Disabled/incomplete |
| Cipher Suite | P-256 ECDH, ECDSA, AES-GCM; no PQ secret used by self-encryption | Classical-only |
| Product seal | ECDSA P-256 plus custom hash commitment | Classical-only |
| PQ digital signature | No ML-DSA or SLH-DSA integrated into the product seal | Not implemented |

## Recommended target design

1. Use a maintained implementation of NIST FIPS 203 ML-KEM-768 for key establishment. Do not write a custom lattice/KEM primitive.
2. If a hybrid design is required, use a specified and reviewed hybrid construction (for example a maintained library's named ML-KEM + P-256/X25519 preset), not an ad-hoc concatenation of secrets. Bind the transcript, both public keys, KEM ciphertext, protocol version, roles and algorithm identifiers through the prescribed combiner/KDF.
3. Use a fresh independent CSPRNG salt as required by the KDF. π can be included as a public protocol/domain-separation label only; it must not be described as entropy or as a source of quantum resistance.
4. Use AES-256-GCM with strict nonce uniqueness under each derived key and authenticate the complete canonical envelope header as AAD.
5. For post-quantum signatures, integrate FIPS 204 ML-DSA or FIPS 205 SLH-DSA. ML-KEM is a KEM, not a signature. A classical ECDSA signature does not become PQ because an ML-KEM secret also protects confidentiality.
6. Authenticate the recipient's PQ public key and key identity. KEM encapsulation alone does not authenticate the peer.
7. Pin and self-host dependencies, lock exact integrity hashes, test known-answer vectors, cross-implementation interoperability, malformed inputs, replay/tampering, and browser persistence. A JavaScript library is not automatically constant-time or independently audited.
8. Keep PQ mode disabled until the full sender/receiver lifecycle, key rotation/revocation, authenticated identity binding, and independent verification are demonstrated.

## Important boundaries

- A random salt is public and does not need to be secret. Its purpose is uniqueness, not entropy added to the password.
- A strong salt does not rescue a weak password. PBKDF2 is compute-hard but not memory-hard; evaluate Argon2id where runtime compatibility and threat model permit. Benchmark any KDF settings on supported devices.
- AES-256-GCM is a symmetric primitive; the “post-quantum” property of a complete protocol depends on key establishment and authentication, not on the π label.
- IndexedDB is not an encrypted vault by itself. In `aksi-vault.js`, an empty password stores plaintext.
- This audit is code review plus regression tests, not an independent cryptographic audit or certification.

## References

- NIST FIPS 203 (ML-KEM): https://csrc.nist.gov/pubs/fips/203/final
- NIST FIPS 204 (ML-DSA): https://csrc.nist.gov/pubs/fips/204/final
- NIST FIPS 205 (SLH-DSA): https://csrc.nist.gov/pubs/fips/205/final
- NIST PQC project: https://csrc.nist.gov/Projects/Post-Quantum-Cryptography
- noble-post-quantum project and API/security notes: https://github.com/paulmillr/noble-post-quantum
- OWASP Password Storage Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
