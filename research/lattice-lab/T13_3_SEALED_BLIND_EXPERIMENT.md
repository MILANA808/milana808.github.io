# T13.3 — sealed blind discovery: implementation and experiment boundary

## Purpose

This stage connects the existing exact-rational AKSI discovery implementation to source-verified observations from the real Python DFS. It separates the training-only discovery API from a small independent holdout evaluator.

This document distinguishes implementation, finite pilot execution, and a genuinely sealed experiment. They are not interchangeable.

## Existing discovery engine reused

research/structure-discovery/discovery.js is reused. Its discoverLinearInvariants implementation computes a rational RREF/nullspace using BigInt; no second RREF implementation was added to the discovery path.

T13.3 adapter:
- t13_3_training_discovery.js accepts one opaque loop_state feature group and has no holdout argument.
- It passes only contiguous opaque IDs (f0, f1, …) and training integer rows into the existing discovery engine.
- It removes constant-on-training and exact duplicate columns before discovery. Exclusions are reported by opaque feature ID and reason.
- Semantic JSON-pointer provenance is not passed into the discovery function. A separate post-discovery sidecar maps opaque feature IDs back to their source pointers/reducers for auditability; candidate terms themselves contain only opaque IDs.
- Candidates are homogeneous integer linear relations over the selected observed features.
- A deliberately simple baseline scans for all-zero individual feature columns; it does not detect cross-feature relations. The report records the baseline result beside the exact nullspace result.

Independent evaluator:
- t13_3_independent_evaluator.js does not import discovery.js, the Python solver, or the trace generator.
- It evaluates each candidate using exact BigInt arithmetic.
- It rejects overlap between training and holdout trace IDs and checks row provenance and dimensions.
- A passing result means only that the candidate passed the finite supplied holdout.

## Real Python DFS data path

t13_3_build_features.py captures the pinned signed_sum_solver.py execution, verifies each trace with the separate verify_python_execution_trace.py, and then extracts opaque feature groups. Training cases are in t13_3_training_cases.json.

The builder does not pass solver inputs or case IDs into the numeric feature matrix. Trace hashes are retained for provenance.

## Sealed workflow isolation

.github/workflows/aksi-t13-3-sealed-blind.yml has three separate jobs:

1. training: builds and uploads only the public TRAIN feature group.
2. discovery: downloads TRAIN only and uploads the candidate report.
3. independent-evaluator: starts only after discovery succeeds. It generates a fresh 256-bit seed with the operating-system CSPRNG, derives 32 new valid solver cases, builds HOLDOUT inside the evaluator job, and evaluates the candidate report. The seed and manifest are uploaded only after evaluation; raw holdout cases, traces, and feature rows are not uploaded.

The holdout generator excludes exact input signatures already present in both public training and public validation sets. Each generated case is constructed with a hidden bounded coefficient witness, but the witness itself is not passed to the solver. The evaluator receives only source-verified solver traces and uses its separate exact-BigInt implementation.

No owner-managed Actions secret is required. The discovery container receives neither the generated cases nor the random seed. The seed is released after evaluation as a reproduction artifact so that the completed finite experiment can be independently replayed.

## Controls

Automated tests cover exact candidate discovery through the existing engine; exact finite holdout acceptance; rejection of a training-only coincidence by a mutated holdout; training/holdout trace overlap rejection; insufficient training observations; opaque feature ID enforcement; malformed holdout rejection; row-order invariance; constant and duplicate feature filtering and feature projection.

The Research Lab workflow also builds source-verified feature groups from the real solver's public training cases and runs the discovery adapter on them.

## What this does not establish

- It does not discover arbitrary semantic features; the extractor still maps JSON structure to integer summaries.
- It does not search arbitrary nonlinear relations in this stage.
- It does not prove a universal DFS invariant.
- A public deterministic case set is not a sealed holdout.
- A workflow job boundary protects the holdout from the discovery job's runtime; it does not protect it from repository administrators or anyone who already knows the Actions secret.
- A successful finite holdout is empirical validation, not a Lean theorem.
- No result is described as independently novel without a separate literature/analogue review.

## Run procedure

