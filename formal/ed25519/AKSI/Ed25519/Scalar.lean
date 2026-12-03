import Init

namespace AKSI.Ed25519

/-- The prime subgroup order used by Ed25519. -/
def subgroupOrder : Nat :=
  2 ^ 252 + 27742317777372353535851937790883648493

/-- A canonical scalar is represented by an integer strictly below L. -/
def CanonicalScalar (s : Nat) : Prop := s < subgroupOrder

/--
If two canonical Ed25519 scalars represent the same residue modulo L,
then they are equal as natural numbers. This rules out scalar malleability
by adding or subtracting multiples of L at the encoding layer.
-/
theorem canonicalScalar_unique
    (s t : Nat)
    (hs : CanonicalScalar s)
    (ht : CanonicalScalar t)
    (hmod : s % subgroupOrder = t % subgroupOrder) :
    s = t := by
  unfold CanonicalScalar at hs ht
  rw [Nat.mod_eq_of_lt hs, Nat.mod_eq_of_lt ht] at hmod
  exact hmod

end AKSI.Ed25519
