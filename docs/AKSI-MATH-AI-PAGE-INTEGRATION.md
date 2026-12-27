# Unified mathematical routes on the dedicated Math AI page

**Branch:** `aksi/unify-math-ai-page-20261227`

The dedicated `math-ai.html` page now reuses the same mathematical modules and `AKSIAnswerRouter` as the homepage rather than maintaining an isolated route for verified arithmetic.

## Runtime order

1. `aksi-polynomial-proof.js`
2. `aksi-math-intelligence.js`
3. `aksi-calculator.js`
4. `aksi-answer-router.js`
5. `aksi-webllm.js`

The chat calls the shared answer router before the optional local WebLLM model. Supported exact-rational and polynomial routes are returned deterministically; the local model is not allowed to override those results. Calculator-only functions such as `sqrt` remain explicitly labeled as floating-point calculations.

## Evidence display

- Exact rational result: show `AKSI-EXACT-RATIONAL/1` certificate and replay status.
- Polynomial identity: show `AKSI-POLY-ID/0.1` certificate and replay status.
- Non-identity: show the canonical nonzero difference; do not claim a numeric counterexample.
- Unsupported polynomial expression: show that it was not proven.
- General calculator route: label it as floating-point, not an exact proof.

The standalone calculator also prefers exact rational evaluation when the bounded parser accepts the expression, and falls back to its existing floating-point parser for transcendental functions. The service worker shell was advanced to v313 and `/math-ai.html` was added to the network-first routes so the dedicated page does not remain stale in an older cache.

## Limits

The local WebLLM remains optional and probabilistic. Exact arithmetic and polynomial proof cover bounded grammars only. This integration does not make the page a general theorem prover, a trained foundation model, or AGI.

## Tests

`tests/aksi-answer-router.test.cjs` enforces script load order and the presence of the shared router/evidence path on `math-ai.html`, in addition to exercising the exact arithmetic and polynomial routes. `tests/aksi-bot-browser-e2e.test.cjs` now drives the dedicated page in Chromium through exact fraction calculation, exact math chat, polynomial proof, non-identity analysis, unsupported formula refusal and floating-point fallback.
