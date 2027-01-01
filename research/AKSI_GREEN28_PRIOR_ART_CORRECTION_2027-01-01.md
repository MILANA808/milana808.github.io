# Green 28: prior-art correction and exact remaining target

**Date:** 2027-01-01  
**Research branch:** `aksi/global-literature-review-2027-01-01`  
**Scope:** literature/status correction; no production changes; no claim of an AKSI proof.

## 1. Correction to the current research thread

The recent coefficient, reciprocity, and degree-gap notes study the special factorization
[
P(x)Q(x)=1+x+cdots+x^{n-1}.
]
That is the interval-support case. It is not the full Green 28 problem.

Green 28 asks about arbitrary finite supports. Its polynomial form is the unfair 0-1 polynomial conjecture:
if monic real polynomials (P,Q) have nonnegative coefficients and (R=PQ) has every coefficient in ({0,1}), must the coefficients of both (P,Q) also lie in ({0,1})?
The support of the sum can have gaps, so (R) is an arbitrary 0-1 polynomial, not necessarily a geometric series.

Therefore the previous geometric-series lemmas are valid special-case observations, but they do not address the unresolved general core. They must not be presented as progress toward a proof of the full Green 28 statement without an additional argument.

## 2. Prior art: the interval case is already known

MathOverflow 345884/345976 records the affirmative interval case. Its polynomial proof normalizes the factors to have constant term 1, uses palindromicity of factors of (1+x+cdots+x^{n-1}), and rules out the first non-binary coefficient by comparing the coefficient at the degree of one factor. The answer cites Behrends, *Über das Fälschen von Würfeln*, Elemente der Mathematik 54 (1999), Lemma 2.1(ii); it also notes the older Krasner–Ranulac (1937) result.

This is important prior art, not an AKSI discovery. It explains why proving only the geometric-series case cannot settle Green 28.

Sources:
- https://mathoverflow.net/questions/345884/if-the-sum-of-two-independent-random-variables-is-discrete-uniform-on-a-dot/345976
- https://link.springer.com/article/10.1007/s000170050051
- https://mathoverflow.net/questions/339137/why-do-polynomials-with-coefficients-0-1-like-to-have-only-factors-with-0-1

## 3. Exact current formal target

The current Green 28 statement in Formal Conjectures defines uniformity on the finite support, not on a consecutive interval:
`IsUniformOnSupport (X : PMF ℤ)`.
Its convolution `indepSum` must be uniform on its support, and the conclusion is that both marginals are uniform on their own supports.

The Left to Solve reduction page currently reports:
- reduction R2 has two hypotheses;
- H1, the degree-five case, is proved and checked by Lean;
- H2 remains open and is the larger-degree case:
  - (P,Q) monic with nonnegative real coefficients;
  - (P(0)=Q(0)=1);
  - (deg Pge 6) and (deg P<deg Q);
  - (PQ) is non-palindromic at some coefficient index up to (deg P);
  - every coefficient of (PQ) is 0 or 1;
  - prove every coefficient of (P) is 0 or 1.

The platform reported H2 open and at least 17 attempts at the time inspected. These are platform status indicators, not mathematical evidence.

Sources:
- https://lefttosolve.com/p/Green28.green_28
- https://lefttosolve.com/p/Green28.green_28.R2.H1
- https://lefttosolve.com/p/Green28.green_28.R2.H2
- https://firsching.ch/formal-conjectures/src/FormalConjectures/GreensOpenProblems/%C2%AB28%C2%BB/

## 4. Important distinction about the newer Lean result

A separate Left to Solve page reports a Lean-checked theorem establishing the equivalence between the probabilistic Green 28 statement and the MathOverflow 339137 polynomial statement. That theorem is an equivalence/formalization result; it is not itself a proof of the equivalent conjecture. The page explicitly says the underlying result is already in the literature and only the Lean proof of the equivalence is new.

Source:
- https://lefttosolve.com/p/Mathoverflow339137.mathoverflow_339137_probabilistic

## 5. Research decision

Return to the already identified unresolved general 0-1 polynomial factorization problem. The immediate concrete target is H2 above, not the interval special case.

The earlier AKSI reports remain as historical exploratory notes, but their scope must be labelled correctly:
- coefficient bounds, reciprocity, and degree-gap statements: special geometric-series case;
- complex flip test: rejects only an auxiliary identity, not Green 28;
- no AKSI proof, counterexample, or novelty claim has been established;
- no Lean proof has been attempted for the present H2 target;
- PR #549 remains Draft and unchanged.

## 6. Next action

Study the exact H2 reduction proof and its prior failed approaches. Derive a genuinely new real-positivity inequality for the non-palindromic, degree-at-least-six case, then test it symbolically against exact algebraic examples. Do not copy external proofs. Only after a precise lemma survives counterexample search should it be formalized on an isolated branch and subjected to the required same-SHA checks.
