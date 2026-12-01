# AKSI Mathematics Core 0.1

## Scope

This branch introduces a small, auditable exact-arithmetic kernel. It is not yet a full scientific calculator and is not a claim of a new mathematical discovery.

## Supported in 0.1

- Exact rational arithmetic using JavaScript BigInt.
- Decimal and scientific-notation literals are converted to rational numbers, not binary floating-point.
- Addition, subtraction, multiplication, division, unary signs, parentheses, and integer powers.
- Normalized fractions with positive denominator and greatest-common-divisor reduction.
- Operation trace containing exact operands and exact intermediate results.
- Decimal approximation is explicitly a secondary display field; the exact fraction remains authoritative.
- Input, exponent, and syntax limits; no eval, Function constructor, or dynamic code execution.

## Explicit limitations

- No symbolic algebra, irrational roots, transcendental functions, matrices, equation solving, units, or interval arithmetic yet.
- Exponents must be integers and are bounded by 10,000.
- Decimal approximation may overflow or lose precision for very large values; exact numerator/denominator strings remain intact.
- This module computes exact rational results. It does not independently prove arbitrary mathematical claims.
- The operation trace is an explanatory derivation, not a formally verified proof certificate.

## Reproducibility

Run:

```sh
node tests/aksi-math-core.test.cjs
```

The tests cover exact fractions, decimal conversion, exponent precedence, large integers, invalid syntax, division by zero, and resource limits.

## Release gate

Before integrating into the public calculator UI: run full repository CI, add property-based tests against an independent rational implementation, review parser limits and denial-of-service behavior, then add browser tests and user-visible journal export.
