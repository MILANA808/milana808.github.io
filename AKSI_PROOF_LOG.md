# AKSI proof log — signed-sum DFS refinement

## Baseline decision

Исходная точка: 0f376fb8f9c005e580725db95d6c67ceba505bb5. PR #425/#426 исключены из базовой линии. Причина: не проходили Pipeline #274.

- Approved baseline commit: `0f376fb8f9c005e580725db95d6c67ceba505bb5`
- Baseline verification: Pipeline #274, run [50414995807](https://github.com/MILANA808/milana808.github.io/actions/runs/50414995807), conclusion: success.
- PR #425 and PR #426: excluded; no code or documentation from those branches is imported.
- `OperationalFramesMatchPath` from PR #425: not imported. Any new definition must be authored independently on this baseline and checked against the approved executable specification.
- Working branch: `aksi-formalization-base`, created directly from the approved baseline commit.
- Git access: GitHub ref/API access is available. A local shell checkout is not available in this execution environment; the remote working branch is the isolated work target.
- Baseline source blobs checked:
  - Lean `research/lattice-lab/formal/AksiLatticeFormal.lean`: `3e7ef79b2a7818b65728b24b6a079d7dbe45d23f`
  - Python `research/lattice-lab/signed_sum_solver.py`: `d7faa62fa5409465103e66e350348068309bef98`
- Executable specification supplied for this work was retrieved by its exact blob SHA `31e56e446b1b43f41fc5cd42277b523a56eeafb2`. It is not present as a path in the approved baseline tree; it is treated as an external, source-derived specification only, not imported into the baseline.

## A1 — unified DFS operational invariant

Status: implementation committed; exact-SHA verification pending. No A1 proof is claimed accepted yet.

- Lean implementation commit before this log update: `858fc68fd26674a43839ba1cc792587424f65926`.
- New baseline-local declarations:
  - `OperationalFramesMatchPath`: active-first recursive frame/path relation; every child-parent recursion requires a nonempty path and consumes its final coefficient.
  - `OperationalFramesParentCursorAdvanced`: parent cursor equals the creating coefficient plus one.
  - `OperationalFramesCandidateProvenance`: root and child candidate lists are exact stable executable filters of their respective ordered source lists.
  - `OperationalFramesPruningSound`: every removed candidate has no bounded completion from that frame's suffix and partial sum; retained candidates need not have a completion.
  - `DFSOperationalStateInvariant`: combines the recursive stack/path relation, stack shape, cursor bounds, parent advancement, candidate provenance, pruning soundness, nonempty-path condition, nonempty input, and deduplicated moduli.
  - `initial_state_invariant`: initialization theorem for the nonempty-input DFS branch, under validated deduplicated moduli and a nonempty initial viable-candidate list.
- The recursive relation was authored anew on the approved baseline; no code was copied from PR #425.
- `#print axioms DFSOperationalStateInvariant` and `#print axioms initial_state_invariant` commands are included in the Lean source.
- Pending acceptance: exact-head `lake build --wfail`, LeanChecker, no-placeholder scan, and axiom audit. The exact final commit and all outcomes must be recorded after the run finishes.



## A1 syntax-only correction — reserved identifier

- Cause: `prefix` is a reserved token in Lean 4 and was used as a binder in the three A1 recursive clauses.
- Change: renamed that binder and its references to `pathPrefix` in `OperationalFramesParentCursorAdvanced`, `OperationalFramesCandidateProvenance`, and `OperationalFramesPruningSound`.
- Scope: identifier rename only; no definition, theorem statement, proof tactic, Python source, or mathematical obligation was changed.
- Outstanding issues intentionally left open: the `omega` goal, the unsolved goals in `initial_state_invariant`, and `sorryAx`. They are not addressed in this syntax-only step.
- LeanChecker has not been run and A1 is not claimed proven.
- Verification target: run `lake build --wfail` on the new exact commit; expected outcome is that the reserved-token parser errors disappear while the known mathematical proof errors remain.



## A1 monitoring result — syntax-only correction at exact SHA

