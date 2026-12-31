import Mathlib

namespace AksiT17Rank

/-- Four independent transition rows from the deterministic T17 experiment. -/
def rows : List (List Int) :=
  [[0,1,-1,0,-3,3], [0,2,-2,0,-4,4],
   [1,-1,0,-3,3,0], [2,-2,0,-4,4,0]]

def dot (row coeff : List Int) : Int :=
  (List.zipWith (· * ·) row coeff).sum

/-- The two displayed vectors are a basis of the rational or integer
    nullspace in the following coordinate sense (over integers here). -/
theorem kernel_coordinates (a b c d e f : Int)
    (h₁ : b - c - 3*e + 3*f = 0)
    (h₂ : 2*b - 2*c - 4*e + 4*f = 0)
    (h₃ : a - b - 3*d + 3*e = 0)
    (h₄ : 2*a - 2*b - 4*d + 4*e = 0) :
    a = b ∧ b = c ∧ d = e ∧ e = f := by
  omega

theorem kernel_converse (a d : Int) :
    rows.all (fun row => dot row [a,a,a,d,d,d] == 0) = true := by
  simp [rows, dot] <;> omega

theorem basis_independent (a d : Int)
    (h : [a,a,a,d,d,d] = [0,0,0,0,0,0]) : a = 0 ∧ d = 0 := by
  simp at h
  exact h

#print axioms kernel_coordinates
#print axioms kernel_converse
#print axioms basis_independent
end AksiT17Rank
