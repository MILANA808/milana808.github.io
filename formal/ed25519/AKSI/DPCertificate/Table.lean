import AKSI.DPCertificate.Core

/-!
A functional, capacity-indexed model of the complete suffix DP table.

Each row is a function Nat -> Nat. The final row is zero; each preceding row
is computed from the following row by the 0/1 Bellman transition. This gives
a mathematical table model independent of Python and JSON parsing.
-/

namespace AKSI.DPCertificate

abbrev DPRow := Nat → Nat

/-- Build all suffix rows, from the empty suffix back to the full input. -/
def suffixRows : List Item → List DPRow
  | [] => [fun _ => 0]
  | item :: rest =>
      let tail := suffixRows rest
      let next := tail.headD (fun _ => 0)
      (fun capacity =>
        max (next capacity)
          (if item.weight <= capacity
           then item.value + next (capacity - item.weight)
           else 0)) :: tail

/--
The first row of the recursively generated suffix table agrees with the
Bellman DP optimum at every natural-number capacity.
-/
theorem suffixRows_head_eq_dp :
    ∀ (items : List Item) (capacity : Nat),
      (suffixRows items).headD (fun _ => 0) capacity =
        dp items capacity := by
  intro items
  induction items with
  | nil =>
      intro capacity
      simp [suffixRows, dp]
  | cons item rest ih =>
      intro capacity
      simp [suffixRows, dp, ih]

/-- The base suffix table consists of exactly one all-zero row. -/
theorem suffixRows_empty :
    suffixRows ([] : List Item) = [fun _ => 0] := by
  rfl

/--
For a nonempty suffix, the generated table consists of its Bellman row
followed by the complete table for the remaining suffix.
-/
theorem suffixRows_cons (item : Item) (rest : List Item) :
    suffixRows (item :: rest) =
      (fun capacity =>
        max ((suffixRows rest).headD (fun _ => 0) capacity)
          (if item.weight <= capacity
           then item.value +
             (suffixRows rest).headD (fun _ => 0)
               (capacity - item.weight)
           else 0)) :: suffixRows rest := by
  rfl

end AKSI.DPCertificate
