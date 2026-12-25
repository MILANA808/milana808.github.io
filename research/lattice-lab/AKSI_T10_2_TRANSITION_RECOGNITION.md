# AKSI T10.2 — Constructive POP Transition Recognition

**Status:** POP recognizer implemented; final exact-head CI and theorem-specific constructive audit pending.
**Repository:** `MILANA808/milana808.github.io`
**PR:** [#452](https://github.com/MILANA808/milana808.github.io/pull/452)
**Base T9 HEAD:** `99817317e1b8bc6d01f7ae41060e58f7409ede38`
**Research area:** `research/lattice-lab/`
**Formal source:** `research/lattice-lab/formal/AksiLatticeFormal.lean`

## 1. Concrete POP contract

For the existing bottom-first Python stack, a POP transition has the exact shape:

- Source stack: `rest ++ [parent, child]`.
- Target stack: `rest ++ [parent]`.
- Target path: `source.path.dropLast`.
- Child cursor: strictly greater than the radius.

The original `PythonDFSStep.pop` relation and invariant have not been weakened or strengthened.

## 2. Implemented constructive recognizer

The Lean source now contains:

- `PythonDFSLastTwoWitness`: proof-carrying final-two stack decomposition.
- `pythonDFSLastTwo`: non-dependent reverse-stack match plus an explicit executable equality check for the reconstruction equation.
- `pythonDFSLastTwo_complete`: every explicit final-two decomposition is recognized.
- `PythonDFSPopWitness`: source/target stack and path witness plus exhausted-child condition.
- `pythonDFSRecognizePop`: extracts the witness from source and target states using decidable comparisons.
- `pythonDFSRecognizePop_sound`: constructs the original `PythonDFSStep.pop`.
- `pythonDFSRecognizePop_complete`: any target state satisfying the exact POP equations is recognized.

The completeness proof no longer rewrites the scrutinee of a dependent equation-binder match. The recognizer's stack split uses a non-dependent match and an explicit decidable reconstruction equality.

## 3. Negative checks added

The formal source now includes compile-time negative examples for:

1. empty source stack;
2. singleton source stack;
3. child cursor not yet beyond the radius;
4. target stack mismatch;
5. target path mismatch.

The positive completeness theorem covers the exact accepted transition shape.

## 4. Axiom boundary

The prior exact code build reported:

- `pythonDFSRecognizePop_sound`: `[propext, Classical.choice, Quot.sound]`;
- `pythonDFSRecognizePop_complete`: `[propext]`.

The soundness theorem's axiom set includes the transition relation's dependency graph; it must not be attributed automatically to the executable recognizer itself.

A separate audit module now prints the axioms of only:

- `pythonDFSLastTwo`;
- `pythonDFSRecognizePop`.

The proof pipeline rejects `Classical.choice`, `Classical.decEq`, and `Classical.propDecidable` for those two executable declarations. This specific gate must pass before calling the recognizer constructive.

## 5. Exact verification state

Code-complete HEAD `9cb661f71afcf91d6ca62ad9c9e91581d54f93d8` passed:

- `lake build --wfail` (8,925 jobs);
- LeanChecker;
- global axiom audit (1,339 declarations under `[propext, Classical.choice, Quot.sound]`);
- Python DFS trace generation and Lean compilation;
- finite Python regression;
- Velvet mutable DFS invariant pilot;
- placeholder scan: no `sorry`, `admit`, or `sorryAx`.

The final exact-head run for the newly added negative examples, function-specific axiom gate, and bounded CI workflow is pending. No merge is claimed yet.

## 6. Not implemented

This PR does not implement:

- ADVANCE recognizer;
- PUSH recognizer;
- unified constructive `PythonDFSStep` decider;
- arbitrary trace recognizer;
- theorem/proof synthesis;
- universal refinement proof from concrete Python execution to all Lean transitions.

The Python implementation remains unchanged. Finite tests and imported traces are not universal Python refinement proofs.


## Final exact-head verification — 2026-12-25

**Status: VERIFIED.** The integrated release source `2ec4ee57fa3497ad62eadf2bcc70d65b94ffd523` passed the exact-head Automated Proof Pipeline, Lean provenance attestation, and Structure Discovery workflow in PR #457.

- Pipeline #51711070361: SUCCESS.
- Provenance #51711070409: SUCCESS; attestation https://github.com/MILANA808/milana808.github.io/attestations/86597336; Rekor index 4580766366.
- Structure Discovery #51711070521: SUCCESS.
- `lake build --wfail`: SUCCESS, 8,926 jobs.
- LeanChecker, global axiom audit, DiscoveryExperiment01 check, trace compilation, and placeholder scan: SUCCESS.
- Executable `pythonDFSLastTwo` and `pythonDFSRecognizePop`: `[propext]` only.
- `pythonDFSRecognizePop_sound`: `[propext, Classical.choice, Quot.sound]`; do not describe this theorem as classically independent.
- `pythonDFSRecognizePop_complete`: `[propext]`.
- Five negative examples compile.

**Boundary:** this closes POP recognition only. ADVANCE/PUSH recognizers and a unified transition recognizer remain NOT IMPLEMENTED. Finite Python trace certificates do not establish universal refinement of the Python implementation.


## Post-merge confirmation — 2026-12-25

The verified T10.2 POP recognizer is now integrated into `main` by squash commit `9685aaf07aa3d1a9d76348d16a7212aed0b5f1d2` (PR #457). The post-merge Automated Proof Pipeline #51712324472 and Lean provenance attestation #51712324267 both passed. The main-commit attestation is https://github.com/MILANA808/milana808.github.io/attestations/86600430.

The acceptance boundary remains unchanged: POP only. ADVANCE/PUSH recognizers, a unified constructive transition decider, and universal Python-source refinement remain NOT IMPLEMENTED.
