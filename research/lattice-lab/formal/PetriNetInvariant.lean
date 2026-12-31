import Mathlib

namespace AksiPetriNet

/-- The weighted token total of an integer-valued marking. -/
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

/-- A Petri transition is specified by its input and output token vectors.
The vectors use natural numbers, so negative token requirements cannot be
encoded accidentally. -/
structure PetriTransition (n : ℕ) where
  pre : Fin n → ℕ
  post : Fin n → ℕ

/-- A transition is enabled when the current marking contains every input
multiset. -/
def PetriTransition.enabled {n : ℕ}
    (transition : PetriTransition n) (marking : Fin n → ℕ) : Prop :=
  ∀ i, transition.pre i ≤ marking i

/-- Fire an enabled transition by consuming its input tokens and producing
its output tokens. -/
def PetriTransition.fire {n : ℕ}
    (transition : PetriTransition n) (marking : Fin n → ℕ) : Fin n → ℕ :=
  fun i => marking i - transition.pre i + transition.post i

/-- Weighted input-token total of a Petri transition. -/
def weightedInputTotal {n : ℕ}
    (weights : Fin n → ℤ) (transition : PetriTransition n) : ℤ :=
  ∑ i, weights i * (transition.pre i : ℤ)

/-- Weighted output-token total of a Petri transition. -/
def weightedOutputTotal {n : ℕ}
    (weights : Fin n → ℤ) (transition : PetriTransition n) : ℤ :=
  ∑ i, weights i * (transition.post i : ℤ)

/-- The signed state delta induced by a Petri transition. -/
def PetriTransition.delta {n : ℕ}
    (transition : PetriTransition n) : Fin n → ℤ :=
  fun i => (transition.post i : ℤ) - (transition.pre i : ℤ)

/-- Weighted input/output balance is exactly the zero-delta premise used by
the generic conservation theorem. -/
theorem balanced_transition_delta_zero
    {n : ℕ}
    (weights : Fin n → ℤ)
    (transition : PetriTransition n)
    (hbalanced :
      weightedOutputTotal weights transition =
        weightedInputTotal weights transition) :
    weightedTotal weights transition.delta = 0 := by
  unfold weightedTotal PetriTransition.delta at hbalanced ⊢
  unfold weightedOutputTotal weightedInputTotal at hbalanced
  calc
    (∑ i, weights i * ((transition.post i : ℤ) - (transition.pre i : ℤ)))
        = (∑ i, weights i * (transition.post i : ℤ)) -
            (∑ i, weights i * (transition.pre i : ℤ)) := by
              simp [mul_sub, Finset.sum_sub_distrib]
    _ = 0 := by
          rw [hbalanced]
          ring

/-- For an enabled transition, its natural-number firing result agrees with
adding the signed integer delta coordinatewise. -/
theorem firing_eq_add_delta
    {n : ℕ}
    (transition : PetriTransition n)
    (marking : Fin n → ℕ)
    (henabled : transition.enabled marking) :
    (fun i => (transition.fire marking i : ℤ)) =
      (fun i => (marking i : ℤ) + transition.delta i) := by
  funext i
  simp only [PetriTransition.fire, PetriTransition.delta]
  rw [Nat.cast_add, Nat.cast_sub (henabled i)]
  ring

/-- Semantic Petri-net preservation theorem: if the weighted output-token
total equals the weighted input-token total, firing the transition preserves
the weighted marking total. The enabledness premise ensures the natural
subtraction in the Petri semantics is a valid firing. -/
theorem petri_firing_preserves_weighted_total
    {n : ℕ}
    (weights : Fin n → ℤ)
    (transition : PetriTransition n)
    (marking : Fin n → ℕ)
    (henabled : transition.enabled marking)
    (hbalanced :
      weightedOutputTotal weights transition =
        weightedInputTotal weights transition) :
    weightedTotal weights (fun i => (transition.fire marking i : ℤ)) =
      weightedTotal weights (fun i => (marking i : ℤ)) := by
  calc
    weightedTotal weights (fun i => (transition.fire marking i : ℤ))
        = weightedTotal weights
            (fun i => (marking i : ℤ) + transition.delta i) := by
              rw [firing_eq_add_delta transition marking henabled]
    _ = weightedTotal weights (fun i => (marking i : ℤ)) :=
          one_step_conservation weights
            (fun i => (marking i : ℤ))
            transition.delta
            (balanced_transition_delta_zero weights transition hbalanced)

#print axioms one_step_conservation
#print axioms sequence_conservation
#print axioms balanced_transition_delta_zero
#print axioms firing_eq_add_delta
#print axioms petri_firing_preserves_weighted_total

end AksiPetriNet
