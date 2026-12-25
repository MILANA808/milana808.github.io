# AKSI Research & Engineering Roadmap — 2026-12-26

**Baseline:** `e760d411ac00115c094f0b7da83a466aac78f217`  
**Roadmap principle:** consolidate and verify before adding more named subsystems.

## Priority 0 — establish a trustworthy baseline

### P0.0 Test-to-CI coverage map
- The root package test script names 48 of 86 test-like files under `tests/`; 38 are not directly named there.
- Map all test-like files to the exact workflow/job that executes them.
- Run uncovered tests or justify exclusion with a recorded reason.
- Avoid claiming full test coverage from one green aggregate workflow.

### P0.1 Exact-main verification
- Run required product, quality, browser, runtime and research workflows on the exact main SHA after merges.
- Record every check with workflow URL, tested SHA and conclusion.
- Distinguish skipped, queued, cancelled and failed jobs from success.
- Keep a compact CI matrix by capability.

### P0.2 Security findings revalidation
Revalidate current code and tests for:
- #124 browser private signing key storage and shared provider migration.
- #126 cloud LLM API keys in browser storage.
- #131 default Cortex password and migration.
- trust-anchor requirements in receipt verification.
- secret exposure in browser bundles, logs and build artifacts.

No issue is closed solely because a new module exists. Require a regression test for each affected consumer and a migration/rollback plan.

### P0.3 Canonical runtime and module ownership
Trace the main chat path and decide which implementation is canonical for:
- boot and application lifecycle;
- intent routing;
- answer generation;
- tool execution and approval;
- evidence assessment;
- receipt signing/verification;
- memory read/write/delete/export.

Mark legacy modules as adapters or deprecated only after dependency search and tests. Do not delete based on filenames or apparent duplication.

## Priority 1 — finish the T13 discovery experiment

### T13.2 Generic feature extraction
- Read only the frozen, verified trace schema.
- Emit opaque features `f0...` based on structural position.
- Record exact JSON-path/event provenance.
- Reject inconsistent/missing shapes.
- Preserve event kinds and collection counts without semantic labels.
- Add determinism, mutation, tamper, missing/reordered/duplicate event tests.
- Do not read solver/Lean/proof/evaluator source inside discovery.

The already merged T13.1 extractor is a first explicit-coordinate extractor; it does not satisfy the stricter opaque generic extractor gate.

### T13.3 Sealed blind holdout
- Separate observer, discovery and evaluator access domains.
- Freeze source/extractor/discovery hashes and train/holdout split before scoring.
- Keep holdout seeds, traces and evaluator inaccessible to discovery.
- Run constant, linear, polynomial, assisted-feature and full-pipeline baselines on the same split.
- Include positive/negative controls and mutations.
- Report one of `PASS_FINITE_HOLDOUT`, `FAIL_COUNTEREXAMPLE`, `NO_CANDIDATE`, `UNKNOWN_BUDGET`, `INVALID_EXPERIMENT`.

### T13.4 Independent verification
- Separate verifier from discovery module/process.
- Recompute exact residuals using BigInt/rational arithmetic.
- Reject altered coefficients, trace digests, schema and source binding.
- Publish finite-scope certificate only.

### T13.5 Lean boundary
- Formalize only a proposition represented by the extracted observations or a genuinely universal transition theorem.
- Trace export is data, not proof terms.
- Require a proved correspondence from concrete Python transition semantics to Lean model before claiming Python implementation refinement.
- Acceptance: exact SHA, `lake build --wfail`, LeanChecker, axiom audit and no `sorry/admit/sorryAx`.

## Priority 2 — source-grounded answer quality

- Choose a narrow user job: check a factual claim with source passages and explicit uncertainty.
- Build a benchmark of atomic claims with gold supporting/refuting/context passages and disagreement cases.
- Measure citation precision, support entailment, unsupported-claim rate, abstention quality and reproducibility.
- Treat web retrieval, semantic similarity and source reputation as separate signals.
- Never use answer confidence scores as calibrated probabilities until calibrated on held-out data.

## Priority 3 — one coherent product runtime

- Produce the canonical call graph from homepage/chat to final answer, evidence, receipt and memory.
- Remove parallel competing implementations only after tests prove they are redundant and migration behavior is safe.
- Define one runtime capability status contract: ready/degraded/offline/unconfigured/failed with timestamp and error.
- Test real backend connectivity separately from static page availability.
- Preserve local-first operation and clear opt-in boundaries for web, backend and model downloads.

## Priority 4 — formal and mathematical research

- Keep signed-sum/DFS theorems separate from empirical discovery claims.
- Expand discovery only after measuring the current linear/polynomial baseline.
- Compare against established theory-exploration systems and symbolic regression baselines.
- Evaluate false-positive rate, candidate simplicity, holdout generalization, cost and reproducibility.
- Require independent review and literature search before any novelty claim.

## Stop conditions

Stop and report `UNKNOWN` or `INVALID_EXPERIMENT` if:
- evaluator or holdout leaks into discovery;
- source hashes do not match;
- feature extraction is nondeterministic or silently drops data;
- candidate validation uses training data only;
- hidden seeds are changed after seeing results;
- independent verifier cannot reproduce residuals;
- CI tests a different SHA from the reported artifact;
- a Lean claim depends on an unreviewed axiom or unfinished proof.

## Next execution order

1. Confirm post-merge CI on current main.
2. Create and run a full package-test inventory (identify exactly which tests are and are not executed).
3. Revalidate the open security findings.
4. Build the canonical runtime call graph.
5. Implement the opaque generic extractor and its mutation tests.
6. Seal and execute T13 holdout.
7. Publish the result and then decide whether Lean formalization is justified.
