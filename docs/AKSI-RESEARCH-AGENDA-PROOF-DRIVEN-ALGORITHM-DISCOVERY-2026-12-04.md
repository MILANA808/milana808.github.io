# AKSI Research Agenda: Proof-Driven Algorithm Discovery (2026-12-04)

## Decision

AKSI's research direction is proof-driven algorithm discovery: propose algorithmic transformations, test them against adversarial and differential cases, and accept a candidate only when an independent formal checker verifies its semantics and stated resource properties.

This is a research programme, not a claim that AKSI has already discovered a new algorithm.

## Prior-art correction

A broad claim such as "AI discovers a faster algorithm and Lean proves it equivalent" is not novel by itself.

Relevant prior work includes:

1. Tate, Stepp, Lerner, Generating Compiler Optimizations from Proofs, POPL 2010: https://cseweb.ucsd.edu/~lerner/papers/popl10.html
2. Demirović et al., Pseudo-Boolean Reasoning About States and Transitions to Certify Dynamic Programming and Decision Diagram Algorithms, CP 2024: https://doi.org/10.4230/LIPIcs.CP.2024.9
3. Ye et al., Agentic Verified Optimization of Real-World Software, arXiv:2610.30188 (2026): https://arxiv.org/abs/2610.30188
4. Aspinall, Beringer, Momigliano, Optimisation Validation, 2007: https://doi.org/10.1016/j.entcs.2006.06.017
5. Mugdan, Christen, Eriksson, Optimality Certificates for Classical Planning, ICAPS 2023: https://ai.dmi.unibas.ch/papers/mugdan-et-al-icaps2023.pdf

These works cover proof-guided optimization, certifying dynamic programming, agentic verified optimization in Lean, and formal resource reasoning. AKSI must not present those ideas as its own invention.

## Provisional research question

Can we design a language-independent, compact, independently checkable certificate interface for optimization of dynamic-programming programs, such that:

- the candidate implementation may remain in Python (or another source language);
- a small Lean 4 checker verifies the mathematical result and the claimed relation to a reference recurrence;
- resource claims are explicit and separated into a formal cost model and empirical wall-clock measurements;
- the certificate format is independent of the search/optimization algorithm that produced it;
- the checker does not need to trust the optimizer, Python runtime, or benchmark harness for the mathematical claim.

This is a provisional gap hypothesis only. It must be revised or abandoned if prior art already covers it.

## First benchmark family

Start with finite 0/1 knapsack and a small family of DAG dynamic programs.

For each instance, record:

1. mathematical input and assumptions;
2. reference recurrence/specification;
3. baseline Python implementation;
4. candidate optimized implementation;
5. output witness (selected items/path);
6. independently checkable optimality certificate;
7. Lean theorem/checker and exact imported axioms;
8. differential tests against exhaustive search on small instances;
9. operation counts, memory model, and wall-clock measurements;
10. failure cases and certificate rejection tests.

Do not claim a speedup unless the candidate is compared under identical inputs, runtime conditions, and measurement protocol. Do not equate a formal operation-count bound with actual wall-clock speed.

## Acceptance gates

### Gate A — Specification

Define the recurrence and its invariants precisely. State all assumptions (integer weights/values, capacity, DAG acyclicity, overflow model, tie-breaking).

### Gate B — Independent checker

The checker accepts valid certificates and rejects deliberately corrupted, incomplete, or inconsistent certificates. It must not import or call the optimizer.

### Gate C — Semantic correctness

Prove that an accepted certificate entails that the returned witness is feasible and optimal for the stated problem instance.

### Gate D — Optimization correctness

Prove the optimized implementation returns the same specified result (or a result satisfying the same optimality relation) as the reference implementation.

### Gate E — Resource claims

Prove only what the formal cost model actually measures. Report empirical runtime and memory separately with reproducible scripts and raw data.

### Gate F — Novelty review

Compare the exact certificate, verifier complexity, language boundary, and optimization workflow against the prior art above and any additional literature found. If there is no defensible difference, record that and choose a narrower question.

## Repository audit as of 2026-12-04

