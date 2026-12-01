# AKSI engineering audit — 2026-12-01

**Repository:** `MILANA808/milana808.github.io`  
**Audited ref:** `main`  
**Audited commit:** `b9b683313c31b397c23065ba02c252d44caa091d`  
**Audit type:** source-level review of selected critical paths; not a full penetration test or full route-by-route product certification.

## Executive summary

AKSI has real browser-side modules, a task kernel, an agent orchestrator, semantic/evidence utilities, a local memory API, a local RAG store, and multiple automated checks. The repository is not yet one fully verified autonomous intelligence system. Several components remain browser-local, optional, experimental, or dependent on external services.

This audit prioritizes privacy and data-integrity boundaries before adding more autonomous capabilities.

## Findings on the audited `main`

### A-01 — Plaintext conversation-memory fallback in localStorage

**Severity:** High (privacy exposure; threat-model dependent)  
**Status on audited main:** Confirmed.

`aksi-memory.js` attempted IndexedDB first, then silently wrote conversation text to the origin-wide localStorage key `AKSI_MEM_FALLBACK` when IndexedDB failed. The fallback stored up to 500 records without encryption. This creates a weaker storage path precisely when the primary store is unavailable, and makes the downgrade invisible to callers.

**Change proposed in this audit branch:** remove the plaintext fallback. Memory operations now fail explicitly if IndexedDB is unavailable; they do not silently write conversation content to localStorage.

**Remaining limitation:** IndexedDB records are still not encrypted by this change. Same-origin script execution, browser-profile compromise, extensions with sufficient access, or device compromise remain relevant risks. This change is a fail-closed improvement, not end-to-end encryption.

### A-02 — RAG import accepted weakly validated records

**Severity:** Medium (availability/data-integrity risk)  
**Status on audited main:** Confirmed.

`aksi-rag.js` accepted imported document objects based mainly on presence of text and an array vector. The import path did not enforce collection count, text length, vector dimension bounds, finite numeric values, or metadata size. A crafted import could create oversized or malformed in-memory records and degrade later retrieval.

**Change proposed in this audit branch:** validate the entire import before replacing the current corpus; cap documents at 500, text at 8,000 characters, vectors at 1,024 finite numeric elements, IDs at 128 characters, and serialized metadata at 2,048 characters. Reject malformed records instead of partially accepting them.

**Remaining limitation:** the local RAG store itself still uses localStorage and is not encrypted by this patch. Import validation is not a substitute for encryption or provenance verification.

### A-03 — Agent side-effect approval missing on main

**Severity:** High (unauthorized action risk; depends on action registration and call path)  
**Status on audited main:** Confirmed.

