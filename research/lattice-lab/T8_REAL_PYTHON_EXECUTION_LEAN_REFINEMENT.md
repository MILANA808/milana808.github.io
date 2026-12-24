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


## 8. Runtime harness and independent checker added

The Draft branch now includes:

- `python_execution_trace.py` — AST-based loop-boundary observation using `sys.settrace`; captures the real function's loop states and nested `viable_targets` returns; records Python runtime, inputs, source SHA-256, Git blob SHA-1, and caller-supplied source revision; writes a deterministic JSON envelope with a digest.
- `verify_python_execution_trace.py` — independent arithmetic recomputation of the capacity/GCD/modular-residue pruning conjunction; validates query order/completeness, bottom-first stack/path shape, advance/push/pop/root-exhaustion transitions, terminal witness, source SHA-256, and Git blob SHA-1.
- `tests/test_python_execution_trace.py` — scenarios for success, advance, push, pop, root exhaustion, no initial candidate, empty-input branches, and trace mutation/source identity checks.

Example invocation:

```bash
python research/lattice-lab/python_execution_trace.py \
  --solver research/lattice-lab/signed_sum_solver.py \
  --weights 1,2 --radius 1 --scale 3 \
  --revision 6bb7878e58c0208bc69549b07a7a4ea5e5db5418 \
  --output /tmp/aksi-dfs-trace.json

python research/lattice-lab/verify_python_execution_trace.py \
  /tmp/aksi-dfs-trace.json \
  --source research/lattice-lab/signed_sum_solver.py
```

The trace is sampled at completed loop boundaries. It does not record every Python assignment as a Lean transition. The intermediate parent-cursor mutation before a possible child append remains an interpreter microstep and is deliberately not treated as a completed abstract DFS step.

## 9. Verification update

At exact T8 source HEAD `9c77b249dca806d32dd913b38c85764ffa721323`, Automated Proof Pipeline run [#521 / 51689486472](https://github.com/MILANA808/milana808.github.io/actions/runs/51689486472) completed the Python regression job successfully:

- Python 3.12.16.
- `Ran 24 tests in 4.669s`.
- Result: `OK`.
- This includes the initial seven execution-trace tests and the existing signed-sum / coverage regression tests.
- The trace tests ran against the solver checked out from the PR's exact source tree, and the checker was given the solver path for SHA-256 binding.

The subsequent mutation-hardening commits added state mutation, reordered-event, returned-result mutation, Git blob pinning, and source-blob tampering tests. Those newer additions are at later HEADs and must not inherit the earlier green result. Their exact-head pipeline is pending.

The Research Lab workflow for HEAD `c7875e7b8c04ab19ff597c73279d729fb0180f1f`, run [#1055 / 51689618068](https://github.com/MILANA808/milana808.github.io/actions/runs/51689618068), completed SUCCESS; that workflow runs the repository's Node.js research tests and public-page wiring check, not the Python trace suite.

## 10. Revised acceptance status

| Level | Status | Evidence / boundary |
|---|---|---|
| Runtime observation | **Reached for the tested cases** | Real Python function executed under the trace hook; loop-boundary states and actual pruning-query returns were recorded. |
| Independent finite validation | **Reached for the initial tested cases** | Independent checker accepted the observed traces; initial seven trace tests passed inside the exact-source 24-test Python job. Newer mutation-hardening additions await their own exact-head run. |
| Lean finite-trace verification | **Not reached** | No JSON-to-Lean importer or theorem constructing `PythonDFSReachable` from the checked trace exists yet. |
| Universal refinement | **Not established** | The runtime trace and checker do not prove all possible CPython executions follow the Lean relation. |

No Python production function, Lean theorem, or proof statement has been modified. The new Python files are observation and finite-checking tools only. The next T8 task is to define a canonical trace-to-Lean representation and prove the imported finite transitions, without pretending that this yields universal CPython refinement.


## 11. Mutation-test defect found and correction

A later exact-head run exposed a checker defect:

- T8 HEAD `35ff588e91824f2b8dfc41c97ba5ed392c1829e8`.
- Automated Proof Pipeline run #526: [51689763103](https://github.com/MILANA808/milana808.github.io/actions/runs/51689763103).
- Python job ran 28 tests; 27 passed and the reordered-event mutation test failed because the checker accepted the altered event order.

Cause: the checker compared the filtered viability-query list and loop-state list independently, but did not enforce their cross-kind ordering in the original event stream. Swapping the initial query and first loop-state event therefore survived the earlier checks.

Correction committed at `de07311ca3ebfa73227a4979462bd68b4a37d095`: the checker now derives the expected complete event-kind sequence from each loop-boundary state and requires the observed sequence to match exactly. The reordered-event test remains as a regression test.

The local prototype test suite (8 trace tests) passed after this correction against the locally reconstructed solver copy. That local run is not an exact-source CI result. Run #527 was cancelled when a later commit superseded it. The corrected exact-head pipeline is run #528 at HEAD `5fa766de504a531025ac4aec38fa04413c305d4b`; its Python job has now passed all 28 tests, while Lean build/axiom audit and Velvet were still in progress at the last poll.


## 12. Corrected exact-head verification

At PR HEAD `5fa766de504a531025ac4aec38fa04413c305d4b`, Automated Proof Pipeline run #528 ([51689886449](https://github.com/MILANA808/milana808.github.io/actions/runs/51689886449)) reports:

- Python regression: **SUCCESS**, 28 tests in 6.986 seconds.
- Lean build / LeanChecker / axiom audit: in progress at last poll.
- Velvet mutable DFS invariant pilot: in progress at last poll.

The Python suite includes the corrected cross-kind event-order test, source SHA/Git-blob binding, state/path mutation, return mutation, and all pre-existing signed-sum tests. This establishes finite runtime observation and finite independent checking for the tested cases only. It does not establish a Lean proof from the trace or universal CPython refinement.
