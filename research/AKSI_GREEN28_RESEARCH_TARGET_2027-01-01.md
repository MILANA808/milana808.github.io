# AKSI — Green 28 candidate audit and research target

**Date:** 2027-01-01  
**Status:** Candidate selected for a research pilot; no AKSI theorem or novelty claim yet.

## 1. Frozen target and source alignment

Primary target: **Ben Green, Open Problem 28** (2024), the unfair 0–1 polynomial conjecture / uniform-sum probability problem.

Official Formal Conjectures benchmark snapshot:
- Tag: `bench-v1-lean4.27.0`
- Exact tag commit: `7a41db3d761324599812d6ca6cb6a9f311046dc7`
- Frozen source file: `FormalConjectures/GreensOpenProblems/28.lean`
- Frozen file blob: `c26a32dd8e305b8f8d45dc0d55a65455d7685ed8`

Current repository snapshot at the time of this audit:
- `google-deepmind/formal-conjectures` main: `b2374a4a85d4f0c3dbd5d9563a90ecb2c4b1f445`
- Commit timestamp: `2027-01-01T15:04:11Z`
- The same Green 28 problem remains marked `research open`.

The Lean target says: for independent integer-valued PMFs (X,Y) with finite support, if `indepSum X Y` is uniform on its support, then each marginal is uniform on its support. The source is Ben Green, *100 Open Problems* (2024), problem 28, and MathOverflow question 339137. The equivalent polynomial form asks whether monic real polynomials with nonnegative coefficients can have a 0–1 product without both factors themselves being 0–1. The equivalence is via probability-generating polynomials, support shifts, and positive rescaling.

Sources:
- Green's original list: https://people.maths.ox.ac.uk/greenbj/papers/open-problems.pdf#problem.28
- MathOverflow 339137: https://mathoverflow.net/questions/339137/why-do-polynomials-with-coefficients-0-1-like-to-have-only-factors-with-0-1
- Frozen Lean file: https://github.com/google-deepmind/formal-conjectures/blob/bench-v1-lean4.27.0/FormalConjectures/GreensOpenProblems/28.lean
- Current Lean file: https://github.com/google-deepmind/formal-conjectures/blob/b2374a4a85d4f0c3dbd5d9563a90ecb2c4b1f445/FormalConjectures/GreensOpenProblems/28.lean

## 2. Prior art — do not duplicate or misattribute

1. **Ghidelli (2022), arXiv:2209.09843.** Handles the first nontrivial trinomial factor family (x^5+a x^2+1). https://arxiv.org/abs/2209.09843
2. **Hare (2023), arXiv:2307.07363.** Computational study of low-degree factors; this is partial computational evidence, not a proof of the full conjecture. https://arxiv.org/abs/2307.07363
3. **Zhang, MathOverflow 339137 answer.** Reports a Positivstellensatz-based exact computational verification through product degree 66, covering 10,501,314 leaf systems with cofactor degree at most 4. The author describes a two-stage numerical/exact-rational procedure. This is a reported computational result, not an AKSI result.
   - https://mathoverflow.net/questions/339137/why-do-polynomials-with-coefficients-0-1-like-to-have-only-factors-with-0-1
   - Public code repository: https://github.com/dzhang314/ZeroOnePolynomials
   - Repository main at audit: `6bf4b497db2ed0c2aa9fd5e5e6ff809e823f7507`, commit date `2026-11-23T09:55:56Z`.
   - Reproducibility caveat: the repository README describes degree 45, while the MathOverflow answer reports degree 66. The repository tree contains the solver and `data.sha512`, but no `data/` or `proofs/` directory was present in the inspected tree. The advertised certificate database was therefore not independently available to this audit. Do not claim independent verification of degree 66.
