import Lean
import «Knapsack»

/-!
AKSI DP independent Lean result checker — first executable milestone.

The checker recomputes the mathematical DP value in Lean and compares it
with the claimed result. Its soundness theorem is proved below.

Important boundary:
* this checker does not parse JSON;
* it does not yet validate the Python table or selected-index witness;
* it recomputes DP, so it is an independent reference checker, not a
  faster certificate verifier;
* its current work is O(n * capacity).

The next step is to verify the serialized table recurrence and witness
without recomputing the full optimization problem.
-/

namespace AKSI.DPCertificate

/-- Executable check that a claimed optimum equals the Lean DP result. -/
def checkClaim (items : List Item) (capacity claimed : Nat) : Bool :=
  decide (claimed = dp items capacity)

/-- Soundness: acceptance implies the claimed value is the DP optimum. -/
theorem checkClaim_sound
    (items : List Item)
    (capacity claimed : Nat)
    (hAccepted : checkClaim items capacity claimed = true) :
    claimed = dp items capacity := by
  simp [checkClaim] at hAccepted
  exact hAccepted

/-- Completeness: the mathematically correct DP value is always accepted. -/
theorem checkClaim_complete
    (items : List Item)
    (capacity : Nat) :
    checkClaim items capacity (dp items capacity) = true := by
  simp [checkClaim]

end AKSI.DPCertificate
