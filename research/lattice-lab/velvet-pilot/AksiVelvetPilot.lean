import Velvet
import Mathlib

/-!
# AKSI Velvet pilot

This isolated package checks whether Velvet can verify mutable stack/path
invariants using the same Lean 4.34.1 and Mathlib 4.34.1 toolchain as the
lattice formalization.

This is deliberately a small infrastructure pilot, not yet a proof of the
Python DFS implementation.
-/

namespace AksiVelvetPilot

/--
A minimal push/pop exercise for the structural invariant used by the
iterative DFS: one root frame remains on the stack, and every active path
element has exactly one corresponding non-root frame.

The two loops intentionally separate push and backtrack preservation.
-/
method stackPathRoundTrip (n : Nat)
    returns (result : Nat)
    requires precondition: True
    ensures postcondition: result = 1
do
  let mut stack : Array Nat := #[0]
  let mut path : Array Nat := #[]
  let mut i : Nat := 0

  while push_condition: i < n
    invariant push_shape: stack.size = path.size + 1
    invariant push_progress: path.size = i
    invariant push_bound: i ≤ n
    decreasing push_remaining: n - i
    done_with push_done: i = n ∧ stack.size = path.size + 1
  do
    path := path.push i
    stack := stack.push (i + 1)
    i := i + 1

  let mut j : Nat := 0
  while pop_condition: j < n
    invariant pop_shape: stack.size = path.size + 1
    invariant pop_progress: j + path.size = n
    decreasing pop_remaining: n - j
    done_with pop_done: j = n ∧ path.size = 0 ∧ stack.size = 1
  do
    path := path.pop
    stack := stack.pop
    j := j + 1

  return stack.size

prove_correct stackPathRoundTrip by
  velvet_vcgen [stackPathRoundTrip] with finish

end AksiVelvetPilot