4. **Dvorsky (2026), arXiv:2608.19173.** Rules out a high-degree subfamily (1+a x^2+x^k) for odd (kge341); it does not solve the full problem. https://arxiv.org/abs/2608.19173
5. **Hasanbegović (2026), arXiv:2611.14596.** Gives structural fairness criteria for certain separated-block coefficient patterns; not a full solution. https://arxiv.org/abs/2611.14596
6. **Baravelli (2026), Hexagon 2611.00674v3.** Claims the full theorem when one factor is a trinomial, with an AI-generated proof and a linked Lean formalization. This removes the three-term-factor case, not the general case. https://hexagonmath.org/2611.00674v3
7. **External Lean-checked partial result, Left to Solve / PR #177099 (Dec 2026).** A reduction proves that if all coefficients of a normalized factor are totally real algebraic numbers, then the factor is 0–1. The proof uses the flip (F=P Q^{*}), invariance of coefficient sum and sum of squares, and a trace inequality in totally real fields. The PR reports a kernel-accepted check with the stated axiom allowlist and two reviews of the informal argument. Treat this as external prior art, not an AKSI discovery and not independent peer review.
   - PR: https://github.com/lefttosolve2/open-math-agents/pull/177099
   - Merged commit reported by the PR: `774e6e5`.
   - The remaining open core is the non-totally-real algebraic-coefficient case with both factors having at least four nonzero coefficients. The trinomial case is covered separately by the Hexagon theorem.

The Left to Solve problem page still reports Green 28 as open, with no verified full solution at the time of inspection. Its activity counts and difficulty score are platform metadata, not mathematical evidence:
https://lefttosolve.com/p/Green28.green_28

## 3. Exact frontier for AKSI

The broad conjecture is too large to treat as one undifferentiated target. The most specific unresolved mathematical core identified in the inspected reductions is:

- Normalize the factors to monic polynomials with constant term 1.
- Both factors have at least four nonzero coefficients.
- Their product has every coefficient in ({0,1}).
- At least one coefficient of a factor has a non-real algebraic conjugate.
- Prove that the factor's coefficients are nevertheless all in ({0,1}), or find a genuine counterexample.

The totally-real algebraic case and the trinomial-factor case are prior art and must not be presented as AKSI's new result.

## 4. Candidate new route — a gap, not a claimed theorem

For (R=P Q) and the reversed polynomial (Q^*(x)=x^{deg Q}Q(1/x)), define the flip (F=P Q^*). Known identities give:

- (sum_s F_s = sum_s R_s);
- (sum_s F_s^2 = sum_s R_s^2);
- if (R) is 0–1, then (sum_s(F_s^2-F_s)=0).

For every field embedding (sigma), (P^sigma Q^sigma=R), so the same flip identity holds after applying (sigma). In the totally-real case, tracing the identity and using the norm of (2g-1) yields nonnegativity term by term and forces binary coefficients. That argument does not automatically extend to non-real embeddings: (g^2-g) can have negative real trace contributions.

**Research question for AKSI:** find and prove a different algebraic invariant for conjugate pairs in the non-totally-real case, or establish that a proposed invariant cannot work by producing an exact counterexample. Any candidate identity must be checked symbolically and then formalized; numerical patterns alone are not proof.

A sensible first subtask is to reconstruct the flip identities independently in Lean and test candidate conjugate-pair expressions on exact algebraic examples. Do not assume that (sum |sigma(F_s)|^2) is controlled by the known autocorrelation identity; derive such a relation before using it.

## 5. Acceptance gates

A result is accepted only if:
1. It is a precise lemma or theorem strictly beyond the cited prior art, or a counterexample to a proposed intermediate claim.
2. The Lean proof has no `sorry`, `admit`, or unapproved axioms.
3. `lake build --wfail`, LeanChecker, axiom audit, and required workflows are green on the same exact SHA.
4. The proof is independently reviewed; the review must check the informal statement against the source, not only the Lean kernel statement.
5. The public report distinguishes a verified partial theorem from a solution of Green 28.

## 6. Project boundaries

- T18 / PR #549 remains untouched and Draft.
- At this audit, PR #549 HEAD is `ab8c401fa321cbf125f44290c05bf2d4f0ff3689`; 12 successful workflow runs were observed on that SHA. These are not mathematical proof of T18.
- No AKSI production code, deployment, or DNS was changed in this research pass.
- No new theorem has yet been proved by AKSI. Candidate selection and frontier audit are the deliverables of this pass.
