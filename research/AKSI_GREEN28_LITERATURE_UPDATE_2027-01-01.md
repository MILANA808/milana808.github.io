# Green 28 — literature update and corrected H2 frontier

**Date:** 2027-01-01  
**Branch:** `aksi/global-literature-review-2027-01-01`  
**Scope:** literature/status update only. No Lean theorem, no implementation, no production changes, no novelty claim.

## 1. Exact open target remains R2.H2

The Left to Solve page for `Green28.green_28.R2.H2` still marks it open and gives the exact target:

```lean
∀ P Q : ℝ[X], P.Monic → Q.Monic →
  (∀ i, 0 ≤ P.coeff i) → (∀ i, 0 ≤ Q.coeff i) →
  P.coeff 0 = 1 → Q.coeff 0 = 1 → 6 ≤ P.natDegree →
  P.natDegree < Q.natDegree →
  (∃ k ≤ P.natDegree, (P*Q).reverse.coeff k ≠ (P*Q).coeff k) →
  (∀ i, (P*Q).coeff i = 0 ∨ (P*Q).coeff i = 1) →
  ∀ i, P.coeff i = 0 ∨ P.coeff i = 1
```

H1 (degree-five case) is Lean-checked; H2 remains open. The parent Green28 page still reports the full conjecture open.

A newer reduction R4 is also displayed on Left to Solve. Its H2 is marked settled, but that hypothesis assumes `¬ Nonempty (PMF ℤ)`, which is false because `PMF ℤ` has inhabitants (for example, a Dirac PMF). R4.H1 assumes `Nonempty (PMF ℤ)`, a globally true condition, and is therefore equivalent in substance to the original Green28 implication. This bookkeeping split does not solve the conjecture and must not be confused with R2.H2.

## 2. Newer partial literature discovered

### 2.1 Kenjaev, 12 October 2026 — a trinomial family

The paper proves that for (k\ge4), (k\not\equiv0\pmod3), and (0<a<1), the trinomial
(1+a x^3+x^k) cannot divide a 0–1 polynomial with a nonzero nonnegative cofactor. By reciprocity it also excludes (1+a x^{k-3}+x^k). The manuscript describes exact recurrence analysis and finite exact/interval certificates; three auxiliary lemmas are reported Lean-checked, while other lemmas and computer certificates are not formalized there.

This is a genuine subfamily result, not a proof of Green28. It reinforces the existing prior-art boundary that trinomial factors are not the remaining core.

Source: https://otakhonkenjaev.com/papers/zero-one-trinomials-b3/Kenjaev_trinomials_b3.pdf

### 2.2 Yu, 3 December 2026 — small numbers of submaximal atoms

The aiXiv record for preprint 2612.01362 claims fairness if the total number of submaximal positive-mass labels across both dice is at most five, or in the 1–5 split. It also gives necessary constraints when one die has exactly one submaximal atom. The record labels the work AI-assisted, written-proof/AI-reviewed, not Lean-formalized, and without human peer review.

Treat as a claimed partial result pending independent proof review, not as a formal theorem.

Source: https://aixiv.online/abs/2612.01362

### 2.3 twinheterodox, 18 December 2026 — one lighter label

The aiXiv record for 2612.06938 claims that a die whose maximum-probability labels form an arithmetic progression and which has exactly one lighter label cannot occur in a counterexample. It further claims that any counterexample with one lighter label would force symmetric maximum labels with at least two on each side, and at least 303 labels with at least eleven distinct probabilities on the other die. This is AI-assisted and not independently reproduced here.

Source: https://aixiv.online/abs/2612.06938

### 2.4 twinheterodox, 10 December 2026 — representation-count and probability-class bounds

The paper 2612.03752 claims fairness when the two dice use at most two and four distinct positive probabilities, respectively, and each attainable sum has at most three representations. It also proves a rank-two structural restriction on repeated representations. This is a restricted regime, not the unrestricted conjecture.

Source: https://hexagonmath.org/2612.01146

### 2.5 Reproducibility addendum, 7 December 2026

The public repository `octonion/unfair_dice` combines earlier results and further deductions. Its note states, among other things:
- under its explicitly defined condition R2 (each sum has at most two support-pair representations), every unfair factorization needs at least three distinct fractional coefficient values in each factor;
- under that same R2 condition, a counterexample with exactly nine fractional labels is forced into a 6-by-7 support profile with specified coefficient-value multiplicities;
- that final 6-by-7 profile remains unresolved;
- the unrestricted conjecture remains unresolved.

Its audit reports replay of 625 archived SMT certificates and two exact algebraic enumerations, and records separate external Lean checks for the cited trinomial theorem. These are claims/evidence documented by that repository. AKSI has not run its driver or independently reproduced these results.

Sources:
- https://github.com/octonion/unfair_dice/blob/main/research/arithmetic/two_papers.md
- https://github.com/octonion/unfair_dice/blob/main/AUDIT.md

## 3. Corrected frontier for H2

The earlier broad frontier remains the right global distinction:

- totally-real coefficient fields are covered by external prior art;
- trinomial factors are covered by external prior art;
- therefore a genuine counterexample, if one exists, must lie outside those cases; the relevant difficult regime includes non-totally-real algebraic coefficients and factors with at least four nonzero terms.

The 6-by-7 / nine-fractional-label configuration from the external `unfair_dice` note is only a restricted subcase under its condition R2 (at most two representations per sum). R2 is not an assumption of Left to Solve's polynomial H2 target. It is a useful candidate subproblem, not a reduction of all H2.

## 4. Decision and next research action

Do not repeat the interval/geometric-series argument. Do not treat the R4 vacuous branch as mathematical progress. Do not claim any new theorem.

Next, inspect the exact R2 reduction source and the public proof/certificate package for the 6-by-7 configuration. Independently reconstruct the coefficient-class equations and determine whether the 6-by-7 case is compatible with H2's non-palindromic condition. First output should be either:
1. a precise algebraic lemma that excludes a clearly stated subcase, with exact counterexample search; or
2. a concrete surviving parameterization/counterexample candidate.

Only then attempt Lean formalization. Any proof acceptance still requires `lake build --wfail`, LeanChecker, axiom audit, placeholder scan, and all required workflows on one exact SHA.

## 5. Repository boundary

- No AKSI proof or disproof of Green28 has been produced.
- No external AI-assisted result above is attributed to AKSI.
- No AKSI Lean code, production code, site, deployment, or DNS was changed.
- PR #549 is a separate T18 design PR, not a Green28 PR; it remains Draft and must not be described as the Green28 research branch.
