import Lean
import AKSI.DPCertificate.FullCertificate

/-!
Strict canonical JSON decoder and proof-backed acceptance boundary for the
AKSI knapsack certificate v0 envelope.

Lean's general Json parser stores object members in a map and therefore
collapses duplicate keys. This boundary accepts only the canonical compact
serialization emitted by the Python v0 serializer, which orders object keys
descending. Re-serializing the parsed value and requiring byte-for-byte
equality rejects duplicate keys, unknown/noncanonical representations,
alternate number spellings, and whitespace variants before projecting fields
into typed Lean values.

The final Boolean acceptance predicate is sound for DecodedV0Certificate.Valid.
-/

open Lean
namespace AKSI.DPCertificate.JsonBoundary

/-- Conservative resource bounds for untrusted serialized certificates. -/
def maxPayloadBytes : Nat := 8 * 1024 * 1024
def maxItems : Nat := 128
def maxCapacity : Nat := 4096
def maxTableCells : Nat := 500_000

private def objectFieldCount (value : Json) : Except String Nat := do
  let fields ← value.getObj?
  pure <| fields.fold (init := 0) fun count _ _ => count + 1

private def getNatList (value : Json) : Except String (List Nat) := do
  let values ← value.getArr?
  values.toList.mapM fun element => element.getNat?

private def getNatMatrix (value : Json) : Except String (List (List Nat)) := do
  let rows ← value.getArr?
  rows.toList.mapM getNatList

/-- Decode a canonical v0 JSON envelope into the full typed certificate. -/
def decodeV0Certificate (payload : String) : Except String DecodedV0Certificate := do
  if payload.utf8ByteSize > maxPayloadBytes then
    throw "payload exceeds maximum byte size"
  let json ← Json.parse payload
  if Json.compress json != payload then
    throw "non-canonical JSON (duplicate keys or non-canonical encoding)"
  if (← objectFieldCount json) != 5 then
    throw "certificate object must contain exactly five fields"
  let schema ← (← json.getObjVal? "schema").getStr?
  let instanceJson ← json.getObjVal? "instance"
  if (← objectFieldCount instanceJson) != 3 then
    throw "instance object must contain exactly three fields"
  let weights ← getNatList (← instanceJson.getObjVal? "weights")
  let values ← getNatList (← instanceJson.getObjVal? "values")
  let capacity ← (← instanceJson.getObjVal? "capacity").getNat?
  if weights.length > maxItems then
    throw "item count exceeds maximum"
  if capacity > maxCapacity then
    throw "capacity exceeds maximum"
  if (weights.length + 1) * (capacity + 1) > maxTableCells then
    throw "DP table exceeds maximum cell count"
  let table ← getNatMatrix (← json.getObjVal? "table")
  let selectedIndices ← getNatList (← json.getObjVal? "selected_indices")
  let claimedValue ← (← json.getObjVal? "claimed_value").getNat?
  pure {
    input := {
      schema := schema
      weights := weights
      values := values
      capacity := capacity
      table := table
    }
    selectedIndices := selectedIndices
    claimedValue := claimedValue
  }

/-- Boolean validation of the schema, parallel arrays, weights, and DP table. -/
def acceptsV0Input (input : DecodedV0Table) : Bool :=
  decide (input.schema = "aksi.knapsack.dp-certificate.v0") &&
  decide (input.weights.length = input.values.length) &&
  decide (∀ weight, weight ∈ input.weights → 0 < weight) &&
  acceptsRecurrenceTable input.items input.capacity input.table

/-- Acceptance of the input portion implies its complete Lean validity contract. -/
theorem acceptsV0Input_sound (input : DecodedV0Table)
    (h : acceptsV0Input input = true) : input.Valid := by
  unfold acceptsV0Input at h
  simp only [Bool.and_eq_true] at h
  rcases h with ⟨⟨⟨hschema, hlength⟩, hpositive⟩, htable⟩
  exact ⟨of_decide_eq_true hschema, of_decide_eq_true hlength,
    of_decide_eq_true hpositive,
    acceptsRecurrenceTable_sound input.items input.capacity input.table htable⟩

