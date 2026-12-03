# AKSI DP Certificate — current formalization boundary

Date: 2026-12-04

## Python baseline

The reference implementation is in `research/dp_certificate/knapsack_certificate.py`.
It emits the complete 0/1-knapsack dynamic-programming table and a selected-item witness.
The verifier independently checks every recurrence cell and checks feasibility and value
of the witness. It does not call the solver.

The deterministic differential test now generates **1,000** small instances using seed
`20261204` and compares each solver result with exhaustive subset enumeration.

Run from the repository root:

```bash
python -m unittest discover -s research/dp_certificate -v
```

This is a test of the Python implementation, not a proof of its correctness for all inputs.
The test's exhaustive oracle is only used on deliberately small instances.

## Lean foundation

`formal/dp_certificate/Optimality.lean` states and proves a generic theorem:

- a candidate is feasible;
- every feasible alternative has value at most a given upper bound;
- the candidate attains that upper bound;
- therefore the candidate is optimal.

This theorem is a small mathematical foundation only. It does **not** yet prove:
- the Python recurrence implements the mathematical recurrence;
- a serialized Python certificate is parsed or checked by Lean;
- the upper bound is derived from the DP table;
- compactness of the certificate;
- any runtime or asymptotic improvement.

## Complexity and limitation

The current Python certificate contains an `(n+1) × (W+1)` table, so its size is
`O(nW)`, and its verifier checks `O(nW)` cells. It is an auditable baseline, not
a compact certificate.

## Acceptance criteria for the next stage

1. Run the Python unit tests in CI and retain the exact workflow result.
2. Compile the Lean file using the repository's pinned Lean toolchain.
3. Define a machine-readable certificate format shared by Python and Lean.
4. Prove that the Lean checker accepts exactly certificates satisfying the recurrence
   and witness conditions.
5. Only then claim a formal link between the Python producer and Lean checker.
