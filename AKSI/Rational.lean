import Mathlib

/-!
# AKSI rational arithmetic — reference semantics

This file formalizes the mathematical meaning of the unreduced fraction
representation used by AKSI's exact-rational engine.

Important boundary: these theorems prove the reference formulas below.
They do not yet prove that the JavaScript BigInt implementation refines
this Lean model. That correspondence is a separate verification obligation.
-/

namespace AKSI.Formal

/-- A fraction with an integer numerator and a strictly positive denominator. -/
structure Fraction where
  num : ℤ
  den : ℕ
  den_pos : 0 < den
  deriving Repr

/-- Interpret a fraction as a rational number. -/
def value (x : Fraction) : ℚ :=
  (x.num : ℚ) / (x.den : ℚ)

/-- Construct a fraction from a natural numerator and positive denominator. -/
def ofNat (n d : ℕ) (hd : 0 < d) : Fraction :=
  ⟨(n : ℤ), d, hd⟩

/-- Cross-multiplication formula for addition. Reduction is not required here. -/
def add (a b : Fraction) : Fraction :=
  ⟨a.num * (b.den : ℤ) + b.num * (a.den : ℤ),
   a.den * b.den,
   Nat.mul_pos a.den_pos b.den_pos⟩

/-- Cross-multiplication formula for subtraction. -/
def sub (a b : Fraction) : Fraction :=
  ⟨a.num * (b.den : ℤ) - b.num * (a.den : ℤ),
   a.den * b.den,
   Nat.mul_pos a.den_pos b.den_pos⟩

/-- Negation preserves the positive denominator. -/
def neg (a : Fraction) : Fraction :=
  ⟨-a.num, a.den, a.den_pos⟩

/-- Product formula for multiplication. Reduction is not required here. -/
def mul (a b : Fraction) : Fraction :=
  ⟨a.num * b.num,
   a.den * b.den,
   Nat.mul_pos a.den_pos b.den_pos⟩

/-- Natural powers preserve a positive denominator. -/
def pow (a : Fraction) (n : ℕ) : Fraction :=
  ⟨a.num ^ n, a.den ^ n, Nat.pow_pos a.den_pos n⟩

private theorem den_ne_zero (x : Fraction) : (x.den : ℚ) ≠ 0 :=
  ne_of_gt (Nat.cast_pos.mpr x.den_pos)

/-- The implemented cross-multiplication formula denotes rational addition. -/
theorem value_add (a b : Fraction) :
    value (add a b) = value a + value b := by
  simp only [value, add]
  push_cast
  field_simp [den_ne_zero a, den_ne_zero b]
  <;> ring

/-- The implemented cross-multiplication formula denotes rational subtraction. -/
theorem value_sub (a b : Fraction) :
    value (sub a b) = value a - value b := by
  simp only [value, sub]
  push_cast
  field_simp [den_ne_zero a, den_ne_zero b]
  <;> ring

/-- Negation in the fraction representation denotes rational negation. -/
theorem value_neg (a : Fraction) :
    value (neg a) = -value a := by
  simp [value, neg]

/-- The implemented numerator/denominator product denotes rational multiplication. -/
theorem value_mul (a b : Fraction) :
    value (mul a b) = value a * value b := by
  simp only [value, mul]
  push_cast
  field_simp [den_ne_zero a, den_ne_zero b]
  <;> ring

/-- Natural powers in the fraction representation denote rational powers. -/
theorem value_pow (a : Fraction) (n : ℕ) :
    value (pow a n) = value a ^ n := by
  simp [value, pow, div_pow]

/-- Concrete regression example: one third plus one sixth is exactly one half. -/
example :
    value (add (ofNat 1 3 (by decide)) (ofNat 1 6 (by decide))) =
      (1 : ℚ) / 2 := by
  norm_num [value, add, ofNat]

/-- Concrete regression example: five sixths minus one third is one half. -/
example :
    value (sub (ofNat 5 6 (by decide)) (ofNat 1 3 (by decide))) =
      (1 : ℚ) / 2 := by
  norm_num [value, sub, ofNat]

/-- Concrete regression example: the square of two thirds is four ninths. -/
example :
    value (pow (ofNat 2 3 (by decide)) 2) = (4 : ℚ) / 9 := by
  norm_num [value, pow, ofNat]

end AKSI.Formal
