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

Let (S) be an abstract state space, and let (E_i:S	o T_i) be an encoding with decoder (D_i:T_i	o S), where (D_i(E_i(s))=s). A trace predicate (P_i) is representation-stable across encodings (i,j) only when the translated predicates agree on the same abstract states:

[
orall sin S,quad P_i(E_i(s))iff P_j(E_j(s)).
]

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

## Conclusion

The new result from this audit is not a newly proved theorem. It is a concrete experimental-design defect and a stronger falsifiability criterion: **a trace-mined conjecture that cannot survive a semantics-preserving change of representation has not yet been shown to describe program semantics.** This is a testable research hypothesis, not a novelty claim.
