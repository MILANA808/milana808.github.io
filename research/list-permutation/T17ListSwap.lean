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

#print axioms adjacent_sum
#print axioms adjacent_squareSum
#print axioms path_sum
#print axioms path_squareSum

end AksiT17
