# Green 28 — correction: the two-representation case is externally Lean-formalized

**Date:** 2027-01-01  
**Scope:** prior-art correction and exact scope mapping. No AKSI theorem, no AKSI code changes, no novelty claim.

## 1. Verified external theorem

Cinna Davis's result, dated 12 December 2026, proves the following partial theorem:

If independent integer-valued random variables have finite supports, their sum is uniform on its support, and every integer has at most two representations (i+j) from the Cartesian product of the supports, then both marginals are uniform. In fact every attainable sum has exactly one representation.

The corresponding Lean theorem is:

```lean
theorem letac_unfair_dice_two_representations (p q : ℤ →₀ ℝ)
    (hp0 : ∀ i, 0 ≤ p i) (hq0 : ∀ j, 0 ≤ q j)
    (hp1 : ∑ i ∈ p.support, p i = 1)
    (hq1 : ∑ j ∈ q.support, q j = 1)
    (hunif : ∀ m n, sumLaw p q m ≠ 0 → sumLaw p q n ≠ 0 →
      sumLaw p q m = sumLaw p q n)
    (htwo : ∀ n, (reps p.support q.support n).card ≤ 2) :
    (∀ i ∈ p.support, p i = 1 / p.support.card) ∧
    (∀ j ∈ q.support, q j = 1 / q.support.card) ∧
    (∀ n, sumLaw p q n ≠ 0 → (reps p.support q.support n).card = 1)
```

The formalization page states that the theorem is proved without `sorry`, custom axioms, or `native_decide`, and reports the axiom set `[propext, Classical.choice, Quot.sound]`. The public Lean source ends with `#print axioms LetacUnfairDice.letac_unfair_dice_two_representations`.

Sources:
- Result and exact statement: https://itsdavis.com/solved-conjectures/results/letac-unfair-dice/
- Formalization details: https://itsdavis.com/solved-conjectures/results/letac-unfair-dice/formalization/
- Lean source: https://github.com/1337isnot1337/solved-conjectures/blob/main/lean/Conjectures/LetacUnfairDice.lean
- Audit: https://itsdavis.com/solved-conjectures/results/letac-unfair-dice/audit/

### Verification evidence and review boundary

The Lean source blob SHA is `3549b14e8095c8a673c8276a7c73054f81e91f11`. It is identical at commit `7c8753da56a3bb634b957ddb50c3fec2c2e73f75` and at the inspected current main snapshot. The GitHub Actions run `53170856672` ("Lean proofs and certificates") completed successfully on that exact commit; its Lean job and "Build, audit and replay the selected closure" step succeeded.

Important distinction: the formal Lean theorem is checked. The informal research proof remains self-reviewed and has no independent external referee/review according to the authors' audit. The audit page's sentence "no Lean verification of this proof" refers to the written proof/review status; the separate formalization page explicitly says the Lean file verifies the stated theorem but does not change the review status of the written proof. Do not conflate these two statements.

## 2. Exact bridge to the polynomial R2 subcase

Let (A(x)=sum_i a_i x^i), (B(x)=sum_j b_jx^j) have nonnegative coefficients, and suppose (A(x)B(x)=C(x)) has coefficients in ({0,1}). Let (S={i:a_i>0}), (T={j:b_j>0}). Suppose additionally that
[
|{(i,j)in S	imes T:i+j=n}|le2
quad	ext{for every }n.
]
Define normalized finite probability laws
[
p_i=a_i/A(1),qquad q_j=b_j/B(1).
]
For each attainable sum (n), the coefficient (C_n) is positive and is either 0 or 1, hence is 1. Therefore
[
Pr(X+Y=n)=sum_{i+j=n}p_iq_j
=rac{C_n}{A(1)B(1)}
=rac1{A(1)B(1)}
]
on the support of the sum. The sum is uniform on its support. The external two-representation theorem applies and forces each normalized marginal to be uniform. Since each coefficient in a factor is proportional to the corresponding probability, all positive coefficients of (A) are equal, and likewise for (B). Under monic normalization, every nonzero coefficient is 1.

Thus the external Lean theorem excludes the entire polynomial subcase satisfying R2, not merely the 6×7 profile.

## 3. What remains open

The R2 condition is an additional hypothesis; it does not follow from the general Green28/H2 assumptions. The general polynomial target permits a coefficient (C_n=1) to be the sum of three or more positive products (a_i b_j). The external theorem does not cover that situation. Its own result page explicitly says the unrestricted conjecture remains open and that sums with three or more representations are outside its scope.

The current Left to Solve page still marks Green28 open, with R2.H1 proved and R2.H2 open. R2.H2's hypotheses include degree and non-palindromicity conditions but no at-most-two-representations assumption.

Consequences for AKSI:
- Remove the 6×7-under-R2 profile as a current open target; it is subsumed by the stronger external theorem.
- Do not claim the two-representation theorem as an AKSI discovery.
- Do not assume every unresolved H2 instance satisfies R2.
- The next mathematically meaningful direction is the first genuinely uncovered multiplicity: characterize or exclude a sum with at least three support-pair representations, while preserving all H2 hypotheses.
- Before any Lean work, inspect the exact R2 reduction and its descendants to see whether a new subproblem can isolate this multiplicity-three obstruction without silently adding R2.

## 4. Repository boundary

- No AKSI proof/disproof of Green28 has been produced.
- No AKSI Lean source, production source, website, deployment, DNS, or PR #549 was changed.
- The previous literature update remains historically useful but its R2/6×7 status is superseded by this correction.
