# Completeness theorem for bounded Kannan-coordinate enumeration

Status: mathematical specification and paper proof, with a corresponding Lean 4 formalization under `research/lattice-lab/formal/`. The latest Lean build is pending; this document does **not** claim a successful machine check until CI reports the build step as successful.

## 1. Scope

This note proves a finite, conditional statement about the coefficient enumeration used by
`bounded_coefficient_search.py`. It does not prove that LLL finds a useful vector, that the
coefficient box contains a desired vector, or that any LWE instance can be solved in general.

Let:

- \(d\ge 1\) be the reduced-basis dimension;
- \(r\in\mathbb Z_{\ge 0}\) be the declared coefficient radius;
- \(w_0,\ldots,w_{d-1}\in\mathbb Z\) be the last coordinates of the reduced-basis rows;
- \(M\in\mathbb Z_{>0}\) be the embedding scale;
- \(c=(c_0,\ldots,c_{d-1})\in\mathbb Z^d\) satisfy \(-r\le c_i\le r\).

The last coordinate of the row combination is
\[
z(c)=\sum_{i=0}^{d-1}c_iw_i.
\]
The target condition is \(z(c)=M\) or \(z(c)=-M\).

For a prefix of length \(k\), define
\[
p_k=\sum_{i=0}^{k-1}c_iw_i,
\qquad
C_k=r\sum_{i=k}^{d-1}|w_i|.
\]
The implementation's suffix capacity is exactly \(C_k\). Its reachable interval is
\[
I_k=[p_k-C_k,\ p_k+C_k].
\]

## 2. Lemma: every completion lies in the interval

For every prefix \((c_0,\ldots,c_{k-1})\) and every legal completion
\((c_k,\ldots,c_{d-1})\), the final coordinate satisfies
\[
z(c)\in I_k.
\]

### Proof

Write
\[
z(c)=p_k+\sum_{i=k}^{d-1}c_iw_i.
\]
Since \(|c_i|\le r\), we have
\[
|c_iw_i|\le r|w_i|.
\]
By the triangle inequality,
\[
\left|\sum_{i=k}^{d-1}c_iw_i\right|
\le\sum_{i=k}^{d-1}|c_iw_i|
\le r\sum_{i=k}^{d-1}|w_i|
=C_k.
\]
Therefore \(-C_k\le z(c)-p_k\le C_k\), which is equivalent to
\(z(c)\in[p_k-C_k,p_k+C_k]\). \(\square\)

## 3. Theorem: pruning is sound

If neither \(M\) nor \(-M\) belongs to \(I_k\), then no legal completion of
the current prefix can satisfy the target condition.

### Proof

Assume for contradiction that a legal completion satisfies \(z(c)=M\) or
\(z(c)=-M\). By the lemma, its final coordinate belongs to \(I_k\), so the
corresponding target belongs to \(I_k\). This contradicts the pruning condition.
Therefore the prefix has no successful completion. \(\square\)

This is the exact justification for pruning a prefix only when both target values are
outside the interval. The interval can be wider than the true reachable set; that only
reduces pruning and cannot remove a valid solution.

## 4. Theorem: exhaustive traversal is complete within the box

Consider the recursive traversal that, at coordinate \(k\), branches over every integer
\(c_k\in\{-r,-r+1,\ldots,r\}\), applies only the pruning rule from Section 3, and
at depth \(d\) accepts exactly those leaves for which \(|z(c)|=M\).

Then every coefficient tuple in \([-r,r]^d\cap\mathbb Z^d\) satisfying
\(|z(c)|=M\) is visited and accepted.

### Proof

Take any legal coefficient tuple \(c\) satisfying \(|z(c)|=M\). At each depth
\(k\), the traversal includes the branch with next coefficient \(c_k\), because it
branches over every integer in the declared range. By the lemma, the target
\(z(c)\in\{-M,M\}\) belongs to the reachable interval of every prefix of this
tuple. Hence the pruning theorem never removes any of these prefixes. The traversal
therefore reaches the tuple's leaf. At that leaf the exact test \(|z(c)|=M\) succeeds.
Thus every qualifying tuple is accepted. \(\square\)

Conversely, every accepted leaf was generated from one coefficient in the declared range
at each depth and passed the exact test \(|z(c)|=M\); therefore no non-qualifying tuple
is accepted.

## 5. Consequence for the returned candidate set

Let \(B\in\mathbb Z^{d\times d}\) be the reduced basis, with last-column entries
\(w_i=B_{i,d-1}\). For each qualifying coefficient tuple, form \(v=cB\), orient
\(v\) so its last coordinate is positive, and apply the implementation's deterministic
secret-coordinate projection modulo \(q\).

The traversal visits every qualifying tuple, so the set of projected candidates it
inserts is exactly the image of all qualifying tuples under that projection. The set
may contain fewer distinct candidates than qualifying tuples because different vectors
can project to the same secret residue tuple. This theorem does not claim uniqueness.

## 6. What this does and does not establish

Established by the proof above, under exact integer arithmetic:

- no prefix is pruned if it has a completion with final coordinate \(+M\) or \(-M\);
- every qualifying coefficient tuple in the declared box is reached;
- the projected candidate set is complete relative to that box and target-coordinate rule.

Not established:

- completeness outside the declared coefficient box;
- shortest-vector or closest-vector optimality;
- correctness or quality of the LLL output beyond separate LLL verification;
- that a candidate is the planted secret (that requires checking the public instance);
- uniqueness of a candidate;
- a general LWE, Module-LWE, SVP, or CVP solver.

## 7. Lean formalization status and coverage

The Lean 4 source in `formal/AksiLatticeFormal.lean` now states the following:

1. Coordinate-wise coefficient contribution bounds.
2. Finite-sum suffix bounds and the exact capacity (r\sum |w_i|).
3. The interval invariant: every bounded completion that reaches a target lies inside
   the suffix-reachable interval.
4. The contrapositive: a target outside that interval has no bounded completion.
5. Prefix/suffix survival for any split, and a disjoint-cover sum identity connecting
   this invariant to a genuine partition of the coordinate set.
6. A finite coefficient alphabet `Fin (2*r+1)`, centered into ([-r,r]), the
   exhaustive Cartesian box, exact target-filtered assignments, and both signed
   targets (+M) and (-M).

These are formal proof scripts, not yet a verified result until the Lean build step
succeeds on the current commit. Even after successful compilation, they formalize the
mathematical finite model; they do not prove source-code correspondence with the Python
implementation.

## 8. Independent executable checks and remaining obligations

- `tests/test_lattice_11.py` compares the Python pruned enumerator against a separate
  flat Cartesian-product oracle, checking both projected candidate sets and the count
  of matching embedding vectors. It covers zero/negative weights, zero radius,
  boundaries, deterministic randomized cases, and projection collisions.
- The full Python Lattice Lab job passed on commit `6e7bd66b`, including unit tests,
  dimension-3 and dimension-4 stress sweeps, sensitivity tests, manifest generation,
  provenance attestation, and artifact upload. The current newer commit is being
  re-tested.
- A line-by-line correspondence review between the Lean model and the Python recursion
  remains necessary. The independent oracle is finite test evidence, not a universal
  program-correctness proof.

Until Lean CI succeeds and the implementation correspondence is reviewed, this is a
formalized mathematical model awaiting machine-check confirmation, not a machine-checked
proof of the Python program.
