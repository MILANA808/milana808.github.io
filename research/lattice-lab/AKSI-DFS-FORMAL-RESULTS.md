# Formal Guarantees for a Bounded Signed-Sum DFS Search

**Research note — version 0.1 — 23 December 2026**

**Status:** public research draft; formal results are tied to the exact source revision and verification record below. This note does not claim that the Python implementation has been fully refined to the Lean model, and it makes no novelty claim.

## Abstract

We describe a Lean 4 formalization of a bounded signed-sum search problem and an operational depth-first-search (DFS) model used by the AKSI lattice research code. The formal development establishes (i) arithmetic bounds for bounded coefficient vectors, (ii) soundness of interval, gcd, and modular pruning specifications, (iii) absence of bounded completions for candidates rejected by the executable viability predicate, (iv) preservation of a unified operational state invariant across the modeled DFS transitions, and (v) conditional soundness of a terminal success: whenever a state reachable in the model enters the terminal-success event, the returned coefficient vector is bounded and its weighted sum is one of the two signed targets.

The development also proves that every live state satisfying the formal invariant and frame-index bound has a next event in an exhaustive, pairwise-exclusive event partition. These results do **not** yet prove that the DFS always terminates, that every mathematical solution is found, that the first returned witness is lexicographically minimal, or that the Lean transition system is a full refinement of the concrete Python program. A recursive natural-valued work measure has been introduced; the global strict-decrease and termination theorems remain the next proof obligation.

## 1. Problem model

Let
- (w_0,\ldots,w_{n-1}\in\mathbb Z) be a finite list of weights;
- (r\in\mathbb N) be a coefficient radius;
- (M\in\mathbb Z) be a target scale;
- (P\subseteq\mathbb N) be a finite list of moduli, with every (p\in P) satisfying (2\le p).

The search space consists of coefficient vectors
\[
(c_0,\ldots,c_{n-1})\in\mathbb Z^n,
\qquad -r\le c_i\le r.
\]
The signed target condition is
\[
\sum_{i=0}^{n-1} c_iw_i=M
\quad\text{or}\quad
\sum_{i=0}^{n-1} c_iw_i=-M.
\]

The implementation explores candidates in an ordered depth-first search. At a prefix of length (k), with partial sum (s_k), the remaining suffix is (w_k,\ldots,w_{n-1}). The Lean specification models viability filters based on suffix capacity, common divisors, and modular residue conditions. Candidate filtering is order-preserving: it removes candidates that fail the predicate without reordering those retained.

## 2. Arithmetic basis for pruning

For a coefficient (c\in[-r,r]) and a weight (w\in\mathbb Z), the formalization proves
\[
-r|w|\le cw\le r|w|.
\]
Summing coordinate-wise gives a suffix contribution bound
\[
-r\sum_{i\in S}|w_i|
\le \sum_{i\in S}c_iw_i
\le r\sum_{i\in S}|w_i|.
\]
Consequently, if a target lies strictly outside the interval centred at the current partial sum with this suffix capacity, no bounded suffix assignment can complete the target.

The development also formalizes common-divisor and modular obstructions. These are sound rejection criteria: a rejected candidate has no completion under the declared bounded coefficient domain and suffix.

### Main pruning declarations

The Lean source contains, among others:
- `coefficient_contribution_bounds`;
- `suffix_capacity_bounds`;
- `bounded_suffix_target_in_interval`;
- `valid_completion_is_not_pruned`;
- `outside_interval_has_no_bounded_completion`;
- `modular_residue_pruning_is_sound`;
- `common_divisor_signed_target_pruning_is_sound`;
- `python_viable_candidate_rejection_executable_has_no_completion`.

The last theorem is particularly important for the operational model. Under the formal correspondence between the executable candidate predicate and its mathematical specification, if a target belongs to the input candidate list but is absent from the executable viability result, then there is no bounded coefficient list for the remaining suffix that completes the current partial sum to that target. The theorem is conditional on the supplied modulus hypotheses and the exact Lean definition of the executable predicate.

## 3. Operational DFS state and invariant

The Lean model represents a live state by:
- an active-first list of frames;
- a mutable coefficient path.

