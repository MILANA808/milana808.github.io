# T13.4 — Code-Blindness and Representation-Stability Audit

**Status:** research finding and falsifiable protocol; not a new mathematical theorem.  
**Repository:** `MILANA808/milana808.github.io`  
**Audit date:** 2026-12-26

## Executive finding

The existing T13.3 result file correctly says that no sealed holdout experiment has been executed and that no novel mathematical invariant has been established. A deeper inspection found an additional problem in the *workflow's isolation boundary*:

- The `discovery` job performs a full `actions/checkout`.
- It then runs `t13_3_discover_cli.cjs` directly on the runner.
- Consequently, the discovery process runs in a workspace containing the solver, trace collector, semantic verifier, evaluator, workflow, result report, proof notes, and other repository material.
- The adapter does not import these files, but import discipline is not a security boundary: the discovery process can read any file in the checked-out workspace.

This conflicts with the T13 protocol's requirement that the discovery process must not be able to read the solver, evaluator, hidden material, or semantic answer notes. The existing report did not claim a sealed pass, so this audit does not invalidate a claimed T13.3 result; it identifies why the planned sealed run must not proceed with the current workflow.

## A second finding: current candidates are representation-level

The public T13.3 pilot reports:

- 181 training observations from 15 real solver cases;
- 8 selected opaque features;
- zero linear candidates after filtering;
- 5 normalized degree-2 polynomial candidates;
- one transition candidate, `delta(f2) - delta(f4) = 0`.

The public exploratory validation interprets the surviving relations as path-depth, stack-frame-count, and frame-index identities. In particular, `1 + f2 - f4 = 0` means path length plus the root frame equals stack frame count. The transition candidate is the difference form of the same offset identity. One candidate was falsified on 8/61 public observations. These are useful diagnostics, but not a new mathematical invariant.

The false-positive history is especially informative: a repeated wildcard aggregation bug created a spurious relation, and a positional-record-length artifact created another candidate that passed all public rows before a schema filter removed it. This demonstrates that trace representation can manufacture apparently strong algebraic regularities.

## T13.4 hypothesis: representation-stable conjectures

**Hypothesis H-RS:** a candidate inferred from execution traces should not be promoted to a semantic program invariant until it survives semantics-preserving changes to the trace encoding, with an explicit decoder connecting each encoding to the same abstract state and transition system.

Let `S` be an abstract state space. For each encoding `i`, let `E_i: S -> T_i` encode a semantic state and let `D_i: T_i -> S` decode it, with `D_i(E_i(s)) = s`. A trace predicate is representation-stable across encodings `i` and `j` only if, for every `s` in `S`, `P_i(E_i(s))` is equivalent to `P_j(E_j(s)).`

For transition relations, require the analogous equivalence over every abstract transition ((s,t)). The decoders and translations must be explicit artifacts; matching opaque feature IDs or matching equation strings is not sufficient.

## Proposed experiment

1. Freeze the same abstract executions and source revision.
2. Encode them in at least three semantics-equivalent layouts: the current positional/list trace; a record/object layout with named frame fields; and a reordered/renamed envelope whose decoder recovers exactly the same abstract states.
3. Run the same discovery engine independently on each encoding, with opaque feature IDs and provenance.
4. Translate candidates through the published decoders into a common abstract vocabulary.
5. Compare the translated candidate sets, not their raw feature IDs.
6. Apply independent mutations to the abstract state and to the encoding only. Encoding-only mutations must preserve the abstract claim; semantic mutations should produce counterexamples when they violate it.
7. Classify each candidate as `representation-dependent`, `representation-stable-finite`, `counterexample-found`, or `underdetermined`.
8. Only after a candidate is frozen, attempt a universal Lean theorem over the abstract state/transition relation, and separately prove implementation refinement.

## Acceptance and failure conditions

- Decoder round trips must be checked for every generated state and transition.
- Each encoding must preserve the same source execution identity and event ordering.
- The discovery process must not receive the decoder, target theorem, semantic feature labels, or evaluator. The evaluator may use the decoder after candidate generation.
- The discovery process must run in a network-disabled, read-only container with an explicit allowlist of mounted files.
- If a candidate disappears under a semantics-preserving re-encoding, it is rejected as representation-dependent.
- If the candidate is only finite-tested, it remains a finite candidate; it is not a theorem.
- All failures, underdetermined cases, and counterexamples remain in the report.

## Prior-art boundary

