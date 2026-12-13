import AKSI.Rational

/-
# AKSI rational reduction — gcd invariants

This module formalizes the greatest-common-divisor facts needed by a
future canonical fraction-reduction function. It does not yet define the
reduced Fraction constructor or prove a JavaScript refinement relation.
-/

namespace AKSI.Formal

/-- The common factor used when reducing the numerator and denominator. -/
def commonFactor (x : Fraction) : ℕ :=
  Nat.gcd x.num.natAbs x.den

/-- The common factor divides the absolute numerator. -/
theorem commonFactor_dvd_num (x : Fraction) :
    commonFactor x ∣ x.num.natAbs := by
  exact Nat.gcd_dvd_left _ _

/-- The common factor divides the positive denominator. -/
theorem commonFactor_dvd_den (x : Fraction) :
    commonFactor x ∣ x.den := by
  exact Nat.gcd_dvd_right _ _

/-- Every common divisor of the absolute numerator and denominator
    divides the selected common factor. -/
theorem commonDivisor_dvd_commonFactor (x : Fraction) (d : ℕ)
    (hnum : d ∣ x.num.natAbs) (hden : d ∣ x.den) :
    d ∣ commonFactor x := by
  exact Nat.dvd_gcd hnum hden

/-- The selected common factor is strictly positive because the
    denominator of every Fraction is strictly positive. -/
theorem commonFactor_pos (x : Fraction) :
    0 < commonFactor x := by
  exact Nat.gcd_pos_of_pos_right _ x.den_pos

/-- If the numerator is zero, the greatest common divisor is the
    entire denominator. This covers the zero-fraction reduction edge case. -/
theorem commonFactor_of_num_zero (x : Fraction) (h : x.num = 0) :
    commonFactor x = x.den := by
  simp [commonFactor, h]

end AKSI.Formal
