import Lean

/-!
AKSI DP independent Lean certificate checker — witness-validation milestone.

The checker independently recomputes the Bellman optimum, resolves a submitted
list of zero-based item indices against the input, requires strictly increasing
indices (therefore no duplicates and preserved input order), and checks the
resolved witness's feasibility and value.

Soundness is proved below. This is still not a JSON parser and does not yet
validate a serialized DP table. The optimum is recomputed in O(n * capacity);
this is a correctness milestone, not a compact-certificate speedup.
-/

namespace AKSI.DPIndependentChecker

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

/-- Bellman recurrence mirrored from AKSI.DPCertificate.dp. -/
def dp : List Item → Nat → Nat
  | [], _ => 0
  | item :: rest, capacity =>
      max (dp rest capacity)
        (if item.weight <= capacity
         then item.value + dp rest (capacity - item.weight)
         else 0)

/-- Executable check of a claimed optimum. -/
def checkClaim (items : List Item) (capacity claimed : Nat) : Bool :=
  decide (claimed = dp items capacity)

/-- Acceptance implies that the claimed result is the recurrence optimum. -/
theorem checkClaim_sound
    (items : List Item)
    (capacity claimed : Nat)
    (hAccepted : checkClaim items capacity claimed = true) :
    claimed = dp items capacity := by
  simp [checkClaim] at hAccepted
  exact hAccepted

/-- The correct recurrence value is always accepted. -/
theorem checkClaim_complete
    (items : List Item)
    (capacity : Nat) :
    checkClaim items capacity (dp items capacity) = true := by
  simp [checkClaim]

/--
Resolve zero-based indices to the corresponding input items.
An out-of-range index causes rejection (none).
-/
/-- Order-preserving selection relation, matching the DP formalization. -/
inductive SelectedFrom : List Item → List Item → Prop
  | nil : SelectedFrom [] []
  | skip (item : Item) (rest chosen : List Item) :
      SelectedFrom rest chosen → SelectedFrom (item :: rest) chosen
  | take (item : Item) (rest chosen : List Item) :
      SelectedFrom rest chosen →
      SelectedFrom (item :: rest) (item :: chosen)

/--
Resolve absolute zero-based indices while scanning the input exactly once.
After consuming an input item, decrement all remaining offsets. For a valid
strictly increasing index list this selects precisely those original positions.
-/
def resolveIndices : List Item → List Nat → Option (List Item)
  | _, [] => some []
  | [], _ :: _ => none
  | item :: rest, index :: indices =>
      if index = 0 then
        match resolveIndices rest (indices.map (fun i => i - 1)) with
        | some chosen => some (item :: chosen)
        | none => none
      else
        resolveIndices rest ((index - 1) :: indices.map (fun i => i - 1))

/--
Any successfully resolved index sequence is an order-preserving selection
from the input. The checker separately requires strict index ordering, which
gives the absolute-index interpretation and excludes duplicate positions.
-/
theorem resolveIndices_selectedFrom
    (items : List Item)
    (indices : List Nat)
    (chosen : List Item)
    (hResolved : resolveIndices items indices = some chosen) :
    SelectedFrom items chosen := by
  induction items generalizing indices chosen with
  | nil =>
      cases indices with
      | nil =>
          simp [resolveIndices] at hResolved
          subst chosen
          exact SelectedFrom.nil
      | cons index rest =>
          simp [resolveIndices] at hResolved
  | cons item rest ih =>
      cases indices with
      | nil =>
          have hRest : resolveIndices rest [] = some [] := by
            simp [resolveIndices]
          simp [resolveIndices] at hResolved
          subst chosen
          exact SelectedFrom.skip item rest [] (ih [] [] hRest)
      | cons index indices =>
          by_cases hZero : index = 0
          · subst index
            simp only [resolveIndices, if_pos rfl] at hResolved
            cases hTail : resolveIndices rest (indices.map (fun i => i - 1)) with
            | none =>
                simp [hTail] at hResolved
            | some tail =>
                simp [hTail] at hResolved
                subst chosen
                exact SelectedFrom.take item rest tail
                  (ih (indices.map (fun i => i - 1)) tail hTail)
          · simp only [resolveIndices, if_neg hZero] at hResolved
            cases hTail : resolveIndices rest
                ((index - 1) :: indices.map (fun i => i - 1)) with
            | none =>
                simp [hTail] at hResolved
            | some tail =>
                simp [hTail] at hResolved
                subst chosen
                exact SelectedFrom.skip item rest tail
                  (ih ((index - 1) :: indices.map (fun i => i - 1)) tail hTail)

/--
Check the optimum claim and a concrete witness. Pairwise strict ordering
requires every earlier index to be smaller than every later index.
-/
def checkCertificate
    (items : List Item)
    (capacity claimed : Nat)
    (indices : List Nat) : Bool :=
  checkClaim items capacity claimed &&
    decide (List.Pairwise (fun left right => left < right) indices) &&
    match resolveIndices items indices with
    | none => false
    | some chosen =>
        decide (totalWeight chosen <= capacity ∧ totalValue chosen = claimed)

/--
If the checker accepts, the claim equals the Bellman optimum and the indices
resolve to an ordered, feasible witness whose value equals the claim.
-/
theorem checkCertificate_sound
    (items : List Item)
    (capacity claimed : Nat)
    (indices : List Nat)
    (hAccepted : checkCertificate items capacity claimed indices = true) :
    claimed = dp items capacity ∧
      ∃ chosen,
        resolveIndices items indices = some chosen ∧
        SelectedFrom items chosen ∧
        List.Pairwise (fun left right => left < right) indices ∧
        totalWeight chosen <= capacity ∧
        totalValue chosen = claimed := by
  unfold checkCertificate at hAccepted
  simp only [Bool.and_eq_true] at hAccepted
  rcases hAccepted with ⟨hFirst, hWitness⟩
  rcases hFirst with ⟨hClaim, hOrdered⟩
  have hClaim' := checkClaim_sound items capacity claimed hClaim
  have hOrdered' :
      List.Pairwise (fun left right => left < right) indices :=
    of_decide_eq_true hOrdered
  cases hResolved : resolveIndices items indices with
  | none =>
      simp only [hResolved] at hWitness
      cases hWitness
  | some chosen =>
      simp only [hResolved] at hWitness
      have hWitness' :
          totalWeight chosen <= capacity ∧ totalValue chosen = claimed :=
        of_decide_eq_true hWitness
      have hSelected := resolveIndices_selectedFrom items indices chosen
        (by simpa [hResolved] using rfl)
      exact ⟨hClaim', chosen, hResolved, hSelected, hOrdered',
        hWitness'.1, hWitness'.2⟩

end AKSI.DPIndependentChecker
