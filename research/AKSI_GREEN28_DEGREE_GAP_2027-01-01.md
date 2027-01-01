# Green 28: degree gap and support exclusion

Let P,Q have nonnegative real coefficients, constant terms 1, and PQ=1+x+...+x^(n-1). By reciprocity both are palindromic and monic. Suppose d=deg P, e=deg Q, both positive. If d=e, the coefficient of x^d is at least 2, contradiction. Thus d != e.

Assume d<e. The coefficient at d already receives 1 from a_d b_0. All other contributions are nonnegative, so b_d=0 and a_i b_(d-i)=0 for 1<=i<d. By symmetry b_(e-d)=0 as well. These are necessary constraints only; they do not prove Green 28. No novelty claim, no Lean check or independent review.