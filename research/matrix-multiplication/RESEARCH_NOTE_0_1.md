# AKSI Matrix Multiplication Lab — exact verifier 0.1

**Status:** first executable research milestone; exact rational checker; no new matrix multiplication algorithm claimed.

## Goal

Create a small, independently inspectable foundation for searching bilinear algorithms. A candidate is not accepted because random examples pass: the verifier checks the complete bilinear tensor identity on every pair of standard basis inputs.

## Mathematical contract

For matrices (A\in K^{m\times k}), (B\in K^{k\times n}), a rank-(r) bilinear scheme consists of linear forms (u_s(A)), (v_s(B)), and output coefficient arrays (w_s), such that

\[
(AB)_{ij}=\sum_{s=1}^{r} w_{s,ij}\,u_s(A)\,v_s(B).
\]

By bilinearity, it is sufficient and necessary to verify the identity for every pair of standard basis matrices (E_{it}) and (F_{uj}). The expected output is zero if (t\ne u), and otherwise the basis matrix (G_{ij}). The implementation checks every coefficient of this tensor identity using exact fractions.

## First fixture

The included fixture is the classical Strassen scheme for (2\times2) matrix multiplication:
- rank 7 scalar products;
- naive coordinate-by-coordinate multiplication uses 8 scalar products;
- 64 tensor coefficients are checked;
- all arithmetic in the verifier is exact over \(\mathbb{Q}\).

This reproduces a known result. It is not a new algorithm, not a proof of an improved asymptotic exponent, and not evidence for \(\omega=9/4\).

## Reproducible check

Run:

```bash
python -m unittest discover -s research/matrix-multiplication/tests -v
```

The tests include acceptance of Strassen's rank-7 identity, rejection of a deliberately corrupted coefficient, rational arithmetic, and rejection of floats and booleans.

## Next proof and search milestones

1. Formalize the generic tensor identity and the basis-check sufficiency theorem in Lean.
2. Add a canonical serialized scheme format and independent verifier implementation.
3. Build a bounded coefficient/rank search that emits candidates only; the exact verifier remains the acceptance gate.
4. Add symmetry/normalization reductions only after proving they preserve the search space.
5. For any candidate, report rank, coefficient height, field, dimensions, verification result, and reproducible search transcript.
6. Only then study tensor powers and asymptotic exponent implications.

## Scope and limitations

A verified finite bilinear decomposition proves the stated matrix product identity for the declared dimensions and coefficient field. It does not by itself establish an asymptotic exponent bound: recursive tensor-product construction, coefficient/field assumptions, and an asymptotic analysis are separate obligations. An upper bound \(\omega\le 9/4\) would not establish equality; equality also requires a matching lower bound.

No claim of novelty or a quantum speedup is made. SHA-256 may later bind exact source and candidate snapshots, but a hash is an integrity commitment, not a mathematical proof.
