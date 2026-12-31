# AKSI Scientific Passport

**Version:** 1.0  
**Snapshot date:** 2026-12-31  
**Status:** public research inventory; living document  
**Canonical repository:** https://github.com/MILANA808/milana808.github.io  
**Public product:** https://milana808.github.io/  
**Research diary:** https://milana808.github.io/diary/  
**Evidence log:** [AKSI_PROOF_LOG.md](../AKSI_PROOF_LOG.md)

> This passport distinguishes implemented product surfaces, formally proved statements, finite experimental observations, and open research claims. A feature's presence in the repository is not evidence that every route, integration, deployment, or use case has been independently validated.

## 1. Executive summary

AKSI is an evolving, browser-first research and software platform. Its most defensible research contribution today is an engineering workflow that combines:

1. deterministic and exact-arithmetic discovery procedures for bounded mathematical structures;
2. independent experimental checks and negative controls;
3. Lean 4 formalization of selected invariants and finite certificates;
4. CI records tied to specific source commits;
5. a public evidence diary that records results, failures, scope, and unresolved limitations.

The current evidence supports selected formal theorems and bounded reproducible experiments. It does **not** establish universal autonomous scientific discovery, general mathematical novelty, AGI, consciousness, quantum advantage, or superiority over established tools.

## 2. What AKSI is — and is not

### Intended system cycle

`intent → plan → hypothesis → experiment → observation → evidence → verification → receipt → next action`

This is the architectural target. Individual components and workflows implement parts of this cycle; the entire cycle is not proven to be universally integrated for every task.

### Product positioning

- A native-first browser workspace with local knowledge, deterministic utilities, research surfaces, and optional integrations.
- A set of separate engines and labs, not one monolithic verified reasoning engine.
- Optional model/runtime integrations are not prerequisites for the bounded mathematical results described below.
- A public evidence and proof trail where claims should be traceable to code, test output, commit SHA, and explicit assumptions.

### Explicit non-claims

AKSI is not claimed to be AGI, conscious, a universally correct reasoner, a quantum computer, or a system that has independently solved an open scientific problem. Hashes and signatures establish integrity/provenance of recorded bytes, not truth of the recorded claim.

## 3. Research results and proof status

### 3.1 DFS operational invariant — T10.3/T11/T12

**Formal result:** within the explicitly defined Lean relation `PythonDFSStep`, the operational invariant is preserved by ADVANCE, PUSH, and non-root POP. Additional theorems transport the invariant over finite reachable traces starting from the validated initializer.

**Verified evidence:** the proof chain was integrated into main through PR #539. The diary and proof log record exact-SHA builds, LeanChecker, axiom audit, placeholder scan, and associated regression workflows.

**Scope limits:**
- The theorem is about the formal transition relation and stated hypotheses.
- It is not a universal equivalence theorem for every CPython execution.
- The runtime trace exporter does not automatically construct all Lean transition proofs.
- Terminal success and root exhaustion are not constructors of the one-step relation covered by the preservation theorem.
- It does not prove DFS completeness, first-witness correctness, or that any particular pruning rule is sound.

Evidence: [proof log — T10.3/T11/T12 and mainline integration](../AKSI_PROOF_LOG.md).

### 3.2 Petri-net weighted conservation — T14

**Formal result:** for an arbitrary finite place type, integer weight vector, initial marking, and finite list of transition deltas, if every delta in that list has zero weighted total, applying the sequence preserves the weighted marking total.

The generic Lean declarations are `AksiPetriNet.one_step_conservation` and `AksiPetriNet.sequence_conservation`.

**Scope limits:** the theorem is conditional on the weighted-zero premise for every transition. It does not prove that an arbitrary supplied Petri net satisfies that premise, nor does it establish a new result in Petri-net theory.

Evidence: [PetriNetInvariant.lean](../research/lattice-lab/formal/PetriNetInvariant.lean), [T14 proof log](../AKSI_PROOF_LOG.md).

### 3.3 Finite-state Boolean parity — T15/T16

**T15:** for a fixed finite Boolean parity protocol, the pipeline discovers a candidate from a fixed training structure and checks the relevant polynomial/invariant relations. The later certificate path removed a fixed expected-coefficient oracle from the evaluator and reconstructs a candidate using exact rational elimination. Lean checks supplied finite identities and their stated relationships.

