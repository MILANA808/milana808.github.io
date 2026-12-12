import Lean
import AKSI.DPCertificate.Core

/-!
AKSI DP independent Lean result checker.

This checker independently recomputes the Bellman optimum, resolves a submitted
list of zero-based item indices against the input, requires strictly increasing
indices (therefore no duplicates and preserved input order), and checks the
resolved witness's feasibility and value.

Soundness is proved below. The separate JsonBoundary module parses the strict
canonical v0 JSON envelope and validates its supplied DP table. This checker
still recomputes the optimum in O(n * capacity); it is a correctness baseline,
not a compact-certificate speedup.
-/

open AKSI.DPCertificate

namespace AKSI.DPIndependentChecker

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
      have hSelected := resolveIndices_selectedFrom items indices chosen hResolved
      exact ⟨hClaim', chosen, rfl, hSelected, hOrdered',
        hWitness'.1, hWitness'.2⟩


/--
An accepted executable Lean checker result constructs the shared
proof-carrying certificate interface. This is the formal bridge between the
index-based checker and the mathematical optimality development.
-/
theorem checkCertificate_to_verifiedCertificate
    (items : List Item)
    (capacity claimed : Nat)
    (indices : List Nat)
    (hAccepted : checkCertificate items capacity claimed indices = true) :
    ∃ certificate : VerifiedCertificate items capacity,
      certificate.claimedValue = claimed := by
  rcases checkCertificate_sound items capacity claimed indices hAccepted with
    ⟨hClaim, chosen, _hResolved, hSelected, _hOrdered, hFeasible, hValue⟩
  refine ⟨{
    chosen := chosen
    claimedValue := claimed
    selected := hSelected
    feasible := hFeasible
    claim_matches_dp := hClaim
    witness_matches_claim := hValue
  }, rfl⟩

end AKSI.DPIndependentChecker
