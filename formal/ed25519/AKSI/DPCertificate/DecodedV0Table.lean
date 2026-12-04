import AKSI.DPCertificate.FullTableEquality

/-!
Parser-neutral typed boundary for the instance/table portion of the v0
knapsack JSON envelope.

This module deliberately does not claim to parse JSON bytes. A future parser
must produce this record, after which the validity contract below captures
the schema, parallel-array, positive-weight, and recurrence requirements.
The selected-item witness remains a separate validation layer.
-/

namespace AKSI.DPCertificate

/-- Typed projection of the v0 instance and DP-table fields. -/
structure DecodedV0Table where
  schema : String
  weights : List Nat
  values : List Nat
  capacity : Nat
  table : List (List Nat)
  deriving Repr

/-- Pair the parallel transport arrays into the shared Lean item model. -/
def DecodedV0Table.items (input : DecodedV0Table) : List Item :=
  (input.weights.zip input.values).map fun pair =>
    { weight := pair.1, value := pair.2 }

/--
Validity contract for the decoded table projection:
exact schema identifier, equal-length arrays, strictly positive weights,
and a complete local Bellman recurrence table.
-/
def DecodedV0Table.Valid (input : DecodedV0Table) : Prop :=
  input.schema = "aksi.knapsack.dp-certificate.v0" ∧
  input.weights.length = input.values.length ∧
  (∀ weight, weight ∈ input.weights → 0 < weight) ∧
  RecurrenceTableValid input.items input.capacity input.table

/-- A valid decoded v0 table is exactly the canonical Lean suffix table. -/
theorem decodedV0Table_valid_eq_finiteSuffixTable
    (input : DecodedV0Table) (hvalid : input.Valid) :
    input.table = finiteSuffixTable input.items input.capacity := by
  exact recurrenceTableValid_eq_finiteSuffixTable
    input.items input.capacity input.table hvalid.2.2.2

/-- The boundary rejects any instance containing a zero-weight item. -/
theorem zeroWeight_rejected
    (input : DecodedV0Table)
    (hzero : 0 ∈ input.weights) :
    ¬ input.Valid := by
  intro hvalid
  have hpositive := hvalid.2.2.1 0 hzero
  omega

/-- The boundary rejects mismatched parallel weight/value arrays. -/
theorem mismatchedArrays_rejected
    (input : DecodedV0Table)
    (hmismatch : input.weights.length ≠ input.values.length) :
    ¬ input.Valid := by
  intro hvalid
  exact hmismatch hvalid.2.1

end AKSI.DPCertificate
