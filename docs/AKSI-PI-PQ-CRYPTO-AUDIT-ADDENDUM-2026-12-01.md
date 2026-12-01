# AKSI Pi / PQ Crypto Audit — Addendum (2026-12-01)

Scope: follow-up source review of `aksi-pq.js` and `aksi-seal.js` on branch
`aksi/pi-pq-crypto-audit-0.1`, after the initial audit PR was prepared.

## Additional findings

### A-11 — ML-KEM key lifecycle is not implemented end-to-end (BLOCKER)

Observed:
- `ensureIdentity()` persists only classical ECDH/ECDSA CryptoKeys.
- The resulting identity explicitly sets `pq: null`; the public pack publishes `pqPub: null`.
- `open()` rejects an envelope with `pqCt` because no persistent `me.pq.secretKeyB64` exists.
- The module contains ML-KEM helper functions and conditional encapsulation code, but no complete persistent recipient ML-KEM identity lifecycle.

Impact:
- This is not a usable two-party post-quantum messaging implementation.
- Do not advertise ML-KEM support or hybrid PQ messaging in the UI/product status.

Required before enabling:
- Generate and persist recipient decapsulation key material using an authenticated encrypted vault with recovery/rotation policy.
- Verify key lengths and exact ML-KEM-768 API contract; run NIST known-answer/interoperability tests.
- Test sender encapsulation and receiver decapsulation across separate browser contexts and after reload.
- Bind recipient public-key fingerprint and identity to an authenticated trust mechanism.
- Do not treat decapsulation success/failure as sender authentication. ML-KEM implicit rejection can yield a different secret rather than throwing.

### A-12 — Sender identity is self-asserted by the envelope (BLOCKER)

Observed in `open()`:
- The verifier imports `envelope.fromEcdsa` directly from the same untrusted envelope.
- It verifies the signature over `JSON.stringify(header)` and ciphertext, but does not compare the supplied public key/fingerprint with a previously trusted sender identity.
- The signed `header.from` value is not cryptographically bound to a trusted key registry or authenticated key-verification step.

Impact:
- A valid signature proves only that the holder of the private key corresponding to the embedded public key signed these bytes.
- It does not prove that the signer is the person/device named by `header.from`.
- An attacker can create a new keypair, put a victim's claimed DID in the header, and sign using the attacker's own key; a verifier that accepts the embedded key without trust lookup can report a valid signature while misattributing the sender.

Required before claiming authenticated E2E identity:
- Establish and persist trusted sender-key bindings (out-of-band verification, signed directory, or another explicit trust model).
- Verify the key fingerprint and DID binding before displaying a verified sender.
- Separate `signatureValid` from `senderAuthenticated` in the API and UI.
- Add a spoofed-DID regression test.

### A-13 — Envelope signature does not cover the complete serialized envelope (HARDENING)

Observed:
- The ECDSA signature covers the serialized header and ciphertext only.
- It does not directly cover the ephemeral ECDH public key, KDF salt, GCM nonce, AAD bytes, or ML-KEM ciphertext.
- AES-GCM authentication and key derivation will reject many altered fields during decryption, but the signature is not a canonical signature over the full envelope/transcript.

Required:
- Define a canonical, versioned transcript that binds protocol/version, sender and recipient key fingerprints, ephemeral classical key, KEM algorithm and ciphertext, KDF parameters/salt, AEAD algorithm/nonce/AAD, and ciphertext.
- Sign the transcript (or a collision-resistant digest of its canonical encoding).
- Add mutation tests for every field and reject unknown/duplicate fields and unsupported versions.

### A-14 — Experimental hash commitment is not a PQ signature or a standardized commitment

Observed in `aksi-seal.js`:
- `pqCommitment()` uses SHA-256/SHA-512 with a random salt and repeated hashing.
- The manifest and banner explicitly label it as experimental and not post-quantum; the actual signer is ECDSA P-256.
- The field name `pq` and algorithm label `AKSI-PQ-COMMIT-v1` may still be misread by downstream consumers if they ignore the note.

Required:
- Rename the field/algorithm to a neutral name such as `experimentalHashCommitment` in a future schema version.
- Keep the signature algorithm explicitly `ECDSA-P256-SHA256` until ML-DSA or SLH-DSA is actually integrated.
- Add tests that downstream status and product claims never infer PQ status from the presence of a hash commitment.

