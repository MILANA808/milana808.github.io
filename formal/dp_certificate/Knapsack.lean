import Lean

/-!
AKSI DP certificate: first structural formalization of 0/1 knapsack.

This file defines the Bellman recurrence and proves that every feasible
selection of distinct input items is bounded by the DP value. It does not
yet prove that the DP value is attained by a selection, nor parse the
Python JSON certificate.
-/

namespace AKSI.DPCertificate

structure Item where
  weight : Nat
  value : Nat
deriving DecidableEq, Repr

def totalWeight : List Item → Nat
  | [] => 0
  | item :: rest => item.weight + totalWeight rest

def totalValue : List Item → Nat
  | [] => 0
  | item :: rest => item.value + totalValue rest

/-- Bellman optimum for the 0/1 knapsack suffix and remaining capacity. -/
def dp : List Item → Nat → Nat
  | [], _ => 0
  | item :: rest, capacity =>
      max (dp rest capacity)
        (if item.weight <= capacity
         then item.value + dp rest (capacity - item.weight)
         else 0)

/-- An order-preserving selection of distinct items from the input list. -/
inductive SelectedFrom : List Item → List Item → Prop
  | nil : SelectedFrom [] []
  | skip (item : Item) (rest chosen : List Item) :
      SelectedFrom rest chosen → SelectedFrom (item :: rest) chosen
  | take (item : Item) (rest chosen : List Item) :
      SelectedFrom rest chosen →
      SelectedFrom (item :: rest) (item :: chosen)

/--
Every feasible 0/1 selection has value at most the Bellman DP value.
This proves the DP value is an upper bound; attainability/witness extraction
is a separate theorem and remains future work.
-/
theorem selected_value_le_dp
    (items chosen : List Item)
    (capacity : Nat)
    (hSelected : SelectedFrom items chosen)
    (hFeasible : totalWeight chosen <= capacity) :
    totalValue chosen <= dp items capacity := by
  induction hSelected generalizing capacity with
  | nil =>
      simp [totalValue, dp]
  | skip item rest chosen h ih =>
      exact Nat.le_trans (ih capacity hFeasible) (Nat.le_max_left _ _)
  | take item rest chosen h ih =>
      simp only [totalWeight, totalValue] at hFeasible ⊢
      have hWeight : item.weight <= capacity := by omega
      have hRemaining : totalWeight chosen <= capacity - item.weight := by omega
      have hValue := ih (capacity - item.weight) hRemaining
      simp [dp, hWeight]
      calc
        item.value + totalValue chosen
            <= item.value + dp rest (capacity - item.weight) :=
              Nat.add_le_add_left hValue _
        _ <= max (dp rest capacity)
              (item.value + dp rest (capacity - item.weight)) :=
              Nat.le_max_right _ _

end AKSI.DPCertificate