The branch inspected for this agenda contains Lean files for Ed25519 scalar/transcript work, but the recursive file tree did not reveal a Python-DP-to-Lean formalization. Therefore the previously discussed Python DP to Lean correspondence is not yet evidenced by a discoverable module in this repository branch. We must locate the actual external/local artifact or create a clearly named minimal benchmark from scratch; we must not claim it is already implemented.

## Verified baseline status (2026-12-04)

The first 0/1-knapsack mathematical baseline is now formalized and compiled in the repository CI:

- `formal/dp_certificate/Knapsack.lean` defines the Bellman recurrence and proves:
  - `selected_value_le_dp`: every feasible order-preserving selection is bounded by the DP value;
  - `exists_selection_attaining_dp`: a feasible selection attains the DP value;
  - `dp_is_exact_optimum`: combines the two directions into an exact optimum characterization;
  - `verified_certificate_is_optimal`: proves soundness of a proof-carrying Lean certificate interface.
- `research/dp_certificate/knapsack_certificate.py` now stores suffix-oriented DP rows, so its row recurrence has the same head-recursive shape as Lean's `dp` definition. The Python verifier checks each suffix recurrence cell and the selected witness.
- GitHub Actions run 33 passed both Lean compilation and all six Python unit tests, including 1,000 deterministic seeded instances checked against exhaustive enumeration: https://github.com/MILANA808/milana808.github.io/actions/runs/47217133228
- Machine-readable run record: `research/dp_certificate/results/knapsack-1000-seeded-tests-2026-12-04.json`.

Important boundary: this is a complete proof of the abstract 0/1-knapsack recurrence's optimality, plus a Lean proof-carrying certificate interface. It is NOT yet a formal proof that the Python JSON verifier implies or constructs a Lean `VerifiedCertificate`. The table/certificate is still O(nW), and no compactness or performance improvement is claimed.

## First deliverables

- research/dp_certificate/ — benchmark instances, Python baseline/candidate, certificate schema, independent tests.
- formal/dp_certificate/ — Lean 4 definitions and checker.
- docs/ — proof boundary, related-work comparison, reproducibility protocol, negative results.
- CI — run Python tests and Lean build on every change; archive machine-readable results.

## Non-claims

This agenda does not claim:
- a new algorithm has been discovered;
- a general solution to algorithm discovery exists;
- a Python implementation has been formally verified merely because a Lean model exists;
- cryptographic security, AI truthfulness, or hardware correctness follows from a hash or signature;
- a performance improvement exists before controlled measurements.

## Decision rule

The project succeeds scientifically if it produces either (a) a demonstrably new and useful certificate/verifier/optimization result with reproducible evidence, or (b) a clear, technically supported negative result showing why the proposed generalization does not work.


## Status update — 2026-12-13

This section supersedes the earlier 2026-12-04 snapshot where it conflicts with the current implementation.

The Python-to-Lean research slice now includes:
- a Lean 4.19 Bellman recurrence and exact-optimality proof;
- a direct Lean recurrence-table checker and full-table equality theorem;
- typed full-certificate contracts and a strict canonical JSON decoder;
- a Lean soundness theorem showing accepted JSON decodes to a value satisfying the full certificate validity predicate;
- Python producer, independent verifier, and strict v0 serializer/parser;
- 83 shared payload fixtures consumed by both Lean and Python: 40 accepted and 43 rejected, with a checked-in deterministic generator;
- a passing dedicated CI run on the 83-case resource-bound code head, including 16 Python tests, Lean compilation, and theorem axiom audit.

This is a stronger boundary than the initial 2026-12-04 snapshot, but it is not full formal verification of the Python implementation. The 83-case shared fixture matrix demonstrates finite interoperability only; it does not prove equivalence of both implementations for all possible inputs. Both implementations now enforce matching payload, item-count, capacity, and table-cell limits. The certificate and checker remain O(nW), with no compactness or speedup claim.

The exact current status and proof boundary are maintained in `docs/AKSI-DP-CERTIFICATE-FORMALIZATION-STATUS-2026-12-04.md`.