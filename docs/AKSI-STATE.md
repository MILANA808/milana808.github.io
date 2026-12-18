# AKSI implementation state

**Updated:** 2026-12-03  
**Branch:** `aksi/polynomial-proof-completeness-2026-12-03`  
**Scope of this record:** Polynomial Proof 0.1 completeness correction only. This is not a declaration that the full AKSI MVP or ecosystem is complete.

## Completed in this branch

- Fixed zero-coefficient handling in `aksi-polynomial-proof.js`: polynomial addition now omits zero terms, canonical serialization filters zero coefficients, and zero detection checks coefficient values rather than Map size.
- Added regressions for `0+x=x`, `0=0+0`, `0*x=0`, `x^0=1`, and the documented polynomial convention `0^0=1`.
- Added a clearer parser hint for implicit multiplication (e.g. `2x` → use `2*x`).
- Updated the proof-boundary documentation, including the distinction between `NOT_IDENTICAL` and an explicitly returned witness.
- Bumped the polynomial script URL in `bot.html` and the service-worker shell cache version.

## Verification

- Existing test entrypoint: `tests/aksi-polynomial-proof.test.cjs`; it is already included in `npm test`.
- Regression assertions are added to that existing test file.
- CI on the PR head is the required execution evidence. Do not mark this package verified until the exact PR-head workflow run completes successfully.
- No local execution is claimed in this record.

## Not verified in this package

- No Lean/Coq formal verification of the JavaScript parser or implementation.
- No independent Python/Fractions certificate verifier yet.
- No witness generator for `NOT_IDENTICAL`.
- No complete audit of `proofbench/`, `proof-lab/`, `proof/`, or `origin-archive/`.
- No claim that every browser, cache state, or bot flow is free of defects.

## Risks and follow-up

1. Run the polynomial test and full project test suite on the exact PR head.
2. Add an independent Python `fractions.Fraction` verifier and shared certificate vectors as a separate package.
3. Consider a bounded rational witness finder; display a witness only after independent substitution verifies both sides.
4. Continue the separate AKSI MVP work packages under their own branches and PRs. Do not merge or deploy without owner approval.
