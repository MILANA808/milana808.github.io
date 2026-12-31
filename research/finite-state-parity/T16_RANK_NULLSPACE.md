# T16 — Lean-verifiable rank and nullspace certificate

T16 extends the fixed T15 finite-four-bit parity experiment. It does not claim a
general-purpose invariant learner or a theorem about arbitrary transition systems.

## Certificate construction

The T15 training artifact is a 15×16 integer matrix A. The recovered candidate
is normalized so its first coefficient is 1. The generator selects columns 1
through 15 and computes an exact rational inverse using Python Fraction. It
clears denominators to produce an integer matrix B and a positive integer d
satisfying:

    B * A[:,1..15] = d * I_15

The generator also checks the first-column relation:

    B * A[:,0] = -d * candidate[1..15]

Python is only the witness producer. Lean receives the frozen training rows,
candidate coefficients, B, and d, and checks the finite identities directly.
The Lean theorem pivot_minor_left_inverse checks the scaled left inverse;
nullspace_unique_up_to_candidate proves that every vector annihilated by the
15×16 training matrix has all remaining coordinates fixed by its first
coordinate. Together with the separately checked nonzero candidate in the
kernel, this establishes a one-dimensional kernel for this specific matrix.

## Trust boundary and limits

- The certificate is bound to the exact training artifact SHA-256.
- The proof is for the particular generated 15×16 matrix in that CI run.
- All matrix and witness arithmetic is exact integer arithmetic.
- Python rank/inverse calculations are not trusted by Lean. Lean checks the
  supplied scaled-left-inverse identities and the resulting kernel statement.
- This does not establish completeness of a generic discovery engine,
  generalization beyond the finite protocol, or scientific novelty.
