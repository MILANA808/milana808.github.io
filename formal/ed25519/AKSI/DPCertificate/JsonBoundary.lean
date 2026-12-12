import Lean
import AKSI.DPCertificate.FullCertificate

/-!
Strict canonical JSON decoder for the AKSI knapsack certificate v0 envelope.

Lean's general Json parser stores object members in a map and therefore
collapses duplicate keys. This boundary accepts only the canonical compact
serialization emitted by the Python v0 serializer, which orders object keys
descending. Re-serializing the parsed value and requiring byte-for-byte
equality rejects duplicate keys, unknown/noncanonical representations,
alternate number spellings, and whitespace variants before projecting fields
into typed Lean values.

This module decodes JSON bytes into the parser-neutral typed contract. The
mathematical validity proof remains a separate step.
-/

open Lean
namespace AKSI.DPCertificate.JsonBoundary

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

/-- Boolean convenience wrapper for untrusted serialized input. -/
def acceptsV0Json (payload : String) : Bool :=
  match decodeV0Certificate payload with
  | .ok _ => true
  | .error _ => false

end AKSI.DPCertificate.JsonBoundary
