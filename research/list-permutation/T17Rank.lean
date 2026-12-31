import Mathlib

namespace AksiT17Rank

/-- Four concrete transition rows selected by the deterministic T17 training run. -/
def rows : List (List Int) :=
  [[0,1,-1,0,-3,3], [0,2,-2,0,-4,4],
   [1,-1,0,-3,3,0], [2,-2,0,-4,4,0]]

def dot (row coeff : List Int) : Int :=
  (List.zipWith (· * ·) row coeff).sum

def sumCoefficients : List Int := [1,1,1,0,0,0]
def squareSumCoefficients : List Int := [0,0,0,1,1,1]

/-- Every integer coefficient vector annihilating all four rows has
    equal linear coefficients and equal square coefficients. -/
theorem kernel_rows_imply_coordinates (a b c d e f : Int)
    (h : rows.all (fun row => dot row [a,b,c,d,e,f] == 0) = true) :
    a = b ∧ b = c ∧ d = e ∧ e = f := by
  simp [rows, dot] at h
  omega

/-- Conversely, every vector with this coordinate shape annihilates the rows. -/
theorem kernel_converse (a d : Int) :
    rows.all (fun row => dot row [a,a,a,d,d,d] == 0) = true := by
  simp [rows, dot]

theorem sum_coefficients_in_kernel :
    rows.all (fun row => dot row sumCoefficients == 0) = true := by
  decide

theorem square_sum_coefficients_in_kernel :
    rows.all (fun row => dot row squareSumCoefficients == 0) = true := by
  decide

/-- The two canonical coefficient directions are independent over integers. -/
theorem basis_independent (a d : Int)
    (h : [a,a,a,d,d,d] = [0,0,0,0,0,0]) : a = 0 ∧ d = 0 := by
  simp at h
  exact h

#print axioms kernel_rows_imply_coordinates
#print axioms kernel_converse
#print axioms sum_coefficients_in_kernel
#print axioms square_sum_coefficients_in_kernel
#print axioms basis_independent

end AksiT17Rank
