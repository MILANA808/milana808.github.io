import AKSI.DPCertificate.DecodedV0Table

/-!
Full typed v0 certificate contract.

This module joins the decoded instance/table projection to the selected-index
witness and claimed optimum. It is intentionally parser-neutral: it accepts
a Lean value, not JSON bytes. A future decoder must construct this value and
supply the validity evidence.
-/

namespace AKSI.DPCertificate

/-- Resolve zero-based positions into an ordered list of input items. -/
def resolveV0Indices : List Item → List Nat → Option (List Item)
  | _, [] => some []
  | [], _ :: _ => none
  | item :: rest, index :: indices =>
      if index = 0 then
        match resolveV0Indices rest (indices.map (fun i => i - 1)) with
        | some chosen => some (item :: chosen)
        | none => none
      else
        resolveV0Indices rest ((index - 1) :: indices.map (fun i => i - 1))

/-- A complete decoded v0 certificate, including its witness fields. -/
structure DecodedV0Certificate where
  input : DecodedV0Table
  selectedIndices : List Nat
  claimedValue : Nat
  deriving Repr

/--
A complete validity contract. Besides the table contract, the indices must
resolve, be strictly increasing, and carry a feasible selected-item witness
whose value equals both the claim and the first-row table result.
-/
def DecodedV0Certificate.Valid (certificate : DecodedV0Certificate) : Prop :=
  certificate.input.Valid ∧
  ∃ chosen : List Item,
    resolveV0Indices certificate.input.items certificate.selectedIndices =
      some chosen ∧
    SelectedFrom certificate.input.items chosen ∧
    List.Pairwise (fun left right => left < right)
      certificate.selectedIndices ∧
    totalWeight chosen ≤ certificate.input.capacity ∧
    totalValue chosen = certificate.claimedValue ∧
    (certificate.input.table.headD []).getD
      certificate.input.capacity 0 = certificate.claimedValue

/--
Every valid decoded v0 certificate constructs the shared proof-carrying
optimality interface. This is the current formal endpoint of the typed
certificate boundary.
-/
theorem decodedV0Certificate_to_verifiedCertificate
    (certificate : DecodedV0Certificate)
    (hvalid : certificate.Valid) :
    ∃ verified : VerifiedCertificate certificate.input.items
        certificate.input.capacity,
      verified.claimedValue = certificate.claimedValue := by
  rcases hvalid with ⟨hinput, chosen, hresolved, hselected, _hordered,
    hfeasible, hwitness, htable⟩
  have htableOptimal :
      (certificate.input.table.headD []).getD
        certificate.input.capacity 0 =
        dp certificate.input.items certificate.input.capacity :=
    recurrenceTableValid_firstRow_cell
      certificate.input.items certificate.input.capacity
      certificate.input.table hinput.2.2.2
      certificate.input.capacity (Nat.le_refl _)
  have hclaim :
      certificate.claimedValue =
        dp certificate.input.items certificate.input.capacity := by
    calc
      certificate.claimedValue =
          (certificate.input.table.headD []).getD
            certificate.input.capacity 0 := htable.symm
      _ = dp certificate.input.items certificate.input.capacity := htableOptimal
  refine ⟨{
    chosen := chosen
    claimedValue := certificate.claimedValue
    selected := hselected
    feasible := hfeasible
    claim_matches_dp := hclaim
    witness_matches_claim := hwitness
  }, rfl⟩

/-- A valid full certificate cannot contain a zero-weight item. -/
theorem decodedV0Certificate_zeroWeight_rejected
    (certificate : DecodedV0Certificate)
    (hzero : 0 ∈ certificate.input.weights) :
    ¬ certificate.Valid := by
  intro hvalid
  exact zeroWeight_rejected certificate.input hzero hvalid.1

end AKSI.DPCertificate
