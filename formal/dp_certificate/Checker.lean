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
def resolveIndices : List Item → List Nat → Option (List Item)
  | _, [] => some []
  | items, index :: rest =>
      match items[index]?, resolveIndices items rest with
      | some item, some chosen => some (item :: chosen)
      | _, _ => none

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
        List.Pairwise (fun left right => left < right) indices ∧
        totalWeight chosen <= capacity ∧
        totalValue chosen = claimed := by
  unfold checkCertificate at hAccepted
  simp only [Bool.and_eq_true] at hAccepted
  rcases hAccepted with ⟨hFirst, hWitness⟩
  simp only [Bool.and_eq_true] at hFirst
  rcases hFirst with ⟨hClaim, hOrdered⟩
  have hClaim' := checkClaim_sound items capacity claimed hClaim
  have hOrdered' :
      List.Pairwise (fun left right => left < right) indices :=
    of_decide_eq_true hOrdered
  cases hResolved : resolveIndices items indices with
  | none =>
      simp [hResolved] at hWitness
  | some chosen =>
      simp [hResolved] at hWitness
      have hWitness' :
          totalWeight chosen <= capacity ∧ totalValue chosen = claimed :=
        of_decide_eq_true hWitness
      exact ⟨hClaim', chosen, hResolved, hOrdered',
        hWitness'.1, hWitness'.2⟩

end AKSI.DPIndependentChecker