The orchestrator recorded `sideEffect` metadata but did not make that flag automatically require approval. The existing fix is proposed separately in [PR #310](https://github.com/MILANA808/milana808.github.io/pull/310), which adds approval-by-default for side-effecting actions, protects fallback execution, marks knowledge writes as side effects, and adds regression tests.

**Important:** PR #310 is open and unmerged. Its code is not part of `main` until merged.

### A-04 — Kernel/browser bootstrap integration coverage

**Severity:** Medium (integration confidence gap)  
**Status:** A test-only proposal exists in [PR #309](https://github.com/MILANA808/milana808.github.io/pull/309). It checks homepage load order, kernel bootstrap, module registration, capabilities, status rendering, and health-control wiring. It does not prove browser E2E behavior or answer correctness. PR #309 is open and unmerged.

### A-05 — Evidence records and signatures have limited proof scope

**Severity:** Informational / design constraint  
**Status:** Documented.

SHA-256 proves byte-level integrity only when compared against a trusted digest. A valid digital signature binds bytes to the corresponding public key; by itself it does not prove the real-world identity of the key holder, a trusted signing time, truth of the answer, or correctness of reasoning. The proposed signed Evidence Passport extension is in [PR #308](https://github.com/MILANA808/milana808.github.io/pull/308), open and unmerged.

### A-06 — Receipt module exposed an exportable PKCS#8 private key

**Severity:** High for any key reused beyond a disposable demo; lower for one-off demo keys  
**Status on audited main:** Confirmed.

`aksi-receipt.js` generated an extractable Ed25519 key pair, exported the private key as PKCS#8 hex, and returned it as `privHex`. Its import helper also imported private keys as extractable. The two currently indexed UI callers use the in-memory `privateKey` field and do not require `privHex`.

**Change proposed in this audit branch:** retain the public-key export, transiently re-import the signing key as a non-extractable WebCrypto `CryptoKey`, stop returning PKCS#8 hex, and import supplied private keys as non-extractable. Added runtime regression tests for generation, signing, verification, and import.

**Remaining limitation:** non-extractable WebCrypto keys are not a defence against same-origin XSS; a compromised script may still ask the browser to sign. This module still generates a new key per call; durable identity and rotation should use the shared provider instead of treating demo receipts as a stable identity.

### A-07 — Additional prototype/demo key paths need migration or explicit isolation

**Severity:** High if reused for production identity; prototype scope must be clearly disclosed  
**Status on audited main:** Confirmed source patterns; not yet changed in this branch.

- `aksi-playground/index.html` stored Ed25519 PKCS#8 private-key bytes in IndexedDB and re-imported them as extractable. This branch migrates legacy PKCS#8 values to non-extractable CryptoKeys and stores CryptoKey objects directly.
- `quantum-playground/index.html` had the same pattern and receives the same migration.
- `aksi-exocortex.js` creates an extractable ECDSA private key and retains it in an object instance; this is in-memory, not durable storage.
- `aksi-unity.p0.js` creates an extractable ECDSA key in memory; no persistent private-key write was observed in the inspected source.
- `seal/index.html` stores only a key identifier in localStorage; the actual signer is delegated to the shared provider path. The key identifier itself is not private material.

**Decision:** do not bulk-edit prototype pages without checking their export/import UX and consumers. Migrate persistent PKCS#8 demos to non-extractable CryptoKeys in IndexedDB, add tests, and label any deliberate private-key export as an explicit user-requested backup with a warning and no automatic persistence.

### A-08 — Remaining in-memory signing demos used extractable keys

**Severity:** Medium; these are ephemeral/demo signers, not confirmed durable production identities  
**Status on audited main:** Confirmed in Exocortex, Unity P0 and VAI receipts.

- `aksi-exocortex.js` generated an extractable ECDSA P-256 pair, retained it in the Exocortex instance and exported only the public JWK.
- `aksi-unity.p0.js` generated an extractable ECDSA P-256 pair and retained the private CryptoKey in runtime state; no private-key persistence or PKCS#8 export was observed in the inspected code.
- `aksi-vai-receipts.js` generated an extractable Ed25519 pair for an in-memory receipt chain and exported the public JWK only.

**Change proposed in this audit branch:** all three now call WebCrypto `generateKey` with `extractable=false`. Added a regression test that checks all three source paths and rejects PKCS#8 private-key export.

**Provider integration note:** `aksi-trust.js` delegates durable attestation keys to `aksi-crypto-provider.js`. The provider stores non-extractable CryptoKey objects in IndexedDB and refuses to sign with an extractable stored key; legacy cleanup removes the configured plaintext private field. IndexedDB is not encrypted storage, and same-origin XSS can still invoke signing operations. The provider briefly exports private JWK material during key creation to re-import it as non-extractable; JavaScript cannot guarantee secure zeroization of that transient object.

**Scope limit:** this review did not prove every browser page loads the provider before use, nor did it test real-browser IndexedDB persistence across browser restarts. Those remain E2E tasks.

## Validation and release discipline

- A green GitHub Actions run proves only that the configured jobs passed for the exact commit tested.
- It does not prove every page, browser, backend, model adapter, privacy guarantee, or scientific claim.
- Open pull requests are proposals, not deployed product behavior.
- Do not claim quantum advantage, AGI, universal reasoning, or cryptographic novelty without independent evidence.
- No changes from this audit branch are merged into `main` by this report.

## Changes in this audit branch

1. Remove silent plaintext localStorage fallback from conversation memory; fail explicitly when IndexedDB is unavailable.
2. Bound and validate imported RAG documents and vectors.
3. Remove PKCS#8 private-key return from the receipt API; generated and imported receipt signing keys are non-extractable.
4. Migrate both playgrounds from stored PKCS#8 strings to non-extractable CryptoKey objects, including one-way migration of legacy records.
5. Add regression tests for memory privacy, RAG import validation, receipt key handling, and playground key storage.
6. Include those tests in `npm test`.

## Next audit queue

1. Verify every agent action registration, fallback, cancellation path, and approval UI.
2. Review local memory and RAG encryption, retention, export, and deletion semantics.
3. Audit evidence/source trust transitions and receipt verification against tampering.
4. Continue auditing standalone experiments, key rotation/revocation, provider load order, and browser persistence.
5. Verify frontend/backend API authorization, CORS, token storage, and server-side secret handling.
6. Establish route-level browser smoke coverage and reduce test-script fragmentation.
7. Audit AKSI Q parser/runtime parity, resource limits, and unsupported-feature behavior.

## Reproduction

Run:

```bash
npm test
```

The audit branch adds:
- `tests/aksi-memory-privacy.test.cjs`
- `tests/aksi-rag-import-validation.test.cjs`

For branch head `e8951a1a5f987776ec5e673fe370f52384d3d94a`, all 9 reported GitHub Actions checks completed successfully: `static-validation`, `Product + ADIA 4.0.1`, `quality`, `seal-tests`, `static-integrity`, `unified-smoke`, `syntax`, `product-integrity`, and `lab-smoke`. This validates the tested commit and configured jobs only; it is not a full security or product certification.
