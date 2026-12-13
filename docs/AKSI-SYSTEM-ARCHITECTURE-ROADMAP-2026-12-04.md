# AKSI System Architecture Roadmap — 2026-12-04

Status: architecture plan with an implemented formal-verification slice. Last verified: 2026-12-13.

## Design principle

AKSI must distinguish four things in every result:

1. **Proposal** — a model, heuristic, optimizer, or researcher suggests a claim or candidate.
2. **Execution** — a deterministic program runs the candidate and records outputs.
3. **Verification** — an independent checker validates explicit properties.
4. **Evidence** — source revisions, toolchain versions, inputs, outputs, test reports, and hashes are retained so another person can reproduce the result.

A proposal is not a proof. A successful test is not a universal theorem. A hash proves byte-level integrity relative to a trusted digest, not mathematical truth.

## Target architecture

### A. Mathematical core

- Small, deterministic definitions of the problem being solved.
- Explicit input domains, preconditions, invariants, and output semantics.
- Lean 4 theorem library as the authoritative formal statement for proved properties.
- Versioned interfaces; changes to mathematical meaning require a new version or an explicit migration.

Current implemented slice: 0/1 knapsack Bellman recurrence, exact-optimality theorem, finite suffix-table model, direct recurrence checker, full-table equality theorem, and proof-carrying full-certificate contract.

### B. Certificate boundary

- Strict transport schema with explicit version.
- Decoder rejects unknown fields, wrong types, malformed dimensions, and invalid indices.
- Decoded values are converted into a typed Lean representation.
- Independent validation checks the supplied certificate, not the producer/optimizer.

Current state: Python v0 serializer/parser/checker exists. Lean has a strict canonical JSON decoder, typed acceptance predicates, and a soundness theorem for accepted JSON. The wire decoder accepts only compact canonical JSON and enforces 8 MiB payload, 128 item, 4096 capacity, and 1,000,000 table-cell limits.

### C. Algorithm laboratory

Each experiment should be a reproducible record:

- experiment ID and research question;
- exact source commit;
- toolchain/runtime versions;
- deterministic seed and input generator;
- baseline algorithm and candidate algorithm;
- correctness checks and independent oracle;
- operation counts and wall-clock measurements reported separately;
- raw result artifact and SHA-256 digest;
- status: exploratory, reproduced, formally verified, or rejected.

No benchmark claim without the input set, command, environment, and raw results.

### D. Evidence ledger

An evidence record should bind:

- claim identifier and claim type;
- source commit and relevant file paths;
- theorem names and Lean version, if formal;
- test command and test output, if empirical;
- artifact digest and signature metadata, if used;
- known limitations and unresolved assumptions.

The ledger must never convert a hash/signature into a correctness claim. Signatures attest provenance only when the signing identity and key lifecycle are trusted.

### E. Orchestration and agents

- Agents may search literature, propose hypotheses, write candidate implementations, and request verification.
- Agents cannot mark their own proposal as verified.
- A separate verifier process owns acceptance decisions.
- Tool permissions should be least-privilege; untrusted generated code runs in an isolated environment.
- Every state-changing action and every accepted result is auditable.

### F. User interface

Initial interface: simple 2D dashboard with experiment list, proof status, logs, artifacts, and reproducibility instructions.

Later 3D research environment (explicitly future work):
- a navigable graph of concepts, algorithms, lemmas, dependencies, and experiments;
- nodes distinguish hypotheses, executable artifacts, tests, and formal theorems;
- selecting a theorem reveals its assumptions and dependency chain;
- selecting an experiment reveals exact inputs, runtime, logs, and outputs;
- visual status must come from machine-readable evidence, never decorative animation;
- accessible 2D fallback and exportable text reports remain available.

The 3D view is a visualization of the evidence graph, not the source of truth. The underlying data model and proof artifacts must work without 3D.

## Milestones and acceptance criteria

### M0 — Reproducible mathematical slice
Status: implemented and CI-compiled.
- Lean theorem suite compiles on a pinned toolchain.
- Python reference implementation passes deterministic tests.
- The certificate checker is independent of the solver.
- Exact theorem/test boundaries are documented.

### M1 — Typed full-certificate boundary
Status: implemented and CI-compiled.
- Typed representation includes instance, table, indices, and claimed value.
- Structural and witness conditions are represented.
- A theorem connects accepted typed values to the mathematical proof-carrying certificate.

### M2 — Executable external-data verification
Status: implemented with a strict canonical JSON envelope.
- Lean JSON decoder produces the typed representation.
- Malformed/noncanonical payloads fail closed in the regression matrix.
- The executable Lean acceptance predicate checks the full envelope.
- No universal Python-to-Lean equivalence claim is made.

### M3 — Cross-language golden vectors
Status: implemented deterministic corpus with 81 shared payloads (40 accepted, 41 rejected) passing in both languages.
- Shared accepted and rejected payloads are consumed by Python and Lean.
- Broader property-based and fuzz-generated differential testing remains future work.
- Golden vectors are finite interoperability evidence, not a proof for all Python executions.

### M4 — Evidence ledger and reproducible experiments
Status: partial.
- Dedicated CI, pinned Lean toolchain, test output, and machine-readable toy result artifacts exist.
- A unified machine-readable claim ledger, artifact hashes, and signature/provenance lifecycle are not yet complete.

### M5 — Research workspace
Status: future work.
- 2D interface for browsing claims, proofs, experiments, and logs.
- Searchable provenance and export.
- 3D graph view only after the underlying evidence graph is stable.

## Non-goals and safety boundaries

- No claim that AKSI has broken Ed25519 or solved practical ECDLP.
- No claim that a toy experiment demonstrates a real-world cryptographic weakness.
- No claim that a model-generated proof is accepted without Lean kernel checking.
- No claim that hashes establish truth.
- No claim of autonomous self-improvement without a reproducible, independently evaluated change.
- No 3D interface work should delay correctness, security, and reproducibility milestones.

## Current honest status

The 0/1-knapsack research slice has meaningful Lean theorems, an executable strict JSON acceptance boundary, Python producer/verifier code, and shared accepted/rejected fixtures. The dedicated Lean/Python workflow and observed repository workflows passed at the last checked branch head. The exact evidence and limitations are recorded in the DP certificate formalization status document.

Still open: broader property-based/fuzz differential testing, complete semantic review, a durable evidence ledger, and any claim of novelty or performance advantage.
