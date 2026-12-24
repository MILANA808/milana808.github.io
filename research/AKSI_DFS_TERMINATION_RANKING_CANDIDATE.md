# AKSI — DFS termination ranking candidate

**Status:** derived candidate; not yet formalized or proved in Lean.  
**Date:** 2026-12-25  
**Repository:** `MILANA808/milana808.github.io`

## 1. Scope and contamination disclosure

This note studies the explicit-stack signed-sum DFS in:

- Python source at PR #443 head `6bb7878e58c0208bc69549b07a7a4ea5e5db5418`
- `research/lattice-lab/signed_sum_solver.py`, blob `14a00082fb858377ef1eb7b8124e526ba06fe10a`
- Existing operational model in `research/lattice-lab/formal/AksiLatticeFormal.lean`, blob `f730b5f978554dba101c9cbdf3959eaa297215c7`

**This is not a blind discovery result.** The current research process has already inspected the Lean operational model, PR #443 description, and Python implementation. The exact candidate below is a mathematical derivation from those visible materials. Any later evaluation using this target must be labeled assisted / rediscovery, not blind. A genuinely blind benchmark requires a new target and an isolated evaluator that has not exposed its proof obligations.

## 2. Concrete transition facts

The Python loop stores frames bottom-first; Lean's operational state stores them active-first. The existing relation `DFSStep` has three nonterminal transitions:

- `advance`: increment the active frame's coefficient cursor;
- `push`: increment the parent's cursor and push a viable nonterminal child at cursor `-r`;
- `pop`: remove an exhausted non-root child whose cursor is `r+1`.

Terminal success and root exhaustion are separate exit events, not ordinary `DFSStep` transitions.

The operational invariant bounds each live cursor by `-r ≤ cursor ≤ r+1`. Every live frame must also have a valid input index. The latter must be extracted as an explicit lemma from the existing frame/path invariant before using the ranking theorem.

## 3. Candidate ranking function

Let `n = weights.length` and `r ≥ 0`.

Define the full-subtree budget `D_k` by:

```text
D_0 = 0
D_(k+1) = 1 + (2*r + 1) * (1 + D_k)
```

Interpretation: one frame has one final pop event; each of its `2*r+1` possible coefficient choices costs one cursor-advance event and may open a child subtree with budget `D_k`.

For a live frame at input index `i < n), let `k = n-i`. Its remaining budget at cursor `q` is:

```text
F(k,q) = 1                                      if q > r
F(k,q) = 1 + (r-q+1) * (1 + D_(k-1))          if -r ≤ q ≤ r
```

The state ranking is the sum of the frame budgets:

```text
Rank(state) = Σ frame ∈ state.frames, F(n-frame.index, frame.nextCoefficient)
```

All terms are natural numbers under the stated live-frame and cursor bounds.

## 4. Why each transition should strictly decrease the rank

For `-r ≤ q ≤ r` and `k ≥ 1`:

```text
F(k,q) - F(k,q+1) = 1 + D_(k-1)
F(k-1,-r)          = D_(k-1)
```

The second identity follows from the recurrence for `D`.

### advance

The active frame cursor changes from `q` to `q+1`; no child is pushed. Its budget decreases by `1 + D_(k-1)`. The rest of the stack is unchanged. Therefore the state rank strictly decreases.

### push

The parent cursor changes from `q` to `q+1), and a child at index `i+1` is pushed with cursor `-r`.

The parent's budget decreases by `1 + D_(k-1)`; the new child contributes exactly `D_(k-1)`. Net state-rank decrease is exactly `1`.

### pop

The exhausted child has cursor `r+1`, so its frame budget is `1`. Removing it decreases the state rank by exactly `1`.

Thus the candidate is a natural-valued strict ranking for every nonterminal transition, provided the frame-index and cursor invariants are established.

## 5. Formal obligations — not yet discharged

The following must be proved, not assumed:

1. Every frame in a reachable live state has `frame.index < weights.length`.
2. Every reachable frame cursor satisfies `-(r:ℤ) ≤ cursor ≤ (r:ℤ)+1`.
3. The recursive budget equations normalize correctly in Lean, including the boundary cursor `r+1`.
4. The list-sum state rank decreases for each constructor of `DFSStep`.
5. The initial operational state has finite rank.
6. Every actual nonterminal Python loop iteration is represented by one of the three `PythonDFSStep` constructors.
7. Every loop exit is either terminal success or root exhaustion, including the empty-input and no-initial-candidate branches.
8. The Python-to-Lean step refinement is used in the correct direction to transfer the ranking argument to the concrete Python execution.

A theorem that `DFSStep` decreases rank proves no infinite chain of abstract nonterminal transitions. It does **not** by itself prove the Python implementation terminates until obligations 6–8 are established.

## 6. Proposed theorem sequence

Suggested Lean declarations, subject to repository naming conventions:

- `dfsSubtreeBudget`
- `dfsFrameBudget`
- `dfsStateRank`
- `dfs_frame_index_lt_of_invariant`
- `dfs_step_rank_decreases`
- `dfs_reachable_rank_bounded` or a well-founded recursion theorem
- `python_dfs_loop_iteration_refines_step`
- `python_dfs_terminates`

Do not add `sorry`, `admit`, axioms, or weaken the existing invariant. Do not call the result a termination proof until the complete Python-loop correspondence and exit coverage are established.

## 7. Acceptance criteria

A formal result is accepted only when:

- `lake build --wfail` succeeds on the exact commit;
- LeanChecker succeeds;
- axiom audit is clean;
- the new termination theorem has no `sorryAx`;
- its `#print axioms` output is reviewed;
- the proof log records exact theorem names and SHA;
- finite tests include boundary values `r=0`, `n=0`, `n=1`, cursor values `-r`, `r`, and `r+1`;
- Python/Lean transition correspondence and exit coverage are separately checked.

**Current conclusion:** a concrete natural-valued ranking candidate has been derived. It is not yet a Lean theorem, not yet a proof of Python termination, and not a blind discovery result.