Each frame records its weight index, partial weighted sum, ordered candidate list, and next coefficient cursor. The transition relation `DFSStep` has three constructors:
1. `advance`: advance the active frame's coefficient cursor;
2. `push`: advance the parent and push a viable nonterminal child;
3. `pop`: remove an exhausted non-root child and restore the parent path.

Root exhaustion is represented separately because the Python control flow removes the root frame without removing a parent coefficient from the path.

The unified invariant `DFSOperationalStateInvariant` combines:
- well-formed weight and modulus assumptions;
- frame/path prefix and partial-sum correspondence;
- stack/path shape;
- cursor bounds;
- parent-before-child cursor relation;
- candidate provenance from the signed initial target list;
- soundness of candidate pruning;
- bounds on coefficients already committed to the path.

A separate index-bound predicate records that every active frame index is strictly below the weight-list length.

### Invariant theorems

The following declarations are proved in Lean:
- `initial_state_invariant`: the constructed initial state satisfies the invariant, assuming nonempty weights, distinct valid moduli, and a nonempty initial viable-candidate list;
- `dfs_step_preserves_invariant`: every modeled `DFSStep` preserves the invariant;
- `dfs_reachable_preserves_invariant`: preservation lifts by induction to every finite `DFSReachable` path;
- `dfs_reachable_from_initial_invariant`: every state reachable from the formal initial state satisfies the invariant;
- `dfs_reachable_from_initial_invariant_with_index_bound`: the invariant and frame-index bound both hold for every such reachable state.

These are statements about the Lean transition system. They do not, by themselves, establish that every concrete Python branch has been mapped to exactly one Lean transition.

## 4. Conditional terminal-result soundness

The key end-to-end conditional theorem is:

`dfs_reachable_terminal_end_to_end`

Under the assumptions that:
- the weight list is nonempty;
- the modulus list has no duplicates and every modulus is at least two;
- the initial executable viable-candidate list is nonempty;
- a state is reachable from the formal initial state using `DFSReachable`;
- that state satisfies the formal `DFSTerminalSuccess` event;

there exists a coefficient list (c) such that
\[
|c|=|w|,\qquad
\forall i,\;-r\le c_i\le r,
\]
and
\[
\sum_i c_iw_i=M
\quad\text{or}\quad
\sum_i c_iw_i=-M.
\]

The proof composes reachability-based invariant preservation, frame/path prefix correspondence, cursor bounds, arithmetic of the final coefficient, and candidate provenance from the signed initial targets.

**Interpretation:** a terminal-success result produced by the formal model is a genuine bounded signed-sum witness. The theorem is conditional on the terminal-success event; it does not prove that the search reaches that event.

## 5. Next-event coverage and event separation

For every nonempty state satisfying `DFSOperationalStateInvariantWithIndexBound`, the development proves `dfs_live_state_has_exact_next_event`. A live state belongs to one of the following categories:
- a forward event (advance or push);
- terminal success;
- a non-root pop;
- root exhaustion.

The corresponding event groups are pairwise disjoint under the formal event definitions. This closes an important classification gap: the model does not leave a well-formed live state without a represented next-event category.

Event coverage is not termination. It states that an event is available, not that an execution cannot continue forever.

## 6. Verification record

### Source revision