This is not a claim to invent dynamic invariant detection, representation invariants, counterexample-guided synthesis, or metamorphic testing. Relevant prior work includes Daikon-style dynamic invariant detection, DIG, Hanoi's data-driven representation-invariant inference, and modern structure-aware loop-invariant inference. The proposed AKSI contribution is a specific audit gate joining (a) code-blind execution isolation, (b) semantics-preserving trace re-encoding, (c) candidate translation to a shared abstract state, and (d) a separately checked proof/refinement boundary. Whether that combination is novel requires a broader literature and independent expert review.

## Immediate implementation gate

The T13.3 workflow must execute the discovery CLI inside a minimal container that mounts only:
- the existing exact-rational discovery engine;
- the T13.3 training adapter and CLI;
- the training artifact;
- a separate output directory.

It must not mount the repository checkout, Python solver, trace builder, semantic verifier, evaluator, workflow, proof log, or T13 results. The container must have no network, a read-only root filesystem, a non-root user, dropped capabilities, and a recorded mount/file manifest.

## T13.4 v2 — executed native-order experiment

**Status:** completed in GitHub Actions; finite training result only.  
**Exact source HEAD:** `e910b263a787c8750793d8c73aa26791a78a1bd4`  
**Run:** `51875612424` (Research Lab, success)  
**Report artifact:** `aksi-t13-4-native-order-report`, artifact ID `17883263767`  
**Artifact digest:** `sha256:336962fd72752c5bf785137bccb9be3efb8537fb9838536a7cf9445b85f02574`

The first T13.4 implementation was intentionally superseded: its decoders restored the same canonical column order before discovery. It verified serialization round-trips, not native-order invariance. The v2 harness keeps the decoded native feature order and invokes the exact-rational discovery adapter separately on each resulting matrix.

### Observed result

- 181 loop-state observations from the frozen real DFS training traces.
- Three distinct native orders: positional identity, reversed named-record fields, and a renamed envelope using a separate odd/even permutation.
- All three canonical round-trip hashes are equal: `5434824f0fa6e9845f087cdd541a8277c4787b0adaa61ed02b8fb2a2e6b6747d`.
- The three native discovery matrices are distinct:
  - positional: `1ad1b02519bf282dc933a2b968715989d387cc89dd497a68397dd6fd2a50f126`;
  - named records: `027cebccb75de2f912352f490118a48561d1097e7577bd14c34882663a8a724a`;
  - reordered envelope: `e4084d6039dd5ee294b48618d24acc8ea1e393263ddbd501429e3b08edd12bba`.
- After translating features to the common opaque vocabulary and canonicalizing exact rational row spaces, all three candidate-space hashes agree: `3729c62d192aec5130c1fca761fb0389bd3f162735693b58f82d4e54404a6e5a`.
- The adapter reports zero linear basis vectors, five normalized degree-2 polynomial candidates, and one transition basis vector. The comparison uses the raw polynomial nullspace before monomial-factor normalization so that a change of basis or normalization is not mistaken for a changed subspace.
- The input contains constant and duplicate columns. Duplicate feature columns are mapped to a canonical representative by exact observed-column equality before cross-encoding candidate comparison; the report retains the original native feature order and the canonical feature mapping.

### Semantic mutation control

The report also performs a controlled mutation on the real training trace:

- Frozen transition candidate: `delta(f2) - delta(f4) = 0` (coefficient vector `[1,0,-1,0,0,0,0,0]` in the report's transition feature order).
- Mutation: increase opaque feature `f2` by 1 at trace `44f9a149558658e8ceb49e0025d06975de6289a1e6bc36f6d20afea34b5258ea`, event sequence 1.
- The original candidate fits all 166 baseline transitions.
- The mutated trace yields a counterexample on the transition from event sequence 1 to 3, with exact residual `-1`.

This demonstrates that the finite relation is sensitive to a deliberately altered recorded feature. It is not independent validation: the mutation is constructed from the same public training data and does not establish that the relation holds for all executions.

### Classification and limitations

**Classification:** `representation-stable-finite`.

This supports a narrow claim: the exact candidate subspaces are stable across these three native feature orders for this frozen finite dataset, after explicit alias translation for duplicate columns. It does not show semantic invariance for all states, a universal theorem, external replication, or implementation refinement.

The T13.4 harness and decoders currently execute in the same Research Lab process with the repository checkout available. T13.3's isolated discovery runner is a separate security test; it does not automatically make this T13.4 harness code-blind. The next gate is to separate the preparation/decoder and discovery processes, then run a disjoint evaluator/holdout that is not available to discovery.

## Conclusion

The new result from this audit is not a newly proved theorem. It is a concrete experimental-design defect and a stronger falsifiability criterion: **a trace-mined conjecture that cannot survive a semantics-preserving change of representation has not yet been shown to describe program semantics.** This is a testable research hypothesis, not a novelty claim.
