# Green 28: reciprocity constraint

Status: elementary necessary condition; not a solution or novelty claim.

Let P,Q be real polynomials with nonnegative coefficients and P Q = c(1+x+...+x^(n-1)), c>0. Remove powers of x from each factor (in this normalized equality neither has a zero constant term). Every root of either factor is an n-th root of unity other than 1. Since coefficients are real, conjugation preserves the multiset of roots. On the unit circle conjugation equals inversion. Thus each factor and its coefficient reversal have the same roots with multiplicities, so are proportional. Evaluation at 1, nonzero by positivity, makes the proportionality constant 1. Hence P and Q are palindromic.

Consequently the real-positive flip P Q^rev equals P Q exactly. This necessary condition does not imply uniformity of each factor; the open difficulty remains. It also explains why the earlier complex example does not model real positive factors.

No Lean formalization or independent review has been performed. No claim of novelty. Next: use symmetry to constrain coefficient equations and seek a proof or counterexample, without treating finite tests as proof.