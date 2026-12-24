import Mathlib

/-!
# AKSI finite polynomial certificate semantics

This module formalizes a deliberately limited claim: a well-formed
finite certificate whose exact integer polynomial evaluates to zero
on every listed observation is sound on those listed observations.

It does not establish a universal polynomial identity, validate JSON
parsing, or prove that a JavaScript implementation refines this model.
-/

namespace AksiLatticeFormal.StructureCertificate

/-- One integer-coefficient monomial. -/
structure PolynomialTerm where
  coefficient : Int
  powers : List Nat
  deriving DecidableEq, Repr

/-- A finite certificate in the abstract v2 data model. -/
structure FinitePolynomialCertificate where
  featureNames : List String
  maxDegree : Nat
  terms : List PolynomialTerm
  observations : List (List Int)
  deriving DecidableEq, Repr

/-- Exact evaluation of a monomial on an observation row. -/
def evalMonomial (row : List Int) (powers : List Nat) : Int :=
  (row.zipWith (fun value exponent => value ^ exponent) powers).prod

/-- Exact evaluation of a finite integer polynomial on one row. -/
def evalPolynomial (terms : List PolynomialTerm) (row : List Int) : Int :=
  (terms.map fun term => term.coefficient * evalMonomial row term.powers).sum

/--
Computable structural predicate. Every finite-list condition is evaluated
as Bool. Keeping this computational definition separate from its Prop
wrapper avoids asking Lean to synthesize Decidable for an opaque proposition.
-/
def FinitePolynomialCertificate.wellFormedBool
    (certificate : FinitePolynomialCertificate) : Bool :=
  (certificate.featureNames != []) &&
  decide certificate.featureNames.Nodup &&
  certificate.featureNames.all (fun name =>
    name.toList.any (fun character =>
      character != ' ' && character != '\\t' &&
      character != '\\n' && character != '\\r')) &&
  (certificate.terms != []) &&
  (certificate.observations != []) &&
  decide (certificate.maxDegree ≤ 6) &&
  decide (certificate.terms.foldl
    (fun degree term => max degree term.powers.sum) 0 = certificate.maxDegree) &&
  certificate.terms.all (fun term =>
    term.coefficient != 0 &&
    decide (term.powers.length = certificate.featureNames.length) &&
    decide (term.powers.sum ≤ certificate.maxDegree)) &&
  decide ((certificate.terms.map fun term => term.powers).Nodup) &&
  certificate.observations.all (fun row =>
    decide (row.length = certificate.featureNames.length))

/-- Proposition-level meaning of the structural Boolean predicate. -/
def FinitePolynomialCertificate.WellFormed
    (certificate : FinitePolynomialCertificate) : Prop :=
  certificate.wellFormedBool = true

/-- Boolean finite-observation check using exact integer evaluation. -/
def FinitePolynomialCertificate.soundOnObservationsBool
    (certificate : FinitePolynomialCertificate) : Bool :=
  certificate.observations.all (fun row =>
    evalPolynomial certificate.terms row == 0)

/--
Proposition-level meaning of the finite observation claim. This is stated
pointwise, rather than merely restating that the Boolean checker returned true.
-/
def FinitePolynomialCertificate.SoundOnObservations
    (certificate : FinitePolynomialCertificate) : Prop :=
  ∀ row ∈ certificate.observations,
    evalPolynomial certificate.terms row = 0

/-- Computable checker for the abstract finite certificate model. -/
def checkFinitePolynomialCertificate
    (certificate : FinitePolynomialCertificate) : Bool :=
  certificate.wellFormedBool && certificate.soundOnObservationsBool

/--
Main finite soundness theorem: if the formal checker accepts, then the
certificate is well-formed and its polynomial evaluates to zero on every
observation explicitly contained in the certificate.
-/
theorem checkFinitePolynomialCertificate_sound
    (certificate : FinitePolynomialCertificate)
    (hcheck : checkFinitePolynomialCertificate certificate = true) :
    certificate.WellFormed ∧ certificate.SoundOnObservations := by
  have hwell : certificate.wellFormedBool = true := by
    unfold checkFinitePolynomialCertificate at hcheck
    cases hw : certificate.wellFormedBool <;> simp [hw] at hcheck ⊢
  have hsound : certificate.soundOnObservationsBool = true := by
    unfold checkFinitePolynomialCertificate at hcheck
    rw [hwell] at hcheck
    simpa using hcheck
  constructor
  · exact hwell
  · intro row hrow
    have hall : certificate.observations.all
        (fun observation => evalPolynomial certificate.terms observation == 0) = true := by
      exact hsound
    have hvalue := (List.all_eq_true.mp hall) row hrow
    simpa using hvalue

/-- Projection of the main theorem to the finite mathematical claim. -/
theorem accepted_certificate_vanishes_on_listed_observations
    (certificate : FinitePolynomialCertificate)
    (hcheck : checkFinitePolynomialCertificate certificate = true) :
    ∀ row ∈ certificate.observations,
      evalPolynomial certificate.terms row = 0 :=
  (checkFinitePolynomialCertificate_sound certificate hcheck).2

end AksiLatticeFormal.StructureCertificate
