# T7.11 concrete Python DFS semantic audit

Base A2 SHA: `1dbbd7d430aff9fc153331961d0cdf64c0e7c657`.

## Concrete Python loop

The implementation in `research/lattice-lab/signed_sum_solver.py` has the following exact operational structure:

1. Validate and freeze the weights, radius, scale, and moduli. Build suffix capacity, suffix GCD, and per-modulus residue tables.
2. Build the ordered initial signed target list: `[0]` when scale is zero; otherwise `[scale, -scale]`.
3. Filter the initial targets with `viable_targets(0, 0, targets)`.
4. If the viable list is empty, the search does not create a stack.
5. If weights are empty, use the separate empty-input branch. It returns `(0, ())` only if zero is viable; no DFS frame is constructed.
6. Otherwise initialize:
   - `stack = [(0, 0, viable, -radius)]`
   - `path = []`
7. Each frame is the tuple `(index, partial, candidates, next_coefficient)`. The stack is bottom-first; the active frame is `stack[-1]`.
8. If `next_coefficient > radius`, pop the frame. If a parent remains, also pop one coefficient from `path`. If no parent remains, root exhaustion ends the loop without changing the path.
9. Otherwise write the incremented cursor back to the active frame **before** calculating or checking the child:
   `stack[-1] = (index, partial, candidates, next_coefficient + 1)`.
10. The selected coefficient is the old cursor. Compute:
    - `child_index = index + 1`
    - `child_partial = partial + coefficient * weights[index]`
    - `child_viable = viable_targets(child_index, child_partial, candidates)`
11. If no candidate remains, continue; the parent cursor has already advanced.
12. If the child is terminal, scan `child_viable` in its existing order and accept the first target equal to `child_partial`. On success, break and set the result to `(target, tuple(path) + (coefficient,))`. The terminal coefficient is not appended to the mutable path.
13. If the child is nonterminal and viable, append the coefficient to `path`, then append the child frame with cursor `-radius`.
14. If a result exists, call `verify_representation` independently before returning it.

## Refinement representation

- Python stack: bottom-first list, root at the head, active frame at the tail.
- Lean stack: active-first list.
- Mapping: `pythonStackToLeanStack pythonStack = pythonStack.reverse`.
- Python push: append a child to the bottom-first stack; after reversal this is Lean cons.
- Python pop: remove the final child; after reversal this is Lean tail.
- Python advance: replace only the final frame's cursor; after reversal this is the Lean head-frame cursor update.
- Python child push: update the parent cursor first, then append child; after reversal this is `child :: updatedParent :: olderFrames`.
- Python child pop: remove active child and one final path coefficient; root exhaustion is separate and does not pop the path.
- Terminal success is an event, not an ordinary next-state transition.

## Ordering and pruning

The candidate coefficient loop is `range(-radius, radius + 1)`, so each frame visits coefficients in ascending order. Depth-first traversal over those ordered child choices yields lexicographic coefficient-vector order **provided** every viable subtree is explored in order and pruning is sound. The Python differential test currently checks the exact first returned witness against a brute-force Cartesian-product oracle. Formal first-witness correctness still requires:
- a Lean trace-order theorem for the concrete transition system;
- a proof that every rejected candidate has no completion under the exact capacity/GCD/residue conjunction;
- a proof that candidate filtering preserves original target order;
- a proof that terminal selection returns the first matching signed target in candidate order.

## Current formal boundary

Existing Lean already has:
- `DFSOperationalFrame`, `DFSOperationalState`, `pythonStackToLeanStack`;
- `DFSStep` constructors for advance, push, and non-root pop;
- separate `DFSTerminalSuccess` and `DFSRootExhaustion`;
- a unified operational invariant and preservation theorem;
- terminal witness soundness and abstract result-machine termination.

The T7.11 extension adds a distinct bottom-first Python state, Python-native transition/event relations, initial correspondence, and refinement maps. This does not by itself prove concrete Python interpreter execution, finite-trace completeness, or lexicographic first-witness correctness. Exact-head CI is required before accepting the new declarations.
