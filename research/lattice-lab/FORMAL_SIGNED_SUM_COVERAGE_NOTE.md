# A Lean-verified characterization of bounded signed-sum coverage

**Status:** technical research note. Formal claims below refer to the exact verified baseline commit listed in Section 4. This note is not peer reviewed and does not claim novelty of the underlying mathematical criterion.

## Abstract

Let $w_0,\ldots,w_{n-1}$ be a nonempty, nondecreasing list of positive integers, and let $r>0$. Consider
\[
(c_0,\ldots,c_{n-1})\mapsto\sum_{i=0}^{n-1}c_iw_i,
\qquad c_i\in\{-r,-r+1,\ldots,r\}.
\]
The Lean development proves an exact characterization: every integer in the symmetric interval $[-r\sum_iw_i,r\sum_iw_i]$ is representable if and only if every ascending weight satisfies
\[
w_i\le 2r\sum_{j<i}w_j+1.
\]
The development also formalizes soundness of interval-capacity pruning and an extensional finite model of all-prefix pruning. These results are machine-checked. The concrete Python interpreter and complete mutable DFS implementation are not yet proved equivalent to the abstract model.

## 1. Main characterization

In `AksiLatticeFormal.lean`, `AscendingGapBounded r factor accumulated weights` is defined recursively. For a head weight $w$ and accumulated prefix sum $s$, its local condition is
\[
w\le 2rs+\text{factor},
\]
followed by the same condition on the tail with accumulated sum $s+w$. Therefore `AscendingGapBounded r 1 0 weights` is exactly the unit-gap condition in the abstract.

The central Lean theorem is:

```lean
theorem bounded_signed_coverage_iff_ascending_gap
    (r : ℕ) (weights : List ℤ)
    (hne : weights ≠ [])
    (hpos : ∀ weight ∈ weights, 0 < weight)
    (hordered : weights.Pairwise (· ≤ ·))
    (hr : 0 < r) :
    (∀ target : ℤ,
      -((r : ℤ) * weights.sum) ≤ target →
      target ≤ (r : ℤ) * weights.sum →
      ∃ coefficients ∈ boundedCoefficientLists r weights,
        listWeightedSum weights coefficients = target) ↔
      AscendingGapBounded r 1 0 weights
```

The proof is bidirectional.

- **Necessity:** complete coverage rules out a first missing target at every ascending split; this yields the local bound for each next weight.
- **Sufficiency:** the gap condition supplies the constructive coverage condition after GCD normalization; the coefficient witness is transported back to the original weight order.

A companion theorem, `bounded_signed_sum_exact_characterization`, characterizes attainable values for positive ascending weights whose first element equals their GCD: they are exactly the multiples of that GCD inside the symmetric capacity interval.

## 2. Soundness of interval pruning

For each coefficient $c_i\in[-r,r]$,
\[
-r|w_i|\le c_iw_i\le r|w_i|.
\]
Summing over a remaining suffix $S$ gives
\[
-r\sum_{i\in S}|w_i|
\le\sum_{i\in S}c_iw_i
\le r\sum_{i\in S}|w_i|.
\]
Thus a target outside the interval centered at the current partial sum with this radius cannot be reached by any completion of that suffix.

The Lean development proves this in composable steps, including `coefficient_contribution_bounds`, `suffix_capacity_bounds`, `interval_pruning_is_sound`, and `no_valid_assignment_prefix_is_pruned`. The latter is quantified over an arbitrary prefix/suffix split, so it applies at every depth of a finite enumeration.

The theorem `all_prefix_pruning_equals_signed_target_assignments` proves an extensional result for the finite model: filtering the bounded coefficient box by the interval predicate at every prefix depth yields exactly the assignments reaching one of the signed targets. At terminal depth the suffix is empty and capacity is zero, forcing exact equality with a target.

## 3. Formalization boundary and open obligations

This is a mathematical characterization and a collection of pruning-soundness theorems, not a proof of an entire deployed solver.

The current development separately models suffix capacity, GCD, and residue tables, and gives one-step indexed state-transition contracts. Those contracts do **not** by themselves establish that the concrete Python loops preserve the model after every iteration. Remaining obligations include:

1. loop-wide induction for the concrete capacity and GCD table builders;
2. refinement from the residue-table model to Python's mutable integer sets;
3. proof of the exact ordered, short-circuit candidate filter against the concrete implementation;
4. a stack-wide invariant for mutable DFS, including skip/push/pop/terminal branches;
5. termination, exhaustion, witness soundness and completeness, and first-witness ordering for the actual implementation.

No Python bytecode equivalence, interpreter refinement, or end-to-end implementation correctness is claimed.

## 4. Reproducibility

The complete Lean source, including the suffix-table state-transition contracts, was verified at this exact revision:

- Repository: [MILANA808/milana808.github.io](https://github.com/MILANA808/milana808.github.io)
- Source: `research/lattice-lab/formal/AksiLatticeFormal.lean`
- Exact verified commit: `428ee01340b413399e0718c6d81403fcf796e3b0`
- Toolchain: Lean 4.34.1; Mathlib dependency pinned by the project manifest
- Lean build with `--wfail`: passed (8,925 build jobs)
- LeanChecker: passed
- Axiom audit: 659 declarations under `AksiLatticeFormal`; all dependencies within `[propext, Classical.choice, Quot.sound]`
- Signed-sum Python regression: 14 tests passed
- Velvet mutable-DFS pilot build: passed (8,964 build jobs)
- Source scan at this exact SHA: no `sorry`, `admit`, or `sorryAx` tokens found
- Automated proof pipeline: [run 50395853684](https://github.com/MILANA808/milana808.github.io/actions/runs/50395853684)
- Research Lab: [run 50395853572](https://github.com/MILANA808/milana808.github.io/actions/runs/50395853572)

To reproduce from the formal project directory:

```sh
lake update
lake build --wfail
```

The automated pipeline additionally runs LeanChecker and the configured axiom audit. The CI result verifies this exact Lean revision and the configured auxiliary checks; it does not prove Python interpreter equivalence or end-to-end correctness of the mutable search implementation. Record results against the exact commit SHA tested; do not transfer a green result from one revision to another.
## 5. Scope

The contribution documented here is a machine-checked formalization of a bounded signed-sum coverage criterion and sound interval-pruning principles, accompanied by an explicit account of the remaining implementation-refinement gap. The theorem holds under its stated hypotheses; it does not imply that arbitrary signed-sum instances satisfy those hypotheses, nor that the search program is verified end to end.

For scientific discussion, the Lean source, theorem statements, proof terms, exact commit, and CI logs are the authoritative artifacts. This note is a guide to those artifacts, not a substitute for inspecting them.
