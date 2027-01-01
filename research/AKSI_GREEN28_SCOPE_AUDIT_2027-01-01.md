# Green 28: scope audit
Original: https://people.maths.ox.ac.uk/greenbj/papers/open-problems.pdf (Problem 28). Uniformity is on the sum's support, not necessarily an interval.

## Interval-only argument
For P,Q nonnegative with PQ=1+x+...+x^(n-1), normalize constant terms to 1. Roots of each factor lie on the unit circle, so real coefficients imply reciprocal symmetry and leading coefficients 1. If d=deg P <= deg Q, coefficient d of PQ is already exhausted by a_d b_0=1. Hence a_{d-k}b_k=0, and symmetry gives a_k b_k=0 for 1<=k<=d. Inductively a_k+b_k=1-sum_{i=1}^{k-1}a_i b_{k-i} is integral; disjointness and nonnegativity force both to be 0 or 1. The remaining b_k are integral by recurrence. This is only the interval case, not a proof of Green 28.

## General case obstruction
For arbitrary support, the product need not have all roots on the unit circle. For example (1+x+x^3)(1+x^5) has coefficients 0 or 1 but the first factor is not reciprocal. Thus the previous general reciprocity claim was unjustified. This example is NOT a counterexample to Green 28: both factors are 0-1. The previous degree-gap argument is conditional on reciprocity, not established for arbitrary support.

## Status
No general solution, no Lean proof, no independent review, novelty not established. T18 unchanged. Next: investigate arbitrary-support constraints without assuming reciprocity; check literature and independently verify any candidate.