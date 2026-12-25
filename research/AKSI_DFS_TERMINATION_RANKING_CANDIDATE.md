# AKSI — Audit correction: DFS termination ranking already formalized

**Date:** 2026-12-25  
**Repository:** `MILANA808/milana808.github.io`  
**Target PR:** [#443](https://github.com/MILANA808/milana808.github.io/pull/443)  
**Inspected source head:** `6bb7878e58c0208bc69549b07a7a4ea5e5db5418`  
**Lean file blob:** `f730b5f978554dba101c9cbdf3959eaa297215c7`  
**Python file blob:** `14a00082fb858377ef1eb7b8124e526ba06fe10a`

## 1. Correction

The initial hypothesis that the signed-sum DFS lacked a well-founded ranking measure was wrong. Full inspection of `AksiLatticeFormal.lean` found that the ranking and abstract termination proof already exist. Do not implement a duplicate.

The relevant existing declarations include:

- `dfsFrameWork` and `dfsStateWork`;
- `dfsFrameWork_cursor_decomposition`;
- `dfsStateWork_advance_head_decreases`;
- `dfsStateWork_push_child_head_decreases`;
- `dfsStateWork_pop_child_head_decreases`;
- `dfsStateWork_strictly_decreases_on_step`;
- `dfs_progress_decreases`;
- `dfs_progress_wellFounded`;
- `dfs_execution_terminates`;
- `dfs_nonempty_result_execution_terminates`.

These declarations define a natural-valued remaining-work measure, prove strict decrease for each ordinary transition and root exhaustion, and establish finite termination of the abstract operational machine under the stated invariant. The PR #443 exact-head Automated Proof Pipeline #513 (run [51677800112](https://github.com/MILANA808/milana808.github.io/actions/runs/51677800112)) completed SUCCESS, including `lake build --wfail` and unfinished-proof-placeholder rejection. The visible run steps do not show a separate LeanChecker or axiom-audit step, so this report does not claim either was run.

## 2. Existing Python / Lean refinement declarations

The same Lean file also defines a concrete Python-order state and transition relation:

- `PythonDFSState`;
- `PythonDFSStep`;
- `PythonDFSTerminalSuccess`;
- `PythonDFSRootExhaustion`;
- `python_initial_state_refines_lean`;
- `python_dfs_step_refines_lean`;
- `python_dfs_reachable_preserves_lean_invariant`;
- `python_dfs_reachable_refines_lean`;
- `python_terminal_success_refines_lean`;
- `python_root_exhaustion_refines_lean`.

These are meaningful formal results. In particular, assuming a trace in the Lean-defined `PythonDFSReachable` relation, its steps lift to the abstract Lean reachability relation and preserve the invariant.

## 3. Remaining boundary

The missing link is not the ranking function. It is the proof that execution of the **actual Python function** `find_signed_representation` generates exactly a trace accepted by `PythonDFSReachable`.

The relation `PythonDFSReachable` is defined in Lean. The theorem `python_dfs_step_refines_lean` takes a proof of a `PythonDFSStep` as an input; it does not derive that proof from CPython execution, Python AST, or a source extractor.

I did not find an end-to-end theorem connecting:
1. the concrete Python function's execution;
2. an extracted concrete trace;
3. the Lean-defined `PythonDFSReachable` relation;
4. the existing abstract well-founded termination theorem.

The Python source docstring explicitly describes an executable reference implementation and finite comparison against a brute-force oracle. It does not claim CPython interpreter/AST refinement.

## 4. Correct next engineering task

Do not rediscover or duplicate `dfsFrameWork`. Work on **Executable Python / Lean trace correspondence**:

1. Pin the exact Python source blob and commit.
2. Define a trace schema for all mutable state fields, branch decisions, and return/exit events.
3. Instrument the actual Python function in a test harness to emit the trace.
4. Independently validate the trace against a small reference interpreter or a separately written transition checker.
5. Check all Python trace steps against `PythonDFSStep`.
6. Cover initialization, advance, push, child pop, root exhaustion, terminal success, empty weights, and no viable initial target.
7. Prove the extracted trace is a `PythonDFSReachable` trace, or clearly state which parts are only tested.
8. Compose the resulting correspondence with the already existing Lean refinement and termination theorems.

A finite trace comparison is empirical evidence, not a universal proof. A universal source-to-transition theorem requires a trusted formalization of the relevant Python semantics or an explicitly bounded source subset and a verified translation.

## 5. Research integrity

This is not a blind discovery result. The target's Python and Lean semantics were already visible and human-guided. Label this task assisted source-refinement research.

Do not claim:
- that the DFS ranking is newly discovered;
- that abstract operational termination alone proves the CPython function terminates;
- that finite differential tests prove universal source correspondence;
- that a passing CI run establishes scientific novelty.

**Current conclusion:** the abstract DFS ranking and operational termination proof already exist in Lean. The next real gap is executable Python trace correspondence, not a new ranking function.


## Update after T7.11–T10.2 — 2026-12-25

The former gap "no concrete Python execution trace" has narrowed: the release integration PR #457 imports a real Python DFS trace into Lean, compiles a trace certificate, and verifies POP recognition. The exact source SHA `2ec4ee57fa3497ad62eadf2bcc70d65b94ffd523` passed the Automated Proof Pipeline, provenance attestation, and Structure Discovery workflows.

This is finite evidence only. It does not establish that every possible Python execution maps to a Lean transition sequence. The executable POP recognizer is verified; ADVANCE/PUSH recognizers and a unified transition decider are still absent. The remaining proof obligation is a universal source-derived correspondence covering all branches and edge cases, not another isolated finite trace.


## Main-branch release confirmation — 2026-12-25

The finite Python-to-Lean trace certificate and POP recognizer are now merged at `9685aaf07aa3d1a9d76348d16a7212aed0b5f1d2`. Post-merge Pipeline #51712324472 and provenance #51712324267 passed.

The remaining boundary is universal: prove that every relevant execution branch of the Python DFS maps to the Lean transition relation. The finite trace certificate does not discharge that obligation; ADVANCE/PUSH recognizers and a unified transition decider remain unimplemented.
