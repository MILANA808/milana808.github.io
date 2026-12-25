# AKSI Capability Matrix — 2026-12-26

**Baseline:** `e760d411ac00115c094f0b7da83a466aac78f217`  
**Status vocabulary:** VERIFIED = a specific test/workflow/theorem is linked; IMPLEMENTED = code exists but end-to-end status is not established; EXPERIMENTAL = research prototype; INCOMPLETE = required integration or validation is missing; HYPOTHESIS = unvalidated claim; NOT_IMPLEMENTED = no evidence of implementation in this audit pass.

| Capability | Status | What is actually present | Evidence / limits |
|---|---|---|---|
| Browser-first product/UI | IMPLEMENTED | Main page and many route pages, JS modules and static assets | Presence of 217 HTML files does not establish all routes are integrated or usable. Route audit remains open. |
| Deterministic calculator | IMPLEMENTED | Restricted arithmetic parser and math utility modules | Targeted calculator tests exist; only supported grammar is evaluated. |
| Semantic concept answers | IMPLEMENTED | Curated concept graph, aliases and relation data | Bounded to curated corpus; not open-domain semantic understanding. |
| Symbolic inference | IMPLEMENTED | Explicit facts/rules and proof-trace logic | Can infer only consequences of encoded rules and facts. |
| Native language answer composition | IMPLEMENTED | Local constrained generator/retrieval/recombination | Not a general-purpose language model; out-of-corpus answers may be limited or refused. |
| Browser RAG | IMPLEMENTED | Local corpus retrieval; optional embedding path and deterministic fallback | Retrieval ranking is not evidence quality or factual support. |
| External web evidence | IMPLEMENTED | Optional source gathering and evidence records | Search is opt-in in documented product flow; retrieved passages default to context, not support. |
| Browser-local memory | IMPLEMENTED | IndexedDB/localStorage-backed stores | Multiple memory profiles exist; no verified single canonical cross-device memory service. |
| Evidence/provenance lifecycle | IMPLEMENTED | Evidence kernel, passport, claims and receipts modules | Hashes/signatures prove integrity relative to data/key, not truth. End-to-end source grounding still needs benchmark. |
| Ed25519 signatures | VERIFIED (narrow primitive) | WebCrypto/Node/Python Ed25519 implementations and tests | Narrow primitive tests are not system security certification. Trust anchors/key lifecycle remain audit risks. |
| Production cryptographic identity | INCOMPLETE | Several receipt/signing formats and trust mechanisms exist | Current `aksi-receipt.js` still accepts the receipt's embedded public key if no verifier key is passed; `ok` may be true while `signer_trusted` is false. Trust-sensitive consumers must pin an expected fingerprint. Issue #124 remains open for legacy/orphan key paths. |
| Local WebLLM model | EXPERIMENTAL | Separate browser model loading/runtime path | Requires compatible WebGPU, memory and model download; not the default native-first answer engine. |
| Backend/API integration | INCOMPLETE | Backend adapters, endpoint contracts and service code exist | Main homepage backend branch is explicitly disabled; separate LLM router has a backend gateway path. Backend repository, secret configuration and live completion not independently checked. |
| Agent planning/orchestration | IMPLEMENTED / INCOMPLETE | Planner, runtime, action contracts and orchestration modules/tests | Test presence does not establish unrestricted autonomous task completion. Need canonical flow E2E. |
| Self-modification/autopilot | EXPERIMENTAL | Workflows and guarded self-apply/autopilot mechanisms | Open rolling failure issue #128; only constrained workflows, not autonomous safe self-improvement in general. |
| Exact rational linear discovery | EXPERIMENTAL | BigInt rational RREF/nullspace over supplied feature rows | Feature map supplied externally; returns candidate relations, not universal proofs. |
| Polynomial candidate discovery | EXPERIMENTAL | Bounded degree (maximum 6) monomial expansion and nullspace search | Candidate language explicitly bounded; finite validation only. |
| Independent finite certificate verifier | IMPLEMENTED | Separate verifier recomputes residuals using BigInt arithmetic | Certifies only observations embedded in certificate, not all mathematical objects. |
| Python DFS solver | IMPLEMENTED | Iterative bounded signed-sum DFS with suffix pruning and witness verifier | Concrete algorithm; finite regression compares to brute-force oracle. |
| Python execution trace verification | IMPLEMENTED | Source-bound trace capture and independent structural/arithmetic checks | Scope is captured executions and defined event schema, not every CPython execution. |
| Python-to-Lean trace export | IMPLEMENTED | Strictly parses trace JSON and emits Lean data | Exported states are data, not proof terms; no universal refinement theorem established. |
| Lean signed-sum formalization | VERIFIED (specific theorem set) | Lean project and CI build/checker/axiom audit | Claims must be theorem-specific and tied to exact tested SHA. No blanket “AKSI is formally verified”. |
| Blind experiment 01 | EXPERIMENTAL | Finite blind recovery benchmark with predetermined feature/invariant family | Does not demonstrate arbitrary feature discovery or external independent benchmark performance. |
| T13 sealed blind discovery | INCOMPLETE | Source audit, generic blind protocol, verified-trace feature extractor | Protocol and extractor are prerequisites; sealed experiment not yet run. |
| Universal mathematical discovery | NOT_ESTABLISHED | No evidence in this audit for unrestricted conjecture discovery with general proof | Must not be claimed. |
| AGI / ASI / consciousness | NOT_ESTABLISHED | No validated evidence | Must not be claimed. |

## Test coverage note

At the same repository snapshot, the root `npm test` script explicitly references 48 of 86 test-like files under `tests/`. Other workflows may cover additional files; full per-file workflow mapping remains open.

## Key distinction

A green CI run establishes the declared test contract at a particular commit. A finite certificate establishes a finite calculation. A Lean theorem establishes the exact proposition compiled in Lean. A digital signature establishes integrity/authenticity only relative to a trusted key. These categories are not interchangeable.

## Immediate blockers\n\n- #124: finish legacy/orphan key-store inventory and migration coverage.\n- #126: verify provider secrets and rotation through the deployed gateway; main homepage does not currently use this route.\n- #131: perform browser-level legacy Cortex migration smoke.\n- Receipt verification: separate signature validity from signer trust in consumer-facing contracts.

1. Establish canonical runtime path from homepage/chat to answer, evidence, receipt and memory.
2. Revalidate crypto/key storage and credential issues #124, #126, #131.
3. Audit backend and deployed service independently.
4. Finish T13 generic opaque feature extraction and sealed evaluator.
5. Add route-level E2E and source-support evaluation rather than relying only on module tests.
