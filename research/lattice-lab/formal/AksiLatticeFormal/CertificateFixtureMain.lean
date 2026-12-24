import AksiLatticeFormal.JsonCertificate

open AksiLatticeFormal.StructureCertificate

private def checkFixture (name : String) (expected : Bool) : IO Bool := do
  let path := "../../structure-discovery/fixtures/" ++ name
  let input ← IO.FS.readFile path
  let actual := checkFinitePolynomialCertificateJson input
  if actual == expected then
    IO.println s!"PASS {name}: accepted={actual}"
    pure true
  else
    IO.eprintln s!"FAIL {name}: expected accepted={expected}, got={actual}"
    pure false

def main : IO Unit := do
  let results ← [
    checkFixture "valid.json" true,
    checkFixture "noncanonical-integer.json" false,
    checkFixture "dimension-mismatch.json" false,
    checkFixture "nonzero-residual.json" false,
    checkFixture "duplicate-key.json" false,
    checkFixture "escaped-duplicate.json" false,
    checkFixture "nested-duplicate.json" false,
    checkFixture "extra-field.json" false,
    checkFixture "exponent-degree.json" false,
    checkFixture "decimal-degree.json" false,
    checkFixture "tampered-coefficient.json" false,
    checkFixture "invalid-coefficient-string.json" false,
    checkFixture "max-degree-six.json" true,
    checkFixture "degree-seven.json" false
  ].mapM id
  if results.all id then
    IO.println "All shared certificate fixtures passed Lean parsing and checking."
  else
    throw <| IO.Error.userError "Lean certificate fixture verification failed"
