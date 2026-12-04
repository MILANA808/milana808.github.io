# AKSI System Architecture Roadmap — 2026-12-04

Status: architecture plan. This document describes intended boundaries and milestones; it does not claim that every subsystem already exists.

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

Current concrete slice: 0/1 knapsack Bellman recurrence, exact-optimality theorem, finite suffix-table model, recurrence checker, full-table equality theorem.

### B. Certificate boundary

- Strict transport schema with explicit version.
- Decoder must reject unknown fields, wrong types, malformed dimensions, invalid indices, and resource-limit violations.
- Decoded values must be converted into a typed Lean-facing representation.
- Independent validation must check the supplied certificate, not silently call the producer/optimizer.
- A proof-carrying result is constructed only after all required checks succeed.

Current state: Python v0 JSON serializer/parser/checker exists. Lean has parser-neutral typed contracts for the table and full certificate. A Lean JSON decoder and an executable end-to-end Lean verifier are not yet implemented.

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
- Lean theorem suite compiles on a pinned toolchain.
- Python reference implementation passes deterministic tests.
- The certificate checker is independent of the solver.
- Exact theorem/test boundaries are documented.

### M1 — Typed full-certificate boundary
- Typed representation includes instance, table, indices, and claimed value.
- All structural and witness conditions are represented.
- A theorem connects accepted typed values to the mathematical proof-carrying certificate.
- CI compiles every new Lean module.

### M2 — Executable external-data verification
- A Lean JSON decoder or a separately verified decoder produces the typed representation.
- Malformed and oversized payloads fail closed.
- The executable verifier checks the entire envelope.
- No claim of Python-to-Lean equivalence until a formal relation or verified translation is established.

### M3 — Cross-language golden vectors
- Python emits canonical vectors for edge cases and seeded random cases.
- Lean consumes the same semantic values and independently checks the corresponding properties.
- Differential results are retained as artifacts.
- Golden vectors are evidence of interoperability, not a proof for all Python executions.

### M4 — Evidence ledger and reproducible experiments
- Machine-readable experiment manifests.
- Immutable result artifacts with content hashes.
- Toolchain and source revision pinning.
- Clear separation of formal proofs, finite tests, and performance measurements.

### M5 — Research workspace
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

The knapsack slice is a research prototype with meaningful Lean theorems and Python tests. The latest typed full-certificate Lean module and its CI integration have been committed to the research branch, but the latest CI run has not yet been observed. JSON-to-Lean decoding, an executable full-envelope Lean verifier, cross-language formal correspondence, and the 3D workspace remain future work.
