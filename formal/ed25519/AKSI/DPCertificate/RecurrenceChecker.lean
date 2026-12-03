import AKSI.DPCertificate.FiniteTable

/-!
Direct recurrence checker for externally supplied finite 0/1-knapsack DP
tables. Unlike the baseline TableVerifier, this module does not construct
`finiteSuffixTable` or compare the candidate against a recomputed table.
It checks each supplied row against the following row.
-/

namespace AKSI.DPCertificate

/-- The local Bellman transition between two supplied finite rows. -/
def RowTransitionHolds (item : Item) (capacity : Nat)
    (current next : List Nat) : Prop :=
  current.length = capacity + 1 /\
  next.length = capacity + 1 /\
  ∀ c : Fin (capacity + 1),
    current.getD c.val 0 =
      if item.weight ≤ c.val then
        max (next.getD c.val 0)
          (item.value + next.getD (c.val - item.weight) 0)
      else
        next.getD c.val 0

/--
A complete table invariant. Rows are consumed in lockstep with items:
each item has a current row and a following suffix row; the final row is
all zeroes. Any missing or extra rows make the proposition false.
-/
def RecurrenceTableValid : List Item → Nat → List (List Nat) → Prop
  | [], capacity, [last] =>
      last.length = capacity + 1 ∧
      ∀ c : Fin (capacity + 1), last.getD c.val 0 = 0
  | item :: rest, capacity, current :: next :: tail =>
      RowTransitionHolds item capacity current next ∧
      RecurrenceTableValid rest capacity (next :: tail)
  | _, _, _ => False

/--
Executable acceptance predicate. The proposition is decidable because all
quantification is over the finite type Fin (capacity + 1), and all data are
natural numbers and finite lists.
-/
def acceptsRecurrenceTable (items : List Item) (capacity : Nat)
    (candidate : List (List Nat)) : Bool :=
  decide (RecurrenceTableValid items capacity candidate)

/-- Acceptance by the direct checker implies the complete local invariant. -/
theorem acceptsRecurrenceTable_sound (items : List Item) (capacity : Nat)
    (candidate : List (List Nat))
    (h : acceptsRecurrenceTable items capacity candidate = true) :
    RecurrenceTableValid items capacity candidate := by
  exact of_decide_eq_true h

/-- Every table satisfying the local invariant is accepted. -/
theorem acceptsRecurrenceTable_complete (items : List Item) (capacity : Nat)
    (candidate : List (List Nat))
    (h : RecurrenceTableValid items capacity candidate) :
    acceptsRecurrenceTable items capacity candidate = true := by
  exact of_decide_eq_true h

/-- A valid terminal row has exactly capacity + 1 zero cells. -/
theorem valid_terminal_row_zero (capacity : Nat) (last : List Nat)
    (h : RecurrenceTableValid [] capacity [last]) :
    last.length = capacity + 1 ∧
      ∀ c : Fin (capacity + 1), last.getD c.val 0 = 0 := by
  simpa [RecurrenceTableValid] using h

/-- A valid one-item table satisfies its supplied Bellman transition. -/
theorem valid_one_item_transition (item : Item) (capacity : Nat)
    (current next : List Nat)
    (h : RecurrenceTableValid [item] capacity [current, next]) :
    RowTransitionHolds item capacity current next := by
  simpa [RecurrenceTableValid] using h

end AKSI.DPCertificate
