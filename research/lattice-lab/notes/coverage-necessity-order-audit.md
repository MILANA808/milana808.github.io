# Signed-sum coverage: order audit for the necessity direction

Status: research note; this is not a theorem and does not claim a completed proof.

## Finding

The Python finite regression uses positive weights in nondecreasing order and tests the prefix condition

\[
a_k \le 2r\sum_{i<k} a_i + 1.
\]

In `AksiLatticeFormal.lean`, the recursive predicate `SignedSumCoverageAdmissible` is defined on a list as

\[
0 < w_0,\qquad
w_0 \le 2r\sum_{i>0} w_i + 1,
\]

followed recursively by the same condition on the tail. Thus it compares each head with the elements *after* it. On a nondecreasing list this is the reverse orientation from the prefix condition above.

## Concrete regression witness

For weights `[1, 2, 4]` and radius `r = 1`:

- the signed sums cover every integer in `[-7, 7]`;
- the prefix inequalities hold: `2 <= 2*1 + 1` and `4 <= 2*(1+2) + 1`;
- the current list-oriented `SignedSumCoverageAdmissible 1 [1,2,4]` fails at its final recursive singleton, because it requires `4 <= 1`.

This is an orientation mismatch, not a counterexample to the prefix theorem.

## Correct alignment options

1. Keep the public/data convention nondecreasing and formalize the prefix condition directly, using a prefix/suffix split at index `k`.
2. Alternatively, reverse the nondecreasing list before applying a head-versus-tail recursive construction, and prove the correspondence between the reversed recursive predicate and the original prefix inequalities.

Do not state an equivalence between coverage and the current `SignedSumCoverageAdmissible` on nondecreasing lists.

## Necessity proof route to formalize

For a fixed index `k`, let

\[
P=\sum_{i<k}a_i,\qquad Q=\sum_{i\ge k}a_i,\qquad D=2rP+1.
\]

Assume `r >= 1`, all weights are positive and nondecreasing, and suppose `a_k > D`. Choose the target

\[
T=r(P+Q)-D.
\]

The bounds `-r(P+Q) <= T <= r(P+Q)` follow from `0 <= D <= 2r(P+Q)`; the latter requires a separate explicit argument from positivity and `r >= 1`. Coverage gives coefficients `c_i in [-r,r]`. Set `d_i=r-c_i`, so `0 <= d_i <= 2r` and

\[
\sum_i d_i a_i = D.
\]

The prefix contribution is at most `2rP = D-1`. Every suffix weight is at least `a_k > D), so any positive suffix deficit would contribute more than `D`; if all suffix deficits are zero, the prefix contribution must equal `D), also impossible. This yields the desired contradiction.

The formal development must explicitly encode the split, list lengths, nonnegativity, the target interval bounds, and the strict integer inequality. The existing bounded-deficit lemma is a useful component, but it does not by itself prove the split argument.

## Next implementation gate

Before adding the theorem:
- define a split-index representation (or use `take`/`drop` with proved length and sum identities);
- prove the arithmetic bound on `D);
- prove the prefix-capacity and suffix-positive-deficit lemmas;
- compile with `lake build --wfail` and run the existing Python regression;
- retain the current predicate only for its actual list orientation until the correspondence is proved.