1. Open a pull request or dispatch AKSI T13.3 Sealed Blind Discovery from the default branch.
2. Confirm training and discovery jobs completed before the independent evaluator starts.
3. Save the evaluation report, reproduction-seed artifact, manifest, and workflow run URL.
4. Report candidate counts, accepted/rejected outcomes, counterexamples, trace hashes, seed commitment, and exact commit SHA.
5. If no candidate survives, report that outcome and inspect whether the feature space, sample size, or data distribution explains it. Do not tune against the sealed holdout and reuse it as a new test set.

## Current status at implementation time

The adapter, evaluator, trace builder, tests, and isolated workflow are implemented in PR #464. Research Lab CI passed on PR head 46d9fabca97fa8d7b946d4950e54758e3a4cf9fc. The real-DFS TRAIN-only pilot processed 27 verified loop-state observations over 9 selected opaque features and produced 1 homogeneous linear candidate. This is a training candidate only: no independent holdout result exists yet. A genuinely sealed run remains NOT RUN until the repository Actions secret is supplied and the manual workflow completes.
## Public pilot outcome and false-positive audit

The first unfiltered training run generated a candidate that failed 8 of 61 public validation observations. Investigation found that collection lengths at repeated wildcard JSON pointers were overwritten by the last occurrence. The extractor was corrected to aggregate repeated lengths using both sum and occurrence count.

After that correction, a candidate passed all 61 public validation observations, but its provenance showed it was only a record-layout identity: four fixed slots per stack frame. It was not a meaningful DFS invariant. The extractor was therefore tightened to exclude object key counts and positional-record array lengths as fixed-schema artefacts.

On the final filtered feature set, the real DFS TRAIN pilot contains 27 observations and 8 selected opaque features, but the exact linear discovery engine returns **zero candidates**. The separate public validation set contains 61 observations; with no candidate, the evaluator returns no outcomes. This is a useful negative result: the pipeline caught and removed two representation-derived false positives rather than presenting them as discoveries.

The public pilot is not sealed and does not satisfy the mission's success criterion. It is not evidence of a new mathematical invariant. The next research step is to expand observations and examine the existing bounded-degree polynomial and transition-relation APIs without duplicating them, then use a fresh secret holdout only after a nontrivial candidate-generation path exists.

## Polynomial discovery and public validation result

The training set was expanded to 15 distinct solver cases and produced 181 verified loop-state observations over 8 selected opaque features. No nontrivial homogeneous linear candidate remained after structural artefact filtering. The existing bounded-degree degree-2 polynomial engine was then reused; it produced 11 raw basis candidates, reduced to 5 primitive candidates after removing 6 candidates that differed only by a common monomial factor.

The 5 candidates were checked with the independent exact-BigInt evaluator on 61 public validation observations:
- 4 candidates passed all 61 rows.
- 1 candidate failed 8 rows; its first observed residual was -48.
- The 4 passing candidates are not independent new mathematical discoveries. Their provenance identifies simple stack representation identities: path length versus stack depth, and the triangular sum of stack frame indices. Several polynomial candidates are algebraic combinations of those identities.
- The failed candidate is rejected and retained in the machine-readable report.

This is a meaningful demonstration that the discovery/evaluation pipeline can generate and falsify exact polynomial hypotheses from real traces. It is **not** a discovery of novel mathematics: the passing relations are straightforward implementation-level identities, the validation set is public, and no sealed holdout has been run.

The next useful direction is transition-relation discovery and richer semantic features, not relabeling these known stack identities as new knowledge.

## Transition-relation discovery

T13.3 also constructs differences between successive observed loop-state snapshots within each verified trace. It does not invent intermediate states and does not claim these pairs are identical to the Python DFSStep constructors. The existing exact-rational linear discovery engine found one relation over 166 training transitions:

- delta(f2) - delta(f4) = 0
- f2 is the count of path entries; f4 is the count of stack-frame slot-0 values.

The independent evaluator checked this relation on 56 adjacent transitions from the separate public validation cases; all 56 passed. Provenance shows that this is the transition form of the same root-frame offset identity (path length versus stack-frame count), not a new mathematical invariant. It is still a useful end-to-end demonstration that the system can discover and check a transition relation from recorded traces.

