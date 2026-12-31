import Mathlib

namespace AksiPetriNet

/-- The weighted token total of a marking. -/
def weightedTotal {n : ℕ} (weights marking : Fin n → ℤ) : ℤ :=
  ∑ i, weights i * marking i

/-- One transition preserves the weighted total when its weighted delta is zero. -/
theorem one_step_conservation
    {n : ℕ}
    (weights marking delta : Fin n → ℤ)
    (hdelta : weightedTotal weights delta = 0) :
    weightedTotal weights (fun i => marking i + delta i) =
      weightedTotal weights marking := by
  unfold weightedTotal at hdelta ⊢
  calc
    (∑ i, weights i * (marking i + delta i))
        = (∑ i, weights i * marking i) + (∑ i, weights i * delta i) := by
            simp [mul_add, Finset.sum_add_distrib]
    _ = ∑ i, weights i * marking i := by
          rw [hdelta]
          ring

/-- Apply a finite list of transition deltas, in order, to a marking. -/
def applyDeltas {n : ℕ} (marking : Fin n → ℤ) :
    List (Fin n → ℤ) → Fin n → ℤ
  | [] => marking
  | delta :: rest => applyDeltas (fun i => marking i + delta i) rest

/-- If every transition delta has zero weighted total, every finite firing
sequence preserves the weighted marking total. The statement is independent
of the number of places, the initial marking, and the chosen transition list. -/
theorem sequence_conservation
    {n : ℕ}
    (weights marking : Fin n → ℤ)
    (deltas : List (Fin n → ℤ))
    (hdelta : ∀ delta, delta ∈ deltas → weightedTotal weights delta = 0) :
    weightedTotal weights (applyDeltas marking deltas) =
      weightedTotal weights marking := by
  revert hdelta
  induction deltas generalizing marking with
  | nil =>
      intro _
      rfl
  | cons delta rest ih =>
      intro hdelta
      have hhead : weightedTotal weights delta = 0 := hdelta delta (by simp)
      have hrest : ∀ d, d ∈ rest → weightedTotal weights d = 0 := by
        intro d hd
        exact hdelta d (by simp [hd])
      calc
        weightedTotal weights (applyDeltas marking (delta :: rest))
            = weightedTotal weights (applyDeltas (fun i => marking i + delta i) rest) := rfl
        _ = weightedTotal weights (fun i => marking i + delta i) := ih _ hrest
        _ = weightedTotal weights marking :=
          one_step_conservation weights marking delta hhead

#print axioms one_step_conservation
#print axioms sequence_conservation

end AksiPetriNet