## Standards and implementation notes

- NIST FIPS 203 defines ML-KEM as a key-encapsulation mechanism; it establishes a shared secret and does not authenticate the peer identity by itself.
- The @noble/post-quantum API documentation describes `ml_kem768.keygen()`, `encapsulate(publicKey)`, and `decapsulate(cipherText, secretKey)`; decapsulation can return a different secret for an unrelated ciphertext under implicit rejection. Pin and test the exact dependency version actually shipped by AKSI.
- A hybrid construction must use a specified combiner and bind relevant transcript/public-key context. Do not invent a concatenation-based hybrid and label it standardized.

## Current disposition

- PQ messaging: **NOT IMPLEMENTED / DO NOT ENABLE**.
- Authenticated sender identity in `aksi-pq.js`: **NOT ESTABLISHED** by the embedded-key signature alone.
- `aksi-seal.js`: classical ECDSA signature plus experimental hash commitment; **NOT POST-QUANTUM**.
- This addendum is a source-level audit finding, not an independent cryptographic certification.

### A-15 — Vault status could falsely report PQ enabled (FIXED IN AUDIT BRANCH)

Observed:
- The old aksi-vault.js status expression treated the mere presence of the AKSI_PQ JavaScript object as proof that the vault was PQ-enabled.
- The vault stores records as plaintext when put() / learn() is called without a non-empty password. IndexedDB does not encrypt these records automatically.

Change:
- pq is now hard-coded false in vault capability status until an actual PQ-enabled storage/message path exists.
- pqRuntimeAvailable separately reports only that the PQ JavaScript module is present.
- Status now reports encryptedEntries and plaintextEntries among the most recent 500 listed entries, and states the password requirement.
- Added tests/aksi-vault-status.test.cjs to npm test.

### A-16 — Real-browser primitive execution (PASSED IN CI; NARROW SCOPE)

Evidence:
- GitHub Actions AKSI Quality job on commit e7ad848e961f0668046838519a171ff18b09bbd6 ran Playwright Chromium 145.0.7632.6.
- Output: ok: true, kemSecretMatch: true, signatureValid: true, tamperRejected: true.
- The test loads the pinned Noble 0.7.1 modules, performs ephemeral ML-KEM-768 + P-256 hybrid KEM key generation/encapsulation/decapsulation, and exercises ML-DSA-65 sign/verify plus altered-message rejection.

Boundary:
- This is a primitive smoke test in one headless Chromium context. It is not a two-party browser messaging test, persistence/reload test, interoperability test, independent cryptographic audit, constant-time assessment, or production-readiness certification.
- The new vault regression tests were added after this successful browser run and must pass in the next CI run.
### A-17 — `open()` previously conflated signature validity with sender authentication (FIXED IN AUDIT BRANCH)

Observed:
- After verifying a signature using the public key embedded in the same envelope, `open()` returned `verified: true`.
- Because no trusted sender-key directory/binding is checked, this proves only that the envelope signature verifies under the included key. It does not authenticate the claimed sender DID.

Change:
- Successful classical decryption now returns `signatureValid: true`, `senderAuthenticated: false`, `verified: false`, and `hybrid: false`.
- Added tests/aksi-pq-sender-auth-status.test.cjs and included it in npm test.
- Sender authentication remains unimplemented; do not display a verified-person/verified-sender claim based on this signature alone.

### A-18 — Crypto dashboard marked a disabled PQ module as active (FIXED IN AUDIT BRANCH)

Observed:
- The dashboard's module indicator used `!!window.AKSI_PQ`, which only proves that the JavaScript object was loaded. It does not prove that PQ messaging, persistent keys, or hybrid encryption are enabled.
- The Web Crypto row used the label “Production”, which overstated the assurance level of this application implementation.

Change:
- The dashboard now renders the PQ layer as disabled rather than green merely because the module object exists.
- The Web Crypto row now identifies the algorithms as standard primitives while explicitly stating that the application has not been independently audited.

### A-19 — Open UI displayed an unauthenticated sender claim without qualification (FIXED IN AUDIT BRANCH)

Observed:
- The Open action displayed `from: r.header.from` after verifying a signature against the public key embedded in the same envelope.
- Without a trusted key binding, this is a claimed sender identifier, not an authenticated identity.

