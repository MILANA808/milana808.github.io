# Green 28: first invariant test

## Scope
A counterexample to an overly broad auxiliary identity, NOT to Green 28. No new theorem or novelty claim.

Let P=1+ix, Q=1-ix over Q(i), R=PQ=1+x². With Q^rev=xQ(1/x)=x-i, F=P Q^rev=ix²+2x-i.

Then sum of coefficient squares is 2 for both R and F, but sum of squared absolute values is 2 for R and 6 for F. This follows by direct expansion, and was independently checked with exact symbolic arithmetic. Thus the usual flip identity for squares cannot simply be replaced by an absolute-square identity for complex embeddings.

Crucial limitation: P and Q have non-real coefficients. They do not satisfy the nonnegative-real factor hypothesis of Green 28. This only rules out an unconditional identity for arbitrary complex factorizations; it does not rule out an argument exploiting positivity in the original embedding, or a more restricted norm identity.

## Next gate
Find an additional condition implied by the original positive factorization and preserved under embeddings, then test a candidate inequality against exact examples. Do not claim a counterexample to Green 28 or a new proof. A Lean formalization and independent review have not been performed.
