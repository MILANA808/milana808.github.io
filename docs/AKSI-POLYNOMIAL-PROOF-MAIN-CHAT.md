# AKSI polynomial identity proofs in the main chat

**Scope:** integrate the existing `AKSI_POLYNOMIAL_PROOF` module into the canonical homepage answer router. This extends the exact-rational route without creating a new orchestration layer.

## Supported proof path

1. Recognize a bounded equation request.
2. Parse both sides into sparse polynomial maps over rational coefficients.
3. Normalize each side exactly and compute the canonical difference.
4. If the difference is zero, return an algebraic identity result and replay its certificate with `AKSI_POLYNOMIAL_PROOF.verify`.
5. If the difference is nonzero, report that the two expressions are not the same polynomial. Do not invent a numeric counterexample.
6. If the grammar rejects the expression, return an explicit unsupported/unverified result; do not label it proven.

The homepage evidence panel displays verified identity certificates and the canonical nonzero difference for non-identities.

## Acceptance examples

- `Докажи, что (x+y)^2 равно x^2 + 2*x*y + y^2` → `ALGEBRAIC_IDENTITY_PROVED`, replay verified.
- `x^2+1=(x+1)*(x-1)` → `NOT_IDENTICAL`; no counterexample is claimed.
- `x/y=y` → unsupported grammar; not proven.
- The existing rational calculation route and `sqrt(81)` calculator fallback remain covered.

## Mathematical limits

The polynomial engine works over `Q` with bounded input, term count, total degree, power and coefficient bit-size. It supports polynomial arithmetic but not division by a variable or nonconstant polynomial. This is exact polynomial normalization, not unrestricted symbolic algebra, general theorem proving, calculus or AGI.

## Tests

- `tests/aksi-polynomial-proof.test.cjs` — parser, exact identity, non-identity, certificate replay/tampering and input limits.
- `tests/aksi-answer-router.test.cjs` — homepage route selection, proof replay, non-identity and unsupported grammar.
- `tests/aksi-bot-math-integration.test.cjs` — existing bot integration remains covered.
