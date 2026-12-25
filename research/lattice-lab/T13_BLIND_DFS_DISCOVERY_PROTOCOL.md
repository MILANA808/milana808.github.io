# T13 — Blind Structure Discovery from Real Python DFS Traces

**Status:** protocol / implementation gate; no T13 discovery result claimed yet.  
**Repository:** `MILANA808/milana808.github.io`  
**Frozen main baseline:** `3f3ffb909d326d3e816eb47d2c1a0eae32041f87`  
**Python implementation:** `research/lattice-lab/signed_sum_solver.py`  
**Trace schema:** `aksi.python-dfs-execution-trace.v1`

## 1. Research question

Can AKSI infer a nontrivial, reproducible relation from observations of an actual program execution when the discovery process is not given:
- the expected invariant;
- semantic feature names;
- hand-written feature formulas;
- the reference answer or hidden evaluator;
- the held-out traces?

This is a bounded test of autonomous feature construction and finite conjecture generation. It is not a test of arbitrary mathematical discovery or AGI.

## 2. Existing components to reuse

The following components already exist on the frozen baseline and must not be reimplemented:
- `python_execution_trace.py`: observes loop-boundary states and nested viability-query returns from the real solver;
- `verify_python_execution_trace.py`: independently recomputes pruning arithmetic and validates event ordering, stack/path structure, transitions, return values, and source identity;
- `python_trace_to_lean.py`: strict JSON-to-Lean state-data exporter; exported values are data, not proof terms;
- `research/structure-discovery/discovery.js`: exact rational linear nullspace and bounded-degree polynomial candidate generation over supplied numeric rows;
- `research/structure-discovery/verify-certificate.js`: independent finite-certificate verifier;
- the existing Lean DFS transition and trace-certificate definitions.

Source/semantic audit references:
- `research/lattice-lab/T8_REAL_PYTHON_EXECUTION_LEAN_REFINEMENT.md`
- `research/lattice-lab/AKSI_T9_LEAN_TRACE_CERTIFICATION.md`
- `research/lattice-lab/AKSI_T10_2_TRANSITION_RECOGNITION.md`
- `research/AKSI_DISCOVERY_CAPABILITY_MATRIX.md`

## 3. Separation of roles

Three components must be separate processes or access domains:

1. **Observation process:** executes the frozen Python solver and emits raw traces. It knows the input and source identity, but does not contain the expected invariant.
2. **Discovery process:** receives only training trace files and a generic schema description. It must not receive the expected answer, holdout traces, hidden seeds, or evaluator source.
3. **Evaluator:** retains the hidden answer, held-out traces, mutation cases, and scoring logic. It is not mounted or readable by discovery.

A hash is an integrity checksum, not authentication. Isolation claims must be supported by the actual process/container configuration and mounted-file list.

## 4. Feature extraction rule — the central T13 test

The discovery process must not be passed a hand-authored feature list such as `stackDepth`, `pathLength`, `cursor`, or `partialSum`.

Instead, implement a deterministic, schema-driven extractor that:
- reads raw trace events;
- emits numeric observations from scalar integer values and collection lengths/counts using a fixed generic traversal rule;
- assigns opaque stable names `f0, f1, ...` based only on structural position, not semantic interpretation;
- records a provenance map from each opaque feature back to the exact JSON path and event kind;
- rejects inconsistent shapes rather than silently filling or dropping values;
- keeps event-kind indicators and numeric payloads distinguishable;
- does not inspect the solver source, Lean source, proof log, audit documents, or evaluator.

The extractor specification and implementation must be frozen before the hidden evaluation is opened. Manual choices made while implementing the generic traversal are disclosed as human assistance.

## 5. Data split and blinding

- Freeze the solver source blob and trace schema at the stated baseline.
- Generate training traces from a predeclared public set of ordinary inputs.
- Generate holdout traces from a separate hidden seed/input set, including success, exhaustion, pruning rejection, nested push/pop, and boundary cases where feasible.
- Keep all holdout rows and expected relations outside the discovery environment.
- Do not use any trace both to fit a candidate and score it.
- Publish source, extractor, discovery, and evaluator hashes after the sealed run.
- Preserve all candidates, failures, residuals, and minimized counterexamples.

A run is invalid if the discovery environment can read the hidden evaluator or if the split is changed after results are observed.

## 6. Baselines

Compare the same training/holdout split against:
1. trivial constant / zero-relation baseline;
2. linear candidate discovery on the automatically extracted opaque features;
3. bounded-degree polynomial discovery on the same features;
4. a simple manually specified feature baseline, clearly labelled assisted;
5. the full T13 pipeline.

The manually specified baseline is a comparator, not evidence of autonomous extraction.

## 7. Required outputs

For every run, record:
- exact solver SHA-256 and Git blob SHA-1;
- source commit SHA and trace schema version;
- Python implementation/version;
- all public training input identifiers and trace digests;
- extractor/discovery/verifier versions and hashes;
- opaque feature count and provenance map;
- candidate equations in canonical exact-integer form;
- training residuals and holdout residuals;
- number of candidates, false positives, and counterexamples;
- runtime, memory/resource limits, and query budget;
- whether the candidate was independently verified;
- whether a corresponding Lean proposition was constructed and compiled.

The result must be one of: `PASS_FINITE_HOLDOUT`, `FAIL_COUNTEREXAMPLE`, `NO_CANDIDATE`, `UNKNOWN_BUDGET`, or `INVALID_EXPERIMENT`.

## 8. Acceptance gates

### Gate A — extractor correctness
- deterministic output for identical traces;
- no answer-specific feature labels;
- provenance for every emitted feature;
- malformed/inconsistent traces rejected;
- mutation tests for missing, reordered, duplicated, and altered events;
- extractor does not read hidden evaluator material.

### Gate B — blind finite discovery
- frozen split and hashes before the sealed run;
- at least one nontrivial candidate generated from training data;
- all reported holdout checks pass or the system reports a counterexample;
- negative controls are rejected;
- all baselines are run on the same split;
- no result is described as universal.

### Gate C — independent checking
- discovery and verifier are separate modules/processes;
- verifier recomputes every residual without trusting discovery output;
- tampered certificate and source mismatch are rejected;
- finite certificate states its finite scope.

### Gate D — Lean boundary
- only a proposition actually represented by the extracted data is formalized;
- finite observations are not promoted to a universal invariant;
- a universal claim requires a separate theorem over all states and a proved correspondence to the concrete Python implementation;
- no theorem is called proven without exact-head `lake build --wfail`, LeanChecker, axiom audit, and no `sorry/admit/sorryAx`.

## 9. Explicit exclusions

T13 must not claim:
- that the existing DFS ranking was independently rediscovered (it is already present in the Lean development);
- that the known stack/path relation is a blind discovery if it is supplied in the feature map or evaluator;
- that a finite trace proves every CPython execution;
- that a compiling Lean list of observed states proves transitions;
- that finite holdout success establishes a universal identity or scientific novelty.

## 10. Current baseline facts and remaining gap

The main branch already has a runtime trace observer, independent finite checker, and strict Lean-data exporter. The Lean trace-certificate types require proof terms for each transition; the exporter does not synthesize those proofs. POP recognition exists in the current research lineage; ADVANCE/PUSH recognizers and a unified transition decider remain open. The discovery engine can find exact linear and bounded-degree polynomial relations only after it receives numeric feature rows and feature names.

Therefore the T13 implementation gap is specifically the generic, provenance-preserving feature extractor and its sealed evaluation—not another DFS ranking theorem and not another copy of RREF.

**No T13 experiment has been run by this protocol document.** A passing document review or green documentation CI is not a discovery result.
