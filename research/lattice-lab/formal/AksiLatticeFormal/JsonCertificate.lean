import Lean
import AksiLatticeFormal.StructureCertificate

open Lean

namespace AksiLatticeFormal.StructureCertificate


/-- Consume a JSON string token, preserving its spelling. The full JSON parser
    separately validates the syntax; this pass only tracks object keys. -/
private partial def takeStringToken (rest : List Char) (acc : List Char) :
    Option (String × List Char) :=
  match rest with
  | [] => none
  | '"' :: tail => some (String.ofList (('"' :: acc).reverse), tail)
  | '\\' :: c :: tail => takeStringToken tail (c :: '\\' :: acc)
  | c :: tail => takeStringToken tail (c :: acc)

/-- Check decoded keys in every object before a JSON object can discard them. -/
private partial def uniqueObjectKeys (rest : List Char) (objects : List (List String)) : Bool :=
  match rest with
  | [] => objects.isEmpty
  | '{' :: tail => uniqueObjectKeys tail ([] :: objects)
  | '}' :: tail =>
      match objects with
      | [] => false
      | _ :: parents => uniqueObjectKeys tail parents
  | '"' :: tail =>
      match takeStringToken tail ['"'] with
      | none => false
      | some (token, remaining) =>
          match remaining.dropWhile Char.isWhitespace with
          | ':' :: _ =>
              match objects, Json.parse token with
              | keys :: parents, .ok keyJson =>
                  match keyJson.getStr? with
                  | .ok key =>
                      if keys.contains key then false
                      else uniqueObjectKeys remaining ((key :: keys) :: parents)
                  | .error _ => false
              | _, _ => false
          | _ => uniqueObjectKeys remaining objects
  | c :: tail =>
      if c.isDigit || c == '-' then
        if c < '0' || c > '6' then false
        else
          match tail with
          | [] => uniqueObjectKeys tail objects
          | next :: _ =>
              if next == ',' || next == ']' || next == '}' || next == ' ' || next == '\t' || next == '\r' || next == '\n' then
                uniqueObjectKeys tail objects
              else false
      else uniqueObjectKeys tail objects

private def exactJsonKeys (json : Json) (keys : List String) : Bool :=
  match json.getObj? with
  | .error _ => false
  | .ok obj => obj.toList.length == keys.length && keys.all (fun k => (json.getObjVal? k).isOk)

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
  if !exactJsonKeys json ["coefficient", "featurePowers"] then
    throw "unexpected or missing term fields"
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
  if !uniqueObjectKeys input.toList [] then
    throw "duplicate or invalid JSON object key"
  let json ← Json.parse input
  if !exactJsonKeys json ["schema", "scope", "featureNames", "maxDegree", "terms", "observations"] then
    throw "unexpected or missing certificate fields"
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
    (_h : parseFinitePolynomialCertificateJson input = .ok certificate) :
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
    ∃ parsed : { certificate : FinitePolynomialCertificate //
      certificate.WellFormed },
      parseFinitePolynomialCertificateJson input = .ok parsed ∧
      parsed.val.SoundOnObservations := by
  unfold checkFinitePolynomialCertificateJson at h
  cases hp : parseFinitePolynomialCertificateJson input with
  | error err =>
      simp [hp] at h
  | ok parsed =>
      simp [hp] at h
      exact ⟨parsed, rfl,
        (checkFinitePolynomialCertificate_sound parsed.val h).2⟩

end AksiLatticeFormal.StructureCertificate