Change:
- The UI now labels the value `claimedFrom` and exposes `signatureValid`, `senderAuthenticated`, and `verified` separately.
- Added regression assertions to `tests/aksi-pq-sender-auth-status.test.cjs`.


### A-20 — Key lifecycle controls are incomplete (BLOCKER)

Observed in `aksi-crypto-provider.js`:
- The provider can create, import, retrieve, sign with, and verify using classical ECDSA key pairs.
- Private CryptoKeys are re-imported as non-extractable and persisted in IndexedDB. This is a useful restriction, but it is not a user-controlled encrypted backup or recovery mechanism; same-origin script execution can still invoke signing.
- The public API has no explicit key deletion, rotation, revocation, backup, restore, or recovery operation. There is also no key-version history or signed revocation record.

Observed in `aksi-pq.js`:
- ML-KEM / ML-DSA secret keys are held only in the in-memory session identity created by `createPqSessionIdentity()`.
- A page reload loses that PQ session identity. It is intentionally not persisted, and the public pack clears/omits PQ public-key advertisement.

Impact:
- AKSI currently has no complete user-operable key lifecycle. A non-extractable key can become unavailable if browser storage is cleared or the device/profile is lost; there is no supported recovery path.
- Rotation and revocation cannot be represented or enforced consistently across peers.
- Do not claim recoverable identity, managed key rotation, revocation, or persistent PQ identity.

Required before enabling persistent identities:
- Define a threat model and explicit recovery policy (including what happens when the password/device is lost).
- Add atomic, concurrency-safe key creation/import and key-version metadata.
- Add authenticated rotation and revocation semantics, including peer notification and rejection of revoked key versions.
- Design encrypted export/backup and restore with authenticated integrity, anti-rollback considerations, and recovery tests. Never silently fall back to plaintext key export/storage.
- Test across separate browser profiles, reloads, storage deletion, interrupted writes, and concurrent tabs.

### A-21 — Vault statistics now scan the complete object store (FIXED IN AUDIT BRANCH)

Observed:
- The prior status implementation called `list(500)`, so its counts described only the newest 500 entries while the status presentation could be interpreted as totals.

Change:
- `entryStats()` now walks the complete IndexedDB object store with a cursor and separately counts total, encrypted, and plaintext records.
- If the cursor/transaction fails, status returns null counts and a `statsError` rather than reporting false zeroes.
- The status note explicitly says that counts scan all stored entries and that records remain plaintext unless a non-empty password is supplied to `put()` / `learn()`.

Boundary:
- The current regression test checks source-level invariants; it is not a behavior-level IndexedDB integration test with more than 500 records. Add that runtime test before treating the count behavior as fully validated.

### A-22 — Crypto provider concurrent import/create race (FIXED IN AUDIT BRANCH)

Observed:
- `getKeyPair()` serializes concurrent retrieval/creation per key id through its `pending` map.
- `importKeyPair()` previously did not use the same per-id lock. It checked for an existing record and then wrote; a concurrent `getKeyPair()` could observe no record and generate/store a different key pair for the same id.

Impact:
- Concurrent import and creation can overwrite one another and return different key material to callers that believe they are using the same stable key id.
- This is a key-consistency and reliability defect; it can also invalidate signatures or identity continuity. It is not evidence of private-key disclosure.

Change:
- Both `getKeyPair()` and `importKeyPair()` now use the same per-id pending-operation lock.
- The first operation for an id wins; concurrent callers await and receive the same stored/cached key pair rather than racing a second write.
- Existing stored-key loading is factored into one helper so both paths apply the same non-extractable-key check and legacy cleanup.
- Extended `tests/aksi-crypto-provider.test.js` with concurrent import-first and create-first regression cases. These run through the repository's existing npm test script.

Boundary:
- The lock is in-memory and coordinates callers in one JavaScript realm only. It does not provide a cross-tab distributed lock; IndexedDB transaction-level coordination across tabs still needs dedicated testing.


### A-23 — Imported public and private keys were not checked as a matching pair (FIXED IN AUDIT BRANCH)

Observed:
- `importKeyPair()` imported the supplied private JWK and public JWK independently and persisted them without proving that they belonged to the same key pair.
- Both JWKs could be individually valid while representing unrelated keys. Signatures created with the stored private key would then fail verification with the stored public key; callers could mistakenly treat the imported identity as valid.

