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

## Validation and release discipline

- A green GitHub Actions run proves only that the configured jobs passed for the exact commit tested.
- It does not prove every page, browser, backend, model adapter, privacy guarantee, or scientific claim.
- Open pull requests are proposals, not deployed product behavior.
- Do not claim quantum advantage, AGI, universal reasoning, or cryptographic novelty without independent evidence.
- No changes from this audit branch are merged into `main` by this report.

## Changes in this audit branch

1. Remove silent plaintext localStorage fallback from conversation memory; fail explicitly when IndexedDB is unavailable.
2. Bound and validate imported RAG documents and vectors.
3. Add regression tests for both controls.
4. Include those tests in `npm test`.

## Next audit queue

1. Verify every agent action registration, fallback, cancellation path, and approval UI.
2. Review local memory and RAG encryption, retention, export, and deletion semantics.
3. Audit evidence/source trust transitions and receipt verification against tampering.
4. Audit all private-key storage paths, legacy migration and key rotation.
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
