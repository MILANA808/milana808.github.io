# AscendingNoGap necessity: deficit-from-maximum proof

Status: mathematical proof strategy derived; **not yet formalized in Lean**.

## Target statement

For a finite ascending list of positive integer weights
\[
0<a_0\le a_1\le\cdots\le a_{n-1},
\]
and an integer radius \(r\ge 1\), suppose every integer in
\([-r\sum_i a_i,\ r\sum_i a_i]\) has a representation
\[
x=\sum_i c_i a_i,\qquad -r\le c_i\le r.
\]
Then each next weight must satisfy
\[
a_k\le 2r\sum_{i<k}a_i+1.
\]
This is the necessity direction corresponding to the local inequalities in
`AscendingNoGap`, **provided sortedness is supplied separately**.

## Proof by deficit from the maximum

Assume the inequality fails at index \(k\). Put
\[
P=\sum_{i<k}a_i,\quad Q=\sum_{i\ge k}a_i,
\quad D=2rP+1.
\]
Then \(a_k>D\), and ascending order gives \(a_i\ge a_k>D\) for every \(i\ge k\).

Choose the target
\[
T=r(P+Q)-D.
\]
It belongs to the required coverage interval: \(T\le r(P+Q)\), and
\(D\le 2r(P+Q)\) because \(r\ge1\), \(Q\ge a_k>D\), and hence
\(2rQ>D\). Thus \(T\ge-r(P+Q)\).

By coverage, take coefficients \(c_i\in[-r,r]\) with
\(\sum_i c_i a_i=T\). Define deficits \(d_i=r-c_i\). Then
\[
0\le d_i\le2r,\qquad
\sum_i d_i a_i=r(P+Q)-T=D.
\]
For any \(i\ge k\), if \(d_i>0\), integrality implies \(d_i\ge1\), so
\[
\sum_jd_ja_j\ge d_i a_i\ge a_i\ge a_k>D,
\]
contradicting that the total deficit is \(D\). Therefore all suffix deficits
vanish. The prefix deficit is consequently
\[
D=\sum_{i<k}d_i a_i\le2r\sum_{i<k}a_i=2rP,
\]
contradicting \(D=2rP+1\).

Therefore no failing index exists, which proves the required inequalities.

## Formalization boundary discovered in the repository

The current Lean definition of `AscendingNoGap` is recursive and checks
positivity, nonnegative suffix sums, and the local gap inequality. It does
**not** encode `List.Pairwise (· ≤ ·)`. The deficit proof needs that order
hypothesis; it cannot establish the local inequalities for an arbitrary
permutation of a covered weight list.

Concrete counterexample at radius \(r=1\):

- Ascending weights `[1, 2, 4]` generate every integer in `[-7, 7]`.
- The permutation `[4, 1, 2]` generates exactly the same set of sums, since
  permuting weight/coefficient coordinates preserves the attainable set.
- But `AscendingNoGap 1 0 [4, 1, 2]` is false at its first step because
  \(4\not\le 1\).

Thus coverage is invariant under permutation, whereas this recursive
predicate is order-sensitive. A correct reverse theorem must either:
1. take `List.Pairwise (· ≤ ·) weights` as an explicit premise, or
2. sort the weights and separately prove that sorting preserves the
   coefficient-list coverage predicate.

The current end-to-end characterization already has an explicit
`hordered` premise. The intended reverse theorem should be stated against
`AscendingGapBounded` (or `AscendingNoGap` with an additional order
premise), not as an unconditional equivalence for arbitrary list order.

## Lean formalization plan

1. Prove a list/Finset lemma converting bounded coefficients \(c_i\) to
   deficits \(d_i=r-c_i\), including \(0\le d_i\le2r\).
2. Prove the suffix lower bound: if \(d_j>0\), all suffix weights are
   at least the failing weight, so total deficit exceeds \(D\).
3. Derive that every suffix deficit is zero.
4. Bound the remaining prefix deficit by \(2rP\), then close by `omega`.
5. Connect the abstract indexed theorem to the list representation
   `boundedCoefficientLists` and `listWeightedSum`, preserving the
   explicit sortedness premise.
6. Prove the reverse implication beside the existing
   `ascendingNoGap_to_admissible` and combine both directions only with
   the order and radius premises visible in the theorem statement.

## Important scope notes

- The hypothesis \(r\ge1\) is essential. For \(r=0\), the bounded
  coefficient set contains only the zero vector, so coverage does not imply
  the positive-weight no-gap condition.
- Sortedness and positivity are essential premises for the suffix argument.
- This note does not claim a Lean theorem, a passing Lean build, or an
  end-to-end equivalence. The current formal file proves the sufficient
  direction; this note records the necessity argument to be formalized.
