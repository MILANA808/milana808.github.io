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
Computable structural predicate. Every quantification over certificate
lists is expressed with List.all, so the checker does not require
Classical.propDecidable.
-/
def FinitePolynomialCertificate.WellFormed
    (certificate : FinitePolynomialCertificate) : Prop :=
  (certificate.featureNames != []) = true ∧
  (decide certificate.featureNames.Nodup) = true ∧
  certificate.featureNames.all (fun name => name != "") = true ∧
  (certificate.terms != []) = true ∧
  (certificate.observations != []) = true ∧
  (decide (certificate.maxDegree ≤ 6)) = true ∧
  certificate.terms.all (fun term =>
    term.coefficient != 0 &&
    decide (term.powers.length = certificate.featureNames.length) &&
    decide (term.powers.sum ≤ certificate.maxDegree)) = true ∧
  (decide ((certificate.terms.map fun term => term.powers).Nodup)) = true ∧
  certificate.observations.all (fun row =>
    decide (row.length = certificate.featureNames.length)) = true

/-- The finite observation claim carried by a certificate. -/
def FinitePolynomialCertificate.SoundOnObservations
    (certificate : FinitePolynomialCertificate) : Prop :=
  certificate.observations.all (fun row =>
    evalPolynomial certificate.terms row == 0) = true

/--
A computable Boolean checker for the abstract certificate model.
It evaluates structural conditions and exact integer polynomial values
over the finite observation list.
-/
def checkFinitePolynomialCertificate
    (certificate : FinitePolynomialCertificate) : Bool :=
  decide (certificate.WellFormed ∧ certificate.SoundOnObservations)

/--
Main finite soundness theorem: if the formal checker accepts, then the
certificate is well-formed and its polynomial evaluates to zero on every
observation explicitly contained in the certificate.
-/
theorem checkFinitePolynomialCertificate_sound
    (certificate : FinitePolynomialCertificate)
    (hcheck : checkFinitePolynomialCertificate certificate = true) :
    certificate.WellFormed ∧ certificate.SoundOnObservations := by
  unfold checkFinitePolynomialCertificate at hcheck
  exact of_decide_eq_true hcheck

/-- Projection of the main theorem to the finite mathematical claim. -/
theorem accepted_certificate_vanishes_on_listed_observations
    (certificate : FinitePolynomialCertificate)
    (hcheck : checkFinitePolynomialCertificate certificate = true) :
    certificate.observations.all (fun row =>
      evalPolynomial certificate.terms row == 0) = true :=
  (checkFinitePolynomialCertificate_sound certificate hcheck).2

end AksiLatticeFormal.StructureCertificate