Change:
- Before persistence, the provider now signs a fixed domain-specific consistency challenge with the imported private key and verifies it with the imported public key.
- The signing algorithm is selected from the key algorithm (`Ed25519` or ECDSA/SHA-256) unless explicitly supplied in options.
- Added a regression test that supplies a valid private key and an unrelated valid public key and expects import to fail.

Boundary:
- This check proves correspondence of the imported pair, not ownership of a real-world identity, trust in the key source, or secure recovery/rotation. It is not a substitute for sender-key authentication.


### A-24 — IndexedDB key creation could overwrite an existing key from another tab (FIXED IN AUDIT BRANCH; MULTI-TAB RUNTIME TEST PENDING)

Observed:
- The provider's per-id pending map coordinates operations only within one JavaScript realm.
- Both creation and import previously persisted with put(), which replaces an existing record. Two tabs with independent in-memory locks could therefore race and overwrite the same key id.

Change:
- Replaced unconditional put() with putEntryIfAbsent().
- The helper performs a read followed by add() in one IndexedDB readwrite transaction. IndexedDB serializes overlapping readwrite transactions on the same object store across connections, so a later transaction observes the first committed record rather than replacing it.
- If a record already exists, the losing caller loads the persisted winner. The importing caller must also prove that the requested public-key material matches the winner; a different key is rejected rather than silently treated as imported.
- Added a source regression test asserting the readwrite/get/add contract and that unconditional provider writes are absent.

Validation boundary:
- The existing Node fake IndexedDB does not model transaction scheduling across independent browser tabs. The source regression test does not prove browser-level cross-tab behavior.
- Added a Playwright Chromium integration test with two independent pages in one browser context (separate JavaScript realms, shared origin-scoped IndexedDB). It races first-use creation against imported-key registration for one id, checks that the winner persists and that a conflicting import is rejected (or, if import wins, that both pages observe exactly that imported key), verifies non-extractability, then reloads a page and checks persistence.
- A prior CI run on commit `4712289...` passed the earlier cross-page scenario. The strengthened conflict-rejection assertion added in the current follow-up commit still requires a successful CI run before it can be counted as passing evidence.
- Also test transaction abort, quota exhaustion, blocked upgrades, and browser storage eviction.

### A-25 — Interrupted legacy-key cleanup is retryable; partial migration is not success

Observed:
- Key creation/import persists the new non-extractable CryptoKey in IndexedDB before cleanupLegacy() removes old localStorage private-key material.
- If any localStorage cleanup operation throws, the API rejects even though the new IndexedDB record may already have committed.
- The next getKeyPair() call re-reads the persisted record and attempts legacy cleanup again. This behavior should be preserved: silently returning a usable key while plaintext legacy material remains would weaken the migration guarantee.

Validation added:
- A regression test injects a one-time localStorage.removeItem() failure after the old record has already had its private JWK field removed.
- It asserts that the first call rejects, the new IndexedDB key remains stored, the old standalone private-key item remains until cleanup succeeds, and a retry completes cleanup without generating/replacing the persisted key.
- The test also checks that unrelated legacy metadata survives the partial update.

Boundary:
- This is a deterministic provider-level failure-injection test using the repository's fake IndexedDB. It does not simulate browser process termination, storage quota exhaustion, device loss, or browser-profile migration.
- A successfully stored key with incomplete legacy cleanup must be treated as a pending migration, not as a completed migration.

### A-26 — Integrity rotation previously switched the active-key pointer before key persistence (FIXED IN AUDIT BRANCH)

Observed:
- integrity/index.html wrote the new key identifier to localStorage before calling the shared provider to create or retrieve the replacement CryptoKey.
- If IndexedDB key creation failed, the active pointer had already moved away from the previous identity. The old key record remained, but the application no longer selected it by default.

Change:
- Rotation now creates/persists the replacement key first and only then updates the active-key pointer.
- If key creation fails, the old pointer is untouched.
- If pointer persistence fails after key creation, the replacement key may remain as an unused orphan, but the previous pointer remains selected. The app reports that the key exists but activation did not complete.
- Added a regression assertion that the provider call occurs before the active-pointer write.

