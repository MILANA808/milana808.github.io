import Lean

/-!
AKSI DP independent Lean result checker — first executable milestone.

This module is self-contained so CI compiles it independently of the research
model file. It mirrors the Bellman recurrence in Knapsack.lean and checks a
claimed optimum by recomputing that recurrence in Lean.

Soundness and completeness are proved below. This is intentionally a small
independent reference checker, not yet a verifier for the Python table.

Current limits:
* no JSON parser;
* no table-cell or selected-index witness validation;
* recomputes DP in O(n * capacity), rather than validating a compact proof.
-/

namespace AKSI.DPIndependentChecker

structure Item where
  weight : Nat
  value : Nat
deriving DecidableEq, Repr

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

end AKSI.DPIndependentChecker
