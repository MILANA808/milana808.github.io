# AKSI Autonomous Discovery — Capability / Evidence Matrix

**Snapshot date:** 2026-12-25  
**Repository:** `MILANA808/milana808.github.io`  
**Main snapshot:** `94799eead5725169f2c2cf7184033232971efa69`  
**Purpose:** inventory existing implementation and evidence before creating another discovery experiment. This is an audit artifact, not a claim that autonomous mathematical discovery has been achieved.

## 1. Executive finding

The repository already contains the research programme in `research/AKSI_AUTONOMOUS_DISCOVERY_ENGINE.md` and several substantial but separate implementation tracks. A new generic finite-invariant prototype would duplicate existing work.

The next research step should connect the existing finite conjecture machinery to a source-derived transition model, while preserving the distinction between human-supplied structure and structure inferred by the system.

At the audit snapshot no research PR had been merged as part of the audit. After that snapshot, PR #447 was separately merged as a clearly disclosed finite baseline; it is not a blind experiment.

## 2. Capability / evidence matrix

| Capability | Existing evidence | What is actually established | Missing obligation |
|---|---|---|---|
| Research protocol | `research/AKSI_AUTONOMOUS_DISCOVERY_ENGINE.md` on main | A staged research architecture and falsifiable success criteria are documented. | The document is a specification, not an executing autonomous system. |
| Finite linear candidate generation | PR [#433](https://github.com/MILANA808/milana808.github.io/pull/433), head `9ab2bf4f51d0f0f6fd53bbf7bda98f21ce5701a6` | Exact rational RREF and primitive integer nullspace candidates are implemented. | Feature maps are supplied; arbitrary semantic feature invention is not implemented. |
| Polynomial candidate generation | PR #433 | Bounded-degree polynomial candidates over supplied features (degree 0–6) are implemented. | Search is restricted to supplied representations and finite observations. |
| Finite validation / counterexample residuals | PR #433 | Exact residual checks and finite counterexample-guided refinement exist for implemented candidate families. | Finite validity is not a universal identity; do not imply general adversarial minimization without separate evidence. |
| Finite certificate export | PR #433 | Finite-observation certificates can be exported. | A certificate for listed observations is not a proof over all states. |
| Separate JavaScript verifier | PR #433 | A verifier module is separated from discovery code and recomputes finite residuals. | It is not yet a Lean-verified checker or an independently developed implementation. |
| JSON-to-Lean certificate bridge | PR [#434](https://github.com/MILANA808/milana808.github.io/pull/434), head `3640bec44cf9aac8c6b95a78274bbd1678331429` | Lean parses the certificate schema and proves a finite-observation soundness result for accepted payloads. | JavaScript/Lean parsing is not equivalent for all JSON spellings: duplicate keys and integer-form versus decimal-form number tokens are documented mismatches. |
| Concrete source/transition semantics and abstract termination | PR [#443](https://github.com/MILANA808/milana808.github.io/pull/443), head `6bb7878e58c0208bc69549b07a7a4ea5e5db5418` | Lean defines `dfsFrameWork` / `dfsStateWork`, proves strict decrease for `advance`, `push`, `pop`, proves `dfs_progress_wellFounded`, and proves `dfs_execution_terminates` for the operational transition system. It also proves `dfs_nonempty_result_execution_terminates` for the result-bearing abstract machine. Concrete Python transition constructors refine `DFSStep`; finite Python traces lift to Lean reachability; terminal success and root exhaustion events refine separately. | I did not find a theorem deriving `PythonDFSReachable` from execution of the actual CPython function (AST/interpreter-level source-to-relation correspondence). The existing theorem proves refinement *assuming* a trace in the Lean-defined Python transition relation. Preserve this distinction. |
| Generic source-to-state extraction | Research protocol only; #443 is a hand-audited case study | The intended interface and acceptance criteria are documented. | No generic extractor has been demonstrated. Manual annotations must be recorded separately from inferred facts. |
| Autonomous conjecture generation from source | Not established by the reviewed PRs | Existing finite search can generate candidates after features/observations are supplied. | It has not been shown to infer the target semantic variables and conjecture from unfamiliar source without human-supplied target information. |
| Active counterexample search/minimization | Partial finite residual and refinement machinery in #433; bounded mutant search in Experiment 01 | Some implemented candidate families can be challenged with finite examples. | General active adversarial search, robust minimization, and measured time-to-counterexample are not yet established. |
| Formal proof of a universal discovered property | Individual finite soundness/refinement theorems exist in separate tracks | The Lean kernel checks the propositions actually compiled. | No end-to-end result yet shows an autonomously discovered source-level property proved universally and refined to the concrete implementation. |
| Transfer across problem families | Research protocol only | Transfer is specified as an explicit mapping/proof obligation. | No completed transfer theorem and evaluation were found in this audit. |
| Sealed internal blind experiment | VERIFIED (internal, bounded class) | PR #454; runs #51705872444 and #51706105711 | 5/5 hidden invariant recovery; 500/500 holdout checks; 5/5 negative controls | Homogeneous integer linear invariants over four raw coordinates; not arbitrary discovery |
| Independent external blind benchmark | NOT ESTABLISHED | No independent external team/data/evaluator | No external replication yet | Remains an open validation requirement |
| Integrated evidence ledger / planner | Architectural descriptions and separate integrity/evidence tools | Several components and proposed record fields exist. | No verified single loop connects source extraction → conjecture → challenge → Lean proof → implementation refinement → next experiment. |

## 3. Verified repository / PR snapshot

### Main
- Default branch: `main`
- Exact observed main HEAD at audit time: `94799eead5725169f2c2cf7184033232971efa69`
- Subsequent release update: PR #447 merged to `main` as `c1eabb92cb7359d49f32c9754851e362e7e0a72a`.

### PR #447 — Experiment 01 (finite baseline; not blind)
- URL: https://github.com/MILANA808/milana808.github.io/pull/447
- State: merged; merge commit `c1eabb92cb7359d49f32c9754851e362e7e0a72a`.
- Source head: `6f7d10bbd3a87f6cfe1c600f6d58c7bbbb41643d`
- PR Pipeline #518: SUCCESS; the job log checks out the synthetic PR merge commit `dbf71e29278999632d7b48285b3ffed000527f07`, which merges that head into main `94799eead5725169f2c2cf7184033232971efa69`.
- Lean build with `--wfail`: SUCCESS.
- Project LeanChecker: SUCCESS.
- Project axiom audit: 235 declarations under `AksiLatticeFormal`, all within `[propext, Classical.choice, Quot.sound]`.
- Separate `DiscoveryExperiment01.step_preserves` compilation with warnings as errors: SUCCESS; printed axioms are `[propext, Quot.sound]`.
- Signed-sum finite regression: SUCCESS.
- The separate theorem compilation and axiom check are explicit; do not describe the project-wide LeanChecker or project axiom audit as having audited that standalone file unless the relevant tool output says so.
- No `push` workflow run was returned for the PR source head; the recorded PR run is an integration build of the synthetic merge tree.
- PR #447's result is a reproducible finite baseline only. Its synthetic oracle and task authorship are visible; do not describe it as a blind benchmark.

### PR #433 — finite-structure discovery
- URL: https://github.com/MILANA808/milana808.github.io/pull/433
- State: open; Draft; not merged.
- Observed head: `9ab2bf4f51d0f0f6fd53bbf7bda98f21ce5701a6`.
- Exact-head-associated Actions observed: Structure Discovery #62, Automated Proof Pipeline #458, and the other listed repository checks all SUCCESS.
- Its body explicitly limits the result to finite-observation soundness and supplied feature maps; examples are not claimed as new mathematics.

### PR #434 — Lean JSON certificate parser
- URL: https://github.com/MILANA808/milana808.github.io/pull/434
- State: open; Draft; not merged.
- Observed head: `3640bec44cf9aac8c6b95a78274bbd1678331429`.
- Observed Actions for that head: Research Lab #998, Automated Proof Pipeline #476, Structure Discovery #108 — all SUCCESS.
- It remains stacked on PR #433 and documents unresolved cross-language canonical-JSON mismatches.

### PR #443 — Python DFS / Lean refinement
- URL: https://github.com/MILANA808/milana808.github.io/pull/443
- State: open; Draft; not merged.
- Observed head: `6bb7878e58c0208bc69549b07a7a4ea5e5db5418`.
- Exact-head Pipeline #513 (run `51677800112`) completed SUCCESS: `Build formalization with warnings treated as errors`, unfinished-proof-placeholder rejection, and finite signed-sum regression all succeeded. Provenance run #151 (`51677800061`) completed SUCCESS. Research Lab run #1031 (`51677800064`) completed SUCCESS.
- The Lean source already contains an explicit natural-valued DFS work measure and an abstract termination proof. The previous matrix version incorrectly described the ranking measure as still missing; this has been corrected after inspecting the full Lean file.
- The visible Pipeline #513 job steps do not show a separate LeanChecker or axiom-audit step. Do not claim those checks from this run.
- This is a useful human-guided formalization and source-transition case study, not an autonomous discovery result.

### PR #447 scope limitation
Experiment 01 recovers `(2,1,1)` from 27 training states and checks finite held-out/mutation cases. The oracle is visible in the same source file, and the README explicitly says it is not blind, not independently authored, and not a novelty claim. Its value is a reproducible baseline and a working Lean statement, not independent discovery.

## 4. Recommended next experiment: source-to-conjecture, not another synthetic oracle

**Working target:** one small deterministic algorithm selected from the repository after a leakage audit, or a separately authored benchmark task whose target property and reference proof are withheld from the discovery process.

The experiment should use the existing modules as components, not reimplement their functions:

1. Freeze the target source revision and executable contract.
2. Create a discovery-only checkout that cannot read hidden proof notes, expected invariants, test answers, or the reference proof.
3. Extract candidate state variables and transition observations. Label every item as parsed, manually annotated, or inferred.
4. Feed observations and explicit candidate feature families into the existing exact finite candidate machinery from #433.
5. Keep the candidate generator unaware of the hidden target statement and reference answer.
6. Use a separate challenge process to generate boundary cases, branch-stratified traces, mutations, and minimized counterexamples.
7. Serialize candidates using the certificate schema and validate them through the separate verifier and Lean parser/checker path. First close the documented canonical-JSON mismatch or constrain the grammar so both sides reject/accept identically.
8. For a surviving conjecture, generate a Lean statement and attempt a proof.
9. Separately prove the refinement relation between the extracted transition model and the concrete implementation. A theorem about an abstract model alone is not an implementation theorem.
10. Repeat on a structurally different algorithm and report transfer only if a mapping theorem is proved.

### Leakage controls
- Do not use #443 as a blind benchmark for a property already stated in its Lean source or PR description.
- Do not use the same test examples for candidate fitting and final scoring.
- Hide the reference answer and proof in a separate evaluator inaccessible to the discovery process.
- Pin source SHA, generator SHA, seeds, budgets, candidate family, and evaluator version.
- Preserve all failed candidates and minimized counterexamples.
- Publish the hidden evaluation after the run so an independent party can reproduce it.

### Baselines and metrics
Compare at least:
- constant/trivial candidate baseline;
- simple linear template enumeration;
- existing #433 finite candidate generator;
- a property-based testing baseline;
- the full source-to-conjecture pipeline.

Report:
- valid nontrivial conjectures per compute budget;
- false-conjecture survival rate on hidden cases;
- time and query count to first counterexample;
- candidate proof completion rate;
- refinement proof completion rate;
- reproducibility in a clean environment;
- duplicated known-result rate;
- independent review outcome.

A single successful toy example is not enough to establish a general capability.

## 5. Immediate engineering order

1. Treat #447 as a merged finite baseline, not as the blind experiment.
2. Keep #433/#434 and #443 separate until their dependency chains, current-base integration, and exact-head checks are closed.
3. Audit the #433/#434 certificate grammar and resolve the documented cross-language JSON semantic mismatch before claiming equivalence.
4. Build on the existing #433 candidate API; do not duplicate RREF/polynomial search.
5. Run a genuinely blind experiment on an independently authored target, with no target invariant, coefficients, proof notes, or answer-specific features exposed to the discovery process.
6. Put hidden scoring and reference answers behind an evaluator boundary that the discovery process cannot read; publish the sealed protocol and hashes before the run.
7. Record candidate failures, challenge cases, proof attempts, budgets, and independent reproduction. A finite pass is not a universal proof.

## 6. Non-claims

This matrix does not claim:
- autonomous mathematical discovery is already implemented;
- any finite certificate proves a universal identity;
- a Lean theorem about an abstract transition model proves the Python implementation without a refinement theorem;
- passing CI establishes scientific novelty;
- a hash, signature, or evidence record establishes truth;
- a single success establishes generalization or AGI.

**Decision:** do not create another standalone Experiment 02 with a duplicate nullspace implementation. The research bottleneck is the missing audited connection from source semantics to conjecture generation and independent challenge, followed by formal proof and implementation refinement.


## 7. Corrected finding: DFS termination ranking already exists

Inspection of the complete Lean source at PR #443 head found these existing declarations:

- `dfsFrameWork` and `dfsStateWork`: natural-valued remaining-work measure (lines 7684–7747 in the inspected blob).
- `dfsFrameWork_cursor_decomposition`: exact decomposition of one frame's reserved work.
- `dfsStateWork_advance_head_decreases`, `dfsStateWork_push_child_head_decreases`, `dfsStateWork_pop_child_head_decreases`: strict decrease for all three nonterminal transitions.
- `dfsStateWork_strictly_decreases_on_step`: transition-level decrease under `DFSOperationalStateInvariantWithIndexBound`.
- `dfs_progress_wellFounded`: well-foundedness of the progress relation.
- `dfs_execution_terminates`: every live state satisfying the strengthened invariant reaches terminal success or root exhaustion in finitely many abstract operational steps.
- `dfs_nonempty_result_execution_terminates`: result-bearing abstract machine terminates for the validated nonempty-input branch with a viable initial target.
- `python_dfs_step_refines_lean` and `python_dfs_reachable_refines_lean`: a Lean-defined concrete Python-step relation refines the abstract Lean relation.
- `python_terminal_success_refines_lean`, `python_root_exhaustion_refines_lean`, and `python_initial_state_refines_lean`: initialization and terminal events have separate refinement statements.

The previous version of this matrix incorrectly said the well-founded ranking was still missing. That statement is withdrawn.

### What this proves — and what it does not

The Lean kernel has checked an abstract operational termination argument for the stated transition relation, provided the strengthened invariant and transition hypotheses hold. It is substantially more than a proposed ranking candidate.

It does **not**, by itself, establish that every actual CPython execution of `find_signed_representation` is represented by `PythonDFSReachable`. The latter is an inductively defined Lean relation; its step-refinement theorem assumes a proof of a `PythonDFSStep`. I did not find a theorem extracting those steps from the concrete Python source or CPython execution. The Python module's own docstring calls it an executable reference implementation and says finite tests compare it with a brute-force oracle; it does not claim interpreter/AST refinement.

Therefore the next engineering task is **not to rediscover the DFS ranking**. It is to close the executable-source-to-transition-relation gap and then connect the abstract termination theorem to the actual Python function. A new experiment must not duplicate the already formalized work.

### Corrected next experiment

**Experiment 02 — Executable Python / Lean trace correspondence.**

1. Freeze the exact Python source blob and commit.
2. Specify the observable loop state and each branch's concrete update.
3. Build an independent trace extractor or instrumented execution harness that records actual Python states without importing Lean declarations or proof annotations.
4. Define a byte-/value-exact trace schema and reject missing, reordered, or fabricated steps.
5. Check every recorded Python transition against the Lean `PythonDFSStep` constructors.
6. Prove or independently validate initial-state correspondence, all loop-step cases, terminal success, root exhaustion, empty input, and no-initial-candidate exits.
7. Only then compose the concrete trace correspondence with `python_dfs_reachable_refines_lean` and the existing well-founded termination result.
8. Keep finite differential tests as evidence, not as a substitute for the universal correspondence theorem.

This is an assisted source-refinement challenge because the target semantics and Lean model are already visible. For a genuinely blind discovery benchmark, choose a different, independently authored target whose proof and expected invariant have never been exposed to the discovery process.


## Status update — 2026-12-25, after blind experiment and T10.2 integration

- **Sealed internal blind experiment:** completed successfully in two valid strict-isolation runs (#51705872444 and #51706105711). Each run recovered 5/5 hidden invariants, passed 500/500 holdout checks, and rejected 5/5 negative controls. The first two invalid attempts are excluded. The hypothesis class was fixed in advance: homogeneous integer linear invariants over four raw coordinates.
- **External independence:** still NOT ESTABLISHED. The benchmark was internal; it is not an independent external replication and does not demonstrate arbitrary mathematical discovery.
- **Python/Lean traces:** concrete trace extraction and Lean certificate compilation are now implemented and verified in release PR #457. These are finite trace certificates, not a universal refinement theorem for all Python executions.
- **POP transition recognition:** verified in PR #457 at source SHA `2ec4ee57fa3497ad62eadf2bcc70d65b94ffd523`. The executable extractor and recognizer pass a function-specific gate excluding `Classical.choice`, `Classical.decEq`, and `Classical.propDecidable`. The soundness theorem itself still reports `Classical.choice`.
- **Not implemented:** ADVANCE/PUSH recognizers, a unified constructive transition decider, universal Python-source refinement, and autonomous open-ended conjecture generation.
- **Next experiment:** prove a source-derived transition correspondence for every relevant Python DFS branch (advance, push, pop, terminal success, root exhaustion, empty inputs and validation edges), then connect that relation to Lean reachability. Do not describe the existing finite trace certificate as this universal result.


## Main-branch release confirmation — 2026-12-25

The DFS formalization stack is now merged at `9685aaf07aa3d1a9d76348d16a7212aed0b5f1d2` (PR #457). Post-merge proof pipeline #51712324472 and provenance attestation #51712324267 passed.

The first sealed internal blind experiment remains a bounded positive result: 5/5 hidden homogeneous integer linear invariants recovered, 500/500 holdout checks passed, and 5/5 negative controls rejected in each valid run (#51705872444 and #51706105711). See [the experiment report](https://github.com/MILANA808/milana808.github.io/blob/main/research/blind-experiment-01/RESULTS-2026-12-25.md). Independent external replication and arbitrary mathematical discovery remain NOT ESTABLISHED.
