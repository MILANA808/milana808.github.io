# T13 — Real Python DFS Discovery: Source Audit and Blind-Experiment Protocol

**Repository:** `MILANA808/milana808.github.io`  
**Audit base:** `3f3ffb909d326d3e816eb47d2c1a0eae32041f87`  
**Scope:** inspect the existing Python DFS and trace pipeline; specify the next falsifiable experiment.  
**Status:** source audit completed; new blind DFS discovery experiment not yet run.

## 1. Exact implementation under study

The concrete implementation is:

- `research/lattice-lab/signed_sum_solver.py`
- Git blob SHA-1 at the audit base: `14a00082fb858377ef1eb7b8124e526ba06fe10a`
- SHA-256 and Git blob identity are checked by the existing T8 trace verifier.

The implementation is a real iterative depth-first search. It validates and freezes inputs, builds suffix capacity/GCD/modular-residue tables, initializes signed targets, and searches using a bottom-first explicit stack plus a mutable coefficient path. Each frame stores `(index, partial, candidates, next_coefficient)`. The cursor is advanced before child viability is evaluated. Internal viable children are pushed; exhausted children are popped with one path element; terminal matches return a witness which is checked by `verify_representation`.

This source is unchanged at the audit base relative to the source blob recorded by the earlier T8 audit. No Python implementation changes are proposed in this audit.

## 2. Existing trace pipeline and its actual guarantees

Existing files:

- `python_execution_trace.py`: observes loop-boundary states and `viable_targets` returns from a real run using CPython tracing.
- `verify_python_execution_trace.py`: independently recomputes arithmetic viability and checks event order, state shape, path/stack consistency, transitions, source digest, and returned-witness contract.
- `python_trace_to_lean.py`: strictly parses trace JSON and exports observed states as Lean data.
- `tests/test_python_execution_trace.py` and `tests/test_t9_trace_import.py`: exercise the capture, checker, and exporter.

Important boundary: the trace exporter emits **data, not proof terms**. The T9 audit explicitly says that no actual observed trace has yet been turned into a Lean `PythonDFSListTrace` proof object. Trace-hook completeness with respect to interpreter microsteps is also not proved. The checker accepts a finite observed run under its own operational model; it does not prove universal CPython-to-Lean refinement.

The existing T8/T9 workflow-generated trace is a useful input artifact for the next stage, but it is not evidence that AKSI has discovered a new invariant from the trace.

## 3. What the existing blind experiment does — and does not — test

`research/blind-experiment-01` evaluates exact-rational recovery of homogeneous integer linear invariants over four predeclared raw coordinates. Its isolated runs are meaningful evidence for that narrow task class.

It is not a blind test of the DFS implementation. It does not derive DFS state features, parse the solver's control-flow semantics, or discover the stack/path/cursor relationships from actual DFS execution traces.

Therefore T13 must not reuse the previous 5-task result as evidence of DFS discovery.

## 4. Falsifiable T13 question

> Given only training traces from executions of the real signed-sum solver, can the discovery pipeline infer candidate state-transition relations without receiving the expected formulas, then predict those relations on sealed executions with unseen inputs and search paths?

This is a finite, scoped experiment. It does not test arbitrary mathematical discovery or AGI.

## 5. Feature provenance contract

Every candidate feature must carry a provenance record:

- stable feature identifier and declared type;
- source expression or trace field from which it was computed;
- input dependencies (for example, weights, radius, or modulus);
- transformation applied (if any);
- whether the feature is directly observed, derived by a public extractor, or inferred by discovery.

Initial raw observations may include stack depth, path length, frame index, partial sum, cursor, candidate-list length, and event kind. Input metadata may include the immutable weights and radius. Derived features such as prefix weighted sum, remaining suffix capacity, suffix GCD, and residual target must be labelled as derived and their construction disclosed. Do not silently provide expected invariant values or coefficient vectors.

A discovery run must not receive the sealed holdout traces, their inputs, expected relations, generator/evaluator source, random seed, or hidden mutations.