**T16:** a Lean-checked exact integer witness establishes the rank/nullspace claim for the specific 15×16 training matrix used in that run: the relevant 15×15 minor has a checked scaled left-inverse identity, and the kernel is one-dimensional for that concrete matrix.

**Scope limits:**
- The feature map/protocol is fixed and trusted as part of the experiment specification.
- Python generates the exact witness; Lean checks the supplied finite identities.
- The generic Python Fraction-RREF/rank algorithm is not itself formalized in Lean.
- These results do not establish generic discovery completeness or generalization to arbitrary protocols.

Evidence: [T15/T16 diary entries](https://milana808.github.io/diary/), [T16 exact-main checks](https://github.com/MILANA808/milana808.github.io/commit/86361e6bdfed4aef19573567dc08ed13ea9fc374/checks), [T16 workflow](https://github.com/MILANA808/milana808.github.io/actions/runs/52915704555).

### 3.4 Petri-net invariant discovery pilot — T14 experiments

Four fresh-seed experiments generated training networks, ran discovery in an isolated process, and evaluated candidates on post-discovery holdout transitions. Across the four recorded runs, 256/256 finite holdout transitions passed. Negative controls rejected mutated transitions and trivial/unweighted candidates. A fixed-budget benchmark compared the JavaScript BigInt exact solver with an independent Python Fraction-RREF implementation on 25 matrices; all 25 candidate outputs matched.

**Interpretation:** this is reproducible finite evidence within one Petri-net P-invariant family. The second network in each run was a generated coordinate-permuted transfer within that family, not an unrelated scientific domain. The two exact solvers implementing the same mathematical method establish implementation parity, not algorithmic superiority. Four runs are not a statistically adequate reliability study.

Evidence: [T14 workflow run](https://github.com/MILANA808/milana808.github.io/actions/runs/52893454023), [benchmark workflow](https://github.com/MILANA808/milana808.github.io/actions/runs/52893453862), [proof log](../AKSI_PROOF_LOG.md).

### 3.5 Adjacent-list permutation — T17 (in progress; not accepted)

[PR #545](https://github.com/MILANA808/milana808.github.io/pull/545) is a Draft pull request and is not merged.

The current Lean module proves that the sum and sum of squares of an integer list are preserved by one adjacent swap and by any finite path composed of adjacent swaps. A separate finite theorem characterizes the kernel coordinates for four displayed rows.

The JavaScript feasibility script explores a bounded three-element input domain, discovers candidate linear invariants, and checks them on a disjoint-by-key finite set plus negative controls.

**Not established:** a genuinely blinded holdout, a discovery process isolated from all control/holdout information, or a formal Lean bridge proving that the emitted discovery certificate is exactly the same training matrix and candidate produced by the runtime. The finite coordinate theorem is not a generic theorem about the discovery algorithm. The PR description itself says the holdout is not blinded and no acceptance is claimed.

Evidence: [PR #545](https://github.com/MILANA808/milana808.github.io/pull/545), [T17 Lean swap theorem](https://github.com/MILANA808/milana808.github.io/blob/aksi/t17-list-permutation/research/list-permutation/T17ListSwap.lean), [T17 rank module](https://github.com/MILANA808/milana808.github.io/blob/aksi/t17-list-permutation/research/list-permutation/T17Rank.lean).

## 4. Implemented product and research surfaces

The following is a **component inventory**, not a claim that every feature is fully integrated, production-ready, or exhaustively audited.

### User-facing workspace and language
- Main AKSI web workspace and native-first chat.
- Local native generator based on retrieval/recombination over a bounded corpus.
- Optional WebLLM runtime experiment; depends on browser/device compatibility and model download.
- AKSI Q language work: lexer, parser/front-end, Python reference interpreter, browser runtime/UI profile, conformance fixtures and examples. The parser/runtime profiles are not yet one fully unified production language toolchain.

### Knowledge and evidence
- Curated semantic concept graph and aliases/relations.
- Explicit symbolic facts/rules and proof traces.
- Local retrieval/RAG with lexical/hash-based fallback; optional external embeddings require network/model loading.
- Optional public-source retrieval; retrieved excerpts are evidence candidates, not automatically verified facts.
- Evidence Passport, receipts, traces, seals and provenance-related modules. A receipt records what was processed; it does not prove truth.

### Computation and research
- Deterministic calculator and math utilities.
- Structure Discovery exact integer/rational linear-algebra routines.
- Lean 4 formal proof modules and proof workflows.
- Research Lab, Lattice Lab, Petri-net experiments, finite-state parity experiments and browser-based demonstrations.
- Virtual World Lab: deterministic toy energy-balance simulation with parameters, seeds, local history and JSON export. It is an illustrative model, not a calibrated digital twin.
- Classical state-vector quantum simulation for bounded instances; no quantum hardware or quantum advantage is claimed.

### Runtime, integration and safety surfaces
- Optional backend/runtime integration points.
- Agent-to-agent protocol endpoint and public agent-network directory; live smoke tests cover only the tested endpoint/request paths.
- Browser-local memory/storage surfaces; local browser data is not automatically synchronized across devices.
- Permission/permit, cryptographic and receipt-related components. Their presence does not imply a complete end-to-end security guarantee.

For a broader dated inventory, see [AKSI Product Baseline](./AKSI-PRODUCT-BASELINE-2026-11-15.md), [Scientific Foundations](../research/AKSI_SCIENTIFIC_FOUNDATIONS.md), and [repository architecture](./AKSI_REPOSITORY_UNIFICATION.md). Those documents also record partial and missing capabilities.

## 5. What is not yet demonstrated

The following should remain explicitly open until supported by new evidence:

1. Generic autonomous discovery of arbitrary mathematical laws.
2. Novelty of discovered invariants relative to published literature.
3. Transfer to genuinely unrelated state-semantics families with blinded, independent replication.
4. A generic end-to-end formal bridge from runtime-discovered candidate and source data to Lean-checked certificate.
5. Statistical reliability across sufficiently many independent tasks, seeds, datasets, and domains.
6. Performance superiority over established exact solvers or proof assistants.
7. Universal correctness of the entire AKSI workspace and every route/integration.
8. Fully calibrated uncertainty/probability estimates for open-domain answers.
9. End-to-end differential privacy or complete security against browser compromise/XSS.
10. A fully unified AKSI Q compiler/toolchain or complete runtime refinement.
11. DFS completeness, first-witness correctness, and soundness of arbitrary pruning rules.
12. Live availability and end-to-end correctness of every optional backend or third-party service.

## 6. Reproducibility and verification policy

Every public research claim should carry:

- exact repository, branch and full commit SHA;
- source paths and versioned input/configuration;
- command or workflow used to reproduce it;
- environment and dependency versions where relevant;
- expected and observed outputs;
- independent oracle/reference method where applicable;
- negative controls and known failure cases;
- formal theorem statement and assumptions, if proof is claimed;
- exact check-run/workflow links, including skipped checks and their conditions;
- explicit scope and non-claims.

A green check is evidence only for the check that ran on the exact SHA. A skipped conditional check is not a success. UI tests are not mathematical proofs. A Lean theorem about an abstract relation is not automatically a proof about an unrefined runtime implementation.

The project's current Lean proof policy uses `lake build --wfail`, LeanChecker, axiom audit, theorem-specific axiom inspection, and rejection of `sorry`, `admit`, and `sorryAx`, with the documented allowlist `[propext, Classical.choice, Quot.sound]`. Acceptance requires all mandatory checks on the same exact SHA.

## 7. Public research entry points

- [AKSI website](https://milana808.github.io/)
- [Research diary](https://milana808.github.io/diary/)
- [GitHub repository](https://github.com/MILANA808/milana808.github.io)
- [Proof log](../AKSI_PROOF_LOG.md)
- [Product baseline and feature inventory](./AKSI-PRODUCT-BASELINE-2026-11-15.md)
- [Scientific foundations and research map](../research/AKSI_SCIENTIFIC_FOUNDATIONS.md)
- [Repository unification architecture](./AKSI_REPOSITORY_UNIFICATION.md)
- [Current T17 work — Draft PR #545](https://github.com/MILANA808/milana808.github.io/pull/545)

## 8. Suggested independent review

Researchers are invited to:
1. inspect the theorem statements and assumptions rather than relying on summaries;
2. reproduce a selected workflow from its exact commit;
3. challenge the finite experimental claims with alternative seeds and negative controls;
4. compare the discovery procedure with standard exact nullspace/RREF baselines;
5. identify missing runtime-to-proof links or unexamined assumptions;
6. report counterexamples and corrections through repository issues or pull requests.

**Scientific standard:** AKSI should earn stronger claims through independently reproducible evidence. This passport is a snapshot and should be updated only when the underlying code, tests, proofs, or experimental records justify the change.