Boundary:
- The new regression is source-order based. It verifies the dangerous ordering is absent, but it is not yet a full browser fault-injection test of IndexedDB failure and localStorage quota failure during rotation.
- Rotation here is local identity selection only. It does not publish authenticated key-rotation statements, notify peers, revoke old keys, or provide recovery/backup.

### A-27 — Provider signing defaults did not follow Ed25519 keys (FIXED IN AUDIT BRANCH)

Observed:
- sign() defaulted to ECDSA/SHA-256 even when the stored private CryptoKey was Ed25519. Callers could avoid the mismatch only by passing signAlgorithm explicitly.
- verify() also defaulted to ECDSA and required callers to supply the matching import/sign algorithms for Ed25519 public JWKs.

Change:
- Signing parameters are now derived from the actual CryptoKey algorithm unless the caller explicitly supplies signAlgorithm.
- Verification import parameters are inferred from the public JWK type/curve when opts.algorithm is absent: OKP/Ed25519 or EC with its named curve.
- Unsupported key types fail closed rather than silently falling back to ECDSA.
- Added regression tests for default Ed25519 sign/verify, tamper rejection, and ECDSA-P256 default behavior.

Boundary:
- Explicit caller-provided signAlgorithm and algorithm overrides remain supported; callers must ensure these overrides match their key material.
- This fixes provider defaults for Ed25519 and ECDSA. It does not establish key ownership, sender identity, certificate trust, or post-quantum signatures.


### A-28 — Importing a different key under an occupied key id was silently accepted (FIXED IN FOLLOW-UP AUDIT COMMIT; CI PENDING)

Observed:
- `importKeyPair(id, privateJwk, publicJwk)` returned a cached, pending, or already-persisted pair for `id` without checking whether the caller's supplied key was the same key.
- A caller could therefore believe a replacement/recovery key had been imported while AKSI continued using the previous key. This was especially ambiguous during concurrent first-use creation in another tab.

Change:
- The supplied private/public JWK pair is now validated before consulting the cache or pending operation.
- The provider compares public-key material (key type/curve and public coordinates or RSA modulus/exponent) with the key already bound to the identifier.
- Re-importing the same key is idempotent. Importing a different key under an occupied identifier fails closed with an explicit conflict error.
- The cross-tab Playwright test now accepts only two safe outcomes: the imported key wins and both pages observe it, or creation wins and the conflicting import rejects. It no longer treats silent substitution as success.
- Added regression tests for same-key idempotence, conflicting-key rejection, and concurrent create/import behavior.

Boundary:
- This does not implement key replacement, rotation, backup, or recovery. A new key requires a new identifier and a separately designed authenticated rotation/migration procedure. Existing callers that expected import to overwrite or silently reuse an occupied identifier must be reviewed.
- This change is source-reviewed but its new tests have not yet been confirmed by CI at the time of this addendum update.


### A-29 — Empty key store was reported as non-extractable (FIXED IN FOLLOW-UP AUDIT COMMIT; CI PENDING)

Observed:
- `status()` calculated `nonExtractable` as `unsafeStoredKeys === 0`. That made an empty IndexedDB key store report `nonExtractable: true`, although no key had been inspected.

Change:
- `nonExtractable` is now true only when at least one key is stored and every stored key passes the extractability check.
- Added a regression test for the empty-store state.

Boundary:
- This status field reports the extractability property observed on stored private-key entries. It is not a general security score, proof of key authenticity, protection from same-origin XSS, or certification of the storage implementation.


### A-30 — Stored-key status checked extractability but not private signing-key semantics (FIXED IN FOLLOW-UP AUDIT COMMIT; CI PENDING)

Observed:
- The provider previously treated any stored object with `extractable === false` as a safe private key.
- A malformed/corrupt record could contain a non-extractable public CryptoKey or a key without the expected signing algorithm/usages. Status could count it as safe even though it was not a usable private signing key.

Change:
- Stored entries are now accepted only when the key is a private CryptoKey, non-extractable, uses ECDSA or Ed25519, and includes the `sign` usage.
- The same predicate drives status reporting and key retrieval. Invalid entries fail closed.
- Added a regression test that seeds a public CryptoKey in the private-key field and verifies status flags it and retrieval rejects it.

Boundary:
- This validates CryptoKey metadata and expected use; it does not prove that the key was generated by AKSI, belongs to a trusted person/device, or is resistant to same-origin script execution.
