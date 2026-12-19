# Executable specification: signed-sum DFS solver

**Date:** 2026-12-19  
**Status:** source-derived specification; not yet a formal refinement theorem.  
**Concrete source:** `research/lattice-lab/signed_sum_solver.py`  
**Concrete source blob SHA:** `d7faa62fa5409465103e66e350348068309bef98`  
**Lean source:** `research/lattice-lab/formal/AksiLatticeFormal.lean`  
**Lean source blob SHA:** `3e7ef79b2a7818b65728b24b6a079d7dbe45d23f`  
**Regression source:** `research/lattice-lab/tests/test_signed_sum_solver.py`  
**Regression source blob SHA:** `73e1e71d1cc10f3ca0016d8d3f446c7de1ef2efd`

This document freezes the behavior visible in the cited Python source. It does not claim that Lean currently proves the complete behavior.

## 1. Mathematical problem

Input:
- finite sequence of integer weights (w=(w_0,ldots,w_{n-1})), with no positivity, sorting, or distinctness requirement;
- integer radius (r\geq0);
- integer scale (m);
- ordered iterable of moduli, default ((2,3,5,7,11)), each required to be an integer at least 2.

Find the lexicographically first coefficient vector (c\in\{-r,-r+1,\ldots,r\}^n) whose weighted sum is either (+m) or (-m). The returned target is the actual signed sum. For (m=0), the target list contains only (0), not two duplicate zeros.

The ordering claim is specifically:
1. coefficient vectors are ordered lexicographically with each coordinate increasing from (-r) to (r);
2. the first coefficient vector reaching either signed target is returned;
3. the target field is the sum of that vector, not a separate preference for positive sign.

This is corroborated by the independent test oracle, which enumerates the full Cartesian product in lexicographic order and records the first vector for each absolute sum.

## 2. Validation and normalization semantics

The implementation first materializes `weights` as a tuple. It then validates:
- `radius`: exact Python `int` type (so `bool` is rejected), nonnegative; invalid value raises `ValueError`;
- `scale`: exact Python `int` type; invalid value raises `TypeError`;
- every weight: exact Python `int` type; otherwise `TypeError`;
- moduli: first deduplicated using `tuple(dict.fromkeys(moduli))`, preserving first occurrence order; every retained value must have exact type `int` and be at least 2, otherwise `ValueError`.

Consequences:
- negative, zero, repeated, and unsorted weights are valid;
- an empty moduli iterable disables modular pruning;
- duplicate moduli are removed before table construction;
- `bool` is intentionally not accepted as an integer input even though Python's `bool` subclasses `int`;
- exceptions raised while materializing a non-iterable input or hashing moduli are ordinary Python exceptions, not normalized by this function.

Target list:
- if (m=0): ((0,));
- otherwise: ((m,-m)), in that order.

The order of this target list is preserved by candidate filtering. Since a coefficient vector has one exact weighted sum, it cannot simultaneously realize both distinct targets when (m\ne0).

## 3. Suffix pruning tables

For each suffix beginning at index (i):

### 3.1 Capacity
[
C_i=r\sum_{j=i}^{n-1}|w_j|,\qquad C_n=0.
]
The table is built right-to-left with terminal value zero and recurrence
[
C_i=C_{i+1}+r|w_i|.
]
A residual (q=t-s) is rejected if (q<-C_i) or (q>C_i).

### 3.2 GCD
[
G_i=\gcd(|w_i|,G_{i+1}),\qquad G_n=0.
]
A residual is rejected when:
- (G_i=0) and (q\ne0); or
- (G_i\ne0) and (q\bmod G_i\ne0).

The terminal zero-GCD case is semantically important: the empty suffix can contribute only zero.

### 3.3 Exact modular residues
For each configured modulus (p\geq2):
[
R_{i,p}=\{(\sum_{j=i}^{n-1}c_jw_j)\bmod p:
c_j\in[-r,r]\},\qquad R_{n,p}=\{0\}.
]
Recurrence:
[
R_{i,p}=\{(cw_i+x)\bmod p:c\in[-r,r],x\in R_{i+1,p}\}.
]
The implementation uses Python's nonnegative integer remainder and exact sets. A residual survives modulus (p) iff (q\bmod p\in R_{i,p}).

### 3.4 Combined viability predicate and evaluation order

For one target (t), current index (i), and partial sum (s), let (q=t-s). The target is retained iff all checks pass in this order:
1. lower capacity bound;
2. upper capacity bound;
3. GCD divisibility / zero-suffix condition;
4. residue membership for each deduplicated modulus in input order.

Python short-circuits at the first rejection. The order affects runtime, not the mathematical set of retained targets. The ordered Lean Boolean model `pythonViableTargetCheck` reflects lower bound, upper bound, GCD, then `List.all` over moduli. Its theorem `python_viable_target_check_eq_true_iff` proves equivalence to the proposition-level viability predicate under the modulus lower-bound hypothesis. It does not by itself prove the Python tables or Python loop.

## 4. Explicit-stack control flow

