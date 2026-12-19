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


## A2 preservation — Pipeline #293 final result

- PR: #429 (Draft). PR head SHA supplied for this run: `6b6e91e567bc5dd0f942cdc2a640a5ef8a68a94b`.
- Pipeline #293: [run 50484284307](https://github.com/MILANA808/milana808.github.io/actions/runs/50484284307), completed with overall conclusion `failure`.
- CI checkout SHA: `6dde57f11058a98f662f0c0d3d4dd5d85b7aba46`, the synthetic merge commit of PR head `6b6e91e567bc5dd0f942cdc2a640a5ef8a68a94b` into approved base `0f376fb8f9c005e580725db95d6c67ceba505bb5`. The job log explicitly checked out `refs/remotes/pull/429/merge` and reported `HEAD is now at 6dde57f Merge 6b6e91e567bc5dd0f942cdc2a640a5ef8a68a94b into 0f376fb8f9c005e580725db95d6c67ceba505bb5`.
- All workflow jobs completed:
  - Velvet mutable DFS invariant pilot — SUCCESS.
  - Lean build, checker, and axiom audit — FAIL.
  - Signed-sum coverage finite exhaustive regression — SUCCESS.
  - Verification report and failure tracking — SUCCESS.
- The Lean job ran `lake build` with `BUILD_ARGS: --wfail`. It failed while building `AksiLatticeFormal`; exact diagnostics:
  - `AksiLatticeFormal.lean:6392:46: Application type mismatch: The argument h' has type tail[n]? = some x of sort Prop but is expected to have type ℕ of sort Type in the application ih h'`.
  - `AksiLatticeFormal.lean:6408:2: Too many variable names provided at alternative advance: 9 provided, but 8 expected`.
  - `AksiLatticeFormal.lean:6412:10: Tactic subst failed: did not find equation for eliminating 'frames'`.
  - `AksiLatticeFormal.lean:6437:2: Too many variable names provided at alternative pop: 6 provided, but 5 expected`.
  - `AksiLatticeFormal.lean:6441:10: Tactic subst failed: did not find equation for eliminating 'frames'`.
  - `AksiLatticeFormal.lean:6514:2: Too many variable names provided at alternative push: 16 provided, but 15 expected`.
  - `AksiLatticeFormal.lean:6520:10: Tactic subst failed: did not find equation for eliminating 'frames'`.
- Exact axiom report emitted for the target theorem:
  - `info: AksiLatticeFormal.lean:6608:0: 'AksiLatticeFormal.dfs_step_preserves_invariant' depends on axioms: [propext, sorryAx, Classical.choice, Quot.sound]`
  This explicitly contains `sorryAx`; the target theorem is not accepted as a completed proof.
- LeanChecker: SKIPPED because the Lean build failed. Axiom audit: SKIPPED because the Lean build failed. Placeholder scan step: SKIPPED because the Lean build failed. No successful result is claimed for any of these gates; the source placeholder scan was not run by this pipeline.
- Conclusion: A2 preservation is **NOT PROVEN** at this run/SHA. The mandatory `lake build --wfail` failed with one helper-lemma application mismatch and case-pattern/substitution errors in advance, pop, and push; the theorem's axiom report contains `sorryAx`. No `DFSReachable` or `dfs_reachable_index_bound` work was started.
- Scope of this entry: journal-only record after Pipeline #293 completed. No Lean source, Python source, or other project file was changed.


## A2 helper lemmas — commit A (verification pending)

- Parent: `6012b20fe21df60faecfd75359f2bcc6440ea742`; approved base remains `0f376fb8f9c005e580725db95d6c67ceba505bb5`.
- Added four cursor-irrelevance lemmas: `operational_frames_match_path_top_cursor_irrel`, `operational_frames_parent_cursor_advanced_top_cursor_irrel`, `operational_frames_candidate_provenance_top_cursor_irrel`, and `operational_frames_pruning_sound_top_cursor_irrel`. Each states equivalence after changing only the active/top frame's `nextCoefficient`; the definitions confirm the corresponding predicates do not inspect that field at the top frame.
- Added `list_eq_prefix_of_append_singleton_eq`: from `path = prefix ++ [x]`, derives `prefix = path.dropLast`.
- Added `operational_push_child_preserves_parent_cursor_advanced` for arbitrary `s.path`. It uses the old stack relation as the recursive tail obligation and the equality `coefficient = parent.nextCoefficient` to establish the newly incremented parent's cursor.
- No `DFSStep`, `DFSOperationalStateInvariant`, `initial_state_invariant`, `OperationalFrames*` definitions, or Python source was modified. No `sorry`, `admit`, or axiom was introduced. No DFSReachable work was started.
- Exact Lean source commit: `4658ed698d17c4fc9a163145f45787931c46d3b6` (to be superseded by this consolidated amended commit). No local `lake` executable is available in this execution environment; exact-head CI and all `#print axioms` outputs are pending. This is not a proof claim. Stop after commit A; do not begin advance/pop/push repairs until this helper-only commit passes.

- The six new declarations each have an explicit `#print axioms` command in the Lean source; their actual outputs remain pending the exact-head build.


## A2 — A′ correction (2026-12-19)

Pipeline #298: FAIL (PR head 436dd24702daedbd1a7cd589e20b7029a7c46c62; merge 9e111a6836e3c724c352b8a45ccdce73ecc222e6). Lean build failed: L4 reserved binder prefix at lines 6437–6440; downstream unknown constant at 6476; L6 axiom output included sorryAx. LeanChecker and axiom audit skipped. Velvet pilot, finite regression and verification report succeeded.

A′ Lean commit a345a7b8ddb2ba339da501c6f64d815fed29278d: renamed L4 binder prefix to pathPrefix only. L6 body contains no sorry/admit/sorryAx or axiom declaration; unchanged pending rebuild. L1/L2/both L3 and advance unchanged. CI result pending: no workflow run returned at the single status query. A not yet accepted. No B/C/D or DFSReachable started.


## A2 — advance preservation attempt B (2026-12-19)

- Lean source commit B: `e7f70755905f59b90c6927247488b059d3390db3`.
- Parent Lean SHA: `4d9008d5208a896457767e91ed1e9b49c51a9e1c`; approved base remains `0f376fb8f9c005e580725db95d6c67ceba505bb5`.
- Advance branch now transports MatchPath, ParentCursorAdvanced, CandidateProvenance, and PruningSound through the exact top-cursor irrelevance equivalences. The theorem statements have the form `newCursor ↔ oldCursor`; therefore `.2` transports the old invariant to the updated frame.
- The advanced cursor bounds are discharged from the existing lower cursor invariant and the constructor guard `frame.nextCoefficient ≤ r`.
- No L1/L2/L3/L4/L6 helper lemma, DFSStep, invariant definition, OperationalFrames* definition, Python file, pop branch, push branch, or DFSReachable declaration was changed.
- No `sorry`, `admit`, or axiom declaration was introduced by this change.
- Verification status at journal time: pending exact-head CI. No proof acceptance is claimed until the required build, LeanChecker, and axiom audit complete.
