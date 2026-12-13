# AKSI formal rational core (v0.1)

This is the first Lean 4 / Mathlib reference model for the exact-rational
arithmetic used by `aksi-math-intelligence.js`.

## Proved in this revision

- Every modeled fraction has a strictly positive natural-number denominator.
- The cross-multiplication formula for addition denotes addition in `ℚ`.
- The numerator/denominator product formula denotes multiplication in `ℚ`.
- A concrete regression example evaluates (1/3 + 1/6) to (1/2).

The proofs are machine-checked by Lean; the workflow builds the Lean library.

## Explicitly not proved yet

- Refinement/correspondence between the JavaScript BigInt code and this Lean model.
- The JavaScript gcd normalization algorithm and its invariants.
- Subtraction, division, exponentiation, parser correctness, resource limits, or
  certificate verification.
- Absence of bugs in the complete AKSI application.

The current result is a formal proof of two reference arithmetic formulas,
not a formal verification of the deployed JavaScript implementation and not
a new mathematical discovery.

## Reproduce

With Lean 4 v4.19.0 and Lake installed:

```sh
lake update
lake exe cache get
lake build
```

The pinned toolchain and Mathlib revision are in `lean-toolchain` and
`lakefile.lean`. The GitHub Actions workflow runs the build on pull requests
that touch this project.