The evaluator now reports transition status explicitly. If a holdout has too few adjacent states, it reports insufficient transition observations rather than treating the candidate as passed or aborting unrelated state checks.

## Final T13.3 disposition

PR #464 is merged into main at commit afef3f3e4e82ffd40db48290a4894bb0b3f480e6. Full PR CI passed on exact head cd67c7884e81c87677c150c07653da26c82b718f; the run includes Research Lab tests and real-data pilot, the Lean build/checker/axiom pipeline, the Velvet pilot, static validation, and browser tests.

The public experiments demonstrate candidate generation, falsification, and exact finite checking, but the surviving relations are simple implementation-level identities. No new mathematical invariant, universal theorem, or independent novelty claim is made.

The evaluator is a separate implementation and workflow job from discovery, but it is still maintained in the same repository; this is not a third-party independent replication. The sealed workflow has **not** been dispatched. It requires the repository owner to configure AKSI_T13_HOLDOUT_CASES_JSON and manually run the workflow from main.


## 2026-12-31 — ephemeral sealed holdout implementation

The original workflow required a repository secret, which could not be configured through the available GitHub connection. That design is superseded by runtime generation in the independent-evaluator job.

- A fresh 256-bit seed is created with `secrets.token_bytes(32)` only after discovery has completed.
- The generator produces 32 signed-sum cases with varied widths, signed weights, radii, scales, and modulus sets.
- Exact input signatures are excluded if they appear in either the frozen public TRAIN set or the public validation set.
- Every generated scale is constructed from a hidden bounded coefficient witness. The witness is not emitted into the cases or feature rows.
- The evaluator job builds and verifies the traces using the pinned Python solver and independent trace verifier, then evaluates the already-frozen discovery report.
- Raw holdout cases, traces, and feature rows are not uploaded. The seed and non-sensitive manifest are released only after evaluation, allowing exact post-run reproduction.
- The discovery container's allowlist does not include the holdout generator, seed, or holdout case file. This protects the discovery runtime from direct access, not repository administrators, GitHub workflow authors, or a compromised runner.
- A passing result remains finite empirical validation only; it is not a universal theorem or a novelty claim.

## Final sealed run — exact source HEAD 7fc40a30151a224532f7edf55b729f6bad078e99

Workflow [#52878400459](https://github.com/MILANA808/milana808.github.io/actions/runs/52878400459) completed training, isolated discovery, and independent evaluation successfully on the exact source HEAD.

- 32 fresh cases were generated from a 256-bit OS-CSPRNG seed after discovery completed.
- The holdout contained 1,056 observed loop-state rows; transition evaluation covered 1,024 adjacent-state rows.
- Polynomial candidates 0–3 each passed 1,056/1,056 rows. They reduce to two dependent representation identities: `f4 = f2 + 1` and `2*f5 = f2*(f2+1)`.
- Polynomial candidate 4 was rejected: 602/1,056 failures; first counterexample residual `-42`.
- Transition candidate 0 passed 1,024/1,024 rows; it is the difference form `delta(f2) - delta(f4) = 0` of the same root-frame offset identity.
- Evaluation SHA-256: `7e96d03fabcd42820014c19c71a816523425e19899b724c3d9fe3077bcf82ff3`.
- Reproduction seed SHA-256: `4e06983610115420eebc3fdf55998d6bcef9104f1fc6a4be50e4d3c9fcf30c89`; the seed artifact was released only after evaluation.
- The isolation manifest records five visible files and eleven absent paths, including the holdout generator, cases, seed, evaluator, and trace tooling.
- Raw holdout cases, traces, and feature rows were not uploaded. Evaluation, discovery/isolation, and post-evaluation seed artifacts are linked in `T13_3_EXPERIMENT_RESULTS.json`.

**Interpretation:** this is a successful finite blind-validation and false-candidate-rejection result. The surviving equations are representation-level identities, not a new algorithmic invariant or mathematical discovery. No universal theorem or Python-to-Lean runtime refinement is claimed.

The first pre-correction run recorded the PR merge SHA rather than the PR source HEAD. It was superseded and is not used as final evidence. PR #538 is merged as `29a6c88d2dc0aef7ff6087cc270230a5acfc454d`; post-merge checks on that exact main commit completed with 18 successes and one expected skipped check.