- Repository: [MILANA808/milana808.github.io](https://github.com/MILANA808/milana808.github.io)
- Formal source: [AksiLatticeFormal.lean at `c0f3b4e43aa96fca4b1d58fac95010fbbe71db11`](https://github.com/MILANA808/milana808.github.io/blob/c0f3b4e43aa96fca4b1d58fac95010fbbe71db11/research/lattice-lab/formal/AksiLatticeFormal.lean)
- Lean source blob: `8c6cc1f4896eb1d7618cc96c3564c26561506ebd`
- Draft proof PR: [#429](https://github.com/MILANA808/milana808.github.io/pull/429)
- Automated Proof Pipeline run: [#375 / 51256282923](https://github.com/MILANA808/milana808.github.io/actions/runs/51256282923)

### What the pipeline checked

The PR workflow checked GitHub's PR merge ref `9ea21ebd8c7115cf679f4016bfdc63a0c0b39dc9`, which includes the PR source head above. The logged results were:
- Lean build with `lake build --wfail`: success; 8,925 jobs built;
- LeanChecker: success;
- axiom audit: 889 declarations under `AksiLatticeFormal`, all dependencies within `[propext, Classical.choice, Quot.sound]`;
- source scan: no `sorry`, `admit`, or `sorryAx` placeholders;
- finite signed-sum regression: success;
- Velvet mutable DFS invariant pilot: success.

The distinction between the PR head and the merge-ref SHA is intentional and recorded here rather than obscured. The formal source blob checked out by the PR merge ref corresponds to the PR head source listed above.

## 7. What is not proved yet

The following are explicitly open:

1. **Global rank decrease.** The recursive measure `dfsFrameWork`, frame rank `dfsFrameRank`, and global sum `dfsStateWork` are defined. The frame-level decomposition and exhausted-frame rank are proved. A global theorem that every actual advance, push, pop, and root-exhaustion transition strictly decreases `dfsStateWork` has not yet passed the verification pipeline.
2. **Total termination.** No theorem yet establishes that every execution from the initial state reaches terminal success or root exhaustion in finitely many steps.
3. **Completeness.** The conditional soundness theorem does not prove that every bounded signed-sum solution is eventually found.
4. **First-witness ordering.** The exact first returned witness and its lexicographic properties remain open.
5. **Concrete Python refinement.** The Python suffix-table builders, viability evaluation order, and all concrete loop branches are not yet connected to the Lean transition system by a single refinement theorem.
6. **Independent reproduction.** The note records the repository's CI evidence. A separate clean-room build by an independent researcher is still desirable.

The current implementation has not been modified in this note. In particular, this note does not claim a Python implementation proof, a complexity bound, or a new algorithmic result.

## 8. Research context and related work

Formal verification of DFS is an established research area. Lammich and Neumann present a refinement framework for DFS-based algorithms in Isabelle/HOL, including abstract-to-executable refinement and reusable invariants. The Archive of Formal Proofs hosts the corresponding DFS Framework entry. Other formalizations verify DFS reachability or graph properties in Lean and Coq.

The present development is narrower in graph-theoretic scope and different in its state content: it concerns an ordered bounded signed-sum search with suffix-capacity, gcd, and modular candidate pruning, together with a mutable frame/path model. The appropriate comparison is therefore with verified branch-and-bound and finite search procedures, not with a claim to have invented DFS or ranking-function termination proofs.

No novelty claim is made. A proper novelty assessment would require a systematic search specifically for formalized bounded signed linear-equation search with combined interval, gcd, and modular pruning, plus an implementation-refinement proof.

Selected references:
1. Peter Lammich and René Neumann, [A Framework for Verifying Depth-First Search Algorithms](https://www21.in.tum.de/~lammich/pub/cpp2015_dfs.pdf), CPP 2015.
2. Peter Lammich and René Neumann, [A Framework for Verifying Depth-First Search Algorithms — Archive of Formal Proofs](https://isa-afp.org/entries/DFS_Framework.html), 2016.
3. Arnav Dandu, [DFS Correctness for Finite Types (Lean 4)](https://github.com/arnavdandu/dfs-lean), repository description and formalization.
4. François Pottier, [Depth-First Search and Strong Connectivity in Coq](https://gallium.inria.fr/~fpottier/publis/fpottier-dfs-scc.pdf).

## 9. Immediate theorem target

The next central theorem should be a well-foundedness result for the operational transition relation, using `dfsStateWork` as a natural-valued ranking function. Its proof obligations are concrete:

- advance: the old active-frame rank decomposes into one consumed unit, the advanced parent remainder, and the reserved child work;
- push: the new child rank is exactly the child-work term already reserved by the old parent rank;
- pop: an exhausted child has rank one and is removed;
- root exhaustion: the singleton exhausted root has rank one and is removed.

Once strict decrease is proved for every transition from an invariant state, well-founded induction can establish finite execution to a terminal-success event or root exhaustion, provided the event-coverage theorem and invariant preservation are composed correctly. The conditional terminal-soundness theorem above can then be applied to successful executions.

**This is the next proof milestone. It is not claimed as completed in version 0.1.**
