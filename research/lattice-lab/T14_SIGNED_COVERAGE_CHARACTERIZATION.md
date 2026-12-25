# T14 — Exact characterization of bounded signed-sum coverage

**Status:** formal theorem already present in the Lean source; this note documents its exact scope and a preliminary literature comparison. This note does not add a new Lean theorem and does not claim priority or novelty.

## 1. Formal statement

The source theorem is:

`AksiLatticeFormal.bounded_signed_coverage_iff_ascending_gap`

Let (r\in\mathbb N) with (r>0), and let
(w_1,\ldots,w_n\) be a nonempty, nondecreasing list of positive integers.
For each coefficient vector (c=(c_1,\ldots,c_n)), require
(c_i\in\{-r,-r+1,\ldots,r\}\), and define
[
S_w(c)=\sum_{i=1}^{n}c_iw_i.
]

Then the following are equivalent:

1. Every integer in the full symmetric interval is representable:
[
\forall t\in\mathbb Z,\quad
-r\sum_{i=1}^{n}w_i\le t\le r\sum_{i=1}^{n}w_i
\;\Longrightarrow\;
\exists c_i\in[-r,r]\cap\mathbb Z:
\sum_{i=1}^{n}c_iw_i=t.
]

2. The recursive no-gap condition holds:
[
w_1=1,\qquad
w_k\le 1+2r\sum_{i<k}w_i
\quad (2\le k\le n).
]

The Lean definition is `AscendingGapBounded r 1 0 weights`. Its recursive clause is
`weight ≤ 2 * (r * accumulated) + 1`, with `accumulated` updated by adding each preceding weight. Since the first weight is positive, the first clause forces (w_1=1).

## 2. Why the condition is the right boundary

Suppose the first (k-1) weights already represent every integer in
([-rA,rA]), where (A=\sum_{i<k}w_i).
Adding (w_k) with coefficient in ([-r,r]) gives translated intervals
[
[-rw_k-rA,-rw_k+rA],\
[-(r-1)w_k-rA,-(r-1)w_k+rA],\
\ldots,\
[rw_k-rA,rw_k+rA].
]
Adjacent integer intervals have no missing integer exactly when
(w_k\le 2rA+1). This explains the sufficiency condition.

For necessity, if the first failed inequality occurs at (k), the previously available prefix sums cannot bridge the gap introduced by the (k)-th weight. The Lean development proves this via the local first-missing-target result and lifts it across the ordered suffix.

This is a finite-sequence theorem. It does not by itself establish an infinite-sequence result, a complexity bound, or completeness of the concrete Python DFS execution.

## 3. Exact Lean artifacts

- Source: `research/lattice-lab/formal/AksiLatticeFormal.lean`
- Source blob SHA audited on main and the formal release head: `10b15c4e3baabca51d70e8ae3edaac67de198fa4`
- Theorem: `bounded_signed_coverage_iff_ascending_gap`
- Supporting declarations:
  - `bounded_signed_coverage_implies_ascending_gap`
  - `ascending_gap_implies_bounded_signed_coverage`
  - `bounded_signed_sum_coverage_of_ascending_gcd_conditions`
  - `bounded_signed_sum_exact_characterization`

The exact formal release PR #457 passed its discovered CI runs. Its Lean workflow configuration included `build-args: --wfail`, LeanChecker, and the axiom audit; the job also reported no `sorry/admit/sorryAx` placeholders. See:
- [PR #457](https://github.com/MILANA808/milana808.github.io/pull/457)
- [Lean CI run](https://github.com/MILANA808/milana808.github.io/actions/runs/51711734015)
- [Lean job](https://github.com/MILANA808/milana808.github.io/actions/runs/51711734015/job/159857413906)
- [Exact source](https://github.com/MILANA808/milana808.github.io/blob/main/research/lattice-lab/formal/AksiLatticeFormal.lean)

This note is documentation only. Its own PR checks must pass before it is treated as a released research note.

## 4. Relation to established results — no priority claim

The closest elementary classical analogue found in this preliminary search is Brown's criterion for *unsigned distinct subset sums*. For a nondecreasing positive sequence with first term (1), Brown's criterion states that every positive integer is representable as a sum of distinct terms precisely when
[
a_{k+1}\le 1+\sum_{i=1}^{k}a_i.
]
Primary reference: J. L. Brown, *Some sequence-to-sequence transformations which preserve completeness*, The Fibonacci Quarterly (1978), [scanned paper](https://www.fq.math.ca/Scanned/16-1/brown1.pdf).

AKSI's theorem concerns a different representation set: every weight may receive any signed coefficient from (-r) through (r), and the target interval is symmetric. The corresponding gap factor becomes (2r). The analogy is mathematically useful, but it does not establish that the signed-coefficient characterization is new. A preliminary web search is not a systematic literature review; priority and novelty remain **unverified**.

## 5. Worked checks (illustrative, not proof)

- (r=1), weights ((1,2,5)): the conditions are (2\le3) and (5\le7), so every integer in ([-8,8]) is covered.
- (r=1), weights ((1,4)): the second condition fails because (4>3); indeed the attainable set omits (-2,-?\) and (2). The precise attainable set is ({-5,-4,-3,-1,0,1,3,4,5\}).
- (r=2), weights ((1,5)): (5\le 1+4=5), so every integer in ([-12,12]) is covered.

These examples are sanity checks only. The Lean theorem is the formal evidence.

## 6. What remains open in the AKSI project

1. **DFS completeness:** connect existence of a bounded coefficient vector to a reachable terminal-success event in the explicit operational machine. Existing lemmas show that a genuine bounded suffix completion survives the viability filter, but that alone does not prove the stack traversal eventually visits the witness path.
2. **Python refinement:** prove the concrete iterative Python implementation's stack/path/cursor trace refines the Lean transition relation.
3. **Novelty review:** search primary mathematical literature for exact or equivalent signed bounded-coefficient interval criteria before making any novelty claim.
4. **Independent reproduction:** arrange an independently implemented proof/check or external review; repository CI is not third-party replication.

**Permitted claim:** AKSI's Lean development contains a machine-checked iff characterization of full symmetric-interval coverage for finite positive nondecreasing integer weights with bounded symmetric coefficients.

**Not permitted from current evidence:** "new theorem in the world", "solved an open problem", "proved Python DFS complete", or "million-dollar problem solved".
