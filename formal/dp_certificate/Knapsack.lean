import Lean

/-!
AKSI DP certificate: first structural formalization of 0/1 knapsack.

This file defines the Bellman recurrence and proves both the upper-bound
property and attainability: the DP value is exactly the maximum over all
feasible order-preserving selections of distinct input items.

The proof-carrying VerifiedCertificate structure is a mathematical interface.
It is NOT a parser for the Python JSON format, and no theorem here currently
proves that the executable Python checker establishes its fields. That
cross-language checker-soundness theorem remains future work.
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
The file proves both the upper-bound property and existence of a feasible
selection attaining the DP value. Python-certificate parsing and correspondence
with the executable Python implementation remain future work.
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

/--
For every item list and capacity, the Bellman DP value is attained by
some order-preserving selection of distinct input items.
-/
theorem exists_selection_attaining_dp
    (items : List Item) :
    ∀ capacity, ∃ chosen : List Item,
      SelectedFrom items chosen ∧
      totalWeight chosen <= capacity ∧
      totalValue chosen = dp items capacity := by
  induction items with
  | nil =>
      intro capacity
      refine ⟨[], SelectedFrom.nil, ?_, ?_⟩ <;> simp [totalWeight, totalValue, dp]
  | cons item rest ih =>
      intro capacity
      by_cases hWeight : item.weight <= capacity
      · by_cases hTake :
            dp rest capacity <= item.value + dp rest (capacity - item.weight)
        · obtain ⟨chosen, hSelected, hFeasible, hValue⟩ :=
            ih (capacity - item.weight)
          have hDP :
              dp (item :: rest) capacity =
                item.value + dp rest (capacity - item.weight) := by
            simp [dp, hWeight, Nat.max_eq_right hTake]
          refine ⟨item :: chosen,
            SelectedFrom.take item rest chosen hSelected, ?_, ?_⟩
          · simp only [totalWeight]
            omega
          · simp only [totalValue]
            rw [hValue, hDP]
        · have hSkip :
              item.value + dp rest (capacity - item.weight) <=
                dp rest capacity := by
            omega
          obtain ⟨chosen, hSelected, hFeasible, hValue⟩ := ih capacity
          have hDP :
              dp (item :: rest) capacity = dp rest capacity := by
            simp [dp, hWeight, Nat.max_eq_left hSkip]
          refine ⟨chosen,
            SelectedFrom.skip item rest chosen hSelected, hFeasible, ?_⟩
          rw [hValue, hDP]
      · obtain ⟨chosen, hSelected, hFeasible, hValue⟩ := ih capacity
        refine ⟨chosen,
          SelectedFrom.skip item rest chosen hSelected, hFeasible, ?_⟩
        simpa [dp, hWeight] using hValue

/--
Together, the upper-bound and attainability theorems characterize the
Bellman DP value as the maximum value of a feasible 0/1 selection.
-/
theorem dp_is_exact_optimum
    (items : List Item)
    (capacity : Nat) :
    (∃ chosen : List Item,
      SelectedFrom items chosen ∧
      totalWeight chosen <= capacity ∧
      totalValue chosen = dp items capacity) ∧
    (∀ chosen : List Item,
      SelectedFrom items chosen →
      totalWeight chosen <= capacity →
      totalValue chosen <= dp items capacity) := by
  constructor
  · exact exists_selection_attaining_dp items capacity
  · intro chosen hSelected hFeasible
    exact selected_value_le_dp items chosen capacity hSelected hFeasible


/--
A proof-carrying certificate at the mathematical interface: it contains a
selected witness and a claimed value, together with proofs that the witness
is feasible and that the claim equals the Bellman DP value.

This is not yet a JSON parser or a proof that the Python checker establishes
these fields. Those interoperability obligations are deliberately separate.
-/
structure VerifiedCertificate (items : List Item) (capacity : Nat) where
  chosen : List Item
  claimedValue : Nat
  selected : SelectedFrom items chosen
  feasible : totalWeight chosen <= capacity
  claim_matches_dp : claimedValue = dp items capacity
  witness_matches_claim : totalValue chosen = claimedValue

/-- A certificate satisfying the formal interface carries an optimal witness. -/
theorem verified_certificate_is_optimal
    (items : List Item)
    (capacity : Nat)
    (certificate : VerifiedCertificate items capacity) :
    totalValue certificate.chosen = dp items capacity ∧
    ∀ alternative : List Item,
      SelectedFrom items alternative →
      totalWeight alternative <= capacity →
      totalValue alternative <= totalValue certificate.chosen := by
  have hClaim :
      totalValue certificate.chosen = dp items capacity :=
    certificate.witness_matches_claim.trans certificate.claim_matches_dp
  constructor
  · exact hClaim
  · intro alternative hSelected hFeasible
    calc
      totalValue alternative <= dp items capacity :=
        selected_value_le_dp items alternative capacity hSelected hFeasible
      _ = totalValue certificate.chosen := hClaim.symm

end AKSI.DPCertificate
