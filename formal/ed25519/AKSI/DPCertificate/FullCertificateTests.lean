import AKSI.DPCertificate.FullCertificate

/-!
Kernel-checked examples for the complete typed v0 certificate contract.
These examples show the contract is inhabited by a concrete valid certificate
and that a malformed zero-weight instance cannot satisfy it.
-/

namespace AKSI.DPCertificate

private def itemA : Item := { weight := 2, value := 4 }
private def itemB : Item := { weight := 3, value := 5 }

private def sampleV0Input : DecodedV0Table := {
  schema := "aksi.knapsack.dp-certificate.v0"
  weights := [2, 3]
  values := [4, 5]
  capacity := 5
  table := [
    [0, 0, 4, 5, 5, 9],
    [0, 0, 0, 5, 5, 5],
    [0, 0, 0, 0, 0, 0]
  ]
}

private def sampleV0Certificate : DecodedV0Certificate := {
  input := sampleV0Input
  selectedIndices := [0, 1]
  claimedValue := 9
}

private theorem sampleV0Input_valid : sampleV0Input.Valid := by
  constructor
  · rfl
  constructor
  · rfl
  constructor
  · intro weight hmem
    simp only [List.mem_cons, List.mem_singleton] at hmem
    rcases hmem with h | h <;> omega
  · have hcheck :
        acceptsRecurrenceTable sampleV0Input.items 5 sampleV0Input.table = true := by
      decide
    exact acceptsRecurrenceTable_sound
      sampleV0Input.items 5 sampleV0Input.table hcheck

/-- The example JSON semantics has a concrete proof-carrying Lean inhabitant. -/
private theorem sampleV0Certificate_valid : sampleV0Certificate.Valid := by
  refine ⟨sampleV0Input_valid, [itemA, itemB], ?_, ?_, ?_, ?_, ?_⟩
  · decide
  · decide
  · decide
  · decide
  · decide

/-- The complete contract produces the shared optimality certificate. -/
example :
    ∃ verified : VerifiedCertificate sampleV0Input.items 5,
      verified.claimedValue = 9 := by
  exact decodedV0Certificate_to_verifiedCertificate
    sampleV0Certificate (by
      change sampleV0Certificate.Valid
      exact sampleV0Certificate_valid)

/-- A zero-weight input is rejected by the full-certificate boundary. -/
example (certificate : DecodedV0Certificate)
    (hzero : 0 ∈ certificate.input.weights) :
    ¬ certificate.Valid :=
  decodedV0Certificate_zeroWeight_rejected certificate hzero

end AKSI.DPCertificate