/-- Boolean validation of the selected-index witness and claimed value. -/
def acceptsV0Witness (certificate : DecodedV0Certificate) : Bool :=
  if certificate.selectedIndices.length > certificate.input.items.length then
    false
  else
    match resolveV0Indices certificate.input.items certificate.selectedIndices with
    | none => false
    | some chosen =>
      decide (List.Pairwise (fun left right => left < right)
        certificate.selectedIndices) &&
      decide (
        totalWeight chosen ≤ certificate.input.capacity ∧
        totalValue chosen = certificate.claimedValue ∧
        (certificate.input.table.headD []).getD
          certificate.input.capacity 0 = certificate.claimedValue
      )

/-- Accepted witness fields yield exactly the existential witness in Valid. -/
theorem acceptsV0Witness_sound (certificate : DecodedV0Certificate)
    (h : acceptsV0Witness certificate = true) :
    ∃ chosen,
      resolveV0Indices certificate.input.items certificate.selectedIndices =
        some chosen ∧
      List.Pairwise (fun left right => left < right)
        certificate.selectedIndices ∧
      totalWeight chosen ≤ certificate.input.capacity ∧
      totalValue chosen = certificate.claimedValue ∧
      (certificate.input.table.headD []).getD
        certificate.input.capacity 0 = certificate.claimedValue := by
  unfold acceptsV0Witness at h
  by_cases hlength : certificate.selectedIndices.length > certificate.input.items.length
  · simp [hlength] at h
  · simp [hlength] at h
    cases hresolve : resolveV0Indices
        certificate.input.items certificate.selectedIndices with
    | none =>
        simp [hresolve] at h
    | some chosen =>
        simp only [hresolve, Bool.and_eq_true] at h
        rcases h with ⟨hordered, hweight, hvalue, htable⟩
        have htable' :
            (certificate.input.table.headD []).getD
              certificate.input.capacity 0 = certificate.claimedValue := by
          simpa using of_decide_eq_true htable
        exact ⟨chosen, rfl, of_decide_eq_true hordered,
          of_decide_eq_true hweight, of_decide_eq_true hvalue, htable'⟩

/-- Full typed acceptance is sound for the complete certificate contract. -/
def acceptsTypedV0Certificate (certificate : DecodedV0Certificate) : Bool :=
  acceptsV0Input certificate.input && acceptsV0Witness certificate

theorem acceptsTypedV0Certificate_sound (certificate : DecodedV0Certificate)
    (h : acceptsTypedV0Certificate certificate = true) :
    certificate.Valid := by
  unfold acceptsTypedV0Certificate at h
  simp only [Bool.and_eq_true] at h
  rcases h with ⟨hinput, hwitness⟩
  exact ⟨acceptsV0Input_sound certificate.input hinput,
    acceptsV0Witness_sound certificate hwitness⟩

/-- Parse and mathematically validate a canonical serialized v0 certificate. -/
def acceptsV0Json (payload : String) : Bool :=
  match decodeV0Certificate payload with
  | .ok certificate => acceptsTypedV0Certificate certificate
  | .error _ => false

/-- Any accepted JSON payload decodes to a certificate satisfying Valid. -/
theorem acceptsV0Json_sound (payload : String)
    (h : acceptsV0Json payload = true) :
    ∃ certificate,
      decodeV0Certificate payload = .ok certificate ∧
      certificate.Valid := by
  unfold acceptsV0Json at h
  cases hdecode : decodeV0Certificate payload with
  | error message =>
      simp [hdecode] at h
  | ok certificate =>
      simp [hdecode] at h
      exact ⟨certificate, rfl,
        acceptsTypedV0Certificate_sound certificate h⟩

end AKSI.DPCertificate.JsonBoundary
