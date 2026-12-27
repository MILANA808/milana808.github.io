# AKSI exact-rational mathematics in the main chat

**Implementation branch:** `aksi/integrate-exact-math-main-chat-20261227`  
**Scope:** connect the existing `AKSI_MATH_INTELLIGENCE` module to the canonical homepage answer router. This is an integration slice, not a claim of general intelligence.

## Runtime path

`index.html` loads `aksi-math-intelligence.js` before `aksi-answer-router.js`. The answer router checks the bounded exact-rational parser before the floating-point calculator.

When the query is inside the supported grammar:

1. Parse the request into an arithmetic AST.
2. Evaluate using reduced BigInt rational values.
3. Produce an `AKSI-EXACT-RATIONAL/1` certificate containing the original input, normalized expression, AST, numerator, denominator and canonical result.
4. Replay the calculation through `AKSI_MATH_INTELLIGENCE.verify`.
5. Return the result only when certificate replay succeeds.
6. Display the certificate and verification status in the homepage evidence panel.

Expressions outside the exact-rational grammar fall through to the existing calculator. For example, `sqrt(81)` remains on the existing calculator route.

## Acceptance examples

- `Сколько будет одна треть плюс одна шестая?` → exact result `1/2`.
- `сколько будет 2+2?` → exact result `4`.
- `sqrt(81)` → existing calculator route.
- Certificate tampering → verifier rejects the certificate (covered by the math-core test).

## Limits

- Supported arithmetic grammar only: rational numbers, decimal literals as exact base-10 rationals, parentheses, unary signs, `+`, `-`, `*`, `/`, and bounded integer powers.
- This is exact evaluation of expressions, not general symbolic algebra, calculus, theorem proving, semantic understanding or AGI.
- The certificate proves replay consistency for the supported computation; it does not prove a real-world claim.
- The existing homepage remains browser-local; this change does not connect the static chat to the backend or enable an external language model.

## Tests

- `tests/aksi-math-intelligence.test.cjs` — exact rational arithmetic, certificate replay/tampering, parser limits and finite rational regression.
- `tests/aksi-answer-router.test.cjs` — main answer-router route selection and verified certificate propagation.
- `tests/aksi-bot-math-integration.test.cjs` — existing separate bot integration remains covered.
