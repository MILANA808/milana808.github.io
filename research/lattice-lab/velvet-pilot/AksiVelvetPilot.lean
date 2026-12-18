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

/--
The DFS frame cursor visits the complete bounded coefficient alphabet in
strictly increasing order. This isolates the cursor arithmetic from the
search/pruning state: after exactly 2*radius+1 steps, the cursor is radius+1
and every candidate has been accounted for once.
-/
method coefficientCursorExhaustion (radius : Nat)
    returns (visited : Nat)
    requires precondition: True
    ensures postcondition: visited = 2 * radius + 1
do
  let mut cursor : Int := -(radius : Int)
  let mut count : Nat := 0

  for i in List.range (2 * radius + 1)
    invariant cursor_tracks: cursor = -(radius : Int) + (i : Int)
    invariant count_tracks: count = i
    done_with cursor_exhausted:
      cursor = (radius : Int) + 1 ∧ count = 2 * radius + 1
  do
    cursor := cursor + 1
    count := count + 1

  return count

prove_correct coefficientCursorExhaustion by
  velvet_vcgen [coefficientCursorExhaustion] with finish


/--
Materialize the bounded coefficient alphabet in its actual increasing
order. The invariant records the exact value at every visited position,
not merely the final counter: this rules out both omissions and duplicates
in the finite cursor sequence.
-/
method coefficientCursorSequence (radius : Nat)
    returns (visited : Array Int)
    requires precondition: True
    ensures postcondition:
      visited.size = 2 * radius + 1 ∧
      (∀ j : Nat, j < visited.size →
        visited[j]! = -(radius : Int) + (j : Int))
do
  let mut cursor : Int := -(radius : Int)
  let mut visited : Array Int := #[]
  for i in List.range (2 * radius + 1)
    invariant cursor_tracks: cursor = -(radius : Int) + (i : Int)
    invariant visited_size: visited.size = i
    invariant visited_order:
      ∀ j : Nat, j < i →
        visited[j]! = -(radius : Int) + (j : Int)
    done_with sequence_complete:
      cursor = (radius : Int) + 1 ∧
      visited.size = 2 * radius + 1 ∧
      (∀ j : Nat, j < visited.size →
        visited[j]! = -(radius : Int) + (j : Int))
  do
    visited := visited.push cursor
    cursor := cursor + 1
  return visited

prove_correct coefficientCursorSequence by
  velvet_vcgen [coefficientCursorSequence] with finish


end AksiVelvetPilot
