import Mathlib

namespace AksiLatticeFormal

/--
If a coefficient lies in [-r,r], its contribution c*w lies in
[-r*|w|, r*|w|]. This is the one-coordinate inequality behind
the suffix-capacity pruning rule.
-/
theorem coefficient_contribution_bounds
    (r c w : ℤ)
    (hr : 0 ≤ r)
    (hc_lower : -r ≤ c)
    (hc_upper : c ≤ r) :
    -r * |w| ≤ c * w ∧ c * w ≤ r * |w| := by
  by_cases hw : 0 ≤ w
  · rw [abs_of_nonneg hw]
    constructor
    · exact mul_le_mul_of_nonneg_right hc_lower hw
    · exact mul_le_mul_of_nonneg_right hc_upper hw
  · have hw' : w ≤ 0 := le_of_not_ge hw
    rw [abs_of_nonpos hw']
    constructor
    · have h := mul_le_mul_of_nonpos_right hc_upper hw'
      nlinarith
    · have h := mul_le_mul_of_nonpos_right hc_lower hw'
      nlinarith

/--
A completion whose suffix contribution is bounded by C cannot reach a
target outside the interval [partial-C, partial+C].
-/
theorem interval_pruning_is_sound
    (partial capacity target suffix : ℤ)
    (hcapacity : 0 ≤ capacity)
    (hsuffix_lower : -capacity ≤ suffix)
    (hsuffix_upper : suffix ≤ capacity)
    (houtside :
      target < partial - capacity ∨ partial + capacity < target) :
    partial + suffix ≠ target := by
  omega

/--
The same soundness statement applies independently to either signed
embedding target. A branch is safe to prune only after proving that
both targets are outside the reachable interval.
-/
theorem signed_target_pruning_is_sound
    (partial capacity scale suffix : ℤ)
    (hcapacity : 0 ≤ capacity)
    (hsuffix_lower : -capacity ≤ suffix)
    (hsuffix_upper : suffix ≤ capacity)
    (hpositive_outside :
      scale < partial - capacity ∨ partial + capacity < scale)
    (hnegative_outside :
      -scale < partial - capacity ∨ partial + capacity < -scale) :
    partial + suffix ≠ scale ∧ partial + suffix ≠ -scale := by
  constructor
  · exact interval_pruning_is_sound partial capacity scale suffix
      hcapacity hsuffix_lower hsuffix_upper hpositive_outside
  · exact interval_pruning_is_sound partial capacity (-scale) suffix
      hcapacity hsuffix_lower hsuffix_upper hnegative_outside


/--
Finite-sum monotonicity specialized to the coefficient bounds: summing
coordinate-wise bounds gives a bound for the complete remaining suffix.
This is the finite triangle-inequality step used by the pruning capacity.
-/
theorem coefficient_suffix_sum_bounds
    {α : Type} [DecidableEq α]
    (s : Finset α)
    (r : ℤ)
    (c w : α → ℤ)
    (hr : 0 ≤ r)
    (hc_lower : ∀ i ∈ s, -r ≤ c i)
    (hc_upper : ∀ i ∈ s, c i ≤ r) :
    (∑ i ∈ s, -r * |w i|) ≤ (∑ i ∈ s, c i * w i) ∧
      (∑ i ∈ s, c i * w i) ≤ (∑ i ∈ s, r * |w i|) := by
  constructor
  · apply Finset.sum_le_sum
    intro i hi
    exact (coefficient_contribution_bounds r (c i) (w i) hr
      (hc_lower i hi) (hc_upper i hi)).1
  · apply Finset.sum_le_sum
    intro i hi
    exact (coefficient_contribution_bounds r (c i) (w i) hr
      (hc_lower i hi) (hc_upper i hi)).2


/--
The total suffix contribution is bounded by the usual capacity
r * sum |w_i|. This connects the coordinate-wise finite-sum lemma
directly to the interval used by bounded enumeration.
-/
theorem suffix_capacity_bounds
    {α : Type} [DecidableEq α]
    (s : Finset α)
    (r : ℤ)
    (c w : α → ℤ)
    (hr : 0 ≤ r)
    (hc_lower : ∀ i ∈ s, -r ≤ c i)
    (hc_upper : ∀ i ∈ s, c i ≤ r) :
    -(r * (∑ i ∈ s, |w i|)) ≤ (∑ i ∈ s, c i * w i) ∧
      (∑ i ∈ s, c i * w i) ≤ r * (∑ i ∈ s, |w i|) := by
  obtain ⟨hlower, hupper⟩ :=
    coefficient_suffix_sum_bounds s r c w hr hc_lower hc_upper
  constructor
  · have hsum : (∑ i ∈ s, -r * |w i|) =
        -(r * (∑ i ∈ s, |w i|)) := by
      simp [Finset.mul_sum]
    rw [← hsum]
    exact hlower
  · have hsum : (∑ i ∈ s, r * |w i|) =
        r * (∑ i ∈ s, |w i|) := by
      simp [Finset.mul_sum]
    rw [← hsum]
    exact hupper

/--
A suffix bounded by the coefficient capacity cannot hit either signed
target when both targets lie strictly outside the reachable interval.
-/
theorem suffix_capacity_pruning_is_sound
    (partial capacity scale suffix : ℤ)
    (hcapacity : 0 ≤ capacity)
    (hsuffix_lower : -capacity ≤ suffix)
    (hsuffix_upper : suffix ≤ capacity)
    (hpositive_outside :
      scale < partial - capacity ∨ partial + capacity < scale)
    (hnegative_outside :
      -scale < partial - capacity ∨ partial + capacity < -scale) :
    partial + suffix ≠ scale ∧ partial + suffix ≠ -scale :=
  signed_target_pruning_is_sound partial capacity scale suffix
    hcapacity hsuffix_lower hsuffix_upper
    hpositive_outside hnegative_outside

end AksiLatticeFormal
