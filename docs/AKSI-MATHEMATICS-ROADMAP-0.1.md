# AKSI Mathematics — v0.1 scope and verification model

## Purpose
Build a browser-first calculator whose exact arithmetic results can be reproduced and checked. This is not a claim of a new mathematical discovery or universal computer-algebra capability.

## v0.1.1 implemented scope
- Exact rational arithmetic represented by normalized BigInt numerator/denominator pairs.
- Decimal literals are converted to exact base-10 fractions (0.1 + 0.2 = 3/10).
- Operators: addition, subtraction, multiplication, division, unary signs, parentheses, integer powers.
- Integer powers are limited to absolute exponent 10,000, with bounded intermediate exponentiation.
- Resource bounds: expression length 500 characters, numeric literal 400 digits, and 16,384 bits per reduced numerator/denominator; oversized computations fail closed.
- Integer GCD and LCM helpers.
- No eval, Function, dynamic code generation, or HTML injection in the expression evaluator/UI.
- Re-evaluation verification compares the canonical exact numerator and denominator.
- Browser interface with a JSON operation log export.

## Correctness contract
A successful result includes a reduced numerator and positive denominator. The exact result is numerator/denominator, or the integer when denominator is one. Decimal output is optional and approximate; it is never used as the verification value.

The verifier reruns the original expression through the same deterministic engine and compares the canonical exact fraction. This detects result/log mismatches but is not an independent proof assistant or a formally verified implementation.

## Explicit limitations
- No symbolic algebra, equation solving, matrices, calculus, trigonometry, irrational arithmetic, arbitrary-precision decimal formatting, or primality certification in v0.1.
- The parser accepts decimal literals but not scientific notation.
- The UI log is in-memory and exported by the user; it is not tamper-proof or persisted across reloads.
- A browser-side log is evidence of a local computation, not a cryptographic signature or trusted timestamp.

## Release gates
1. Node regression tests pass.
2. Browser smoke test verifies expression input, result display, re-check, and JSON export.
3. Static analysis and repository CI pass.
4. Independent review of arithmetic/parser edge cases.
5. Documentation and supported grammar match the implementation.

## Next planned modules
1. Exact integer number theory with certified primality boundaries.
2. Algebraic simplification and polynomial operations.
3. Matrices and linear algebra.
4. Numerical analysis with explicit error bounds.
5. Equation solving with domain and solution verification.
6. Proof/derivation traces that cite named mathematical rules and distinguish proof from numerical evidence.
