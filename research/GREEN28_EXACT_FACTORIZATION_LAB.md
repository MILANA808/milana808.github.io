# Green28 Exact Factorization Lab

This is a finite, exact discovery instrument for the polynomial form of Green28:

> If monic real polynomials P and Q have nonnegative coefficients and P·Q
> has only 0/1 coefficients, must P and Q also have only 0/1 coefficients?

## Why this instrument is stronger than coefficient brute force

For one fixed target polynomial R in Z[x], every monic real factor is obtained
by assigning whole real-irreducible factors of R to P or Q. Since R has rational
coefficients, its exact roots lie in SageMath's algebraic closure QQbar.
Real roots give linear factors; non-real conjugate pairs give real quadratic
factors. The script constructs these factors exactly over the real algebraic
field AA, then enumerates every partition, checks nonnegativity exactly, and
tests whether both factors are 0/1.

This is exhaustive for the fixed target: it does not guess coefficient
denominators, truncate algebraic degrees, or use floating-point tolerances.

## Run

Requires SageMath with its exact QQbar and AA fields:

    sage -python research/green28_factorization_lab.py --support 0 1 3 4
    sage -python research/green28_factorization_lab.py --max-degree 8 --output green28-degree-8.json
    sage -python -m unittest discover -s research/tests -p test_green28_factorization_lab.py

The degree-bounded search checks every monic 0-1 polynomial of each degree
through the requested bound. A target with a zero constant coefficient is a
monomial shift of one with constant coefficient 1; the removed monomial
factors are themselves 0-1 and do not affect whether a non-binary factor
exists.

## Output interpretation

- COUNTEREXAMPLE: an exact nonnegative real factor pair with at least one
  non-binary factor was found. The returned coefficients are exact algebraic
  numbers, represented by Sage.
- NO_COUNTEREXAMPLE: every real factor partition of that particular target
  was checked; no non-binary nonnegative factor pair exists.
- NO_COUNTEREXAMPLE_IN_BOUND: every monic 0-1 target through the requested
  degree was checked. This is a finite result only, not a proof of Green28.

## Proof boundary and limitations

The instrument is a decision procedure for a fixed target polynomial, and a
complete finite search when a degree bound is supplied. It is not a decision
procedure for the unbounded Green28 conjecture. Root isolation/factorization
can become expensive as degree and coefficient height grow; the number of
factor partitions is exponential in the number of real-irreducible factors.

A discovered factor pair is a candidate mathematical counterexample and must
be independently checked from its exact coefficients. A finite search with no
counterexample is evidence only up to the explicit degree bound. No universal
theorem is claimed by this tool.
