import Mathlib

namespace AksiT17

def squareSum (xs : List Int) : Int := (xs.map (fun x => x * x)).sum

/-- One adjacent swap, with arbitrary prefix and suffix. -/
def AdjacentSwap (xs ys : List Int) : Prop :=
  ∃ pre a b post, xs = pre ++ a :: b :: post ∧ ys = pre ++ b :: a :: post

theorem adjacent_sum {xs ys : List Int} (h : AdjacentSwap xs ys) :
    xs.sum = ys.sum := by
  rcases h with ⟨pre, a, b, post, rfl, rfl⟩
  simp only [List.sum_append, List.sum_cons]
  ring

theorem adjacent_squareSum {xs ys : List Int} (h : AdjacentSwap xs ys) :
    squareSum xs = squareSum ys := by
  rcases h with ⟨pre, a, b, post, rfl, rfl⟩
  simp only [squareSum, List.map_append, List.map_cons, List.sum_append, List.sum_cons]
  ring

inductive SwapPath : List Int → List Int → Prop
  | refl (xs : List Int) : SwapPath xs xs
  | step {xs ys zs : List Int} : AdjacentSwap xs ys → SwapPath ys zs → SwapPath xs zs

theorem path_sum {xs ys : List Int} (h : SwapPath xs ys) : xs.sum = ys.sum := by
  induction h with
  | refl xs => rfl
  | step h _ ih => exact (adjacent_sum h).trans ih

theorem path_squareSum {xs ys : List Int} (h : SwapPath xs ys) :
    squareSum xs = squareSum ys := by
  induction h with
  | refl xs => rfl
  | step h _ ih => exact (adjacent_squareSum h).trans ih

/-- The exact feature order used by the runtime T17 discovery experiment:
    the three positions followed by their squares. -/
def t17FeatureVector (xs : List Int) : List Int :=
  xs ++ xs.map (fun x => x * x)

def t17CandidateValue (coefficients xs : List Int) : Int :=
  (List.zipWith (· * ·) coefficients (t17FeatureVector xs)).sum

theorem sum_candidate_value (a b c : Int) :
    t17CandidateValue [1,1,1,0,0,0] [a,b,c] = ([a,b,c] : List Int).sum := by
  simp [t17CandidateValue, t17FeatureVector]

theorem square_candidate_value (a b c : Int) :
    t17CandidateValue [0,0,0,1,1,1] [a,b,c] =
      ([(a*a), (b*b), (c*c)] : List Int).sum := by
  simp [t17CandidateValue, t17FeatureVector]

theorem sum_candidate_swap_left (a b c : Int) :
    t17CandidateValue [1,1,1,0,0,0] [a,b,c] =
      t17CandidateValue [1,1,1,0,0,0] [b,a,c] := by
  rw [sum_candidate_value, sum_candidate_value]
  simp only [List.sum_cons, List.sum_nil]
  ring

theorem sum_candidate_swap_right (a b c : Int) :
    t17CandidateValue [1,1,1,0,0,0] [a,b,c] =
      t17CandidateValue [1,1,1,0,0,0] [a,c,b] := by
  rw [sum_candidate_value, sum_candidate_value]
  simp only [List.sum_cons, List.sum_nil]
  ring

theorem square_candidate_swap_left (a b c : Int) :
    t17CandidateValue [0,0,0,1,1,1] [a,b,c] =
      t17CandidateValue [0,0,0,1,1,1] [b,a,c] := by
  rw [square_candidate_value, square_candidate_value]
  simp only [List.sum_cons, List.sum_nil]
  ring

theorem square_candidate_swap_right (a b c : Int) :
    t17CandidateValue [0,0,0,1,1,1] [a,b,c] =
      t17CandidateValue [0,0,0,1,1,1] [a,c,b] := by
  rw [square_candidate_value, square_candidate_value]
  simp only [List.sum_cons, List.sum_nil]
  ring

#print axioms sum_candidate_value
#print axioms square_candidate_value
#print axioms sum_candidate_swap_left
#print axioms sum_candidate_swap_right
#print axioms square_candidate_swap_left
#print axioms square_candidate_swap_right

#print axioms adjacent_sum
#print axioms adjacent_squareSum
#print axioms path_sum
#print axioms path_squareSum

end AksiT17
