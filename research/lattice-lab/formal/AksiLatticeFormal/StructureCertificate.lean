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
Structural conditions represented by this Lean model:
nonempty unique feature names, nonempty polynomial and observations,
nonzero coefficients, dimension agreement, unique monomials, and a
bounded declared total degree.
-/
def FinitePolynomialCertificate.WellFormed
    (certificate : FinitePolynomialCertificate) : Prop :=
  certificate.featureNames ≠ [] ∧
  certificate.featureNames.Nodup ∧
  (∀ name ∈ certificate.featureNames, name ≠ "") ∧
  certificate.terms ≠ [] ∧
  certificate.observations ≠ [] ∧
  certificate.maxDegree ≤ 6 ∧
  (∀ term ∈ certificate.terms,
    term.coefficient ≠ 0 ∧
    term.powers.length = certificate.featureNames.length ∧
    term.powers.sum ≤ certificate.maxDegree) ∧
  (certificate.terms.map fun term => term.powers).Nodup ∧
  (∀ row ∈ certificate.observations,
    row.length = certificate.featureNames.length)

/-- The finite observation claim carried by a certificate. -/
def FinitePolynomialCertificate.SoundOnObservations
    (certificate : FinitePolynomialCertificate) : Prop :=
  ∀ row ∈ certificate.observations,
    evalPolynomial certificate.terms row = 0

/--
A Boolean checker for the abstract certificate model.
The decide tactic computes the conjunction of structural validity and
exact integer evaluation over the finite observation list.
-/
def checkFinitePolynomialCertificate
    (certificate : FinitePolynomialCertificate) : Bool := by
  classical
  exact decide
    (certificate.WellFormed ∧ certificate.SoundOnObservations)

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
    ∀ row ∈ certificate.observations,
      evalPolynomial certificate.terms row = 0 :=
  (checkFinitePolynomialCertificate_sound certificate hcheck).2

end AksiLatticeFormal.StructureCertificate
