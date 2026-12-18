# AKSI audit: external fast-ecdlp research artifact (2026-12-04)

**Status:** source-level audit of the repository's own claims and proof-status documents. This is not an independent reproduction of the upstream Lean build, scripts, or paper proof.

## Executive result

The upstream work is a serious theoretical research lead, not a practical attack on Ed25519 or deployed elliptic-curve cryptography. Its advertised asymptotic bound is p^(2/m+o(1)) for fixed m, which is asymptotically below Pollard rho's p^(1/2) for m >= 5. The repository itself explicitly says the crossover is far beyond any curve currently in use.

## What the repository says is machine-checked

- Version 1 Lean theorem ECDLP.subexponentialRate formalizes a subexponential-time decomposition search (find a representation of a point as a sum of small-x points). The README describes a Solution.lean proof and a separate Challenge.lean statement stub with sorry.
- Version 2 adds a Lean formalization of the counting form of Theorem 2 and a number of algebraic/index-calculus components. v2/lean/Verify.lean imports these modules and prints their axiom dependencies.
- Version 2's crossover schedule modules use decide +kernel to check rational arithmetic for the displayed schedules.

These are meaningful formalized sub-results. They must not be conflated with a machine-checked proof of the complete practical ECDLP solver.

## What remains outside the Lean proof / conditional

The upstream README explicitly says the main discrete-log theorems (Theorem 1 and Theorems 4–6), the coverage theorem, and some counting/search results rely on written paper proofs and numerical checks for classical inputs including Weil bounds, Semaev's theorem, Schoof point counting, factoring, and sparse linear algebra.

The upstream v2/README.md says the index-calculus theorems carry named analytic hypotheses: coverage, group order/factorization, and sparse-linear-algebra cost. The crossover arithmetic proof does not itself prove the engine theorem, the free-schedule assumption R1, or the base-case lemma; those are outside that arithmetic checker.

The upstream docs/CLAIMS.md labels the main ECDLP theorem "PROVED-paper + reviewed"; it clarifies that the independent adversarial reviewer was an AI agent, not a human referee. Toy scripts are labeled CHECKED, explicitly evidence rather than proof.

The upstream docs/REPRODUCE.md says the Comparator check for the release was not run. Therefore the existence of a Comparator configuration must not be reported as proof that the v2 release was actually checked by Comparator.

The repository's BibTeX still says the IACR ePrint identifier is "to appear"; this audit did not establish a public ePrint identifier or human peer-reviewed publication.

## Crossover arithmetic against Ed25519

Ed25519's field modulus is approximately p ≈ 2^255, so log2(log2(p)) ≈ log2(255) ≈ 7.994.

The v2 README reports crossover thresholds:
- 43,717,832 for the free schedule;
- 62,914,220 for the paper schedule.

Compared with Ed25519's coordinate 7.994, these thresholds are approximately 5.47 million and 7.87 million times larger, respectively, in the log2(log2(p)) coordinate. This is not a linear estimate in key bits: the actual field size is double-exponential in this coordinate. The conclusion is unambiguous: these reported crossover schedules do not give a practical Ed25519 attack.

## AKSI decision

1. Keep this paper as a theoretical lead, not as a ready-to-use cryptanalytic method.
2. Do not copy its theorem into AKSI as an established Lean-proved ECDLP solver.
3. Reproduce the smallest critical chain first: decomposition oracle -> relation generation -> relation rank/coverage -> recovery -> full cost and success probability.
4. For every theorem, record separately: Lean-checked statement, paper-only proof, explicit hypotheses, numerical checks, and independent human review.
5. Compare against Pollard rho only using full end-to-end costs, not the decomposition subroutine alone.

## Primary upstream evidence

- README: https://github.com/kaarelkaarelson/fast-ecdlp/blob/main/README.md
- Claims and evidence: https://github.com/kaarelkaarelson/fast-ecdlp/blob/main/docs/CLAIMS.md
- Reproduction status: https://github.com/kaarelkaarelson/fast-ecdlp/blob/main/docs/REPRODUCE.md
- Version 2 proof boundaries and crossover: https://github.com/kaarelkaarelson/fast-ecdlp/blob/main/v2/README.md
- Version 2 axiom-check driver: https://github.com/kaarelkaarelson/fast-ecdlp/blob/main/v2/lean/Verify.lean

**Audit conclusion:** the result is mathematically interesting if the paper's end-to-end arguments and imported analytic inputs withstand independent scrutiny. It does not imply a practical break of Ed25519, Bitcoin, or current elliptic-curve cryptography.
