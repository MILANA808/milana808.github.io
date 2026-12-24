import Lean
import AksiLatticeFormal.StructureCertificate

open Lean

namespace AksiLatticeFormal.StructureCertificate

private def jsonField (json : Json) (name : String) : Except String Json :=
  json.getObjVal? name

private def jsonString (json : Json) : Except String String :=
  json.getStr?

private def jsonNat (json : Json) : Except String Nat :=
  json.getNat?

private def parseStringArray (json : Json) : Except String (List String) := do
  let values ← json.getArr?
  values.toList.mapM jsonString

private def parseNatArray (json : Json) : Except String (List Nat) := do
  let values ← json.getArr?
  values.toList.mapM jsonNat

/-- Parse only canonical base-10 integer strings; Int has arbitrary precision. -/
def parseCanonicalInteger (json : Json) : Except String Int := do
  let encoded ← json.getStr?
  match encoded.toInt? with
  | none => throw "integer string is not a base-10 integer"
  | some value =>
      if toString value == encoded then
        pure value
      else
        throw "integer string is not canonical"

private def parseTerm (json : Json) : Except String PolynomialTerm := do
  let coefficientJson ← jsonField json "coefficient"
  let coefficient ← parseCanonicalInteger coefficientJson
  let powersJson ← jsonField json "featurePowers"
  let powers ← parseNatArray powersJson
  pure { coefficient := coefficient, powers := powers }

private def parseObservation (json : Json) : Except String (List Int) := do
  let values ← json.getArr?
  values.toList.mapM parseCanonicalInteger

/--
Parse the actual v2 JSON representation. The return type carries a proof
that the decoded certificate satisfies the Lean structural predicate.
-/
def parseFinitePolynomialCertificateJson
    (input : String) :
    Except String { certificate : FinitePolynomialCertificate //
      certificate.WellFormed } := do
  let json ← Json.parse input
  let schemaJson ← jsonField json "schema"
  let schema ← jsonString schemaJson
  if schema != "aksi.finite-polynomial-invariant/v2" then
    throw "unsupported certificate schema"
  let scopeJson ← jsonField json "scope"
  let scope ← jsonString scopeJson
  if scope != "finite-observations-only" then
    throw "unsupported certificate scope"
  let namesJson ← jsonField json "featureNames"
  let featureNames ← parseStringArray namesJson
  let degreeJson ← jsonField json "maxDegree"
  let maxDegree ← jsonNat degreeJson
  let termsJson ← jsonField json "terms"
  let termsArray ← termsJson.getArr?
  let terms ← termsArray.toList.mapM parseTerm
  let observationsJson ← jsonField json "observations"
  let observationsArray ← observationsJson.getArr?
  let observations ← observationsArray.toList.mapM parseObservation
  let certificate : FinitePolynomialCertificate := {
    featureNames := featureNames
    maxDegree := maxDegree
    terms := terms
    observations := observations
  }
  if h : certificate.wellFormedBool = true then
    pure ⟨certificate, h⟩
  else
    throw "certificate violates the finite polynomial schema"

theorem parseFinitePolynomialCertificateJson_wellFormed
    (input : String)
    (certificate : { value : FinitePolynomialCertificate //
      value.WellFormed })
    (h : parseFinitePolynomialCertificateJson input = .ok certificate) :
    certificate.val.WellFormed :=
  certificate.property

/-- Parse and check a JSON certificate, returning false on every parse error. -/
def checkFinitePolynomialCertificateJson (input : String) : Bool :=
  match parseFinitePolynomialCertificateJson input with
  | .error _ => false
  | .ok certificate => checkFinitePolynomialCertificate certificate.val

theorem checkFinitePolynomialCertificateJson_sound
    (input : String)
    (h : checkFinitePolynomialCertificateJson input = true) :
    ∃ certificate : FinitePolynomialCertificate,
      parseFinitePolynomialCertificateJson input =
        .ok ⟨certificate, (parseFinitePolynomialCertificateJson_wellFormed
          input ⟨certificate, by
            cases hp : parseFinitePolynomialCertificateJson input with
            | error err => simp [hp] at h
            | ok parsed =>
                simp [checkFinitePolynomialCertificateJson, hp] at h
                exact parsed.property⟩ hp)⟩ ∧
      certificate.WellFormed ∧
      certificate.SoundOnObservations := by
  unfold checkFinitePolynomialCertificateJson at h
  cases hp : parseFinitePolynomialCertificateJson input with
  | error err =>
      simp [hp] at h
  | ok parsed =>
      simp [hp] at h
      exact ⟨parsed.val, hp, parsed.property,
        (checkFinitePolynomialCertificate_sound parsed.val h).2⟩

end AksiLatticeFormal.StructureCertificate