- Verified head: `2e93081e8224ee05dcbab1193232c449f45485af` (PR #427; approved base `0f376fb8f9c005e580725db95d6c67ceba505bb5`).
- Pipeline run: [50422875328](https://github.com/MILANA808/milana808.github.io/actions/runs/50422875328), completed with overall conclusion `failure`.
- Job results: Signed-sum coverage finite exhaustive regression — `success`; Lean build, checker, and axiom audit — `failure`; Velvet mutable DFS invariant pilot — `success`; verification report and failure tracking — `success`.
- Syntax correction outcome: the prior parser errors `unexpected token 'prefix'` (three binder locations and associated parser cascades) are absent from this build log. The `introN` failure reported on the preceding SHA is also absent.
- Remaining Lean errors: `AksiLatticeFormal.lean:5889:20` — `omega could not prove the goal` (reported counterexample constraints include `a ≥ 0`, `a + b ≤ -1`, with `a := ↑r`; and `b ≥ 0`, `a - b ≥ 2`, with the frame cursor and `b := ↑r`). `AksiLatticeFormal.lean:5892:2` — unsolved goals, case `refine_5`, for `OperationalFramesCandidateProvenance` in the initial-state theorem.
- The build emitted `#print axioms`: `DFSOperationalStateInvariant` depends on `[propext, Classical.choice, Quot.sound]`; `initial_state_invariant` depends on `[propext, sorryAx, Classical.choice, Quot.sound]`. Thus `sorryAx` remains in the elaborated theorem.
- LeanChecker and the separate axiom-audit step were skipped because `lake build --wfail` failed. No successful LeanChecker or audit result is claimed. A source scan found no literal `sorry`, `admit`, or `sorryAx` tokens in the Lean file, but the elaborated theorem still reports `sorryAx`.
- Conclusion: the reserved-identifier syntax errors are resolved at this SHA, but `lake build --wfail` still fails on mathematical proof obligations. A1 is **not proven**.
- Scope of this record: journal-only monitoring entry. No Lean or Python source was changed. PR #427 and #428 remain Draft; PR #425/#426 remain excluded.



## A1 stage 1 — root cursor bounds

- Parent commit: `3447b1d330a0d17cbd452b88eaae1650835d157b`; approved base remains `0f376fb8f9c005e580725db95d6c67ceba505bb5`.
- Scope: only the cursor-bound subgoal in `initial_state_invariant` was changed. The syntax correction and all definitions are untouched; Python source is untouched.
- Context at the former line 5889: after `intro frame hframe`, simplification of the nonempty initial-state branch and `subst frame` identify the only frame with the root record `{ index := 0, partialSum := 0, candidates := ..., nextCoefficient := -(r : ℤ) }`. The two invariant obligations are `-(r : ℤ) ≤ frame.nextCoefficient` and `frame.nextCoefficient ≤ (r : ℤ) + 1`.
- Diagnosis from the exact Lean diagnostic: `omega` treated the projection `({ ..., nextCoefficient := -(r : ℤ) } : DFSOperationalFrame).nextCoefficient` as an opaque integer variable. Its countermodels therefore varied the projection independently of `r`; this was not a missing semantic input hypothesis. The record projection is definitionally equal to `-(r : ℤ)`.
- Repair: after substituting the root frame, the proof now changes the goal explicitly to `(-(r : ℤ) ≤ -(r : ℤ)) ∧ (-(r : ℤ) ≤ (r : ℤ) + 1)` and invokes `omega`. This uses only the existing fact `r : ℕ`; it adds no assumption and changes no invariant meaning.
- Stage 2 provenance obligation is deliberately untouched and remains open at this stage. No claim that A1 is proven.


## A1 stage 2 — initial candidate provenance

- Parent commit: `73488c09b3d9b853a3c8039f99c8f3d1982099c9`; stage 1 is isolated in its preceding commit `73488c09b3d9b853a3c8039f99c8f3d1982099c9`.
- Scope: only the initial-state candidate-provenance proof was changed. The definition `OperationalFramesCandidateProvenance`, the executable filter, all Python code, and the cursor proof are unchanged.
- Exact obligation: in the singleton-root branch, prove `root.candidates = pythonViableCandidatesExecutable r weights 0 0 moduli (pythonSignedInitialTargets scale)` for the root frame created by `dfsOperationalInitialState`.
- Diagnosis: the prior simplifier unfolded `pythonSignedInitialTargets` in the goal, but the available nonemptiness hypothesis `hinitial` still mentioned the opaque helper. Consequently the dependent `if` in `dfsOperationalInitialState` did not reduce, and the provenance definition remained applied to an unreduced conditional state.
- Repair: introduced only a normalized form `hinitial'`, proved by `simpa [pythonSignedInitialTargets] using hinitial`, then simplified the initial state and provenance with that matching hypothesis. Once the nonempty branch reduces, the root record's `candidates` field is definitionally the very same executable `List.filter` result required by the provenance definition; simplification closes the exact list equality, preserving order and duplicates exactly.
- No `List.mem_filter` or induction lemma is needed for this particular root obligation: the proposition is equality with the identical filter expression, not a pointwise membership claim. The child-recursion clause of the definition is not exercised by a one-frame initial state. No definition was weakened or rewritten.
- Both stages have now been committed separately. Exact-head pipeline, no-placeholder scan, `#print axioms`, LeanChecker, and axiom audit remain to be checked on the final stage-2 SHA. A1 is not claimed proven.


### Stage 2 proof refinement — explicit stable-filter induction

- Follow-up to stage-2 commit `cdda5840c2a1a124cd4d37c9f4a272531e9e610c`; the stage-1 commit remains separate and unchanged.
- Added `list_filter_eq_of_pointwise_eq`, proved by induction over the input list and `List.filter_cons`. The induction proves that pointwise-equivalent Boolean predicates yield identical filtered lists while retaining the original relative order of surviving elements.
- The root candidate provenance obligation now invokes this lemma on the exact ordered initial target list and the executable viability predicate. Both predicates are definitionally identical here; the helper makes the order-preserving filter reasoning explicit rather than relying solely on simplification of a copied expression.
- No changes to `OperationalFramesCandidateProvenance`, the executable filter, Python code, or theorem assumptions. Final build/checker/axiom status is pending the exact new SHA.


## A1 pipeline #286 — final result for stage-2 SHA

- Tested PR head SHA: `992e9de4e1f860511f95d4defc4c09a8474b2bab`; CI checked merge commit `18d2917126de68a3c532d5973e43a3120e8711f6` (merge of that head into approved base `0f376fb8f9c005e580725db95d6c67ceba505bb5`). Pipeline: https://github.com/MILANA808/milana808.github.io/actions/runs/50425276495
- Job results: Signed-sum coverage finite exhaustive regression — SUCCESS; Velvet mutable DFS invariant pilot — SUCCESS; Lean build, checker, and axiom audit — FAIL; Verification report and failure tracking — SUCCESS.
- `lake build --wfail` compiled/elaborated `AksiLatticeFormal.lean` far enough to emit the requested axiom reports, but the build target failed. Exact Lean log diagnostics:
  - `warning: AksiLatticeFormal.lean:5833:5: Variable name `h` is not explicitly referenced.`
  - `warning: AksiLatticeFormal.lean:5929:4: try 'simp' instead of 'simpa'`
  - `warning: AksiLatticeFormal.lean:5932:15: This simp argument is unused: OperationalFramesPruningSound`
  - Terminal build lines: `Some required targets logged failures:`, `- AksiLatticeFormal`, `error: build failed`, `lake build failed`.
- There is no location-specific Lean error reported for the cursor-bound proof or the candidate-provenance proof. Both declarations were elaborated sufficiently for the compiler to emit the axiom reports. The former `omega` goal is therefore no longer the reported blocker; the `OperationalFramesCandidateProvenance` initialization goal is likewise not reported as an unsolved goal. The three warnings above are the logged blockers under `--wfail`, including an unused-variable warning at line 5833 and linter warnings in the new proof region.
- Exact `#print axioms` output from the CI log:
  - `'AksiLatticeFormal.DFSOperationalStateInvariant' depends on axioms: [propext, Classical.choice, Quot.sound]`
  - `'AksiLatticeFormal.initial_state_invariant' depends on axioms: [propext, Classical.choice, Quot.sound]`
  Neither output contains `sorryAx`.
- LeanChecker: requested by the action, but its step was **SKIPPED** because the build failed; no LeanChecker SUCCESS is available. Axiom audit: requested, but its step was **SKIPPED** for the same reason; no successful audit is available.
- Source scan of `AksiLatticeFormal.lean` at this SHA found no literal `sorry`, `admit`, or `sorryAx` tokens.
- Conclusion: A1 is **NOT PROVEN** at this SHA. Although both requested declarations have axiom reports without `sorryAx`, the mandatory `lake build --wfail` result is FAIL and LeanChecker did not run successfully. Axiom audit also did not run. No Lean or Python source was changed in this monitoring step.
- PR #427 and PR #428 remain open Drafts; PR #425/#426 were not used.


## A1 warning cleanup — Pipeline #288 final result

- Lean source commit / PR #427 head SHA: `0462339500f2f29467b65ae5b03b8744bd46e25b`; Lean blob: `661bf6b1ee5a5d76364be2394f7906d828728433`. Approved base: `0f376fb8f9c005e580725db95d6c67ceba505bb5`.
- Pipeline #288: [run 50427207892](https://github.com/MILANA808/milana808.github.io/actions/runs/50427207892), completed successfully. GitHub Actions checked merge commit `4677a91f2adc035554229e5b3e88df8670996e0e`, which is the merge of PR head `0462339500f2f29467b65ae5b03b8744bd46e25b` into the approved base. The tested PR head is therefore the exact Lean commit above; the CI checkout SHA is the merge commit, not the head SHA.
- Job results:
  - Signed-sum coverage finite exhaustive regression — SUCCESS.
  - Velvet mutable DFS invariant pilot — SUCCESS.
  - Lean build, checker, and axiom audit — SUCCESS.
  - Verification report and failure tracking — SUCCESS.
- The three warnings previously reported at lines 5833, 5929, and 5932 are absent from the completed Lean job log. Specifically: the unused binder `h` warning is gone; the `simpa`-instead-of-`simp` warning is gone; the unused `OperationalFramesPruningSound` simp-argument warning is gone. No Lean `warning:` lines were emitted in the completed job log. The build was run with warnings treated as errors and completed successfully: `Build completed successfully (8925 jobs).`
- The former `omega` cursor-bound goal and the initial `OperationalFramesCandidateProvenance` obligation are no longer reported as open/failing obligations; the full Lean build completed successfully.
- LeanChecker: RUN; SUCCESS. Log: `Checking environment with leanchecker`, followed by action outcome `success`.
- Axiom audit: RUN; SUCCESS. Exact audit summary: `axiom-audit: audited 756 declaration(s) under 'AksiLatticeFormal'; all within the allowlist [propext, Classical.choice, Quot.sound].` Followed by `axiom-audit completed successfully`.
- Exact axiom reports from the completed CI log:
  - `info: AksiLatticeFormal.lean:5940:0: 'AksiLatticeFormal.DFSOperationalStateInvariant' depends on axioms: [propext, Classical.choice, Quot.sound]`
  - `info: AksiLatticeFormal.lean:5941:0: 'AksiLatticeFormal.initial_state_invariant' depends on axioms: [propext, Classical.choice, Quot.sound]`
  Neither includes `sorryAx`.
- Placeholder scan result: `No sorry/admit/sorryAx placeholders found.` Thus the Lean file contains no literal `sorry`, `admit`, or `sorryAx` token according to the CI scan.
- Conclusion: A1 is **PROVEN under the stated acceptance criteria for this exact PR head**: `lake build --wfail` SUCCESS; LeanChecker SUCCESS; axiom audit SUCCESS; `initial_state_invariant` has no `sorryAx`; source placeholder scan is clean. This is a formal result for the declarations in the Lean source, not by itself a proof that the Lean model refines every behavior of the Python executable.
- No Lean or Python source was changed in this monitoring step. Journal-only update. PR #427 and #428 remain open Drafts and unmerged; PR #425/#426 remain excluded.

## A2 — DFSStep (commit 1)

- Added only the approved three-constructor relation and its #print axioms command. The advance guards use the old cursor; push increments the parent exactly once.
- terminalSuccess and the index-bound lemma are not added. No Python or A1 definitions changed.
- Exact-head build, LeanChecker and axiom audit pending; no verification claim yet.


## A2 — preservation theorem attempt (commit 3)

- Added `list_take_succ_eq_append_of_getElem?_eq_some`, deriving one-cell prefix extension from the exact optional lookup.
- Added `dfs_step_preserves_invariant` by cases on the three approved `DFSStep` constructors.
- Advance reuses `operational_advance_preserves_shape`; pop reuses the recursive tail clauses of MatchPath, ParentCursorAdvanced, CandidateProvenance, and PruningSound.
- Push uses `operational_child_frame_matches_extended_prefix`, `operational_push_child_preserves_shape`, and `python_viable_candidate_rejection_executable_has_no_completion`; `hmoduli` is passed directly to the pruning proof.
- No changes to `DFSOperationalStateInvariant`, `initial_state_invariant`, `OperationalFrames*`, or Python.
- Exact-head build, LeanChecker, and axiom audit pending. No proof claim until all gates pass.


### A2 proof review — source-level corrections

- Corrected the push child-sum subgoal to use the exact constructor equality `hsum` without rewriting its coefficient.
- Corrected the pop cursor-membership embedding: the surviving parent is the second element of the old stack; the remaining tail is the third disjunct.
- These are source-level corrections only. The preservation theorem remains unverified until the exact-head Lean build and all mandatory CI gates complete.


## Hash chain v1

- chain_start: 0a3e491d21bdfc2a29f7d621c965264d2decd4290eadd7fc27a4d7f1bcca9576

## Entry 1 (2026-12-19)
- prev_hash: 0a3e491d21bdfc2a29f7d621c965264d2decd4290eadd7fc27a4d7f1bcca9576
- commit_sha: e7f70755905f59b90c6927247488b059d3390db3
- content_hash: 5497d316418ef2436b111a6abe23f73ee2c5a0bce94a01c6a67ece4e0be6479e
- summary: A2 advance invariant transport through the four cursor-irrelevance equivalences; verification pending.

## Entry 2 (2026-12-19)
- prev_hash: 8ef6bd69dff2ca0078ea5b71e12b5c1872b695ae4fadb913fab8f990ef48f147
- commit_sha: a534497bc630b01d40f1f56accf7123a8192c48b
- content_hash: 5497d316418ef2436b111a6abe23f73ee2c5a0bce94a01c6a67ece4e0be6479e
- summary: A2 B — advance preservation attempt recorded on the journal commit. This entry continues the existing hash chain without changing the prior journal prefix or Entry 1.
- Lean source commit B: `e7f70755905f59b90c6927247488b059d3390db3`.
- Parent Lean SHA: `4d9008d5208a896457767e91ed1e9b49c51a9e1c`; approved base remains `0f376fb8f9c005e580725db95d6c67ceba505bb5`.
- Advance branch transports MatchPath, ParentCursorAdvanced, CandidateProvenance, and PruningSound through the four top-cursor irrelevance equivalences; the equivalence direction `newCursor ↔ oldCursor` is used to transfer the old invariant to the updated frame.
- Advanced cursor bounds follow from the existing lower cursor invariant and the constructor guard `frame.nextCoefficient ≤ r`.
- Scope preserved: L1/L2/L3/L4/L6, DFSStep, DFSOperationalStateInvariant, initial_state_invariant, OperationalFrames* definitions, and Python were not changed by B; pop, push, and DFSReachable were not started.
- No `sorry`, `admit`, or axiom declaration was introduced by B.
- Verification status at journal time: pending exact-head CI; no proof acceptance claimed.


## Verification checkpoint — 2026-12-23

- Exact Lean source head `f0a9c7fb0437aeec7b6a7c4207c9dc2466356dcd`: [proof pipeline 51224567925](https://github.com/MILANA808/milana808.github.io/actions/runs/51224567925) completed successfully.
- Build with warnings as errors, LeanChecker and placeholder scan passed; axiom audit: 801 declarations, allowlist only `propext`, `Classical.choice`, `Quot.sound`.
- Signed-sum regression and Velvet pilot passed. The source includes `dfs_step_preserves_invariant` and `dfs_terminal_success_sound`.
- This is a checkpoint, not a proof of full Python refinement or DFS termination. PR #429 remains draft; no merge performed.

## A2 — root-frame exhaustion checkpoint (2026-12-23)

- Lean source head: `f98aa83620c436271ba9eac2afdf992a6ac78a6d`.
- Added `operationalRootPop` and `operational_root_pop_clears_state`. Under `OperationalStackPathShape`, a state with exactly one root frame necessarily has an empty path; dropping the root frame therefore yields the empty stack and empty path. This formalizes the root-specific branch corresponding to Python's conditional path-pop being skipped when no parent frame remains.
- Exact-head Automated Proof Pipeline: [run 51227255989](https://github.com/MILANA808/milana808.github.io/actions/runs/51227255989) — SUCCESS. The finite signed-sum regression, Velvet pilot, Lean build with warnings treated as errors, LeanChecker, and placeholder scan all passed.
- Exact axiom audit: 817 declarations under `AksiLatticeFormal`; all dependencies within `[propext, Classical.choice, Quot.sound]`. No `sorry`, `admit`, or `sorryAx` placeholders found.
- Lean build log: `Build completed successfully (8925 jobs).`; LeanChecker action SUCCESS.
- Build provenance attestation: [run 51227256012](https://github.com/MILANA808/milana808.github.io/actions/runs/51227256012) — SUCCESS. Research Lab: [run 51227256193](https://github.com/MILANA808/milana808.github.io/actions/runs/51227256193) — SUCCESS.
- Scope: only `research/lattice-lab/formal/AksiLatticeFormal.lean` and this proof log are changed in PR #429. Python implementation remains untouched.
- Limitation: this theorem covers root-frame exhaustion under the abstract stack/path shape invariant. It does not yet prove the full Python loop refines `DFSStep`, nor global termination, completeness, or first-witness behavior. PR #429 remains Draft and unmerged.


## Verification checkpoint — 2026-12-23 (A2 root-exhaustion correction)

- Exact Lean source head: `ef6eb4d74567c32bb606cf3c7de710b6fb5b46c5`.
- Automated Proof Pipeline #350: [run 51229665293](https://github.com/MILANA808/milana808.github.io/actions/runs/51229665293) — SUCCESS on the exact head SHA.
- Lean build with warnings treated as errors (`lake build --wfail)): SUCCESS; LeanChecker: SUCCESS; unfinished-proof placeholder scan: SUCCESS.
- Axiom audit completed successfully under the configured allowlist; no unfinished proof placeholders were found.
- Signed-sum finite exhaustive regression: SUCCESS; Velvet mutable DFS invariant pilot: SUCCESS; Research Lab and Lean build provenance workflows: SUCCESS.
- Corrected the constructor case in `dfs_root_exhaustion_clears_state` by removing the extra pattern binder. No Python source was modified.
- This checkpoint validates the current formal declarations only. Step Trichotomy / Progress and End-to-End Operational Soundness are still separate open goals; no claim of completion is made for either.
- PR #429 remains Draft and unmerged. Its body explicitly states: “No merge is authorized.”


## A4 — well-founded operational progress (2026-12-23)

- Exact Lean source commit: `4d9723589b1dfcbe78aadfd724f06afbb2163ef4`.
- Automated Proof Pipeline #380: [run 51273731759](https://github.com/MILANA808/milana808.github.io/actions/runs/51273731759) — SUCCESS on the exact source SHA.
- All four proof-pipeline jobs passed:
  - Lean build with warnings treated as errors, unfinished-proof placeholder scan — SUCCESS.
  - Signed-sum finite exhaustive Python regression — SUCCESS.
  - Velvet mutable DFS invariant pilot — SUCCESS.
  - Verification report — SUCCESS.
- The Lean job also completed LeanChecker and the configured axiom audit; the audit checked 905 declarations under `AksiLatticeFormal` and accepted only `propext`, `Classical.choice`, and `Quot.sound`. No `sorry`, `admit`, or `sorryAx` placeholders were reported.
- A4 adds `DFSProgress`, proves strict decrease of `dfsStateWork` for ordinary DFS steps and root-exhaustion progress, establishes well-foundedness, and proves `dfs_execution_terminates`.
- Precise theorem boundary: from a live state satisfying `DFSOperationalStateInvariantWithIndexBound`, a finite sequence of ordinary `DFSStep` transitions reaches either a terminal-success state or a state where `DFSRootExhaustion` is enabled. The theorem does not execute the root-exhaustion transition, and it does not prove that the concrete Python interpreter loop refines this Lean relation.
- Python source audit at this SHA: the concrete implementation is `research/lattice-lab/signed_sum_solver.py`, entry point `find_signed_representation`; its local helpers are `_suffix_capacity`, `_suffix_gcd`, `_suffix_residues`, and nested `viable_targets`. The identifiers `pythonViableCandidatesExecutable`, `pythonSignedInitialTargets`, and `pythonViableTargetCheck` are Lean model/specification identifiers, not Python function names. Python source and tests were read only; neither was modified.
- Existing Lean contracts already include one-step indexed read/compute/write lemmas for capacity, GCD, and residue tables, plus frame/path, candidate provenance, pruning-soundness, transition-preservation, and index-bound invariants.
- Remaining refinement gap: prove a loop-wide invariant connecting the concrete descending indexed writes (including initialized cells and right-neighbor reads) to the complete capacity/GCD/residue tables; then connect the combined ordered `viable_targets` filter and actual Python DFS execution to the Lean operational transitions. Finite regression and Velvet pilot are supporting evidence, not a universal Python refinement proof.
- PR #429 remains Draft/open and unmerged. No Python source was changed and no merge was performed.


## A5 — loop-wide Lean list-state correctness for suffix tables (2026-12-23; exact-head acceptance)

- PR: #429; branch: `aksi/a2-preservation-2026-12-19`; PR HEAD checked: `4b0a3d3e5bf69b6144987ceed9009409cd80316c`.
- Automated Proof Pipeline #382: [run 51376431984](https://github.com/MILANA808/milana808.github.io/actions/runs/51376431984) — COMPLETED SUCCESS on workflow head SHA `4b0a3d3e5bf69b6144987ceed9009409cd80316c`.
- CI PR jobs checked out synthetic merge commit `54f98daf7d3e4b250f2675b27f4f245b31651eb0` (PR head merged into base `3f48d8ceaed4317ce3e4cee401aecf1626785e48`). The relevant source blobs in that merge tree are byte-identical to the PR-head blobs: Lean `60eeb081d921cc46416fd54ca9a2afa4e3bbe55c`; Python `d7faa62fa5409465103e66e350348068309bef98`; Python tests `73e1e71d1cc10f3ca0016d8d3f446c7de1ef2efd`; proof log at the time `06388730d7acea4bcda4f4464386640c6979da90`. Thus the checked Lean/Python/test contents match the exact PR head; CI ran in the PR merge context.
- Lean build: `lake build --wfail` — SUCCESS; log: `Build completed successfully (8925 jobs).` No warning output was emitted in the successful build section.
- LeanChecker: SUCCESS; log: `Checking environment with leanchecker` followed by successful action completion.
- Axiom audit: SUCCESS; exactly 905 declarations audited under `AksiLatticeFormal`; all dependencies within the configured allowlist `[propext, Classical.choice, Quot.sound]`.
- Placeholder scan: SUCCESS; exact log: `No sorry/admit/sorryAx placeholders found.`
- Signed-sum finite Python regression: SUCCESS; 14 unittest cases ran and reported `OK`. The dedicated suffix-table exhaustive oracle test passed.
- Velvet mutable DFS invariant pilot: SUCCESS; Velvet project and `AksiVelvetPilot` built successfully (8964 jobs).
- Lean source blob SHA remained `60eeb081d921cc46416fd54ca9a2afa4e3bbe55c`; no Lean change was required for A5 acceptance.
- A5 models and theorems already present and checked:
  - Models: `pythonSuffixCapacityIndexedRun`, `pythonSuffixGcdIndexedRun`, `pythonSuffixResidueIndexedRun`, synchronized `pythonSuffixTablesIndexedRun`.
  - Intermediate-state equivalence: `python_suffix_capacity_indexed_run_eq_loop_state`, `python_suffix_gcd_indexed_run_eq_loop_state`, `python_suffix_residue_indexed_run_eq_loop_state`.
  - Full completion: `python_suffix_capacity_indexed_run_complete`, `python_suffix_gcd_indexed_run_complete`, `python_suffix_residue_indexed_run_complete`.
  - Synchronized results: `python_suffix_tables_indexed_run_eq_loop_state`, `python_suffix_tables_indexed_run_complete`.
  - Boundary support: `list_drop_cursor_eq_cons_drop_succ` for `n < weights.length`, cursor-derived one-step contracts, initial/terminal equalities, and total right-neighbor reads.
- **A5 ACCEPTED** for the finite Lean list-state execution model and its induction-level equivalence to the recursive Lean specifications, including the synchronized capacity/GCD/residue triple.
- **Proof boundary:** this does not prove that the concrete Python interpreter, Python mutable list/set operations, or the complete DFS runtime refine the Lean model. Regression and Velvet are supporting verification, not a universal Python refinement theorem.
- Python source was not modified. PR #429 remains open, Draft, and unmerged; no merge was performed.

## Python runtime refinement — source audit (2026-12-23)

- Audited source: `research/lattice-lab/signed_sum_solver.py`, blob SHA `d7faa62fa5409465103e66e350348068309bef98`. Tests: `research/lattice-lab/tests/test_signed_sum_solver.py`, blob SHA `73e1e71d1cc10f3ca0016d8d3f446c7de1ef2efd`. No Python file was changed.
- `_suffix_capacity(weights, radius)`: allocates a fresh list of length `n+1` initialized to integer zeros; loops with `i = n-1, ..., 0`; reads `table[i+1]` and `weights[i]`; writes `table[i] = table[i+1] + radius * abs(weights[i])`. Returns the list. There is no explicit runtime type/range validation in this helper; annotations do not enforce types. Negative radius is not rejected by this helper; non-integer radius may participate in multiplication if compatible. Boolean values are accepted by Python arithmetic as integers.
- `_suffix_gcd(weights)`: allocates a fresh zero list of length `n+1`; same descending index order; reads right neighbor and writes `gcd(abs(weights[i]), table[i+1])`. It has no explicit input validation; `math.gcd` imposes its own integer-conversion behavior. Radius is not an argument.
- `_suffix_residues(weights, radius, modulus)`: allocates a list of `n+1` distinct empty sets, then assigns terminal cell `table[-1] = {0}`; constructs `range(-radius, radius+1)`; for each descending index reads `weights[i]` and the right-neighbor set `table[i+1]`, then replaces `table[i]` with a fresh set comprehension of `(coefficient * weight + residue) % modulus`. The comprehension iterates coefficient outermost and residue innermost; set iteration order is not a semantic ordering guarantee. This helper has no explicit validation for `radius` or `modulus`; `range` and modulo operations supply Python's runtime errors/semantics. In particular, modulus zero raises during modulo; negative moduli are not rejected here; the public caller separately validates moduli as exact integers at least 2.
- Shared edge behavior directly from these bodies: empty input returns capacity `[0]`, GCD `[0]`, residues `[{0}]`; zero radius gives zero capacity contributions and only coefficient zero in residue generation; negative weights are normalized by `abs` in capacity/GCD but retain their sign in residue arithmetic before Python modulo; zero weights are handled by the same formulas. The list containers are newly allocated and mutable; residue cells are sets and the update replaces a cell with a newly constructed set rather than mutating the tail set.
- No discrepancy between these Python recurrences and the stated A5 mathematical recurrence was observed at source level. This is a source audit, not a formal refinement proof.
- Next proof target (design target only, not yet proved): define explicit Lean machine states for the three concrete loop bodies and a relation to Python-observable list/set contents; prove a one-iteration transition simulation for each function, including index bounds and right-neighbor reads, then prove initialization-to-final-state correspondence by induction over the descending loop counter. Before claiming equivalence, separately validate the Python semantic bridge for list allocation/replacement, integer operations, `range`, and set comprehension/modulo behavior. No AST/bytecode equivalence or interpreter semantics theorem exists yet.


## Source-level Capacity refinement — explicit Python loop semantics (2026-12-23; exact-head verified)

- PR #429; branch `aksi/a2-preservation-2026-12-19`; verified source HEAD: `f136808156bb765a53f6f9f280c44d084a2bf511`.
- Lean source blob: `fab71a903995911a82825e89e094d3deaac99231`. Python source blob remains `d7faa62fa5409465103e66e350348068309bef98`; no Python file was modified.
- Exact-head Automated Proof Pipeline #413: [run 51451278827](https://github.com/MILANA808/milana808.github.io/actions/runs/51451278827) — SUCCESS. The Lean job checked out the exact source SHA `f136808156bb765a53f6f9f280c44d084a2bf511`, not the synthetic PR merge ref.
- Lean build with warnings treated as errors: SUCCESS; log: `Build completed successfully (8925 jobs).`
- LeanChecker: SUCCESS.
- Full axiom audit: SUCCESS; 1,029 declarations under `AksiLatticeFormal`; all dependencies within `[propext, Classical.choice, Quot.sound]`.
- Placeholder scan: SUCCESS; exact output `No sorry/admit/sorryAx placeholders found.`
- Signed-sum exhaustive regression: SUCCESS (14 tests); Velvet mutable DFS invariant pilot: SUCCESS; verification-report job: SUCCESS.
- Exact-head Lean build provenance: [run 51451279038](https://github.com/MILANA808/milana808.github.io/actions/runs/51451279038) — SUCCESS; artifact metadata records the same source SHA and the SLSA provenance attestation was generated successfully.
- Exact-head Research Lab: [run 51451278815](https://github.com/MILANA808/milana808.github.io/actions/runs/51451278815) — SUCCESS; checkout log confirms the same source SHA.
- Source-level declarations checked on this SHA:
  - Descending Python index model: `pythonSuffixCapacitySourceRangeIndex`; valid-index bounds, descent, coverage, and injectivity: `python_suffix_capacity_source_range_index_bound`, `python_suffix_capacity_source_range_descends`, `python_suffix_capacity_source_range_covers`, `python_suffix_capacity_source_range_injective`.
  - Source read/compute/write step: `pythonSuffixCapacitySourceWrite`; `python_suffix_capacity_source_indexed_step`; direct right-neighbor read is justified by `python_suffix_capacity_source_right_read_in_bounds` and `python_suffix_capacity_source_write_uses_direct_right_read`.
  - Every valid iteration prefix refines the operational Capacity Machine: `python_suffix_capacity_source_loop_refines_lean`; table length is preserved by `python_suffix_capacity_source_table_length).
  - Terminal result: `python_suffix_capacity_source_loop_final_refinement` states equality of source and machine final tables, zero remaining cursor, and equality with `pythonSuffixCapacityTable`. Empty input is explicitly covered by `python_suffix_capacity_source_empty_input`.
  - Explicit source state and relation: `PythonSuffixCapacitySourceState`, `PythonSuffixCapacitySourceStep`, `pythonSuffixCapacitySourceInitialState`, `python_suffix_capacity_source_state_at_step`, `python_suffix_capacity_source_step_deterministic`, `python_suffix_capacity_source_step_decreases_remaining`, `python_suffix_capacity_source_state_at_terminal`, and `python_suffix_capacity_source_terminal_has_no_step`.
- Mathematical interpretation: for arbitrary Lean integers and finite weight lists, the descending loop model starts with (n+1) zeros, updates index (n-1) down to (0) using the current weight and right-neighbor cell, preserves the allocation length, performs each valid index exactly once, and terminates with the recursive suffix-capacity table.
- Python API boundary observed in source: the public entry point validates the radius as an exact nonnegative integer and validates weights as exact integers before invoking the helper. The private helper itself is not a standalone validator. The Lean result is a mathematical source-loop refinement over unbounded integers and persistent lists; it is not a proof of CPython bytecode/interpreter semantics or of the complete DFS runtime.
- **Stage I accepted for the explicit mathematical source-loop model and its stepwise refinement to the independent Capacity Machine.** The proof does not by itself establish the later DFS search soundness/completeness claims.
- PR #429 remains open, Draft, and unmerged. Python remains untouched. The proof log is updated only after the exact-head full verification above.


## Capacity Machine correctness and exact maximum consequences (2026-12-23; exact-head verified)

- PR #429; branch `aksi/a2-preservation-2026-12-19`; exact source HEAD: `dff85a93c95f1efe3d1a9581515314139deca6e4`.
- Lean blob: `5b376f3306e8545d334d1f6fdc83b15b9236a512`. Python blob remains `d7faa62fa5409465103e66e350348068309bef98`; Python was not modified.
- Exact-head Automated Proof Pipeline #430: [run 51457822939](https://github.com/MILANA808/milana808.github.io/actions/runs/51457822939) — SUCCESS. The Lean job checked out the exact HEAD SHA.
- Exact-head Provenance #111: [run 51457822950](https://github.com/MILANA808/milana808.github.io/actions/runs/51457822950) — SUCCESS; exact SHA checkout, build artifact, and SLSA provenance attestation all succeeded.
- Exact-head Research Lab #944: [run 51457822994](https://github.com/MILANA808/milana808.github.io/actions/runs/51457822994) — SUCCESS.
- `lake build --wfail`: SUCCESS; 8,925 jobs. LeanChecker: SUCCESS. Full axiom audit: 1,049 declarations, all within `[propext, Classical.choice, Quot.sound]`. Placeholder scan: SUCCESS, no `sorry`, `admit`, or `sorryAx`. Signed-sum exhaustive regression and Velvet pilot: SUCCESS. No warnings or errors in the Lean build log.
- Capacity Machine correctness chain already present and re-audited on this SHA: `python_suffix_capacity_machine_run_next_zero`, `python_suffix_capacity_machine_run_matches`, `python_suffix_capacity_machine_complete`. The machine's loop-state invariant identifies the processed suffix and still-zero unprocessed prefix; the completed run has cursor zero and table equal to `pythonSuffixCapacityTable`.
- Added operational transition semantics:
  - `PythonSuffixCapacityMachineTransition` and `python_suffix_capacity_machine_transition_deterministic`;
  - `python_suffix_capacity_machine_transition_decreases`: every nonterminal transition strictly decreases the natural cursor;
  - `python_suffix_capacity_machine_terminal_has_no_step`;
  - `PythonSuffixCapacityMachineProgress` and `python_suffix_capacity_machine_progress_wellFounded`: the transition relation is well-founded.
- Added exact mathematical characterization:
  - `capacityAttainingCoefficients` constructs a legal coefficient vector by choosing the radius endpoint with the sign of each weight;
  - `capacity_attaining_coefficients_mem` proves this vector lies in the full bounded coefficient box;
  - `list_weighted_sum_capacity_attaining_coefficients` proves it attains the sum of absolute contributions;
  - `list_suffix_capacity_is_exact_maximum` proves both the upper bound for every legal coefficient vector and existence of a witness attaining it.
  Therefore, for a nonnegative integer radius, suffix capacity is the exact maximum possible absolute weighted contribution, not merely a conservative bound.
- Added mathematical consequences:
  - `list_suffix_capacity_mono_radius`: pointwise monotonicity in the nonnegative radius;
  - `list_suffix_capacity_cons_ge_tail`: nondecrease when a head element is added;
  - `list_suffix_capacity_cons_gt_tail`: strict increase when radius is positive and the added weight is nonzero;
  - `list_suffix_capacity_zero_radius` and `list_suffix_capacity_zero_head`: exact zero-contribution boundary cases;
  - `list_suffix_capacity_append`: additive composition under list concatenation.
- Capacity pruning in the actual solver was checked against the Lean viability model. `python_viable_target_check_eq_true_iff` formalizes the ordered Boolean filter; `python_viable_target_check_rejects_below_capacity` and `python_viable_target_check_rejects_above_capacity` formalize the two interval rejection branches; `python_viable_target_of_bounded_completion` proves every genuine bounded completion satisfies the capacity, GCD, and residue conditions; `python_viable_candidate_rejection_has_no_completion` proves rejected candidates have no bounded suffix completion.
- Logical boundary: the capacity interval is a necessary condition for a bounded completion, and its rejection is sound. Membership in the interval alone is not sufficient for an integer signed-sum completion; the solver also checks GCD and modular residues, which themselves remain necessary filters rather than a blanket completeness theorem.
- **Stages II and III accepted on the exact SHA above** for the formal Capacity Machine, exact maximum characterization, scalar concatenation law, radius/suffix monotonicity, strict-growth conditions, and sound capacity pruning. This does not yet establish complete DFS search correctness or full Python runtime refinement.
- PR #429 remains open, Draft, and unmerged.


## A2 — current operational DFS checkpoint (2026-12-24; exact-head verified)

- PR #429; branch `aksi/a2-preservation-2026-12-19`; verified source HEAD: `e252c913e852f12051708d2e7b23e137b6d0403a`.
- Lean source blob: `b4f500cd25d18250af5e21ef12e33dc1ddd8f062`. Python source blob remains `d7faa62fa5409465103e66e350348068309bef98`; no Python file was changed.
- Exact-head Automated Proof Pipeline #444: [run 51471069511](https://github.com/MILANA808/milana808.github.io/actions/runs/51471069511) — SUCCESS. The Lean, Python-regression, and Velvet job logs each confirm checkout of the exact source HEAD `e252c913e852f12051708d2e7b23e137b6d0403a`.
- Exact-head verification:
  - `lake build --wfail`: SUCCESS; 8,925 jobs; no warning/error output in the successful build section.
  - LeanChecker: SUCCESS.
  - Axiom audit: SUCCESS; 1,074 declarations audited under `AksiLatticeFormal`, all within `[propext, Classical.choice, Quot.sound]`.
  - Placeholder scan: SUCCESS; no `sorry`, `admit`, or `sorryAx`.
  - Python regression: SUCCESS; 14 unittest cases, `OK`.
  - Velvet mutable DFS invariant pilot: SUCCESS; 8,964 jobs.
- Current abstract DFS transition relation `DFSStep` has exactly three nonterminal constructors: `advance`, `push`, and `pop`. Terminal success and root exhaustion are separate event relations, not additional `DFSStep` constructors.
- Verified A2/A3 declarations include:
  - `dfs_step_preserves_invariant`: each of the three approved nonterminal transitions preserves `DFSOperationalStateInvariant`, with valid moduli as an explicit premise.
  - `dfs_reachable_preserves_invariant` and `dfs_reachable_from_initial_invariant`: invariant preservation along finite abstract traces from an initial state.
  - `dfs_terminal_success_sound` and `dfs_reachable_terminal_end_to_end`: an abstract terminal-success event yields a bounded coefficient witness for the represented signed sum.
  - `dfs_root_exhaustion_clears_state`: the separate root-exhaustion event clears both frames and path.
  - Frame-index bounds, cursor-history preservation, prior-coefficient coverage, and uniqueness of the natural-number position assigned to each already-attempted coefficient.
- Verified A4 progress boundary: `dfs_execution_terminates` proves that from a live state satisfying the invariant and frame-index bound, a finite sequence of ordinary `DFSStep` transitions reaches either a terminal-success state or a state where `DFSRootExhaustion` is enabled. The theorem does not itself execute that separate root-exhaustion event.
- **Critical scope boundary:** this is a formally checked abstract operational DFS model. It is not yet a proof that every concrete Python interpreter-loop step simulates a `DFSStep`, nor a full end-to-end refinement of Python return values, first-witness ordering, or complete search correctness/completeness. The Python implementation remains unchanged and is tested by finite regression; those tests do not establish universal refinement.
- This checkpoint supersedes earlier A2 progress notes only for the exact declarations and verification evidence listed above. It does not erase the stated Python-refinement gap.
- PR #429 remains open, Draft, and unmerged; auto-merge is not enabled.


## T10.2 — constructive POP transition recognizer (2026-12-25; exact-head re-audit pending)

- PR #452; branch `aksi/t10-2-transition-recognition-2026-12-25`.
- First code-complete source HEAD: `9cb661f71afcf91d6ca62ad9c9e91581d54f93d8`.
- On that exact code HEAD, Automated Proof Pipeline #51706167112, provenance #51706167290, and Research Lab #51706167070 completed SUCCESS.
- The successful build log confirms `lake build --wfail` (8,925 jobs), LeanChecker, global axiom audit (1,339 declarations; allowlist `propext`, `Classical.choice`, `Quot.sound`), generated Python trace compilation, finite Python regression, Velvet pilot, and no `sorry`/`admit`/`sorryAx`.
- Implemented declarations: `PythonDFSLastTwoWitness`, executable `pythonDFSLastTwo`, `pythonDFSLastTwo_complete`, `PythonDFSPopWitness`, `pythonDFSRecognizePop`, `pythonDFSRecognizePop_sound`, and `pythonDFSRecognizePop_complete`.
- The soundness theorem's reported dependencies are `[propext, Classical.choice, Quot.sound]`; completeness reports `[propext]`. The source-level function-specific audit for `pythonDFSLastTwo` and `pythonDFSRecognizePop` has now been added, but its final exact-head result is pending.
- Five negative compile-time checks were added: empty stack, singleton stack, non-exhausted child cursor, mismatching target stack, and mismatching target path. Their final exact-head CI result is pending.
- CI workflow hardening removes unbounded manual elan installer commands in favor of the repository's pinned `leanprover/lean-action@v1`, and sets 30-minute job limits. Documentation changes now also trigger the proof pipeline.
- Python source `signed_sum_solver.py` remains unchanged.
- **Scope:** POP only. ADVANCE and PUSH recognizers, a unified constructive decider, arbitrary trace recognition, and proof synthesis remain NOT IMPLEMENTED.
- This entry is not yet an accepted release. Do not mark T10.2 VERIFIED until the new function-specific axiom gate, negative checks, full exact-head pipeline, and provenance run all pass.


## T10.2.2 — Main-branch release integration acceptance (2026-12-25)

**Status:** VERIFIED on the exact source tree below. This entry records the tested source SHA; the later documentation-only commit does not alter that source tree.

- Release PR: #457 — https://github.com/MILANA808/milana808.github.io/pull/457
- Tested source SHA: `2ec4ee57fa3497ad62eadf2bcc70d65b94ffd523`
- Base main SHA: `72a4344846f1d69973565c58069c2195c9ca0ffd`
- Automated Proof Pipeline: run [#51711070361](https://github.com/MILANA808/milana808.github.io/actions/runs/51711070361) — SUCCESS.
- Lean build provenance: run [#51711070409](https://github.com/MILANA808/milana808.github.io/actions/runs/51711070409) — SUCCESS.
- Structure Discovery: run [#51711070521](https://github.com/MILANA808/milana808.github.io/actions/runs/51711070521) — SUCCESS.
- Research Lab: run [#51711070506](https://github.com/MILANA808/milana808.github.io/actions/runs/51711070506) — SUCCESS.
- Signed provenance attestation: https://github.com/MILANA808/milana808.github.io/attestations/86597336
- Rekor transparency log entry: https://search.sigstore.dev?logIndex=4580766366

### Verified checks

- Lean 4.34.1 / Mathlib v4.34.1; `lake build --wfail` — SUCCESS (8,926 build jobs).
- LeanChecker and global axiom audit — SUCCESS under the repository allowlist `[propext, Classical.choice, Quot.sound]`.
- DiscoveryExperiment01 theorem/axiom check — SUCCESS; `step_preserves` reports `[propext, Quot.sound]`.
- Executable POP extractor `pythonDFSLastTwo` — `[propext]`.
- Executable POP recognizer `pythonDFSRecognizePop` — `[propext]`.
- POP soundness theorem — `[propext, Classical.choice, Quot.sound]`; this classical dependency belongs to the theorem/dependency graph, not the executable recognizer.
- POP completeness theorem — `[propext]`.
- Five negative recognizer examples compiled: empty stack, singleton stack, non-exhausted child cursor, target-stack mismatch, target-path mismatch.
- Python regression suite — 39 tests passed, including the Lake lockfile regression checks.
- Finite signed-sum coverage regression — SUCCESS.
- Velvet mutable DFS invariant pilot — SUCCESS.
- Real Python DFS trace imported and compiled as Lean data — SUCCESS.
- Placeholder scan for `sorry`, `admit`, and `sorryAx` — SUCCESS.
- StructureCertificate import and DiscoveryExperiment01 integration — SUCCESS.

### Exact scope and limitations

This release verifies the POP recognizer only. ADVANCE and PUSH recognizers, a unified constructive transition decider, and a universal proof that every execution of the Python source refines to the Lean transition relation remain NOT IMPLEMENTED. The finite trace certificate is concrete finite evidence, not a universal source-refinement theorem.

The first sealed internal blind experiment is separately recorded in `research/blind-experiment-01/RESULTS-2026-12-25.md`: valid runs #51705872444 and #51706105711 each report 5/5 hidden invariant recovery, 500/500 holdout checks, and 5/5 negative controls. The declared hypothesis class was homogeneous integer linear invariants over four raw coordinates; this is not evidence of arbitrary mathematical discovery or an independent external benchmark.


## Post-merge main confirmation — 2026-12-25

**Merged release:** PR #457, squash commit `9685aaf07aa3d1a9d76348d16a7212aed0b5f1d2`.

Post-merge checks on the actual `main` commit:
- Automated Proof Pipeline run [#51712324472](https://github.com/MILANA808/milana808.github.io/actions/runs/51712324472) — SUCCESS, including Lean build, LeanChecker, global axiom audit, finite regression, Velvet pilot, and verification report.
- Lean build provenance run [#51712324267](https://github.com/MILANA808/milana808.github.io/actions/runs/51712324267) — SUCCESS.
- Main-commit attestation: https://github.com/MILANA808/milana808.github.io/attestations/86600430
- Rekor transparency log: https://search.sigstore.dev?logIndex=4580797051
- Research Lab run #51712324311 — SUCCESS.
- Browser E2E run #51712324276 — SUCCESS.
- Pages validation, live-site smoke, runtime smoke, Core v3, Unified Core, Quality, Verification, and Pull Request Validation — SUCCESS.

Repository draft cleanup:
- 63 open Draft PRs closed.
- Duplicate ready PRs #452, #455, and #456 closed as superseded by #457.
- 0 open Draft PRs remain; 23 non-draft PRs remain open.
- Closing PRs did not delete branches or commits. Unrelated archived draft contents were not merged or treated as verified.


## A5 — pending-completion preservation across ADVANCE (2026-12-26; exact-head verified)

- PR #494: https://github.com/MILANA808/milana808.github.io/pull/494
- Branch: `aksi/a5-advance-pending-completion-2026-12-26`
- Exact source HEAD verified by CI: `fa3dabc3f6ffb89da03e32651f6ffb19d1b33456`
- Base main SHA: `69d42ad79fea3e9cd1c1851a53f5859f1211525a`
- Lean source blob at tested HEAD: `fe0a215adbc41f443139731c050c49d6929bd495`
- Automated Proof Pipeline run [#51878585276](https://github.com/MILANA808/milana808.github.io/actions/runs/51878585276) — SUCCESS.
- Lean build provenance run [#51878585296](https://github.com/MILANA808/milana808.github.io/actions/runs/51878585296) — SUCCESS; artifact build and provenance attestation steps completed.
- Structure Discovery run [#51878585295](https://github.com/MILANA808/milana808.github.io/actions/runs/51878585295) — SUCCESS.
- The proof pipeline and provenance logs explicitly identify `SOURCE_HEAD_SHA=fa3dabc3f6ffb89da03e32651f6ffb19d1b33456`; the workflow's tested merge tree has the exact source SHA as its parent.

### Verified checks

- Lean 4.34.1 / Mathlib v4.34.1; `lake build --wfail` — SUCCESS (8,926 build jobs).
- LeanChecker — SUCCESS; the action configuration explicitly set `leanchecker: true`, and the checker action completed successfully.
- Global axiom audit — SUCCESS; 1,416 declarations under `AksiLatticeFormal` audited, all within `[propext, Classical.choice, Quot.sound]`.
- Placeholder scan — SUCCESS; no `sorry`, `admit`, or `sorryAx` in `AksiLatticeFormal.lean`.
- Signed-sum coverage finite exhaustive regression — SUCCESS.
- Velvet mutable DFS invariant pilot — SUCCESS.
- Lean build artifact and provenance attestation — SUCCESS.

### Added declarations and proof boundary

- `dfs_advance_preserves_pending_completion`: if a state has a pending bounded completion witness and the active frame is advanced under the stated guards, the resulting state retains a pending completion witness. The proof separates an ancestor witness, a later coefficient in the active frame, and the selected-current-coefficient case; the latter is contradicted by the executable no-false-negative viability result and the advance guards.
- `dfs_root_exhaustion_impossible_of_pending_completion`: a root-only exhausted state cannot coexist with a pending completion witness.
- `dfs_initial_state_has_pending_completion`: any supplied bounded signed-sum witness yields a pending completion witness in the initialized root state.

**Accepted scope:** the ADVANCE preservation lemma and the two supporting initialization/root-exhaustion lemmas above are formally checked on the exact source SHA. This does **not** prove PUSH preservation, the full DFS pending-completion invariant across every transition, universal completeness of the concrete Python implementation, or Python-to-Lean runtime refinement. The earlier POP lemma remains a separate result. Do not combine these scoped lemmas into a claim of full DFS correctness.


## A5 — PUSH pending completion (2026-12-26; CI review)

- PR #496 source: `aef494407ceac3251aa3235ea9ff3302053b8b00`; Lean blob `a8d85987bec7a67a780c55f6089ae4fa7f03918b`.
- [Proof pipeline](https://github.com/MILANA808/milana808.github.io/actions/runs/51953682095) success: build, checker, axiom audit (1423 declarations, allowlist propext, Classical.choice, Quot.sound), placeholder scan, finite regression and Velvet.
- [Provenance workflow](https://github.com/MILANA808/milana808.github.io/actions/runs/51953682096) success. Workflow tested PR merge commit `f0a2b59a82cf9453109d2654694b0aed66d60c8d`, whose parents include the source SHA; Lean source blob identical in source and merge trees. [Lean artifact attestation](https://github.com/MILANA808/milana808.github.io/attestations/87104017), [Rekor](https://search.sigstore.dev?logIndex=4593921864). Independent signature verification not performed.
- `dfs_push_preserves_pending_completion` preserves existence of a pending completion for the specified PUSH update under its explicit hypotheses. It is not a proof of full DFS correctness or Python refinement.
- [Scratch #498](https://github.com/MILANA808/milana808.github.io/pull/498) failed on associativity mismatch; not the accepted candidate. #496 remains Draft and unmerged.


## T10.3 — constructive ADVANCE/PUSH recognizers and T11 one-step preservation (2026-12-31; exact-head verified)

- PR: [#535](https://github.com/MILANA808/milana808.github.io/pull/535), Draft/open/unmerged.
- Tested source HEAD: `cd11d8385ad0d906cd787cea1e96a12fb088c82d`.
- Lean source blob at tested HEAD: `75b768ac8292ddfa7c31c157080fd19cbbf66e1c`.
- Automated Proof Pipeline: [run #52866600326](https://github.com/MILANA808/milana808.github.io/actions/runs/52866600326) — SUCCESS; Lean job [#163661342996](https://github.com/MILANA808/milana808.github.io/actions/runs/52866600326/job/163661342996).
- Lean provenance workflow: [run #52866600267](https://github.com/MILANA808/milana808.github.io/actions/runs/52866600267) — SUCCESS.
- Structure Discovery: [run #52866600297](https://github.com/MILANA808/milana808.github.io/actions/runs/52866600297) — SUCCESS.
- Research Lab: [run #52866600290](https://github.com/MILANA808/milana808.github.io/actions/runs/52866600290) — SUCCESS.
- Dependent-lookup reproducer: [run #52866600328](https://github.com/MILANA808/milana808.github.io/actions/runs/52866600328) — SUCCESS; this confirms the scoped positive/negative reproducer contract, not a separate theorem.
- GitHub reported 27 check-runs on the exact tested HEAD: 26 SUCCESS and one expected owner-issue registration job SKIPPED; all 16 associated workflow runs completed SUCCESS. Every check-run's head SHA matched `cd11d8385ad0d906cd787cea1e96a12fb088c82d`.

### Verified declarations and checks

- T10.3 adds executable concrete-state recognizers `pythonDFSRecognizeAdvance` and `pythonDFSRecognizePush`, with soundness and completeness theorems. The recognizers inspect the source/target Python DFS states, final-frame decomposition, lookup, guards, and exact target update; they do not define the Python transition relation by circularly calling the Lean relation.
- T11 adds `python_dfs_advance_preserves_invariant`, `python_dfs_push_preserves_invariant`, `python_dfs_pop_preserves_invariant`, and the unified `python_dfs_step_preserves_invariant` for the three constructors ADVANCE/PUSH/non-root POP.
- Lean log confirms `Build completed successfully (8926 jobs)`; LeanChecker completed successfully; axiom audit checked 1,527 declarations under `AksiLatticeFormal`, all within `[propext, Classical.choice, Quot.sound]`; placeholder scan reported no `sorry`, `admit`, or `sorryAx`.
- `#print axioms` for the new ADVANCE/PUSH recognizer completeness theorems and all four T11 preservation theorems reports only the approved allowlist.
- Signed-sum finite exhaustive regression and Velvet mutable DFS invariant pilot — SUCCESS.

### Exact scope and limitations

- T10.3 establishes soundness/completeness of the recognizers for the explicitly stated concrete state-update contracts. It does not by itself establish universal equivalence between every CPython execution and `PythonDFSStep`.
- T11 proves one-step preservation for the formal `PythonDFSStep` constructors ADVANCE, PUSH, and non-root POP, assuming the source state already satisfies `DFSOperationalStateInvariant`.
- Terminal success and root exhaustion are separate events, not constructors of `PythonDFSStep`; they are not covered by the unified T11 theorem.
- PR #535 remains Draft and unmerged. Exact-head checks establish the listed proof boundary only; no merge or full-runtime-refinement claim is made.


## T12 — initialized finite Python DFS trace invariant corollaries (2026-12-31; exact-head verified)

- PR: [#536](https://github.com/MILANA808/milana808.github.io/pull/536), Draft/open/unmerged; base branch is PR #535 branch `aksi/t10-3-advance-push-recognizers-2026-12-28`.
- Tested source HEAD after the T12 diary update: `b45c79c5d3c6a792882c1fe77b49dbde2c393859`.
- Lean source blob: `d0fdc011cca92ed84b5eea1d7056083310da8a05`; the preceding T12 theorem-code commit is `b8de39ccb7a21b7f9e1521bb95221e15593e16e8`. The final `b45c79c` commit changed only `diary/diary.json`; the Lean blob is unchanged from the theorem-code commit.
- Automated Proof Pipeline: [run #52867617820](https://github.com/MILANA808/milana808.github.io/actions/runs/52867617820) — SUCCESS; Lean job [#163664740118](https://github.com/MILANA808/milana808.github.io/actions/runs/52867617820/job/163664740118).
- Lean provenance: [run #52867617844](https://github.com/MILANA808/milana808.github.io/actions/runs/52867617844) — SUCCESS.
- Structure Discovery: [run #52867617857](https://github.com/MILANA808/milana808.github.io/actions/runs/52867617857) — SUCCESS.
- Research Lab: [run #52867617833](https://github.com/MILANA808/milana808.github.io/actions/runs/52867617833) — SUCCESS.
- Dependent-lookup reproducer: [run #52867617822](https://github.com/MILANA808/milana808.github.io/actions/runs/52867617822) — SUCCESS.
- GitHub reported 13 check-runs on the exact tested HEAD: 12 SUCCESS and one expected owner-issue registration job SKIPPED; all seven associated workflow runs completed SUCCESS. Every check-run's head SHA matched `b45c79c5d3c6a792882c1fe77b49dbde2c393859`.

### Verified declarations and checks

- T12 adds `python_dfs_initial_trace_preserves_invariant`: for a finite `PythonDFSReachable` trace beginning at the concrete validated initializer, derive the initial invariant from `python_initial_state_invariant` and transport it with the existing `python_dfs_reachable_preserves_lean_invariant`.
- T12 adds `python_dfs_initial_trace_certificate_preserves_invariant`: for a `PythonDFSTraceCertificate` whose start is explicitly equal to the concrete initializer, derive the start invariant from validated input hypotheses and transport it using the existing `python_dfs_trace_certificate_reachable`. The stored certificate start-invariant field is not trusted as the source of the theorem's initial invariant.
- Lean log explicitly identifies `SOURCE_HEAD_SHA: b45c79c5d3c6a792882c1fe77b49dbde2c393859`; `Build completed successfully (8926 jobs)`; LeanChecker completed successfully; axiom audit checked 1,529 declarations under `AksiLatticeFormal`, all within `[propext, Classical.choice, Quot.sound]`; placeholder scan reported no `sorry`, `admit`, or `sorryAx`.
- `#print axioms` for both new T12 theorems reports only `[propext, Classical.choice, Quot.sound]`.
- Signed-sum finite exhaustive regression, Velvet mutable DFS invariant pilot, Structure Discovery, Research Lab, dependent-lookup reproducer and provenance workflow — SUCCESS.

### Exact scope and limitations

- T12 composes existing initialization and finite-reachability results; it is not a new general finite-reachability preservation theorem.
- Its assumptions include nonempty weights, duplicate-free moduli, valid moduli, and nonempty initial viable candidates. It concerns the formal `PythonDFSStep` reachability relation, not every possible CPython runtime execution.
- Terminal success and root exhaustion remain outside the `PythonDFSStep` preservation theorem.
- The certificate corollary accepts an explicit equality `hstart` even though the certificate stores `startIsInitial`; simplifying that API is optional follow-up work and is not required for the current proof result.
- PR #536 remains Draft and unmerged. No claim of full signed-sum solver correctness, universal Python-to-Lean refinement, or completion of the full AKSI system is made.


## Mainline integration — 2026-12-31

The verified T10.3/T11/T12 DFS proof chain was integrated into `main` through clean PR #539 rather than merging the old stacked Draft branches.

- Clean integration PR source HEAD: `c77c0bb01f1e7a2c22ffef624660e73821bb62fb`.
- Main merge commit: `5d028b301ecedbeed9c77c19361c0c3257c72bb6`.
- Exact PR source HEAD: 19/19 check-runs SUCCESS.
- Exact main merge commit: 22 check-runs total; 21 SUCCESS and one expected SKIPPED (`failure-record`).
- `lake build --wfail`: completed successfully, 8,926 jobs.
- LeanChecker: success.
- Axiom audit: 1,528 declarations audited; all dependencies within `[propext, Classical.choice, Quot.sound]`.
- No `sorry`, `admit`, or `sorryAx` placeholders.
- Executable POP recognizer and last-two extractor are free of `Classical.choice`, `Classical.decEq`, and `Classical.propDecidable`.
- A real Python DFS trace compiled as Lean data.
- Dependent lookup reproducer: explicit-equality positive control compiles; original dependent-match negative control fails as expected.
- Velvet mutable DFS invariant pilot and signed-sum finite exhaustive regression: success.
- Lean build artifact and source-SHA provenance attestation: success.

The clean integration includes the final `AksiLatticeFormal.lean` proof source, the T10.3/T11/T12 proof log, the dependent-lookup reproducer, positive and negative controls, and their dedicated workflow. Current main diary history was preserved; no stale diary snapshot was imported.

### Proof scope and limits

- T10.3 establishes constructive ADVANCE/PUSH recognizer soundness and completeness for the stated concrete update contracts.
- T11 establishes preservation of `DFSOperationalStateInvariant` for ADVANCE, PUSH, and non-root POP within the formal `PythonDFSStep` relation.
- T12 derives finite-trace invariant preservation from validated concrete initialization.
- These results do not establish terminal-success/root-exhaustion coverage, universal CPython runtime equivalence, full solver correctness/completeness, or Python-to-Lean runtime refinement.
- They do not, by themselves, justify pruning a branch; any pruning rule still needs a separate proof that excluded states cannot reach a goal.

Old stacked PRs #535 and #536 were closed as superseded after PR #539 merged. Their proof code is in main; their stale diary history was not merged.


## T14 — Petri-net weighted conservation (2026-12-31; exact-head verified)

- Draft PR: [#540](https://github.com/MILANA808/milana808.github.io/pull/540).
- Exact tested source HEAD: `8a26b4071ba7b22a0e08b300161896299bb4f02d`.
- Formal module: `research/lattice-lab/formal/PetriNetInvariant.lean`.
- Added `AksiPetriNet.one_step_conservation`: if a transition delta has zero weighted total, applying it preserves the weighted marking total.
- Added `AksiPetriNet.sequence_conservation`: the same quantity is preserved after any finite list of transition deltas, provided each delta satisfies the zero-weighted-total premise.
- Both theorems are generic in finite place count, integer weight vector, initial marking, and transition-delta list. The theorem-specific axiom check passed within `[propext, Classical.choice, Quot.sound]`.
- Exact-head [Automated Proof Pipeline](https://github.com/MILANA808/milana808.github.io/actions/runs/52882091733) passed, including `lake build --wfail`, LeanChecker, full axiom audit, theorem-specific axiom report, POP constructive-axiom check, real Python DFS trace compilation, and placeholder scan.
- Exact-head [T14 pilot tests](https://github.com/MILANA808/milana808.github.io/actions/runs/52882091745) passed. The candidate recovered from Network A is `[1,2,3,5]` (rank 3, nullity 1), validates on all three Network B transitions, and rejects a mutated transition with residual `3` and an unweighted candidate with residual `1`.
- Exact source SHA check-runs: 19/19 SUCCESS; every check-run head SHA matched the tested source SHA. [Commit](https://github.com/MILANA808/milana808.github.io/commit/8a26b4071ba7b22a0e08b300161896299bb4f02d).

**Claim boundary:** this is a deterministic public-fixture pilot, not a sealed blind experiment. Petri-net P-invariants are established prior art. The Lean theorem is conditional on each transition delta having zero weighted total; it does not establish that an arbitrary real network satisfies that premise. No novelty, external replication, or runtime refinement is claimed.

**Next:** add a post-discovery CSPRNG holdout isolated from the discovery runtime, independent exact evaluation, and a separately generated transfer network. Keep PR #540 Draft until those gates pass on one exact SHA.


## T14 — post-discovery sealed holdout and generated-network transfer (2026-12-31)

- Exact source HEAD: `499149bf3fd66ae00cfb636a8bb661cd2b790a58`.
- Workflow: [AKSI T14 Petri-net Sealed Holdout, run 52883571903](https://github.com/MILANA808/milana808.github.io/actions/runs/52883571903).
- Training artifact contained five opaque coordinates, ten transition-delta rows, and a commitment hash; it did not serialize the generating weight vector. The invariant is mathematically derivable from the training matrix, so no cryptographic secrecy claim is made about the invariant itself.
- The discovery process ran in a network-disabled Node 22 container. Its exact visible file set was the discovery CLI, the existing `research/structure-discovery/discovery.js`, runner, and training JSON. Generator, evaluator, workflow, tests, seed and holdout paths were absent. Source was read-only; output was a separate writable mount; UID 65534; all capabilities dropped; no-new-privileges; 512 MB; one CPU; 64 PIDs.
- Discovery returned primitive candidate `[14,23,21,9,22]`; independent Python Fraction-RREF derived the same unique nullspace vector (rank 4, nullity 1) and verified the SHA-256 commitment.
- After discovery, the evaluator generated a fresh 256-bit CSPRNG seed and two new transition sets. Network A passed 32/32; Network B passed 32/32 after coordinate permutation `[1,4,2,0,3]`. No holdout transition overlapped the training set up to sign. Both canonical firing sequences were enabled and preserved the weighted total.
- Negative controls: a changed transition was rejected with residual `14`; the all-ones candidate was rejected. Raw holdout rows were not uploaded; reproduction seed and metadata were released only after evaluation.
- Holdout seed SHA-256: `d91900f27966679b620487cb3c03ecc90a9abec4ff8aaf62302bad2e7f529408`.
- Evaluation SHA-256: `1f6348ef7055e4c5736565b0ce4f66291b92a4646ed36bf236d59de9625a74ff`.
- Exact source SHA check-runs: 25 SUCCESS, one expected SKIPPED, zero failures; every check-run head SHA matched `499149bf3fd66ae00cfb636a8bb661cd2b790a58`.

**Failure and repair:** the first isolated-discovery attempt on predecessor SHA `d6d1da9fce2916dd6718c5eb1a6e9a4092c0216b` failed because the container-created candidate file had mode `0600`, preventing the host evaluator from reading it. The CLI output mode was corrected to `0644`; the isolated discovery and evaluator then passed on the exact source SHA above.

**Claim boundary:** this is one finite post-discovery holdout in the Petri-net P-invariant family. Network B is a generated coordinate-permuted transfer within the same mathematical family, not an unrelated-domain transfer. P-invariants are established prior art. No novelty, external replication, universal theorem, or runtime-to-Lean refinement is claimed.

**Next:** measure direct matrix-nullspace and trivial baselines over repeated fresh seeds; then transfer to a genuinely different state-semantics family. Keep PR #540 Draft until those gates are complete.


## T14 — second fresh-seed sealed run (2026-12-31)

- Workflow: [run 52884111593](https://github.com/MILANA808/milana808.github.io/actions/runs/52884111593).
- Exact source HEAD: `0a86c7e71409d1012e7cc29cc8bda495deecfc1d`.
- New training network: five opaque coordinates, ten transitions, rank 4, nullity 1. Discovered candidate `[11,22,12,14,15]`; independent Fraction-RREF recovered the same vector and verified the commitment.
- New post-discovery holdout: Network A 32/32 passed; Network B 32/32 passed after coordinate permutation `[3,4,1,0,2]`. Both canonical firing sequences enabled and conserved the weighted total; no overlap with training transitions up to sign.
- Negative controls: mutation rejected with residual `11`; all-ones candidate rejected.
- Holdout seed SHA-256: `4eb3e70655c614d277c0fe56d54af13eab5ef08902c4645a96565b39bac94adf`.
- Evaluation SHA-256: `cfaf3914a8770ce9741eac25120e090e360d361f09d54ac739a3da07e5fb3f39`.
- Exact source SHA check-runs: 25 SUCCESS, one expected SKIPPED, zero failures; all check-run head SHAs matched.

This is a second finite run of the same Petri-net invariant task, not an external replication or sufficient sample for a robust statistical reliability claim.


## T14 — third fresh-seed sealed run (2026-12-31)

- Workflow: [run 52884720731](https://github.com/MILANA808/milana808.github.io/actions/runs/52884720731).
- Exact source HEAD: `3bc7a437f9b6cf72f491196c44e44ab232a2b31a`.
- Candidate: `[12,8,13,21,3]`; the independent evaluator accepted it against its independently reconstructed nullspace.
- Network A: 32/32 fresh transitions passed. Network B: 32/32 passed after coordinate permutation `[3,4,1,0,2]`.
- Negative controls: mutated transition rejected; unweighted candidate rejected.
- Holdout seed SHA-256: `5155e042e490f013f799b49a235d8120594c2d558fc4cb283f93d5d1f9082c55`.
- Evaluation SHA-256: `365889aa268ba6f76c4cca4d479ebafc2de5725cda9f2ef0e0ee92862312db38`.
- Exact source SHA check-runs: 26 total, 25 SUCCESS, one expected SKIPPED, zero failures; all check-run head SHAs matched.
- Across three distinct fresh seeds, 192/192 finite post-discovery transitions passed. This remains a small finite pilot within one Petri-net invariant family, not an unrelated-domain transfer or robust statistical reliability estimate.


## T14 — fourth fresh-seed holdout and fixed-budget solver parity benchmark (2026-12-31)

- Exact source SHA: `f21f4dcd65cd697d5e225391f0a87ab2050cd99a`.
- [T14 sealed workflow run 52893454023](https://github.com/MILANA808/milana808.github.io/actions/runs/52893454023) passed training preparation, isolated discovery, and independent evaluation.
- The independent evaluator accepted candidate `[16,14,19,12,17]`. Network A passed 32/32 fresh transitions; Network B passed 32/32 after coordinate permutation `[1,3,4,2,0]`. Both canonical firing sequences were enabled; no training/holdout overlap was found up to sign.
- Mutation control was rejected with residual `16`; the unweighted candidate was rejected.
- Holdout seed SHA-256: `abdb7dc1e9996bca6f970fd7aff17efa81002c2df7f34a7234f7340e0d1a8397`.
- Evaluation SHA-256: `3ac5c10f4f38689a4aa1078ee4c7d1fb0419513c7c97ae17641ef9afb6b6925a`.
- Four distinct fresh seeds now cover 256/256 finite holdout transitions across the same Petri-net P-invariant family. This is not an unrelated-domain transfer or a statistically adequate reliability estimate.

### Fixed-budget exact-solver parity

- Added `research/petri-net-discovery/t14_baseline_benchmark.py` and registered it in the T14 pilot workflow.
- The benchmark used 25 deterministic matrices at widths 5, 8, 12, 16 and 20, 560 total input rows, three exact solves per implementation per instance, and identical matrices/feature order for the JS BigInt solver and independent Python Fraction-RREF oracle.
- CI run [52893453862](https://github.com/MILANA808/milana808.github.io/actions/runs/52893453862) passed 25/25 exact candidate matches; zero mismatches and zero all-ones false acceptances.
- JS BigInt RREF mean: 7.866638 ms; Python Fraction-RREF mean: 7.77233 ms on that runner. These are environment-specific measurements and not a general speed ranking.
- Benchmark report SHA-256: `d9a0488bc5e7cc2fd6d22607053f0f62565e03acc164290663f671faa8c9a319`.

### Exact-SHA formal verification

- The current source SHA `f21f4dcd65cd697d5e225391f0a87ab2050cd99a` had 26 check-runs: 25 SUCCESS, one expected SKIPPED, zero failures; every check-run head SHA matched.
- `lake build --wfail` completed successfully (8,926 jobs); LeanChecker passed; full axiom audit covered 1,528 `AksiLatticeFormal` declarations within `[propext, Classical.choice, Quot.sound]`.
- The six PetriNet declarations, including `petri_sequence_preserves_weighted_total`, passed theorem-specific axiom inspection; reported axioms were within the allowlist.
- Placeholder scan passed for `AksiLatticeFormal.lean` and `PetriNetInvariant.lean`; no `sorry`, `admit`, or `sorryAx` was found.
- The one skipped job, `register_from_owner_issue`, is guarded by an `issues.opened` event from the repository owner with a matching request title; it is not applicable to this pull-request event.

**Claim boundary:** P-invariants and nullspace/RREF are established prior art. The JS engine and Python oracle both implement exact RREF, so this benchmark establishes cross-implementation parity, not algorithmic superiority. Four finite generated runs remain within one Petri-net family. No unrelated-domain transfer, external replication, or end-to-end discovery-runtime-to-Lean certificate refinement is established.

**Next:** transfer the candidate pipeline to a genuinely different state-semantics family; then bind emitted certificates to concrete Lean transition premises. Keep PR #540 Draft and unmerged until those gates are independently verified.