A concrete Python frame is the tuple:
[
(i,s,V,a)
]
where:
- (i): next weight index;
- (s): weighted sum of the active coefficient prefix;
- (V): ordered candidate target tuple still viable at this prefix;
- (a): next coefficient to try.

The Python stack is bottom-first; the active frame is `stack[-1]`. The mutable `path` contains the coefficient prefix for the active frame.

Initialization:
- filter the initial target tuple at ((i,s)=(0,0));
- if no target survives, return `None`;
- for empty weights, return ((0,())) iff target zero survives;
- otherwise initialize `stack=[(0,0,V,-r)]` and `path=[]`.

Each loop iteration is exactly one of these cases:

### Case A — active frame exhausted
If (a>r):
- pop the active frame;
- if a parent remains, pop exactly one coefficient from `path`;
- continue.

The root pop does not pop the path because the path is empty.

### Case B — try next coefficient
If (a\leq r):
- replace the active frame with the same ((i,s,V)) and cursor (a+1);
- let (c=a);
- calculate (i'=i+1), (s'=s+cw_i);
- filter the parent's ordered candidate tuple (V) by viability at ((i',s')).

If no candidate survives, do not modify `path` or push a child.

### Case C — viable terminal child
If a candidate survives and (i'=n):
- inspect the surviving candidates in their preserved order;
- accept a target only if (s'=t);
- return ((t,\text{tuple(path)}+(c,))) on the first exact match;
- do not push a terminal frame and do not append to `path`.

### Case D — viable internal child
If a candidate survives and (i'<n):
- append (c) to `path`;
- push child frame ((i',s',V',-r)).

Important ordering fact: the parent cursor is advanced before the child is processed. When the child eventually exhausts, it is popped and one path element is removed; the parent resumes at its already-incremented cursor.

## 5. Intended abstract-state invariant

The Lean model uses active-first frame order, the reverse of Python's bottom-first list. Let the active-first frame list be (F_0,F_1,\ldots,F_d), where (F_0) is the active frame and (F_d) is the root. The path remains in root-to-active coefficient order.

For every live state, the desired invariant is a conjunction of:

1. **Shape:** number of frames = path length + 1.
2. **Depth:** active frame (F_0) has index (d); its ancestors have indices (d-1,\ldots,0).
3. **Prefix sums:** for each frame at depth (j), its partial sum equals the weighted sum of the first (j) coefficients in the path.
4. **Cursor:** each frame's cursor is in ([-r,r+1]); coefficients strictly below the cursor have already been considered exactly once by that frame; coefficients at or above it remain unvisited.
5. **Parent advancement:** whenever a child is active, its parent frame's cursor has already advanced past the coefficient used to create that child.
6. **Candidate provenance:** each frame's candidate list is exactly the stable filtering of its parent's candidate list by the viability predicate for the corresponding prefix; the root candidates are the viability-filtered initial target list.
7. **No lost solutions:** every target removed from a candidate list has no completion from that prefix. Thus every full solution remains in every ancestor candidate list along its path.
8. **Path/stack correspondence:** every non-root frame corresponds to exactly one path coefficient; popping that frame removes exactly the final coefficient and restores the parent prefix.
9. **Terminal correctness:** at index (n), suffix capacity and GCD are zero and every residue table is ({0}); a surviving candidate is equal to the full partial sum.
10. **First-witness order:** the loop's stack traversal is lexicographic order on coefficient vectors; sound pruning may skip only branches containing no solution.

Termination additionally requires a finite ranking argument over the remaining coefficient choices across the finite tree. Merely showing each individual cursor increases is not yet a global termination proof.

### 5.1 Concrete recursive shape for the unified invariant

The existing Lean representation permits a more precise stack-wide relation without changing the Python algorithm. Define the relation recursively over the **active-first** frame list and the active path:

- Empty frame list: invalid for a live search state.
- One frame `[F]`: `F` represents the complete current path, so its index is `path.length`, its prefix weights are `weights.take path.length`, and its partial sum is the weighted prefix sum for `path`.
- At least two frames `F :: parent :: rest`: first require `F` to represent the current `path`; then require the remaining stack `parent :: rest` to represent `path.dropLast`.

In Lean-shaped notation (specification only, **not yet compiled code**):

```lean
def OperationalFramesMatchPath
    (weights : List ℤ) :
    List DFSOperationalFrame → List ℤ → Prop
  | [], _ => False
  | [frame], path =>
      OperationalFrameMatchesPrefix
        frame (weights.take path.length) path
  | frame :: parent :: rest, path =>
      path ≠ [] ∧
      OperationalFrameMatchesPrefix
        frame (weights.take path.length) path ∧
      OperationalFramesMatchPath weights
        (parent :: rest) path.dropLast
```

The nonempty-path guard is essential: without it, extra zero-depth frames could satisfy the frame-prefix equations and the relation would not imply the shape equation. With the guard, every recursive parent step consumes exactly one path coefficient, so the relation forces one more frame than path entries. The recursion encodes the existing active-first convention directly:
- the active frame's index equals the full active path length;
- each parent frame is associated with the path with its final coefficient removed;
- the root frame is associated with the empty prefix;
- the existing `OperationalFrameMatchesPrefix` supplies the exact weighted-sum equation at every level.

The intended state invariant should include this relation together with `OperationalStackPathShape`, cursor bounds/history, parent-advanced-before-child, and candidate provenance. The recursive relation does **not** by itself prove cursor history, candidate correctness, pruning completeness, or first-witness order.

A useful first theorem is that this recursive relation implies `OperationalStackPathShape`. The next transition lemmas should then be proved against the whole relation, not merely against a standalone frame. For push, the child must match `path ++ [coefficient]` while the advanced parent stack matches the old path; for pop, dropping the active frame and `path.dropLast` must recover the previous parent relation. These are proof obligations, not results currently established by CI.

## 6. What the current Lean source actually establishes

At the cited Lean source SHA, the following relevant declarations exist:
- `python_viable_target_check_eq_true_iff`: ordered Boolean check equals the mathematical viability predicate under (2\leq p) for each modulus;
- `python_stable_candidate_filter_spec`: membership in stable filter iff membership before filtering and keep predicate true;
- `OperationalStackPathShape`;
- `operational_advance_preserves_shape`;
- `operational_push_child_preserves_shape`;
- `operational_pop_child_preserves_shape`;
- `OperationalFrameMatchesPrefix`;
- `operational_child_frame_matches_extended_prefix`;
- `operational_push_keeps_advanced_parent`;
- suffix capacity/GCD/residue table mathematical recurrences and lookup contracts;
- synchronized product-state theorem for the three Lean table models.

Important limitations:
- `OperationalStackPathShape` proves only a length equation. It does not prove frame indices, partial sums, candidate provenance, or cursor history.
- `operational_push_keeps_advanced_parent` is a local equation instantiated with an empty prior path. General stack/path shape is covered by a separate theorem, but the complete semantic invariant is not.
- `OperationalFrameMatchesPrefix` is a local per-frame relation; there is no theorem yet that all frames in a reachable stack satisfy it simultaneously.
- The table product theorem combines Lean list/Finset models. It does not execute or verify Python list writes, Python set writes, or interpreter control flow.
- The candidate filter theorem is generic. It is not yet instantiated with the actual combined `pythonViableTargetCheck` and linked to the frame invariant.
- The viability Boolean theorem proves logical equivalence of a Lean Boolean model and a Lean proposition. It is not a Python-to-Lean refinement theorem.
- No end-to-end termination, completeness, returned-witness soundness, or first-witness theorem for the concrete Python loop is established by these declarations alone.

## 7. Proof construction order

Do not add another unrelated helper lemma. Build in this order:

1. Define a single `DFSOperationalStateInvariant` over the entire active-first stack, path, input, radius, and initial targets.
2. Prove initialization satisfies it.
3. Prove cursor-advance preservation.
4. Prove viable-child push preservation, including exact path extension and parent cursor advancement.
5. Prove rejected-child preservation (path/stack unchanged; parent cursor advanced).
6. Prove terminal-child correctness.
7. Prove non-root pop preservation, restoring parent prefix.
8. Prove root exhaustion and global finite termination.
9. Prove candidate completeness: no valid completion is removed by any pruning stage.
10. Prove return soundness and first-witness order.
11. Separately prove data refinement for Python table construction, tuple/list/set behavior, modulo/GCD semantics, and loop transitions.

Every new lemma must identify the invariant conjunct and transition case it discharges. If it does not close one of these obligations, do not add it.

## 8. Regression evidence and limits

The cited test suite:
- compares results to a brute-force lexicographic oracle for 46,860 parameter combinations;
- independently checks suffix capacity, GCD, and residue tables on short inputs;
- includes empty input, zero radius, zero/negative/unsorted/duplicate weights, pruning variants, invalid types, and a depth-750 case with a reduced recursion limit.

These tests are useful differential evidence, not a universal proof.

## 9. Exact-SHA verification record

The automated proof pipeline #274 ran on PR #425 event `pull_request`, head SHA:
`0f376fb8f9c005e580725db95d6c67ceba505bb5`.

Verified outcomes:
- Lean build with warnings as errors: success (8,925 build jobs);
- LeanChecker: success;
- axiom audit: 712 declarations under `AksiLatticeFormal`, all within `[propext, Classical.choice, Quot.sound]`;
- source scan: no `sorry`, `admit`, or `sorryAx`;
- signed-sum exhaustive regression job: success;
- Velvet mutable DFS invariant pilot: success;
- verification report job: success.

Run: https://github.com/MILANA808/milana808.github.io/actions/runs/50414995807

This run verifies the exact PR head above. It does not verify a later SHA and does not establish concrete Python/Lean end-to-end refinement.

## 10. Decision

The next code change should be the definition of the unified stack/path/frame/candidate/cursor invariant and its initialization theorem—only after its fields are checked against the exact Python transition semantics above. Do not modify the Python algorithm merely to make the current Lean model easier to prove. Do not call the project complete until the full refinement acceptance criteria pass.
