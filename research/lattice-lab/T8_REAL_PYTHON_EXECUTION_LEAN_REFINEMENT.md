# T8 — Real Python Execution to Lean Refinement: Initial Audit

**Status:** research audit in progress; no runtime-to-Lean bridge claimed.  
**Audited Python revision:** `6bb7878e58c0208bc69549b07a7a4ea5e5db5418`  
**Python file:** `research/lattice-lab/signed_sum_solver.py`  
**GitHub-reported blob SHA:** `14a00082fb858377ef1eb7b8124e526ba06fe10a`  
**Audited Lean file:** `research/lattice-lab/formal/AksiLatticeFormal.lean`  
**Lean file blob SHA:** `f730b5f978554dba101c9cbdf3959eaa297215c7`

## 1. Confirmed existing Lean structures

The audited Lean source already contains:

- `PythonDFSState`: bottom-first Python stack plus mutable path.
- `pythonDFSStateToLean`: reverses the Python stack into the active-first Lean frame order.
- `PythonDFSStep`: concrete `advance`, `push`, and non-root `pop` constructors.
- `PythonDFSTerminalSuccess`: terminal success as an event, not an ordinary state transition.
- `PythonDFSRootExhaustion`: root exhaustion as a separate event.
- `python_dfs_step_refines_lean`.
- `PythonDFSReachable`.
- `python_dfs_reachable_refines_lean`.

The same Lean file already contains the abstract DFS ranking and termination development, including `dfsFrameWork`, `dfsStateWork_strictly_decreases_on_step`, `dfs_progress_wellFounded`, and `dfs_execution_terminates`.

These declarations must be reused. T8 must not duplicate the ranking proof or rename the existing relations merely to create the appearance of progress.

## 2. Concrete Python execution facts

The actual `find_signed_representation` implementation:

1. Freezes and validates weights, radius, scale, and moduli.
2. Builds suffix capacity, suffix GCD, and per-modulus suffix residue tables.
3. Creates ordered signed targets: `(scale,)` when scale is zero, otherwise `(scale, -scale)`.
4. Calls nested `viable_targets(0, 0, targets)`.
5. Has a separate empty-input branch that creates no DFS frame.
6. For nonempty viable input, initializes `stack = [(0, 0, viable, -radius)]` and `path = []`.
7. Uses the last element of a bottom-first stack as the active frame.
8. Pops an exhausted frame when `next_coefficient > radius`; it pops one path coefficient only when a parent remains.
9. Otherwise increments the active frame cursor before calculating the child.
10. Calls `viable_targets` for the child.
11. Pushes a nonterminal viable child and appends its coefficient to the mutable path.
12. Returns terminal success as `(target, tuple(path) + (coefficient,))`.
13. Runs `verify_representation` on a found witness before returning it.

## 3. Important trace-boundary finding

The Python implementation increments the parent cursor in one statement and, only after viability and terminal checks, may append the child frame and path coefficient in later statements.

The Lean `PythonDFSStep.push` constructor represents the complete parent-cursor increment plus child/path append as one abstract DFS transition. The intermediate Python interpreter state after cursor increment but before a child push is therefore a microstate, not a state that should automatically be equated with a completed `PythonDFSStep`.

A line-by-line trace that treats every assignment as one Lean transition would be unsound.

The appropriate first observation boundary is the top of each `while stack` iteration, where the previous iteration's outcome is complete. At that boundary:

- an ordinary failed candidate appears as an incremented cursor (`advance`);
- a successful nonterminal candidate appears as parent cursor increment plus child/path append (`push`);
- an exhausted child appears as stack/path truncation (`pop`);
- an exhausted root appears as an empty stack without a path pop;
- terminal success is captured separately from the last active state and returned witness.

Nested `viable_targets` return observations are needed to audit pruning decisions. This is runtime instrumentation evidence, not a proof of interpreter semantics.

## 4. What existing Lean refinement proves — and does not prove

The theorem `python_dfs_step_refines_lean` takes a proof of `PythonDFSStep` as an input and derives the corresponding Lean `DFSStep`.

The theorem `python_dfs_reachable_refines_lean` takes a proof of `PythonDFSReachable` as an input and lifts it to `DFSReachable`.

These are valid formal bridges between the two *defined relations*. They do not extract a proof from a CPython execution, and they do not prove that the Python interpreter's execution of `find_signed_representation` generates a trace satisfying `PythonDFSReachable`.

The missing bridge is thus not another invariant-preservation theorem. It is an executable-source-to-observed-state argument, followed by a justified connection from observations to the formal transition relation.

## 5. T8 implementation plan

The first runtime harness should:

- load the actual solver file from the tested checkout;
- identify the `while stack` loop structurally through Python AST, rather than hard-coding a line number;
- use `sys.settrace` to snapshot state only at loop boundaries;
- record actual returns from nested `viable_targets`;
- record the source file SHA-256, Git blob SHA-1, requested revision, Python implementation/version, and exact input;
- serialize deterministically and hash the trace envelope;
- restore the previous trace function in a `finally` block;
- refuse to replace an already-installed trace function.

The independent checker must recompute the capacity/GCD/modular-residue pruning conjunction separately, validate the initial state, verify every loop-boundary state change, validate terminal success or root exhaustion, and reject tampered, omitted, reordered, or inconsistent events.

A digest is an integrity checksum, not authentication. A runtime trace is an observation of one execution, not a universal proof.

## 6. Current evidence status

| Level | Status | Reason |
|---|---|---|
| Runtime observation | Not yet accepted | Harness must run against the exact repository file and bind its source revision. |
| Independent validation | Not yet accepted | Checker and mutation tests must be committed and run on the exact source. |
| Lean finite-trace verification | Not yet implemented | No imported trace-to-Lean checker has been added. |
| Universal refinement | Not established | Requires a justified model of the relevant Python execution semantics and complete branch correspondence. |

No Python production code or existing Lean theorem was changed in this audit. No Lean proof result is claimed by this document.

## 7. Exact baseline references

- PR #443: https://github.com/MILANA808/milana808.github.io/pull/443
- Python source at audited revision: https://github.com/MILANA808/milana808.github.io/blob/6bb7878e58c0208bc69549b07a7a4ea5e5db5418/research/lattice-lab/signed_sum_solver.py
- Lean source at audited revision: https://github.com/MILANA808/milana808.github.io/blob/6bb7878e58c0208bc69549b07a7a4ea5e5db5418/research/lattice-lab/formal/AksiLatticeFormal.lean
- T7.11 audit: https://github.com/MILANA808/milana808.github.io/blob/6bb7878e58c0208bc69549b07a7a4ea5e5db5418/research/lattice-lab/T7_11_PYTHON_DFS_REFINEMENT_AUDIT.md