## 6. Experimental design

### Phase A — freeze and fingerprint

1. Pin the solver source by Git blob SHA and SHA-256.
2. Pin the trace collector, feature extractor, discovery engine, and runner by content hash.
3. Record Python implementation/version and the exact command/environment.
4. Keep the existing Python solver unchanged during this phase.

### Phase B — generate real execution traces

Generate training executions from the pinned solver using a host-side generator. Include distinct behavioral classes: successful terminal return, full root exhaustion, early no-candidate return, empty input, zero scale, repeated/zero/negative weights, and cases that exercise push/pop/backtracking.

The host generator and evaluator remain outside the discovery environment. The collector records source identity and trace digests. The independent trace checker validates each trace before feature extraction.

### Phase C — blind discovery

Mount into a read-only, network-disabled discovery environment only:
- the frozen discovery executable and its declared dependencies;
- the documented feature-extraction interface;
- training feature data.

Do not mount the solver source, trace collector, host generator, evaluator, holdout traces, seed, hidden expected relations, or negative controls. The discovery program returns candidate relations, exact coefficients where applicable, confidence/status metadata, and the feature provenance used.

### Phase D — sealed evaluation

After the discovery process exits, reveal the holdout and test:
- exact prediction of the candidate relation on all held-out state transitions;
- detection of deliberately mutated transitions;
- behavior on unseen input values and unseen search paths;
- whether a candidate is underdetermined by training data;
- comparison with a simple exact-rational nullspace baseline and a transparent hand-coded baseline.

A candidate that passes finite holdout is a **finite empirical invariant candidate**, not a universal theorem. Any candidate contradicted by a holdout is recorded as a counterexample; do not silently retrain on the holdout and report the same run as blind.

### Phase E — Lean boundary

Only after a candidate is frozen:
1. express its mathematical statement independently in Lean;
2. prove the relevant abstract transition theorem, or construct proof terms for each finite trace edge;
3. keep finite-trace certification distinct from universal preservation;
4. run `lake build --wfail`, LeanChecker, and the axiom audit on the exact commit SHA;
5. report the exact theorem, assumptions, and any remaining gap.

A Lean theorem about an abstract relation does not prove the Python implementation refines it unless the bridge is separately established.

## 7. Required baselines and controls

- **Nullspace baseline:** exact-rational linear algebra over the same declared feature matrix.
- **No-discovery baseline:** constant/no-op candidate; should fail informative holdout tests.
- **Mutation controls:** alter one observed field or one transition while preserving superficial schema validity; the independent evaluator must reject it.
- **Leakage controls:** deliberately place a canary value in evaluator-only data and verify it never appears in discovery inputs, logs, or mounted files.
- **Degeneracy controls:** rank-deficient training data must yield an underdetermined/unknown result, not a fabricated unique invariant.

## 8. Acceptance criteria

T13 is a valid blind experiment only if:
- exact source and tool hashes are recorded;
- discovery environment isolation is demonstrated by the actual mount list and runtime flags;
- training and holdout are disjoint and independently hashed;
- the discovery process cannot read the evaluator or holdout;
- all traces pass the independent trace checker before use;
- candidate formulas are emitted before the hidden evaluation is revealed;
- every score and negative control is reproducible from the sealed run record;
- baseline results are reported on the same holdout;
- failures and invalid runs remain documented.

T13 does **not** pass merely because the existing trace tests or Lean build pass.

## 9. Current audit conclusion

The repository already has a real DFS implementation, a real-run trace collector, an independent finite trace checker, a strict JSON-to-Lean data exporter, and an abstract Lean transition model. These are substantial reusable foundations.

The missing experiment is the connection from **real DFS trace → provenance-aware feature extraction → blind candidate discovery → sealed holdout evaluation**. That connection has not been demonstrated by the existing blind linear experiment or by the T9 state-data exporter.

No claim of autonomous DFS semantic discovery, universal Python/Lean refinement, or new mathematical knowledge is made in this audit.
