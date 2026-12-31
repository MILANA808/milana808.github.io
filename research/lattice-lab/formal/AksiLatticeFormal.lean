import Mathlib
import AksiLatticeFormal.StructureCertificate

namespace AksiLatticeFormal

/--
If a coefficient lies in [-r,r], its contribution c*w lies in
[-r*|w|, r*|w|]. This is the one-coordinate inequality behind
the suffix-capacity pruning rule.
-/
theorem coefficient_contribution_bounds
    (r c w : ℤ)
    (_hr : 0 ≤ r)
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
target outside the interval [partialSum-C, partialSum+C].
-/
theorem interval_pruning_is_sound
    (partialSum capacity target suffix : ℤ)
    (_hcapacity : 0 ≤ capacity)
    (hsuffix_lower : -capacity ≤ suffix)
    (hsuffix_upper : suffix ≤ capacity)
    (houtside :
      target < partialSum - capacity ∨ partialSum + capacity < target) :
    partialSum + suffix ≠ target := by
  omega

/--
The same soundness statement applies independently to either signed
embedding target. A branch is safe to prune only after proving that
both targets are outside the reachable interval.
-/
theorem signed_target_pruning_is_sound
    (partialSum capacity scale suffix : ℤ)
    (hcapacity : 0 ≤ capacity)
    (hsuffix_lower : -capacity ≤ suffix)
    (hsuffix_upper : suffix ≤ capacity)
    (hpositive_outside :
      scale < partialSum - capacity ∨ partialSum + capacity < scale)
    (hnegative_outside :
      -scale < partialSum - capacity ∨ partialSum + capacity < -scale) :
    partialSum + suffix ≠ scale ∧ partialSum + suffix ≠ -scale := by
  constructor
  · exact interval_pruning_is_sound partialSum capacity scale suffix
      hcapacity hsuffix_lower hsuffix_upper hpositive_outside
  · exact interval_pruning_is_sound partialSum capacity (-scale) suffix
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
    (partialSum capacity scale suffix : ℤ)
    (hcapacity : 0 ≤ capacity)
    (hsuffix_lower : -capacity ≤ suffix)
    (hsuffix_upper : suffix ≤ capacity)
    (hpositive_outside :
      scale < partialSum - capacity ∨ partialSum + capacity < scale)
    (hnegative_outside :
      -scale < partialSum - capacity ∨ partialSum + capacity < -scale) :
    partialSum + suffix ≠ scale ∧ partialSum + suffix ≠ -scale :=
  signed_target_pruning_is_sound partialSum capacity scale suffix
    hcapacity hsuffix_lower hsuffix_upper
    hpositive_outside hnegative_outside


/--
If a bounded coefficient suffix actually completes a partialSum sum to a
target, that target must lie in the exact reachable interval determined
by the suffix capacity. This is the key contrapositive used to justify
pruning: a target outside the interval has no bounded completion.
-/
theorem bounded_suffix_target_in_interval
    {α : Type} [DecidableEq α]
    (s : Finset α)
    (r partialSum target : ℤ)
    (c w : α → ℤ)
    (hr : 0 ≤ r)
    (hc_lower : ∀ i ∈ s, -r ≤ c i)
    (hc_upper : ∀ i ∈ s, c i ≤ r)
    (htarget : partialSum + (∑ i ∈ s, c i * w i) = target) :
    partialSum - (r * (∑ i ∈ s, |w i|)) ≤ target ∧
      target ≤ partialSum + (r * (∑ i ∈ s, |w i|)) := by
  obtain ⟨hsuffix_lower, hsuffix_upper⟩ :=
    suffix_capacity_bounds s r c w hr hc_lower hc_upper
  constructor <;> omega

/--
For the two signed Kannan-embedding targets, any bounded completion
must keep both target values inside the same suffix-reachable interval.
-/
theorem bounded_suffix_signed_targets_in_interval
    {α : Type} [DecidableEq α]
    (s : Finset α)
    (r partialSum scale : ℤ)
    (cPositive cNegative w : α → ℤ)
    (hr : 0 ≤ r)
    (hcPositive_lower : ∀ i ∈ s, -r ≤ cPositive i)
    (hcPositive_upper : ∀ i ∈ s, cPositive i ≤ r)
    (hcNegative_lower : ∀ i ∈ s, -r ≤ cNegative i)
    (hcNegative_upper : ∀ i ∈ s, cNegative i ≤ r)
    (hpositive : partialSum + (∑ i ∈ s, cPositive i * w i) = scale)
    (hnegative : partialSum + (∑ i ∈ s, cNegative i * w i) = -scale) :
    (partialSum - (r * (∑ i ∈ s, |w i|)) ≤ scale ∧
      scale ≤ partialSum + (r * (∑ i ∈ s, |w i|))) ∧
    (partialSum - (r * (∑ i ∈ s, |w i|)) ≤ -scale ∧
      -scale ≤ partialSum + (r * (∑ i ∈ s, |w i|))) := by
  constructor
  · exact bounded_suffix_target_in_interval s r partialSum scale cPositive w
      hr hcPositive_lower hcPositive_upper hpositive
  · exact bounded_suffix_target_in_interval s r partialSum (-scale) cNegative w
      hr hcNegative_lower hcNegative_upper hnegative


/--
Existential form of the completeness invariant: if at least one bounded
suffix assignment reaches a target, the target cannot be excluded by
the suffix interval test. This is the formal statement that a valid
completion is never removed by this pruning predicate.
-/
theorem valid_completion_is_not_pruned
    {α : Type} [DecidableEq α]
    (s : Finset α)
    (r partialSum target : ℤ)
    (w : α → ℤ)
    (hcompletion :
      ∃ c : α → ℤ,
        (∀ i ∈ s, -r ≤ c i) ∧
        (∀ i ∈ s, c i ≤ r) ∧
        partialSum + (∑ i ∈ s, c i * w i) = target)
    (hr : 0 ≤ r) :
    partialSum - (r * (∑ i ∈ s, |w i|)) ≤ target ∧
      target ≤ partialSum + (r * (∑ i ∈ s, |w i|)) := by
  obtain ⟨c, hc_lower, hc_upper, htarget⟩ := hcompletion
  exact bounded_suffix_target_in_interval s r partialSum target c w
    hr hc_lower hc_upper htarget

/--
A bounded completion for either signed embedding target independently
implies that the corresponding target is inside the suffix interval.
The two witnesses are intentionally separate: their coefficient
vectors need not be equal.
-/
theorem signed_valid_completion_is_not_pruned
    {α : Type} [DecidableEq α]
    (s : Finset α)
    (r partialSum scale : ℤ)
    (w : α → ℤ)
    (hpositive :
      ∃ c : α → ℤ,
        (∀ i ∈ s, -r ≤ c i) ∧
        (∀ i ∈ s, c i ≤ r) ∧
        partialSum + (∑ i ∈ s, c i * w i) = scale)
    (hnegative :
      ∃ c : α → ℤ,
        (∀ i ∈ s, -r ≤ c i) ∧
        (∀ i ∈ s, c i ≤ r) ∧
        partialSum + (∑ i ∈ s, c i * w i) = -scale)
    (hr : 0 ≤ r) :
    (partialSum - (r * (∑ i ∈ s, |w i|)) ≤ scale ∧
      scale ≤ partialSum + (r * (∑ i ∈ s, |w i|))) ∧
    (partialSum - (r * (∑ i ∈ s, |w i|)) ≤ -scale ∧
      -scale ≤ partialSum + (r * (∑ i ∈ s, |w i|))) := by
  constructor
  · exact valid_completion_is_not_pruned s r partialSum scale w hpositive hr
  · exact valid_completion_is_not_pruned s r partialSum (-scale) w hnegative hr


/--
Contrapositive pruning theorem: when the target is outside the suffix
reachable interval, no coefficient assignment in the declared box can
complete the partialSum sum to that target.
-/
theorem outside_interval_has_no_bounded_completion
    {α : Type} [DecidableEq α]
    (s : Finset α)
    (r partialSum target : ℤ)
    (w : α → ℤ)
    (hr : 0 ≤ r)
    (houtside :
      target < partialSum - (r * (∑ i ∈ s, |w i|)) ∨
        partialSum + (r * (∑ i ∈ s, |w i|)) < target) :
    ¬ ∃ c : α → ℤ,
        (∀ i ∈ s, -r ≤ c i) ∧
        (∀ i ∈ s, c i ≤ r) ∧
        partialSum + (∑ i ∈ s, c i * w i) = target := by
  intro hcompletion
  have hinside :=
    valid_completion_is_not_pruned s r partialSum target w hcompletion hr
  omega

/--
For signed Kannan targets, if both +M and -M are outside the suffix
reachable interval, neither target has a bounded completion.
-/
theorem outside_interval_has_no_signed_completion
    {α : Type} [DecidableEq α]
    (s : Finset α)
    (r partialSum scale : ℤ)
    (w : α → ℤ)
    (hr : 0 ≤ r)
    (hpositive_outside :
      scale < partialSum - (r * (∑ i ∈ s, |w i|)) ∨
        partialSum + (r * (∑ i ∈ s, |w i|)) < scale)
    (hnegative_outside :
      -scale < partialSum - (r * (∑ i ∈ s, |w i|)) ∨
        partialSum + (r * (∑ i ∈ s, |w i|)) < -scale) :
    (¬ ∃ c : α → ℤ,
        (∀ i ∈ s, -r ≤ c i) ∧
        (∀ i ∈ s, c i ≤ r) ∧
        partialSum + (∑ i ∈ s, c i * w i) = scale) ∧
    (¬ ∃ c : α → ℤ,
        (∀ i ∈ s, -r ≤ c i) ∧
        (∀ i ∈ s, c i ≤ r) ∧
        partialSum + (∑ i ∈ s, c i * w i) = -scale) := by
  constructor
  · exact outside_interval_has_no_bounded_completion s r partialSum scale w
      hr hpositive_outside
  · exact outside_interval_has_no_bounded_completion s r partialSum (-scale) w
      hr hnegative_outside


/--
Prefix/suffix form of the completeness invariant. If a full bounded
coefficient assignment reaches the target, then at any split into a
fixed prefixSet contribution and a remaining suffix, the target lies in
the interval computed from the suffix coefficient box. This is the
mathematical invariant required at every recursive search depth.
-/
theorem full_assignment_survives_prefix_pruning
    {α : Type} [DecidableEq α]
    (prefixSet suffix : Finset α)
    (r partialSum target : ℤ)
    (c w : α → ℤ)
    (hr : 0 ≤ r)
    (hc_lower : ∀ i ∈ suffix, -r ≤ c i)
    (hc_upper : ∀ i ∈ suffix, c i ≤ r)
    (hpartial : partialSum = ∑ i ∈ prefixSet, c i * w i)
    (hfull :
      (∑ i ∈ prefixSet, c i * w i) +
        (∑ i ∈ suffix, c i * w i) = target) :
    partialSum - (r * (∑ i ∈ suffix, |w i|)) ≤ target ∧
      target ≤ partialSum + (r * (∑ i ∈ suffix, |w i|)) := by
  apply bounded_suffix_target_in_interval suffix r partialSum target c w
    hr hc_lower hc_upper
  rw [hpartial]
  exact hfull

/--
No prefixSet of a valid bounded assignment can be rejected by the
outside-interval pruning predicate. The theorem is quantified over an
arbitrary prefixSet/suffix split, so it applies at every depth of a
finite recursive enumeration.
-/
theorem no_valid_assignment_prefix_is_pruned
    {α : Type} [DecidableEq α]
    (prefixSet suffix : Finset α)
    (r partialSum target : ℤ)
    (c w : α → ℤ)
    (hr : 0 ≤ r)
    (hc_lower : ∀ i ∈ suffix, -r ≤ c i)
    (hc_upper : ∀ i ∈ suffix, c i ≤ r)
    (hpartial : partialSum = ∑ i ∈ prefixSet, c i * w i)
    (hfull :
      (∑ i ∈ prefixSet, c i * w i) +
        (∑ i ∈ suffix, c i * w i) = target) :
    ¬ (target < partialSum - (r * (∑ i ∈ suffix, |w i|)) ∨
      partialSum + (r * (∑ i ∈ suffix, |w i|)) < target) := by
  obtain ⟨hlower, hupper⟩ :=
    full_assignment_survives_prefix_pruning prefixSet suffix r partialSum target
      c w hr hc_lower hc_upper hpartial hfull
  omega


/-- Convert a finite index in [0,2r] to its centered coefficient in [-r,r]. -/
def centeredCoefficient (r : ℕ) {n : ℕ}
    (c : Fin n → Fin (2 * r + 1)) (i : Fin n) : ℤ :=
  (c i).val - (r : ℤ)

/-- Every value in the finite coefficient alphabet is inside [-r,r]. -/
theorem centered_coefficient_bounds
    (r : ℕ) {n : ℕ}
    (c : Fin n → Fin (2 * r + 1)) (i : Fin n) :
    -(r : ℤ) ≤ centeredCoefficient r c i ∧
      centeredCoefficient r c i ≤ (r : ℤ) := by
  have hi := (c i).isLt
  simp [centeredCoefficient]
  omega

/-- Every integer in [-r,r] is represented by a centered finite index.
Together with centered_coefficient_bounds, this establishes exact
surjectivity of the finite coefficient alphabet onto the integer interval. -/
theorem centered_coefficient_representation_complete
    (r : ℕ) (z : ℤ)
    (hz_lower : -(r : ℤ) ≤ z)
    (hz_upper : z ≤ (r : ℤ)) :
    ∃ j : Fin (2 * r + 1), (j.val : ℤ) - (r : ℤ) = z := by
  let k : ℕ := (z + (r : ℤ)).toNat
  have hk_nonneg : 0 ≤ z + (r : ℤ) := by omega
  have hk_val : (k : ℤ) = z + (r : ℤ) := by
    dsimp [k]
    exact Int.toNat_of_nonneg hk_nonneg
  have hk_lt_int : (k : ℤ) < (2 * (r : ℤ) + 1) := by
    rw [hk_val]
    omega
  have hk_lt : k < 2 * r + 1 := by
    exact_mod_cast hk_lt_int
  refine ⟨⟨k, hk_lt⟩, ?_⟩
  change (k : ℤ) - (r : ℤ) = z
  rw [hk_val]
  omega

/-- The complete finite Cartesian coefficient box. -/
def boundedCoefficientBox (n r : ℕ) :
    Finset (Fin n → Fin (2 * r + 1)) :=
  Finset.univ

/-- All assignments in the finite box whose exact weighted sum is target. -/
def exactTargetAssignments
    (n r : ℕ) (w : Fin n → ℤ) (target : ℤ) :
    Finset (Fin n → Fin (2 * r + 1)) :=
  (boundedCoefficientBox n r).filter
    (fun c => (∑ i : Fin n, centeredCoefficient r c i * w i) = target)

/-- Every finite coefficient tuple occurs in the exhaustive Cartesian box. -/
theorem every_tuple_is_in_bounded_box
    (n r : ℕ) (c : Fin n → Fin (2 * r + 1)) :
    c ∈ boundedCoefficientBox n r := by  simp [boundedCoefficientBox]

/-- Every tuple that reaches the exact target occurs in the exhaustive
finite solution set; this is the unpruned finite-enumeration baseline. -/
theorem every_target_tuple_is_enumerated
    (n r : ℕ) (w : Fin n → ℤ) (target : ℤ)
    (c : Fin n → Fin (2 * r + 1))
    (h : (∑ i : Fin n, centeredCoefficient r c i * w i) = target) :
    c ∈ exactTargetAssignments n r w target := by
  simp [exactTargetAssignments, boundedCoefficientBox, h]

/-- A tuple in the finite coefficient alphabet cannot be pruned at a
prefixSet/suffix split if its complete weighted sum is the target. -/
theorem finite_box_tuple_survives_prefix_pruning
    (n : ℕ)
    (prefixSet suffix : Finset (Fin n))
    (r : ℕ)
    (partialSum target : ℤ)
    (w : Fin n → ℤ)
    (c : Fin n → Fin (2 * r + 1))
    (hpartial : partialSum =
      ∑ i ∈ prefixSet, centeredCoefficient r c i * w i)
    (hfull :
      (∑ i ∈ prefixSet, centeredCoefficient r c i * w i) +
        (∑ i ∈ suffix, centeredCoefficient r c i * w i) = target) :
    partialSum - ((r : ℤ) * (∑ i ∈ suffix, |w i|)) ≤ target ∧
      target ≤ partialSum + ((r : ℤ) * (∑ i ∈ suffix, |w i|)) := by
  apply full_assignment_survives_prefix_pruning
    prefixSet suffix (r : ℤ) partialSum target
    (centeredCoefficient r c) w (by omega)
  · intro i hi
    exact (centered_coefficient_bounds r c i).1
  · intro i hi
    exact (centered_coefficient_bounds r c i).2
  · exact hpartial
  · exact hfull


/-- The finite exhaustive set for either signed Kannan embedding target. -/
def signedTargetAssignments
    (n r : ℕ) (w : Fin n → ℤ) (scale : ℤ) :
    Finset (Fin n → Fin (2 * r + 1)) :=
  (boundedCoefficientBox n r).filter
    (fun c =>
      (∑ i : Fin n, centeredCoefficient r c i * w i) = scale ∨
      (∑ i : Fin n, centeredCoefficient r c i * w i) = -scale)

/-- Every finite coefficient tuple reaching either signed target is
present in the exhaustive signed-target set. -/
theorem every_signed_target_tuple_is_enumerated
    (n r : ℕ) (w : Fin n → ℤ) (scale : ℤ)
    (c : Fin n → Fin (2 * r + 1))
    (h :
      (∑ i : Fin n, centeredCoefficient r c i * w i) = scale ∨
      (∑ i : Fin n, centeredCoefficient r c i * w i) = -scale) :
    c ∈ signedTargetAssignments n r w scale := by
  simp [signedTargetAssignments, boundedCoefficientBox, h]

/-- At every prefixSet/suffix split, a finite-box assignment reaching
either signed embedding target remains inside that target's reachable
interval. The disjunction permits the two target signs to have
different coefficient witnesses. -/
theorem finite_box_signed_tuple_survives_prefix_pruning
    (n : ℕ)
    (prefixSet suffix : Finset (Fin n))
    (r : ℕ)
    (partialSum scale : ℤ)
    (w : Fin n → ℤ)
    (c : Fin n → Fin (2 * r + 1))
    (hpartial : partialSum =
      ∑ i ∈ prefixSet, centeredCoefficient r c i * w i)
    (hfull :
      (∑ i ∈ prefixSet, centeredCoefficient r c i * w i) +
        (∑ i ∈ suffix, centeredCoefficient r c i * w i) = scale ∨
      (∑ i ∈ prefixSet, centeredCoefficient r c i * w i) +
        (∑ i ∈ suffix, centeredCoefficient r c i * w i) = -scale) :
    (partialSum - ((r : ℤ) * (∑ i ∈ suffix, |w i|)) ≤ scale ∧
      scale ≤ partialSum + ((r : ℤ) * (∑ i ∈ suffix, |w i|))) ∨
    (partialSum - ((r : ℤ) * (∑ i ∈ suffix, |w i|)) ≤ -scale ∧
      -scale ≤ partialSum + ((r : ℤ) * (∑ i ∈ suffix, |w i|))) := by
  rcases hfull with hpos | hneg
  · left
    exact finite_box_tuple_survives_prefix_pruning n prefixSet suffix r
      partialSum scale w c hpartial hpos
  · right
    exact finite_box_tuple_survives_prefix_pruning n prefixSet suffix r
      partialSum (-scale) w c hpartial hneg


/-- A finite sum over a disjoint cover is the sum of its two parts. -/
theorem finite_sum_decomposes_over_partition
    {α : Type} [DecidableEq α]
    (domain prefixSet suffix : Finset α)
    (hdisjoint : Disjoint prefixSet suffix)
    (hcover : prefixSet ∪ suffix = domain)
    (f : α → ℤ) :
    (∑ i ∈ prefixSet, f i) + (∑ i ∈ suffix, f i) =
      ∑ i ∈ domain, f i := by
  calc
    (∑ i ∈ prefixSet, f i) + (∑ i ∈ suffix, f i) =
        ∑ i ∈ prefixSet ∪ suffix, f i := (Finset.sum_union hdisjoint).symm
    _ = ∑ i ∈ domain, f i := by rw [hcover]

/-- The prefixSet-survival theorem specialized to a genuine disjoint
partition of all coordinates, rather than an assumed sum decomposition. -/
theorem finite_box_assignment_survives_partition_pruning
    (n : ℕ)
    (prefixSet suffix : Finset (Fin n))
    (hdisjoint : Disjoint prefixSet suffix)
    (hcover : prefixSet ∪ suffix = Finset.univ)
    (r : ℕ)
    (partialSum target : ℤ)
    (w : Fin n → ℤ)
    (c : Fin n → Fin (2 * r + 1))
    (hpartial : partialSum =
      ∑ i ∈ prefixSet, centeredCoefficient r c i * w i)
    (hfull : (∑ i : Fin n, centeredCoefficient r c i * w i) = target) :
    partialSum - ((r : ℤ) * (∑ i ∈ suffix, |w i|)) ≤ target ∧
      target ≤ partialSum + ((r : ℤ) * (∑ i ∈ suffix, |w i|)) := by
  apply finite_box_tuple_survives_prefix_pruning n prefixSet suffix r
    partialSum target w c hpartial
  · have hsplit := finite_sum_decomposes_over_partition
      Finset.univ prefixSet suffix hdisjoint hcover
      (fun i => centeredCoefficient r c i * w i)
    exact hsplit.trans hfull

/-- Same partition-level result for either signed embedding target. -/
theorem finite_box_signed_assignment_survives_partition_pruning
    (n : ℕ)
    (prefixSet suffix : Finset (Fin n))
    (hdisjoint : Disjoint prefixSet suffix)
    (hcover : prefixSet ∪ suffix = Finset.univ)
    (r : ℕ)
    (partialSum scale : ℤ)
    (w : Fin n → ℤ)
    (c : Fin n → Fin (2 * r + 1))
    (hpartial : partialSum =
      ∑ i ∈ prefixSet, centeredCoefficient r c i * w i)
    (hfull :
      (∑ i : Fin n, centeredCoefficient r c i * w i) = scale ∨
      (∑ i : Fin n, centeredCoefficient r c i * w i) = -scale) :
    (partialSum - ((r : ℤ) * (∑ i ∈ suffix, |w i|)) ≤ scale ∧
      scale ≤ partialSum + ((r : ℤ) * (∑ i ∈ suffix, |w i|))) ∨
    (partialSum - ((r : ℤ) * (∑ i ∈ suffix, |w i|)) ≤ -scale ∧
      -scale ≤ partialSum + ((r : ℤ) * (∑ i ∈ suffix, |w i|))) := by
  rcases hfull with hpos | hneg
  · left
    exact finite_box_assignment_survives_partition_pruning n prefixSet suffix
      hdisjoint hcover r partialSum scale w c hpartial hpos
  · right
    exact finite_box_assignment_survives_partition_pruning n prefixSet suffix
      hdisjoint hcover r partialSum (-scale) w c hpartial hneg


/-- Encode any integer coefficient in [-r,r] as its unique centered
index in the finite alphabet Fin (2*r+1). -/
def encodeCenteredCoefficient
    (r : ℕ) (z : ℤ)
    (hlo : -(r : ℤ) ≤ z)
    (hhi : z ≤ (r : ℤ)) : Fin (2 * r + 1) :=
  ⟨(z + (r : ℤ)).toNat, by
    have hn : 0 ≤ z + (r : ℤ) := by omega
    have hcast : ((z + (r : ℤ)).toNat : ℤ) = z + (r : ℤ) :=
      Int.toNat_of_nonneg hn
    have hbound : ((z + (r : ℤ)).toNat : ℤ) < (2 * r + 1 : ℤ) := by
      rw [hcast]
      omega
    exact_mod_cast hbound⟩

/-- Decoding the centered finite index recovers the original bounded integer. -/
theorem decode_encode_centered_coefficient
    (r : ℕ) (z : ℤ)
    (hlo : -(r : ℤ) ≤ z)
    (hhi : z ≤ (r : ℤ)) :
    ((encodeCenteredCoefficient r z hlo hhi).val : ℤ) - (r : ℤ) = z := by
  have hn : 0 ≤ z + (r : ℤ) := by omega
  change ((z + (r : ℤ)).toNat : ℤ) - (r : ℤ) = z
  rw [Int.toNat_of_nonneg hn]
  omega

/-- Encode a complete legal integer coefficient vector into the finite box. -/
def encodeCenteredAssignment
    (n r : ℕ)
    (c : Fin n → ℤ)
    (hlo : ∀ i, -(r : ℤ) ≤ c i)
    (hhi : ∀ i, c i ≤ (r : ℤ)) :
    Fin n → Fin (2 * r + 1) :=
  fun i => encodeCenteredCoefficient r (c i) (hlo i) (hhi i)

/-- The finite encoding decodes coordinatewise to the original integer vector. -/
theorem decode_encode_centered_assignment
    (n r : ℕ)
    (c : Fin n → ℤ)
    (hlo : ∀ i, -(r : ℤ) ≤ c i)
    (hhi : ∀ i, c i ≤ (r : ℤ)) :
    ∀ i, centeredCoefficient r (encodeCenteredAssignment n r c hlo hhi) i = c i := by
  intro i
  exact decode_encode_centered_coefficient r (c i) (hlo i) (hhi i)

/-- Every legal integer coefficient vector reaching a target has an
encoding in the finite exhaustive target set. This closes the coverage
direction from the original integer box to the finite Lean model. -/
theorem every_bounded_integer_target_tuple_is_enumerated
    (n r : ℕ)
    (w : Fin n → ℤ)
    (target : ℤ)
    (c : Fin n → ℤ)
    (hlo : ∀ i, -(r : ℤ) ≤ c i)
    (hhi : ∀ i, c i ≤ (r : ℤ))
    (htarget : (∑ i : Fin n, c i * w i) = target) :
    encodeCenteredAssignment n r c hlo hhi ∈
      exactTargetAssignments n r w target := by
  apply every_target_tuple_is_enumerated n r w target
  calc
    (∑ i : Fin n,
      centeredCoefficient r (encodeCenteredAssignment n r c hlo hhi) i * w i)
        = ∑ i : Fin n, c i * w i := by
            apply Finset.sum_congr rfl
            intro i hi
            rw [decode_encode_centered_assignment n r c hlo hhi i]
    _ = target := htarget


/-!
## Refinement-facing model of the Python recursion

The definitions below mirror the concrete Python state:
`index`, `partial_last`, the suffix-capacity array, and the two-target
interval predicate. They make the arithmetic used at each recursive call
explicit in Lean. They do not by themselves prove execution equivalence
between Python bytecode and Lean; that final refinement boundary is stated
separately in the audit document.
-/

/-- Remaining suffix capacity, using the same right-to-left recurrence
as the Python `suffix_capacity` array. -/
def listSuffixCapacity (r : ℤ) : List ℤ → ℤ
  | [] => 0
  | w :: ws => r * |w| + listSuffixCapacity r ws

/-- Forward representation of Python's right-to-left suffix-capacity
table, including the terminal zero. -/
def pythonSuffixCapacityTable (r : ℤ) : List ℤ → List ℤ
  | [] => [0]
  | weight :: weights =>
      let tailTable := pythonSuffixCapacityTable r weights
      (r * |weight| + tailTable.headD 0) :: tailTable

/-- The first table entry is the capacity of the complete suffix. -/
theorem python_suffix_capacity_table_head_eq_list_suffix_capacity
    (r : ℤ) (weights : List ℤ) :
    (pythonSuffixCapacityTable r weights).headD 0 =
      listSuffixCapacity r weights := by
  induction weights with
  | nil =>
      simp [pythonSuffixCapacityTable, listSuffixCapacity]
  | cons weight weights ih =>
      change r * |weight| +
        (pythonSuffixCapacityTable r weights).headD 0 =
        r * |weight| + listSuffixCapacity r weights
      rw [ih]

/-- The capacity table contains one entry for every suffix and a terminal
zero for the empty suffix. -/
theorem python_suffix_capacity_table_length
    (r : ℤ) (weights : List ℤ) :
    (pythonSuffixCapacityTable r weights).length = weights.length + 1 := by
  induction weights with
  | nil => simp [pythonSuffixCapacityTable]
  | cons weight weights ih =>
      simp [pythonSuffixCapacityTable, ih]

/-- Every capacity-table index is exactly the capacity of the corresponding
remaining suffix, including the terminal empty suffix. -/
theorem python_suffix_capacity_table_get_eq_drop
    (r : ℤ) (weights : List ℤ) (i : ℕ)
    (hi : i ≤ weights.length) :
    (pythonSuffixCapacityTable r weights)[i]? =
      some (listSuffixCapacity r (weights.drop i)) := by
  induction weights generalizing i with
  | nil =>
      have hzero : i = 0 := by
        have hi' : i ≤ 0 := by simpa using hi
        exact Nat.eq_zero_of_le_zero hi'
      subst i
      simp [pythonSuffixCapacityTable, listSuffixCapacity]
  | cons weight weights ih =>
      cases i with
      | zero =>
          change some (r * |weight| +
            (pythonSuffixCapacityTable r weights).headD 0) =
            some (r * |weight| + listSuffixCapacity r weights)
          congr 1
          rw [python_suffix_capacity_table_head_eq_list_suffix_capacity]
      | succ i =>
          have hi' : i ≤ weights.length := by simpa using hi
          simpa [pythonSuffixCapacityTable, List.drop] using ih i hi'

/-- One right-to-left capacity-table iteration prepends the current
absolute contribution to the already-computed tail capacity. -/
theorem python_suffix_capacity_table_step
    (r : ℤ) (weight : ℤ) (weights : List ℤ) :
    pythonSuffixCapacityTable r (weight :: weights) =
      (r * |weight| +
        (pythonSuffixCapacityTable r weights).headD 0) ::
        pythonSuffixCapacityTable r weights := by
  rfl

/-- Closed form of the suffix-capacity recurrence. -/
theorem listSuffixCapacity_eq_sum_abs (r : ℤ) (ws : List ℤ) :
    listSuffixCapacity r ws = r * (ws.map Int.natAbs).sum := by
  induction ws with
  | nil => simp [listSuffixCapacity]
  | cons w ws ih =>
      simp [listSuffixCapacity, ih]
      ring

/-- Exact interval predicate used by the Python `can_reach_target`. -/
def canReachSignedTarget (partialSum capacity scale : ℤ) : Prop :=
  (partialSum - capacity ≤ scale ∧ scale ≤ partialSum + capacity) ∨
  (partialSum - capacity ≤ -scale ∧ -scale ≤ partialSum + capacity)

/-- The finite-box assignments retained by one prefix/suffix
interval-pruning check. The prefix contributes the current partial sum;
the suffix contributes the conservative remaining capacity. -/
noncomputable def partitionPrunedSignedTargetAssignments
    (n r : ℕ)
    (prefixSet suffix : Finset (Fin n))
    (w : Fin n → ℤ)
    (scale : ℤ) :
    Finset (Fin n → Fin (2 * r + 1)) :=
  (by
    classical
    exact (boundedCoefficientBox n r).filter (fun c =>
      canReachSignedTarget
        (∑ i ∈ prefixSet, centeredCoefficient r c i * w i)
        ((r : ℤ) * (∑ i ∈ suffix, |w i|)) scale))

/-- Completeness of a single pruning step: no assignment in the exact
signed-target solution set is removed by a valid prefix/suffix partition.
This proves the no-false-negative direction; it does not claim that every
assignment retained by the interval test is a true solution. -/
theorem signed_target_assignments_survive_partition_pruning
    (n r : ℕ)
    (prefixSet suffix : Finset (Fin n))
    (hdisjoint : Disjoint prefixSet suffix)
    (hcover : prefixSet ∪ suffix = Finset.univ)
    (w : Fin n → ℤ)
    (scale : ℤ) :
    signedTargetAssignments n r w scale ⊆
      partitionPrunedSignedTargetAssignments n r prefixSet suffix w scale := by
  classical
  intro c hc
  change c ∈ (Finset.univ : Finset (Fin n → Fin (2 * r + 1))).filter
    (fun c =>
      (∑ i : Fin n, centeredCoefficient r c i * w i) = scale ∨
      (∑ i : Fin n, centeredCoefficient r c i * w i) = -scale) at hc
  rcases Finset.mem_filter.mp hc with ⟨_, hfull⟩
  have hinterval :=
    finite_box_signed_assignment_survives_partition_pruning
      n prefixSet suffix hdisjoint hcover r
      (∑ i ∈ prefixSet, centeredCoefficient r c i * w i)
      scale w c rfl hfull
  have hreach : canReachSignedTarget
      (∑ i ∈ prefixSet, centeredCoefficient r c i * w i)
      ((r : ℤ) * (∑ i ∈ suffix, |w i|)) scale := by
    rcases hinterval with hpos | hneg
    · exact Or.inl hpos
    · exact Or.inr hneg
  change c ∈ (Finset.univ : Finset (Fin n → Fin (2 * r + 1))).filter
    (fun c =>
      canReachSignedTarget
        (∑ i ∈ prefixSet, centeredCoefficient r c i * w i)
        ((r : ℤ) * (∑ i ∈ suffix, |w i|)) scale)
  exact Finset.mem_filter.mpr ⟨Finset.mem_univ c, hreach⟩


/-- The Python branch is retained exactly when at least one signed target
lies in the interval computed from the remaining suffix. -/
theorem canReachSignedTarget_iff_not_both_outside
    (partialSum capacity scale : ℤ) :
    canReachSignedTarget partialSum capacity scale ↔
      ¬ ((scale < partialSum - capacity ∨ partialSum + capacity < scale) ∧
         (-scale < partialSum - capacity ∨ partialSum + capacity < -scale)) := by
  simp [canReachSignedTarget]
  omega

/-- One Python loop iteration updates the partialSum last coordinate by c*w.
This is the exact state transition performed before the recursive call. -/
def branchPartial (partialSum coefficient weight : ℤ) : ℤ :=
  partialSum + coefficient * weight

/-- The state transition preserves the prefixSet weighted-sum invariant. -/
theorem branchPartial_preserves_prefix_sum
    (partialSum prefixSum coefficient weight : ℤ)
    (hinvariant : partialSum = prefixSum) :
    branchPartial partialSum coefficient weight =
      prefixSum + coefficient * weight := by
  simp [branchPartial, hinvariant]

/-- Every loop coefficient generated by the inclusive Python range
[-r,r] satisfies the Lean coefficient bounds. -/
theorem python_range_coefficient_bounds
    (r coefficient : ℤ)
    (hlo : -r ≤ coefficient)
    (hhi : coefficient ≤ r) :
    -r ≤ coefficient ∧ coefficient ≤ r := ⟨hlo, hhi⟩

/-- If the Python interval predicate rejects a recursive state, then no
completion over the remaining suffix can reach either signed target. -/
theorem rejected_python_state_has_no_signed_completion
    (partialSum capacity scale suffix : ℤ)
    (hcapacity : 0 ≤ capacity)
    (hsuffixLower : -capacity ≤ suffix)
    (hsuffixUpper : suffix ≤ capacity)
    (hreject : ¬ canReachSignedTarget partialSum capacity scale) :
    partialSum + suffix ≠ scale ∧ partialSum + suffix ≠ -scale := by
  have houtside :
      (scale < partialSum - capacity ∨ partialSum + capacity < scale) ∧
      (-scale < partialSum - capacity ∨ partialSum + capacity < -scale) := by
    simp [canReachSignedTarget] at hreject
    omega
  exact signed_target_pruning_is_sound partialSum capacity scale suffix
    hcapacity hsuffixLower hsuffixUpper houtside.1 houtside.2


/-!
## Shard recombination theorem for virtual-cluster execution

A logical worker may receive any shard of the finite coefficient box. If
the shards form a partition, filtering each shard by the exact target
predicate and unioning the results is extensionally identical to filtering
the complete box once. This is the set-theoretic correctness condition
behind deterministic map/reduce execution. It says nothing about physical
GPU hardware or speedup; those are separate implementation and benchmark
questions.
-/

/-- Filtering distributes over the union of two finite shards. -/
theorem target_filter_distributes_over_shards
    {α : Type} [DecidableEq α]
    (left right : Finset α)
    (predicate : α → Prop) [DecidablePred predicate] :
    (left ∪ right).filter predicate =
      left.filter predicate ∪ right.filter predicate := by
  ext x
  simp only [Finset.mem_filter, Finset.mem_union]
  constructor
  · rintro ⟨hleft | hright, hp⟩
    · exact Or.inl ⟨hleft, hp⟩
    · exact Or.inr ⟨hright, hp⟩
  · rintro (⟨hleft, hp⟩ | ⟨hright, hp⟩)
    · exact ⟨Or.inl hleft, hp⟩
    · exact ⟨Or.inr hright, hp⟩

/-- If two finite shards cover the domain, merging their independently
filtered outputs returns exactly the globally filtered domain. -/
theorem partitioned_target_filter_recombines
    {α : Type} [DecidableEq α]
    (domain left right : Finset α)
    (hcover : left ∪ right = domain)
    (predicate : α → Prop) [DecidablePred predicate] :
    domain.filter predicate =
      left.filter predicate ∪ right.filter predicate := by
  rw [← hcover]
  exact target_filter_distributes_over_shards left right predicate


/-!
## Arbitrary finite-shard recombination

The two-shard identity above extends to any finite family of shards.
This is the set-level map/reduce law needed when the virtual cluster has
more than two logical lanes. The theorem is independent of the number of
workers and does not assume that shards are disjoint; coverage is supplied
separately by the caller.
-/

/-- Filtering a finite union of shards is equivalent to filtering each
shard independently and then taking their finite union. -/
theorem target_filter_distributes_over_finite_shards
    {α β : Type} [DecidableEq α] [DecidableEq β]
    (shards : Finset β)
    (fiber : β → Finset α)
    (predicate : α → Prop) [DecidablePred predicate] :
    (shards.biUnion fiber).filter predicate =
      shards.biUnion (fun b => (fiber b).filter predicate) := by
  ext x
  simp only [Finset.mem_filter, Finset.mem_biUnion]
  constructor
  · rintro ⟨⟨b, hb, hxb⟩, hp⟩
    exact ⟨b, hb, hxb, hp⟩
  · rintro ⟨b, hb, hxb, hp⟩
    exact ⟨⟨b, hb, hxb⟩, hp⟩

/-- If an arbitrary finite family of shards covers the full domain,
merging the independently filtered shard outputs gives exactly the
globally filtered domain. -/
theorem finite_shard_target_filter_recombines
    {α β : Type} [DecidableEq α] [DecidableEq β]
    (domain : Finset α)
    (shards : Finset β)
    (fiber : β → Finset α)
    (hcover : shards.biUnion fiber = domain)
    (predicate : α → Prop) [DecidablePred predicate] :
    domain.filter predicate =
      shards.biUnion (fun b => (fiber b).filter predicate) := by
  rw [← hcover]
  exact target_filter_distributes_over_finite_shards shards fiber predicate


/-!
## Composition of a finite family of pruning checks

The single-partition preservation theorem can be composed: a valid
signed-target assignment survives every member of any finite family of
valid prefix/suffix partitions. This is still a preservation theorem for
the exact solution set, not yet an equality theorem for the recursive
program's output.
-/

/-- Every exact signed-target assignment survives all pruning checks in
a finite family of valid coordinate partitions. -/
theorem signed_target_survives_finite_family_of_partitions
    (n r : ℕ)
    (partitions : Finset (Finset (Fin n) × Finset (Fin n)))
    (hvalid : ∀ p ∈ partitions,
      Disjoint p.1 p.2 ∧ p.1 ∪ p.2 = Finset.univ)
    (w : Fin n → ℤ)
    (scale : ℤ)
    (c : Fin n → Fin (2 * r + 1))
    (hc : c ∈ signedTargetAssignments n r w scale) :
    ∀ p ∈ partitions,
      canReachSignedTarget
        (∑ i ∈ p.1, centeredCoefficient r c i * w i)
        ((r : ℤ) * (∑ i ∈ p.2, |w i|)) scale := by
  classical
  intro p hp
  have hpartition := hvalid p hp
  have hsurvives :=
    signed_target_assignments_survive_partition_pruning
      n r p.1 p.2 hpartition.1 hpartition.2 w scale hc
  change c ∈ (boundedCoefficientBox n r).filter
    (fun x =>
      canReachSignedTarget
        (∑ i ∈ p.1, centeredCoefficient r x i * w i)
        ((r : ℤ) * (∑ i ∈ p.2, |w i|)) scale) at hsurvives
  exact (Finset.mem_filter.mp hsurvives).2


/-!
## Exact finite model of all-prefix interval pruning

We now define the mathematical result of checking the interval predicate
at every prefix depth of a coefficient tuple. Unlike a single pruning
step, this model has a terminal check with an empty suffix. At that final
depth the interval has zero width, so survival forces the exact signed
target equation. The theorem below identifies this all-prefix model
extensionally with the exhaustive signed-target set.
-/

/-- Coordinates strictly before depth k. -/
def prefixCoordinates (n : ℕ) (k : ℕ) : Finset (Fin n) :=
  Finset.univ.filter (fun i => i.val < k)

/-- Coordinates at or after depth k. -/
def suffixCoordinates (n : ℕ) (k : ℕ) : Finset (Fin n) :=
  Finset.univ.filter (fun i => k ≤ i.val)

/-- A finite-box assignment survives the interval test at every depth. -/
noncomputable def allPrefixPrunedSignedTargetAssignments
    (n r : ℕ) (w : Fin n → ℤ) (scale : ℤ) :
    Finset (Fin n → Fin (2 * r + 1)) :=
  (by
    classical
    exact (boundedCoefficientBox n r).filter (fun c =>
      ∀ k : Fin (n + 1),
        canReachSignedTarget
          (∑ i ∈ prefixCoordinates n k.val,
            centeredCoefficient r c i * w i)
          ((r : ℤ) * (∑ i ∈ suffixCoordinates n k.val, |w i|))
          scale))

/-- At every depth, prefix and suffix coordinates form a disjoint
cover of the complete finite coordinate set. -/
theorem prefix_suffix_coordinates_partition
    (n : ℕ) (k : ℕ) :
    Disjoint (prefixCoordinates n k) (suffixCoordinates n k) ∧
      prefixCoordinates n k ∪ suffixCoordinates n k = Finset.univ := by
  constructor
  · apply Finset.disjoint_left.mpr
    intro i hprefix hsuffix
    have hp := (Finset.mem_filter.mp hprefix).2
    have hs := (Finset.mem_filter.mp hsuffix).2
    omega
  · ext i
    simp [prefixCoordinates, suffixCoordinates]
    omega

/-- The all-prefix interval-pruned finite model is exactly the exhaustive
set of assignments reaching either signed target. The terminal-depth
check gives the reverse inclusion; the soundness invariant gives the
forward inclusion. -/
theorem all_prefix_pruning_equals_signed_target_assignments
    (n r : ℕ) (w : Fin n → ℤ) (scale : ℤ) :
    allPrefixPrunedSignedTargetAssignments n r w scale =
      signedTargetAssignments n r w scale := by
  classical
  ext c
  constructor
  · intro hc
    change c ∈ (boundedCoefficientBox n r).filter (fun x =>
      ∀ k : Fin (n + 1),
        canReachSignedTarget
          (∑ i ∈ prefixCoordinates n k.val,
            centeredCoefficient r x i * w i)
          ((r : ℤ) * (∑ i ∈ suffixCoordinates n k.val, |w i|))
          scale) at hc
    have hchecks := (Finset.mem_filter.mp hc).2
    have hterminal := hchecks ⟨n, Nat.lt_succ_self n⟩
    have hprefix :
        prefixCoordinates n n = Finset.univ := by
      ext i
      simp [prefixCoordinates]
    have hsuffix :
        suffixCoordinates n n = ∅ := by
      ext i
      simp [suffixCoordinates]
    have hterminal' :
        canReachSignedTarget
          (∑ i : Fin n, centeredCoefficient r c i * w i) 0 scale := by
      rw [hprefix, hsuffix] at hterminal
      simpa using hterminal
    have htarget :
        (∑ i : Fin n, centeredCoefficient r c i * w i) = scale ∨
        (∑ i : Fin n, centeredCoefficient r c i * w i) = -scale := by
      simp [canReachSignedTarget] at hterminal'
      omega
    change c ∈ (boundedCoefficientBox n r).filter
      (fun x =>
        (∑ i : Fin n, centeredCoefficient r x i * w i) = scale ∨
        (∑ i : Fin n, centeredCoefficient r x i * w i) = -scale)
    exact Finset.mem_filter.mpr
      ⟨Finset.mem_univ c, htarget⟩
  · intro hc
    have htarget := (Finset.mem_filter.mp hc).2
    change c ∈ (boundedCoefficientBox n r).filter (fun x =>
      ∀ k : Fin (n + 1),
        canReachSignedTarget
          (∑ i ∈ prefixCoordinates n k.val,
            centeredCoefficient r x i * w i)
          ((r : ℤ) * (∑ i ∈ suffixCoordinates n k.val, |w i|))
          scale)
    apply Finset.mem_filter.mpr
    constructor
    · simp [boundedCoefficientBox]
    · intro k
      have hpart := prefix_suffix_coordinates_partition n k.val
      have hsurvive :=
        finite_box_signed_assignment_survives_partition_pruning
          n (prefixCoordinates n k.val) (suffixCoordinates n k.val)
          hpart.1 hpart.2 r
          (∑ i ∈ prefixCoordinates n k.val,
            centeredCoefficient r c i * w i)
          scale w c rfl htarget
      rcases hsurvive with hpos | hneg
      · exact Or.inl hpos
      · exact Or.inr hneg

/-!
## Exact modular-residue pruning reference model

The Python search builds suffix residue tables modulo small moduli. The
following finite reference model states the mathematical contract those
tables must satisfy: every legal suffix assignment contributes a residue
in the reachable set. If neither signed target difference is in that
set, no bounded completion can hit either target.

This is an exhaustive finite-set specification, not yet a proof that a
particular optimized dynamic-programming implementation refines it.
-/

/-- All residues of suffix sums induced by the finite coefficient box. -/
def boundedSuffixResidues
    (p n r : ℕ)
    (suffix : Finset (Fin n))
    (w : Fin n → ℤ) : Finset (ZMod p) :=
  (Finset.univ : Finset (Fin n → Fin (2 * r + 1))).image
    (fun c =>
      ((∑ i ∈ suffix, centeredCoefficient r c i * w i : ℤ) : ZMod p))

/-- Every legal finite-box assignment contributes a member of the exact
reachable suffix-residue set. -/
theorem bounded_suffix_sum_residue_mem
    (p n r : ℕ)
    (suffix : Finset (Fin n))
    (w : Fin n → ℤ)
    (c : Fin n → Fin (2 * r + 1)) :
    ((∑ i ∈ suffix, centeredCoefficient r c i * w i : ℤ) : ZMod p) ∈
      boundedSuffixResidues p n r suffix w := by
  exact Finset.mem_image.mpr ⟨c, Finset.mem_univ c, rfl⟩

/-- Modular pruning is sound relative to the exact finite residue set:
if neither signed target difference is reachable modulo p, no legal
coefficient assignment in the declared finite box can complete the
partial sum to either +scale or -scale. -/
theorem modular_residue_pruning_is_sound
    (p n r : ℕ)
    (suffix : Finset (Fin n))
    (w : Fin n → ℤ)
    (partialSum scale : ℤ)
    (hpositive_absent :
      ((scale - partialSum : ℤ) : ZMod p) ∉
        boundedSuffixResidues p n r suffix w)
    (hnegative_absent :
      ((-scale - partialSum : ℤ) : ZMod p) ∉
        boundedSuffixResidues p n r suffix w) :
    ¬ ∃ c : Fin n → Fin (2 * r + 1),
      (partialSum +
        (∑ i ∈ suffix, centeredCoefficient r c i * w i) = scale) ∨
      (partialSum +
        (∑ i ∈ suffix, centeredCoefficient r c i * w i) = -scale) := by
  rintro ⟨c, htargets⟩
  have hres := bounded_suffix_sum_residue_mem p n r suffix w c
  rcases htargets with hpositive | hnegative
  · have hsum :
        (∑ i ∈ suffix, centeredCoefficient r c i * w i : ℤ) =
          scale - partialSum := by
      omega
    apply hpositive_absent
    simpa [hsum] using hres
  · have hsum :
        (∑ i ∈ suffix, centeredCoefficient r c i * w i : ℤ) =
          -scale - partialSum := by
      omega
    apply hnegative_absent
    simpa [hsum] using hres




/-!
## One-step modular dynamic-programming transition

This is the exact finite-set transition used by the suffix-residue DP:
combine every legal next coefficient with every residue already reachable
from the shorter suffix. The theorem below records the transition's
membership contract. The recursive Lean DP is then proved equal to the
independent exhaustive coefficient-list oracle in
`suffix_residues_dp_eq_exhaustive` below.

That theorem formalizes the mathematical recurrence. It does not, by itself,
formally verify the execution of the separate Python source code; the Python
implementation is checked against an independent exhaustive oracle by tests.
-/

/-- Extend a suffix residue set by one coefficient coordinate. -/
def suffixResidueStep
    (p r : ℕ) (weight : ℤ) (next : Finset (ZMod p)) :
    Finset (ZMod p) :=
  ((Finset.univ : Finset (Fin (2 * r + 1))).product next).image
    (fun pair =>
      (((((pair.1.val : ℤ) - (r : ℤ)) * weight : ℤ) : ZMod p) + pair.2))

/-!
## Integer representation bridge for the Python coefficient and residue domains

The finite coefficient index used by the Lean transition represents exactly
the centered integer interval used by Python's `range(-radius, radius + 1)`.
For positive moduli, `ZMod.val` gives the canonical natural representative,
and `ZMod.val_intCast` identifies it with integer remainder.
-/

/-- The canonical natural representative of an integer cast to ZMod p,
when viewed as an integer, is exactly Python's nonnegative remainder. -/
theorem zmod_intCast_canonical_representative
    (p : ℕ) [NeZero p] (x : ℤ) :
    ((↑((x : ZMod p).val) : ℤ)) = x % (p : ℤ) := by
  exact ZMod.val_intCast x

/-- Every legal coefficient combined with an already reachable suffix
residue is included by the one-step DP transition. -/
theorem suffix_residue_step_mem
    (p r : ℕ) (weight : ℤ) (next : Finset (ZMod p))
    (coefficient : Fin (2 * r + 1)) (residue : ZMod p)
    (hresidue : residue ∈ next) :
    (((((coefficient.val : ℤ) - (r : ℤ)) * weight : ℤ) : ZMod p) +
      residue) ∈ suffixResidueStep p r weight next := by
  apply Finset.mem_image.mpr
  refine ⟨(coefficient, residue), Finset.mem_product.mpr
    ⟨Finset.mem_univ coefficient, hresidue⟩, rfl⟩


/-!
## Canonical-integer update bridge for the Python residue transition

Python stores residues as integers in [0,p), and updates them with
`(residue + coefficient * weight) % p`.  The Lean transition stores the
same residue class in `ZMod p`.  The lemmas below connect one update
directly to the canonical nonnegative integer representative.  This is a
one-step representation theorem; it does not prove execution of the
Python function or the whole mutable-table loop.
-/

/-- Casting a sum into `ZMod p` and taking its canonical representative
is the same as reducing the integer sum modulo p. -/
theorem zmod_intCast_add_canonical_representative
    (p : ℕ) [NeZero p] (x y : ℤ) :
    (((((x : ZMod p) + (y : ZMod p)).val : ℕ) : ℤ)) =
      (x + y) % (p : ℤ) := by
  simpa only [Int.cast_add] using (ZMod.val_intCast (x + y))

/-- A single Lean suffix-residue transition has exactly the integer
remainder used by Python's `(residue + coefficient * weight) % modulus`.
The membership conjunct records that this very transition result is
included in the Lean one-step DP set. -/
theorem suffix_residue_step_matches_python_remainder
    (p r : ℕ) [NeZero p]
    (weight residue : ℤ)
    (next : Finset (ZMod p))
    (coefficient : Fin (2 * r + 1))
    (hresidue : (residue : ZMod p) ∈ next) :
    (((((residue : ZMod p) +
      ((((coefficient.val : ℤ) - (r : ℤ)) * weight : ℤ) : ZMod p)).val : ℕ) : ℤ)) =
        (residue + ((coefficient.val : ℤ) - (r : ℤ)) * weight) % (p : ℤ) ∧
      ((residue : ZMod p) +
        ((((coefficient.val : ℤ) - (r : ℤ)) * weight : ℤ) : ZMod p)) ∈
          suffixResidueStep p r weight next := by
  constructor
  · exact zmod_intCast_add_canonical_representative p residue
      (((coefficient.val : ℤ) - (r : ℤ)) * weight)
  · simpa [add_comm] using
      (suffix_residue_step_mem p r weight next coefficient
        (residue : ZMod p) hresidue)



/-!
## Recursive suffix-residue DP against an explicit coefficient-list oracle

The finite coefficient lists are generated independently as a Cartesian
product. The exhaustive residue set maps those complete assignments to
their weighted sums. The DP table is then defined by the one-coordinate
transition. The intended theorem identifies both constructions exactly.
-/

/-- All centered coefficient lists of the length of the supplied weights. -/
def boundedCoefficientLists (r : ℕ) : List ℤ → Finset (List ℤ)
  | [] => {[]}
  | _ :: weights =>
      ((Finset.univ : Finset (Fin (2 * r + 1))).product
        (boundedCoefficientLists r weights)).image
        (fun pair => (((pair.1.val : ℤ) - (r : ℤ)) :: pair.2))

/-- Dot product of two lists, with zero for a length mismatch. -/
def listWeightedSum : List ℤ → List ℤ → ℤ
  | [], _ => 0
  | _ :: _, [] => 0
  | weight :: weights, coefficient :: coefficients =>
      coefficient * weight + listWeightedSum weights coefficients

/-- Exhaustive residue oracle: enumerate complete coefficient lists first. -/
def exhaustiveSuffixResidues (p r : ℕ) (weights : List ℤ) :
    Finset (ZMod p) :=
  (boundedCoefficientLists r weights).image
    (fun coefficients =>      ((listWeightedSum weights coefficients : ℤ) : ZMod p))

/-- Iterative suffix-residue table, starting from the empty suffix {0}. -/
def suffixResiduesDP (p r : ℕ) : List ℤ → Finset (ZMod p)
  | [] => {0}
  | weight :: weights =>
      suffixResidueStep p r weight (suffixResiduesDP p r weights)

/-- Every generated coefficient list has exactly the length of its weights. -/
theorem bounded_coefficient_lists_length
    (r : ℕ) (weights : List ℤ) :
    ∀ coefficients ∈ boundedCoefficientLists r weights,
      coefficients.length = weights.length := by
  induction weights with
  | nil =>
      intro coefficients hcoeff
      simp [boundedCoefficientLists] at hcoeff
      simp [hcoeff]
  | cons weight weights ih =>
      intro coefficients hcoeff
      have hcoeff' :
          coefficients ∈
            ((Finset.univ : Finset (Fin (2 * r + 1))).product
              (boundedCoefficientLists r weights)).image
              (fun pair => (((pair.1.val : ℤ) - (r : ℤ)) :: pair.2)) := by
        simpa only [boundedCoefficientLists] using hcoeff
      rcases Finset.mem_image.mp hcoeff' with ⟨pair, hp, hEq⟩
      rcases pair with ⟨head, tail⟩
      have htail : tail ∈ boundedCoefficientLists r weights :=
        (Finset.mem_product.mp hp).2
      subst coefficients
      simp [ih tail htail]

/-- The suffix DP and the independent full coefficient-list oracle agree. -/
theorem suffix_residues_dp_eq_exhaustive
    (p r : ℕ) (weights : List ℤ) :
    suffixResiduesDP p r weights =
      exhaustiveSuffixResidues p r weights := by
  induction weights with
  | nil =>
      simp [suffixResiduesDP, exhaustiveSuffixResidues,
        boundedCoefficientLists, listWeightedSum]
  | cons weight weights ih =>
      classical
      ext residue
      constructor
      · intro h
        rcases Finset.mem_image.mp h with
          ⟨⟨head, tailResidue⟩, hp, rfl⟩
        have htailDP : tailResidue ∈ suffixResiduesDP p r weights :=
          (Finset.mem_product.mp hp).2
        have htailEx : tailResidue ∈ exhaustiveSuffixResidues p r weights := by
          rw [← ih]
          exact htailDP
        rcases Finset.mem_image.mp htailEx with
          ⟨tailCoeffs, htailCoeffs, htailValue⟩
        apply Finset.mem_image.mpr
        refine ⟨((head.val : ℤ) - (r : ℤ)) :: tailCoeffs, ?_, ?_⟩
        · apply Finset.mem_image.mpr
          refine ⟨(head, tailCoeffs),
            Finset.mem_product.mpr ⟨Finset.mem_univ _, htailCoeffs⟩, rfl⟩
        · simp [listWeightedSum, htailValue]
      · intro h
        rcases Finset.mem_image.mp h with
          ⟨coeffs, hcoeffs, hvalue⟩
        have hcoeffs' :
            coeffs ∈
              ((Finset.univ : Finset (Fin (2 * r + 1))).product
                (boundedCoefficientLists r weights)).image
                (fun pair => (((pair.1.val : ℤ) - (r : ℤ)) :: pair.2)) := by
          simpa only [boundedCoefficientLists] using hcoeffs
        rcases Finset.mem_image.mp hcoeffs' with
          ⟨pair, hp, hcoeffEq⟩
        rcases pair with ⟨head, tailCoeffs⟩
        have htailCoeffs : tailCoeffs ∈ boundedCoefficientLists r weights :=
          (Finset.mem_product.mp hp).2
        subst coeffs
        let tailResidue : ZMod p :=
          ((listWeightedSum weights tailCoeffs : ℤ) : ZMod p)
        have htailEx : tailResidue ∈ exhaustiveSuffixResidues p r weights := by
          apply Finset.mem_image.mpr
          exact ⟨tailCoeffs, htailCoeffs, rfl⟩
        have htailDP : tailResidue ∈ suffixResiduesDP p r weights := by
          rw [ih]
          exact htailEx
        apply Finset.mem_image.mpr
        refine ⟨(head, tailResidue),
          Finset.mem_product.mpr ⟨Finset.mem_univ _, htailDP⟩, ?_⟩
        simpa [tailResidue, listWeightedSum] using hvalue


/--
Multi-modulus signed pruning is sound even when the two signs are
excluded by different moduli. This is the exact logical shape used by
the Python filter: +scale must be absent for at least one checked
modulus, and -scale must be absent for at least one checked modulus.
The witnesses pPositive and pNegative need not be equal.
-/
theorem multi_modular_signed_target_pruning_is_sound
    (moduli : Finset ℕ)
    (n r : ℕ)
    (suffix : Finset (Fin n))
    (w : Fin n → ℤ)
    (partialSum scale : ℤ)
    (hpositive_absent :
      ∃ p ∈ moduli,
        ((scale - partialSum : ℤ) : ZMod p) ∉
          boundedSuffixResidues p n r suffix w)
    (hnegative_absent :
      ∃ p ∈ moduli,
        ((-scale - partialSum : ℤ) : ZMod p) ∉
          boundedSuffixResidues p n r suffix w) :
    ¬ ∃ c : Fin n → Fin (2 * r + 1),
      (partialSum +
        (∑ i ∈ suffix, centeredCoefficient r c i * w i) = scale) ∨
      (partialSum +
        (∑ i ∈ suffix, centeredCoefficient r c i * w i) = -scale) := by
  rintro ⟨c, htargets⟩
  rcases htargets with hpositive | hnegative
  · rcases hpositive_absent with ⟨p, _hp, hAbsent⟩
    have hres := bounded_suffix_sum_residue_mem p n r suffix w c
    have hsum :
        (∑ i ∈ suffix, centeredCoefficient r c i * w i : ℤ) =
          scale - partialSum := by
      omega
    apply hAbsent
    simpa [hsum] using hres
  · rcases hnegative_absent with ⟨p, _hp, hAbsent⟩
    have hres := bounded_suffix_sum_residue_mem p n r suffix w c
    have hsum :
        (∑ i ∈ suffix, centeredCoefficient r c i * w i : ℤ) =
          -scale - partialSum := by
      omega
    apply hAbsent
    simpa [hsum] using hres

/-- A bounded coefficient list is represented by the recursive suffix DP. -/
theorem suffix_residue_dp_sum_mem
    (p r : ℕ) (weights coefficients : List ℤ)
    (hcoefficients : coefficients ∈ boundedCoefficientLists r weights) :
    ((listWeightedSum weights coefficients : ℤ) : ZMod p) ∈
      suffixResiduesDP p r weights := by
  rw [suffix_residues_dp_eq_exhaustive]
  exact Finset.mem_image.mpr ⟨coefficients, hcoefficients, rfl⟩

/--
Multi-modulus signed pruning is sound directly for the recursive list DP.
The positive and negative targets may be excluded by different moduli.
This is the same sign-coherent condition used by the Python predicate.
-/
theorem multi_modular_signed_target_pruning_is_sound_for_dp
    (moduli : Finset ℕ)
    (r : ℕ)
    (weights : List ℤ)
    (partialSum scale : ℤ)
    (hpositive_absent :
      ∃ p ∈ moduli,
        ((scale - partialSum : ℤ) : ZMod p) ∉
          suffixResiduesDP p r weights)
    (hnegative_absent :
      ∃ p ∈ moduli,
        ((-scale - partialSum : ℤ) : ZMod p) ∉
          suffixResiduesDP p r weights) :
    ¬ ∃ coefficients ∈ boundedCoefficientLists r weights,
      (partialSum + listWeightedSum weights coefficients = scale) ∨
      (partialSum + listWeightedSum weights coefficients = -scale) := by
  rintro ⟨coefficients, hcoefficients, htargets⟩
  rcases htargets with hpositive | hnegative
  · rcases hpositive_absent with ⟨p, _hp, hAbsent⟩
    have hres := suffix_residue_dp_sum_mem p r weights coefficients hcoefficients
    have hsum :
        listWeightedSum weights coefficients = scale - partialSum := by
      omega
    apply hAbsent
    simpa [hsum] using hres
  · rcases hnegative_absent with ⟨p, _hp, hAbsent⟩
    have hres := suffix_residue_dp_sum_mem p r weights coefficients hcoefficients
    have hsum :
        listWeightedSum weights coefficients = -scale - partialSum := by
      omega
    apply hAbsent
    simpa [hsum] using hres



/-!
## Reverse-filled suffix table model

The Python helper stores the recursive suffix sets in an array of length
n+1, with the empty suffix at index n. Its descending loop computes each
earlier entry from the next entry. The list below uses the same layout:
the head is the full suffix (index 0), and the final element is {0}
(the empty suffix). This makes the array recurrence explicit in Lean.
-/

/-- The complete suffix table in Python's index order: entry i describes
the suffix beginning at i; the final entry describes the empty suffix. -/
def suffixResidueTable (p r : ℕ) : List ℤ → List (Finset (ZMod p))
  | [] => [{0}]
  | weight :: weights =>
      let tailTable := suffixResidueTable p r weights
      suffixResidueStep p r weight (tailTable.head?.getD {0}) :: tailTable

/-- The reverse-filled table always has one entry for every suffix,
including the empty suffix. -/
theorem suffix_residue_table_length
    (p r : ℕ) (weights : List ℤ) :
    (suffixResidueTable p r weights).length = weights.length + 1 := by
  induction weights with
  | nil => simp [suffixResidueTable]
  | cons weight weights ih =>
      simp [suffixResidueTable, ih]

/-- Entry zero of the reverse-filled table is exactly the recursive DP
state. This is the invariant maintained by each descending array update. -/
theorem suffix_residue_table_head_eq_dp
    (p r : ℕ) (weights : List ℤ) :
    (suffixResidueTable p r weights).head?.getD {0} =
      suffixResiduesDP p r weights := by
  induction weights with
  | nil => simp [suffixResidueTable, suffixResiduesDP]
  | cons weight weights ih =>
      change
        suffixResidueStep p r weight
          ((suffixResidueTable p r weights).head?.getD {0}) =
        suffixResidueStep p r weight (suffixResiduesDP p r weights)
      rw [ih]

/-- Every table entry is a reachable residue set for the corresponding
suffix. The recursive table layout is therefore a sequence of the same
DP states, not a second or approximate algorithm. -/
theorem suffix_residue_table_get_eq_dp_drop
    (p r : ℕ) (weights : List ℤ) (i : ℕ)
    (hi : i ≤ weights.length) :
    (suffixResidueTable p r weights)[i]? =
      some (suffixResiduesDP p r (weights.drop i)) := by
  induction weights generalizing i with
  | nil =>
      have hzero : i = 0 := by
        have hi' : i ≤ 0 := by simpa using hi
        exact Nat.eq_zero_of_le_zero hi'
      subst i
      simp [suffixResidueTable, suffixResiduesDP]
  | cons weight weights ih =>
      cases i with
      | zero =>
          simp [suffixResidueTable, suffixResiduesDP]
          rw [suffix_residue_table_head_eq_dp]
      | succ i =>
          have hi' : i ≤ weights.length := by simpa using hi
          simpa [suffixResidueTable, List.drop] using ih i hi'


/-!
## Reverse-order fold model of the table-building loop

The Python implementation starts with the empty-suffix state and visits
weights from right to left. At each iteration it prepends the newly computed
state to the table. This fold model captures that execution order without
claiming to execute Python or to verify Python's runtime.
-/

/-- One reverse-loop iteration: compute the state for the next weight and
prepend it to the already-built suffix table. -/
def suffixResidueTableReverseFold (p r : ℕ) (weights : List ℤ) :
    List (Finset (ZMod p)) :=
  weights.reverse.foldl
    (fun table weight =>
      suffixResidueStep p r weight (table.head?.getD {0}) :: table)
    [{0}]

/-- The right-to-left fold produces exactly the same ordered suffix table
as the recursive specification. This proves the reverse iteration order
and table-state invariant at the mathematical list level. -/
theorem suffix_residue_table_reverse_fold_eq
    (p r : ℕ) (weights : List ℤ) :
    suffixResidueTableReverseFold p r weights =
      suffixResidueTable p r weights := by
  induction weights with
  | nil =>
      simp [suffixResidueTableReverseFold, suffixResidueTable]
  | cons weight weights ih =>
      simp only [suffixResidueTableReverseFold, List.reverse_cons]
      rw [List.foldl_append]
      simp only [List.foldl_cons, List.foldl_nil]
      change
        suffixResidueStep p r weight
          ((suffixResidueTableReverseFold p r weights).head?.getD {0}) ::
          suffixResidueTableReverseFold p r weights =
        suffixResidueTable p r (weight :: weights)
      rw [ih]
      rfl


/-!
## Complete suffix-table to exhaustive-oracle correspondence

The reverse-fold table is the list-level model of the Python descending
suffix-table construction.  Combining its per-index invariant with the
DP/exhaustive-oracle theorem identifies every table entry, not only the
first one, with the exhaustive coefficient-list specification for that
suffix.
-/
/-- Every entry of the recursive suffix table equals the independent
exhaustive coefficient-list residue set for the corresponding suffix. -/
theorem suffix_residue_table_get_eq_exhaustive_drop
    (p r : ℕ) (weights : List ℤ) (i : ℕ)
    (hi : i ≤ weights.length) :
    (suffixResidueTable p r weights)[i]? =
      some (exhaustiveSuffixResidues p r (weights.drop i)) := by
  rw [suffix_residue_table_get_eq_dp_drop p r weights i hi]
  rw [suffix_residues_dp_eq_exhaustive]

/-- The reverse-order fold table has the same exhaustive specification at
every index.  This composes the operational-order model, the recursive
table invariant, and the independent exhaustive-oracle theorem. -/
theorem suffix_residue_reverse_fold_get_eq_exhaustive_drop
    (p r : ℕ) (weights : List ℤ) (i : ℕ)
    (hi : i ≤ weights.length) :
    (suffixResidueTableReverseFold p r weights)[i]? =
      some (exhaustiveSuffixResidues p r (weights.drop i)) := by
  rw [suffix_residue_table_reverse_fold_eq]
  exact suffix_residue_table_get_eq_exhaustive_drop p r weights i hi

/-- Membership in a table entry is equivalent to the existence of a
bounded coefficient list for that suffix producing the residue. -/
theorem suffix_residue_reverse_fold_mem_iff_exists_coefficients
    (p r : ℕ) (weights : List ℤ) (i : ℕ)
    (hi : i ≤ weights.length) (residue : ZMod p) :
    residue ∈ (suffixResidueTableReverseFold p r weights)[i]?.getD ∅ ↔
      ∃ coefficients ∈ boundedCoefficientLists r (weights.drop i),
        ((listWeightedSum (weights.drop i) coefficients : ℤ) : ZMod p) = residue := by
  rw [suffix_residue_reverse_fold_get_eq_exhaustive_drop p r weights i hi]
  simp [exhaustiveSuffixResidues]


/-!
## Python's concrete nonnegative-integer residue representation

The Python helper stores each residue as an ordinary integer in
`[0, p)`.  Lean's `ZMod p` stores the corresponding residue class.
The definitions and theorems below lift the scalar canonical-representative
identity to the complete exhaustive suffix-residue set and then to every
entry of the reverse-fold table.
-/

/-- The exhaustive suffix oracle represented as Python-style nonnegative
integer remainders.  The `Int.toNat` makes the nonnegative representative
explicit; the theorem below uses positivity of `p`. -/
def pythonSuffixResidues (p r : ℕ) (weights : List ℤ) : Finset ℕ :=
  (boundedCoefficientLists r weights).image
    (fun coefficients =>
      Int.toNat (listWeightedSum weights coefficients % (p : ℤ)))

/-- Mapping every Lean residue in the exhaustive oracle to its canonical
natural representative gives exactly the integer-remainder oracle used by
Python, for every positive modulus. -/
theorem zmod_exhaustive_image_val_eq_python_suffix_residues
    (p r : ℕ) (weights : List ℤ) (hp : 0 < p) :
    Finset.image (fun residue : ZMod p => residue.val)
      (exhaustiveSuffixResidues p r weights) =
        pythonSuffixResidues p r weights := by
  have : NeZero p := ⟨Nat.ne_of_gt hp⟩
  unfold exhaustiveSuffixResidues pythonSuffixResidues
  rw [Finset.image_image]
  apply Finset.image_congr
  intro coefficients hcoeff
  let x := listWeightedSum weights coefficients
  have hmod_nonneg : 0 ≤ x % (p : ℤ) := by
    exact Int.emod_nonneg x (by exact_mod_cast (Nat.ne_of_gt hp))
  have hval : ((x : ZMod p).val : ℤ) = x % (p : ℤ) :=
    zmod_intCast_canonical_representative p x
  have hnat := congrArg Int.toNat hval
  change ((x : ZMod p).val) = Int.toNat (x % (p : ℤ))
  omega

/-- Every reverse-fold table entry, after conversion to Python's canonical
natural representatives, is exactly the Python-style exhaustive residue
set for the corresponding suffix.  This is the complete mathematical
representation bridge; it does not claim to verify Python interpreter
execution or mutable set/list operations. -/
theorem suffix_residue_reverse_fold_get_eq_python_remainders
    (p r : ℕ) (weights : List ℤ) (i : ℕ)
    (hi : i ≤ weights.length) (hp : 0 < p) :
    Finset.image (fun residue : ZMod p => residue.val)
      ((suffixResidueTableReverseFold p r weights)[i]?.getD ∅) =
        pythonSuffixResidues p r (weights.drop i) := by
  rw [suffix_residue_reverse_fold_get_eq_exhaustive_drop p r weights i hi]
  simp only [Option.getD_some]
  exact zmod_exhaustive_image_val_eq_python_suffix_residues
    p r (weights.drop i) hp


/-- A common divisor of every suffix weight divides every integer
weighted suffix sum. This is the algebraic core of GCD-based pruning. -/
theorem common_divisor_dvd_bounded_suffix_sum
    {n : ℕ}
    (suffix : Finset (Fin n))
    (g : ℤ)
    (c w : Fin n → ℤ)
    (hcommon : ∀ i ∈ suffix, g ∣ w i) :
    g ∣ ∑ i ∈ suffix, c i * w i := by
  apply Finset.dvd_sum
  intro i hi
  simpa [mul_comm] using dvd_mul_of_dvd_left (hcommon i hi) (c i)

/-- GCD-style pruning is sound whenever the selected common divisor
excludes each signed target difference. The two signs may be excluded
by the same divisor, as in the suffix-GCD filter. -/
theorem common_divisor_signed_target_pruning_is_sound
    {n : ℕ}
    (suffix : Finset (Fin n))
    (g : ℤ)
    (w : Fin n → ℤ)
    (partialSum scale : ℤ)
    (hcommon : ∀ i ∈ suffix, g ∣ w i)
    (hpositive_absent : ¬ g ∣ scale - partialSum)
    (hnegative_absent : ¬ g ∣ -scale - partialSum) :
    ¬ ∃ c : Fin n → ℤ,
      (partialSum + (∑ i ∈ suffix, c i * w i) = scale) ∨
      (partialSum + (∑ i ∈ suffix, c i * w i) = -scale) := by
  rintro ⟨c, htargets⟩
  have hsum_dvd := common_divisor_dvd_bounded_suffix_sum
    suffix g c w hcommon
  rcases htargets with hpositive | hnegative
  · have hsum : (∑ i ∈ suffix, c i * w i) = scale - partialSum := by
      omega
    apply hpositive_absent
    simpa [hsum] using hsum_dvd
  · have hsum : (∑ i ∈ suffix, c i * w i) = -scale - partialSum := by
      omega
    apply hnegative_absent
    simpa [hsum] using hsum_dvd


/-- A common divisor of every weight in a list divides its
coefficient-weighted sum. This is the list-shaped form used by the
recursive suffix DP model. -/
theorem common_divisor_dvd_list_weighted_sum
    (weights coefficients : List ℤ)
    (g : ℤ)
    (hcommon : ∀ w ∈ weights, g ∣ w) :
    g ∣ listWeightedSum weights coefficients := by
  induction weights generalizing coefficients with
  | nil =>
      simp [listWeightedSum]
  | cons weight weights ih =>
      cases coefficients with
      | nil =>
          simp [listWeightedSum]
      | cons coefficient coefficients =>
          simp only [listWeightedSum]
          apply dvd_add
          · have hw : g ∣ weight := hcommon weight (by simp)
            simpa [mul_comm] using
              dvd_mul_of_dvd_left hw coefficient
          · apply ih
            intro w hw
            exact hcommon w (by simp [hw])

/-- GCD-style signed pruning for the exact bounded-list model consumed
by the suffix DP: if a common divisor of all suffix weights divides
neither signed target difference, no bounded coefficient list can
complete the current prefix to either signed target. -/
theorem common_divisor_signed_target_pruning_is_sound_for_dp
    (r : ℕ)
    (weights : List ℤ)
    (g : ℤ)
    (partialSum scale : ℤ)
    (hcommon : ∀ w ∈ weights, g ∣ w)
    (hpositive_absent : ¬ g ∣ scale - partialSum)
    (hnegative_absent : ¬ g ∣ -scale - partialSum) :
    ¬ ∃ coefficients ∈ boundedCoefficientLists r weights,
      (partialSum + listWeightedSum weights coefficients = scale) ∨
      (partialSum + listWeightedSum weights coefficients = -scale) := by
  rintro ⟨coefficients, _hcoefficients, htargets⟩
  have hsum_dvd :=
    common_divisor_dvd_list_weighted_sum weights coefficients g hcommon
  rcases htargets with hpositive | hnegative
  · have hsum :
        listWeightedSum weights coefficients = scale - partialSum := by
      omega
    apply hpositive_absent
    simpa [hsum] using hsum_dvd
  · have hsum :
        listWeightedSum weights coefficients = -scale - partialSum := by
      omega
    apply hnegative_absent
    simpa [hsum] using hsum_dvd


/-!
## Computed suffix GCD and the common-divisor hypothesis

The Python search computes the GCD of the absolute values in each
remaining suffix by a right-to-left recurrence.  The list definition
below is the corresponding mathematical fold.  Its divisor theorem
discharges the common-divisor hypothesis required by the pruning proof.
-/

/-- GCD of the absolute values of all integers in a suffix list. -/
def listWeightGcd : List ℤ → ℕ
  | [] => 0
  | weight :: weights => Nat.gcd weight.natAbs (listWeightGcd weights)

/-- The computed list GCD divides every absolute suffix weight. -/
theorem list_weight_gcd_dvd_each
    (weights : List ℤ) :
    ∀ weight ∈ weights, listWeightGcd weights ∣ weight.natAbs := by
  induction weights with
  | nil =>
      intro weight hweight
      simp at hweight
  | cons head tail ih =>
      intro weight hweight
      rcases List.mem_cons.mp hweight with hhead | htail
      · subst weight
        exact Nat.gcd_dvd_left _ _
      · exact dvd_trans (Nat.gcd_dvd_right _ _) (ih weight htail)

/-- Casting the computed natural GCD to integers gives a common divisor
of every weight in the suffix, including negative weights and zero. -/
theorem list_weight_gcd_common_divisor
    (weights : List ℤ) :
    ∀ weight ∈ weights, (listWeightGcd weights : ℤ) ∣ weight := by
  intro weight hweight
  exact Int.natCast_dvd.mpr (list_weight_gcd_dvd_each weights weight hweight)

/-- The signed GCD-pruning theorem with its common-divisor premise
discharged by the GCD computed from the actual suffix list. -/
theorem computed_list_gcd_signed_target_pruning_is_sound
    (r : ℕ)
    (weights : List ℤ)
    (partialSum scale : ℤ)
    (hpositive_absent :
      ¬ (listWeightGcd weights : ℤ) ∣ scale - partialSum)
    (hnegative_absent :
      ¬ (listWeightGcd weights : ℤ) ∣ -scale - partialSum) :
    ¬ ∃ coefficients ∈ boundedCoefficientLists r weights,
      (partialSum + listWeightedSum weights coefficients = scale) ∨
      (partialSum + listWeightedSum weights coefficients = -scale) := by
  apply common_divisor_signed_target_pruning_is_sound_for_dp
    r weights (listWeightGcd weights : ℤ) partialSum scale
    (list_weight_gcd_common_divisor weights)
    hpositive_absent hnegative_absent


/-!
## Full suffix-GCD table recurrence

The Python helper fills a table from right to left, with a terminal zero.
The recursive Lean list below describes the same table in forward order:
the head is obtained by combining the current absolute weight with the
head of the already-built tail table.
-/

/-- Forward representation of Python's suffix-GCD table, including its
terminal zero. The headD fallback is safe because every table has a
terminal entry. -/
def pythonSuffixGcdTable : List ℤ → List ℕ
  | [] => [0]
  | weight :: weights =>
      let tailTable := pythonSuffixGcdTable weights
      Nat.gcd weight.natAbs (tailTable.headD 0) :: tailTable

/-- The next suffix table always has a head equal to the GCD of that suffix. -/
theorem python_suffix_gcd_table_head_eq_list_weight_gcd
    (weights : List ℤ) :
    (pythonSuffixGcdTable weights).headD 0 = listWeightGcd weights := by
  induction weights with
  | nil =>
      simp [pythonSuffixGcdTable, listWeightGcd]
  | cons weight weights ih =>
      change Nat.gcd weight.natAbs
        ((pythonSuffixGcdTable weights).headD 0) =
        Nat.gcd weight.natAbs (listWeightGcd weights)
      rw [ih]

/-- The recursive table has exactly one more entry than the weight list:
one GCD per suffix and the terminal zero. -/
theorem python_suffix_gcd_table_length
    (weights : List ℤ) :
    (pythonSuffixGcdTable weights).length = weights.length + 1 := by
  induction weights with
  | nil =>
      simp [pythonSuffixGcdTable]
  | cons weight weights ih =>
      simp [pythonSuffixGcdTable, ih]

/-- Every table position is the GCD of the matching remaining suffix.
The bound includes the terminal position, whose suffix and GCD are empty/zero.
This is the full per-index invariant, not merely a theorem about the head. -/
theorem python_suffix_gcd_table_get_eq_drop
    (weights : List ℤ) (i : ℕ)
    (hi : i ≤ weights.length) :
    (pythonSuffixGcdTable weights)[i]? =
      some (listWeightGcd (weights.drop i)) := by
  induction weights generalizing i with
  | nil =>
      have hzero : i = 0 := by
        have hi' : i ≤ 0 := by simpa using hi
        exact Nat.eq_zero_of_le_zero hi'
      subst i
      simp [pythonSuffixGcdTable, listWeightGcd]
  | cons weight weights ih =>
      cases i with
      | zero =>
          change
            some (Nat.gcd weight.natAbs
              ((pythonSuffixGcdTable weights).headD 0)) =
            some (Nat.gcd weight.natAbs (listWeightGcd weights))
          congr 1
          rw [python_suffix_gcd_table_head_eq_list_weight_gcd]
      | succ i =>
          have hi' : i ≤ weights.length := by simpa using hi
          simpa [pythonSuffixGcdTable, List.drop] using ih i hi'


/-- One operational recurrence step: prepend gcd(|weight|, next suffix GCD)
to the already-built tail table. -/
theorem python_suffix_gcd_table_step
    (weight : ℤ) (weights : List ℤ) :
    pythonSuffixGcdTable (weight :: weights) =
      Nat.gcd weight.natAbs
        ((pythonSuffixGcdTable weights).headD 0) ::
        pythonSuffixGcdTable weights := by
  rfl

/-!
## Exact divisibility specification of Python's suffix-GCD predicate

Python treats a zero suffix GCD separately: only an already-reached
positive or negative target can pass. For a positive GCD, Python's
remainder checks are equivalent to integer divisibility. These definitions
make both branches explicit in Lean.
-/

/-- The divisibility check performed by Python's remainder-equals-zero
test, including the special zero-divisor branch where Python's helper
checks equality with zero instead of taking a remainder. -/
def pythonGcdDivisibilityCheck (g : ℕ) (x : ℤ) : Prop :=
  if g = 0 then x = 0 else x % (g : ℤ) = 0

/-- Python's zero/nonzero suffix-GCD divisibility check is exactly
integer divisibility by the natural GCD cast to integers. -/
theorem python_gcd_divisibility_check_iff_dvd
    (g : ℕ) (x : ℤ) :
    pythonGcdDivisibilityCheck g x ↔ (g : ℤ) ∣ x := by
  cases g with
  | zero =>
      change (x = 0) ↔ (0 : ℤ) ∣ x
      exact Int.zero_dvd.symm
  | succ g =>
      change (if g + 1 = 0 then x = 0
        else x % ((g + 1 : ℕ) : ℤ) = 0) ↔
        ((g + 1 : ℕ) : ℤ) ∣ x
      split
      · omega
      · exact (Int.dvd_iff_emod_eq_zero).symm

/-- Proposition-level specification of Python's
_gcd_can_reach_signed_target helper. -/
def pythonGcdCanReachSignedTarget
    (partialSum : ℤ) (suffixGcd : ℕ) (scale : ℤ) : Prop :=
  if suffixGcd = 0 then
    partialSum = scale ∨ partialSum = -scale
  else
    pythonGcdDivisibilityCheck suffixGcd (scale - partialSum) ∨
    pythonGcdDivisibilityCheck suffixGcd (-scale - partialSum)

/-- The Python predicate is true exactly when at least one signed target
difference is divisible by the suffix GCD. This includes the all-zero
suffix case, where divisibility by zero means the difference is zero. -/
theorem python_gcd_signed_target_predicate_iff_dvd
    (partialSum : ℤ) (suffixGcd : ℕ) (scale : ℤ) :
    pythonGcdCanReachSignedTarget partialSum suffixGcd scale ↔
      ((suffixGcd : ℤ) ∣ scale - partialSum ∨
       (suffixGcd : ℤ) ∣ -scale - partialSum) := by
  cases suffixGcd with
  | zero =>
      change
        (partialSum = scale ∨ partialSum = -scale) ↔
        ((0 : ℤ) ∣ scale - partialSum ∨
         (0 : ℤ) ∣ -scale - partialSum)
      simp only [Int.zero_dvd]
      constructor
      · rintro (h | h)
        · left
          omega
        · right
          omega
      · rintro (h | h)
        · left
          omega
        · right
          omega
  | succ g =>
      change
        (if g + 1 = 0 then
          partialSum = scale ∨ partialSum = -scale
         else
          pythonGcdDivisibilityCheck (g + 1) (scale - partialSum) ∨
          pythonGcdDivisibilityCheck (g + 1) (-scale - partialSum)) ↔
        (((g + 1 : ℕ) : ℤ) ∣ scale - partialSum ∨
         ((g + 1 : ℕ) : ℤ) ∣ -scale - partialSum)
      split
      · omega
      · rw [python_gcd_divisibility_check_iff_dvd,
        python_gcd_divisibility_check_iff_dvd]

/-- If Python's suffix-GCD predicate rejects a prefix, no bounded
coefficient completion of that suffix can reach either signed target.
This composes the exact modulo/divisibility bridge with the computed-GCD
soundness theorem above. -/
theorem python_gcd_predicate_rejection_is_sound
    (r : ℕ)
    (weights : List ℤ)
    (partialSum scale : ℤ)
    (hreject :
      ¬ pythonGcdCanReachSignedTarget
        partialSum (listWeightGcd weights) scale) :
    ¬ ∃ coefficients ∈ boundedCoefficientLists r weights,
      (partialSum + listWeightedSum weights coefficients = scale) ∨
      (partialSum + listWeightedSum weights coefficients = -scale) := by
  have hspec := python_gcd_signed_target_predicate_iff_dvd
    partialSum (listWeightGcd weights) scale
  have hpositive_absent :
      ¬ (listWeightGcd weights : ℤ) ∣ scale - partialSum := by
    intro hdiv
    apply hreject
    exact hspec.mpr (Or.inl hdiv)
  have hnegative_absent :
      ¬ (listWeightGcd weights : ℤ) ∣ -scale - partialSum := by
    intro hdiv
    apply hreject
    exact hspec.mpr (Or.inr hdiv)
  exact computed_list_gcd_signed_target_pruning_is_sound
    r weights partialSum scale hpositive_absent hnegative_absent




/--
The exact conjunction tested by Python's `viable_targets` for one target.
The suffix is selected by the current index; the residual must lie inside
the remaining absolute capacity, pass the suffix-GCD divisibility check,
and belong to every configured suffix-residue set. Moduli are required to
be positive here; the Python API imposes the stronger bound `p >= 2`.
-/
def pythonViableTarget
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum target : ℤ) (moduli : List ℕ) : Prop :=
  let suffix := weights.drop index
  let residual := target - partialSum
  (-listSuffixCapacity (r : ℤ) suffix ≤ residual) ∧
  residual ≤ listSuffixCapacity (r : ℤ) suffix ∧
  pythonGcdDivisibilityCheck (listWeightGcd suffix) residual ∧
  ∀ p ∈ moduli, 0 < p →
    Int.toNat (residual % (p : ℤ)) ∈ pythonSuffixResidues p r suffix


/-!
## Executable-order model of Python's viable-target checks

The Python implementation checks one target in this order:
remaining-capacity lower bound, remaining-capacity upper bound,
suffix-GCD divisibility, then modular residue membership in the configured
modulus order. The GCD branch uses an explicit Bool implementation rather
than asking Lean to synthesize Decidable for a proposition-valued helper.
The modular list uses List.all, preserving short-circuit order.
-/

/-- Executable counterpart of Python's zero/nonzero suffix-GCD test. -/
def pythonGcdDivisibilityCheckBool (g : ℕ) (x : ℤ) : Bool :=
  if g == 0 then x == 0 else x % (g : ℤ) == 0

/-- The executable GCD test agrees exactly with its proposition-level spec. -/
theorem python_gcd_divisibility_check_bool_eq_true_iff
    (g : ℕ) (x : ℤ) :
    pythonGcdDivisibilityCheckBool g x = true ↔
      pythonGcdDivisibilityCheck g x := by
  cases g with
  | zero =>
      simp [pythonGcdDivisibilityCheckBool, pythonGcdDivisibilityCheck]
  | succ g =>
      simp [pythonGcdDivisibilityCheckBool, pythonGcdDivisibilityCheck]

/-- Boolean decision procedure for the concrete ordered viability checks.
The nested conditionals preserve Python's short-circuit order. -/
def pythonViableTargetCheck
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum target : ℤ) (moduli : List ℕ) : Bool :=
  let suffix := weights.drop index
  let residual := target - partialSum
  let capacity := listSuffixCapacity (r : ℤ) suffix
  if decide (residual < -capacity) then false
  else if decide (capacity < residual) then false
  else if !(pythonGcdDivisibilityCheckBool (listWeightGcd suffix) residual) then false
  else moduli.all (fun p =>
    decide (Int.toNat (residual % (p : ℤ)) ∈
      pythonSuffixResidues p r suffix))

/-- With the Python API's validated modulus bound, the ordered Boolean
implementation accepts exactly the targets accepted by the mathematical
viability predicate. The proof splits the short-circuit branches explicitly. -/
theorem python_viable_target_check_eq_true_iff
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum target : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p) :
    pythonViableTargetCheck r weights index partialSum target moduli = true ↔
      pythonViableTarget r weights index partialSum target moduli := by
  classical
  let suffix := weights.drop index
  let residual := target - partialSum
  let capacity := listSuffixCapacity (r : ℤ) suffix
  change
    (if decide (residual < -capacity) then false
     else if decide (capacity < residual) then false
     else if !(pythonGcdDivisibilityCheckBool (listWeightGcd suffix) residual)
       then false
       else moduli.all (fun p =>
         decide (Int.toNat (residual % (p : ℤ)) ∈
           pythonSuffixResidues p r suffix))) = true ↔
    (-capacity ≤ residual ∧ residual ≤ capacity ∧
      pythonGcdDivisibilityCheck (listWeightGcd suffix) residual ∧
      ∀ p ∈ moduli, 0 < p →
        Int.toNat (residual % (p : ℤ)) ∈ pythonSuffixResidues p r suffix)
  by_cases hlow : residual < -capacity
  · simp [hlow]
  · by_cases hhigh : capacity < residual
    · simp [hlow, hhigh]
    · have hlow' : -capacity ≤ residual := by omega
      have hhigh' : residual ≤ capacity := by omega
      constructor
      · intro h
        simp [hlow, hhigh] at h
        rcases h with ⟨hgcd, hall⟩
        have hspec :=
          (python_gcd_divisibility_check_bool_eq_true_iff
            (listWeightGcd suffix) residual).mp hgcd
        refine ⟨hlow', hhigh', hspec, ?_⟩
        intro p hp hpos
        have hp' := hall p hp
        exact hp'
      · rintro ⟨_, _, hgcd, hres⟩
        have hgcdBool :
            pythonGcdDivisibilityCheckBool (listWeightGcd suffix) residual = true :=
          (python_gcd_divisibility_check_bool_eq_true_iff
            (listWeightGcd suffix) residual).mpr hgcd
        simp [hlow, hhigh, hgcdBool, List.all_eq_true,
          decide_eq_true_eq]
        intro p hp
        have hp_pos : 0 < p := by
          have hp_bound := hmoduli p hp
          omega
        exact hres p hp hp_pos

/-- The first capacity rejection is an actual short-circuit branch. -/
theorem python_viable_target_check_rejects_below_capacity
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum target : ℤ) (moduli : List ℕ)
    (hbelow :
      target - partialSum <
        -listSuffixCapacity (r : ℤ) (weights.drop index)) :
    pythonViableTargetCheck r weights index partialSum target moduli = false := by
  simp [pythonViableTargetCheck, hbelow]

/-- The upper-capacity rejection is reached after the lower bound passes. -/
theorem python_viable_target_check_rejects_above_capacity
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum target : ℤ)
    (habove :
      listSuffixCapacity (r : ℤ) (weights.drop index) <
        target - partialSum) :
    pythonViableTargetCheck r weights index partialSum target moduli = false := by
  simp [pythonViableTargetCheck, habove]

/-- GCD rejection after both interval bounds pass. -/
theorem python_viable_target_check_rejects_gcd
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum target : ℤ) (moduli : List ℕ)
    (hlower :
      -listSuffixCapacity (r : ℤ) (weights.drop index) ≤
        target - partialSum)
    (hupper :
      target - partialSum ≤
        listSuffixCapacity (r : ℤ) (weights.drop index))
    (hgcd :
      ¬ pythonGcdDivisibilityCheck
        (listWeightGcd (weights.drop index)) (target - partialSum)) :
    pythonViableTargetCheck r weights index partialSum target moduli = false := by
  have hgcdBool :
      pythonGcdDivisibilityCheckBool
        (listWeightGcd (weights.drop index)) (target - partialSum) = false := by
    cases hcheck : pythonGcdDivisibilityCheckBool
        (listWeightGcd (weights.drop index)) (target - partialSum) <;>
      simp_all [python_gcd_divisibility_check_bool_eq_true_iff]
  have hnotlow :
      ¬ target - partialSum <
        -listSuffixCapacity (r : ℤ) (weights.drop index) := by omega
  have hnotupper :
      ¬ listSuffixCapacity (r : ℤ) (weights.drop index) <
        target - partialSum := by omega
  simp [pythonViableTargetCheck, hnotlow, hnotupper, hgcdBool]

/-!
## Adjacent-interval bridge for bounded signed-sum coverage

After dividing all weights and the target by their common gcd, the
integer lattice spacing is one. If consecutive coefficient centers are
at distance at most 2C+1, the two radius-C integer intervals leave no
integer gap. This is the local no-gap fact needed by the proposed
induction. It is not, by itself, the full signed-sum coverage theorem.
-/

/-- Consecutive integer intervals of radius C cannot leave a missing
integer when their centers differ by at most 2C+1. -/
theorem adjacent_integer_intervals_cover
    (leftCenter rightCenter capacity target : ℤ)
    (hgap : rightCenter - leftCenter ≤ 2 * capacity + 1) :
    target ≤ leftCenter + capacity ∨
      rightCenter - capacity ≤ target := by
  omega


/-!
## Complete local union lemma

The preceding no-gap lemma only states a disjunction. This stronger
statement records the outer-bound hypotheses and concludes membership
in one of the two closed integer intervals. It is the exact local
covering step needed when an integer target lies between consecutive
coefficient centers.
-/

/-- If an integer target lies in the combined outer range of two
radius-capacity intervals, and the centers are at distance at most
2 * capacity + 1, then the target belongs to at least one interval. -/
theorem adjacent_integer_intervals_union
    (leftCenter rightCenter capacity target : ℤ)
    (hleft : leftCenter - capacity ≤ target)
    (hright : target ≤ rightCenter + capacity)
    (hgap : rightCenter - leftCenter ≤ 2 * capacity + 1) :
    (leftCenter - capacity ≤ target ∧ target ≤ leftCenter + capacity) ∨
      (rightCenter - capacity ≤ target ∧ target ≤ rightCenter + capacity) := by
  by_cases h : target ≤ leftCenter + capacity
  · exact Or.inl ⟨hleft, h⟩
  · right
    constructor
    · have hstep : leftCenter + capacity + 1 ≤ target := by omega
      omega
    · exact hright


/-!
## Coefficient-list decomposition for the coverage induction

This lemma connects the finite coefficient-list representation to the
inductive interval argument: every represented list splits into one
centered coefficient in [-r,r] and a represented tail.
-/

/-- A coefficient list generated for a nonempty weight list has a
bounded head coefficient and a tail generated for the remaining weights. -/
theorem bounded_coefficient_lists_cons_decomposition
    (r : ℕ) (weight : ℤ) (weights : List ℤ)
    (coefficients : List ℤ)
    (hcoeff : coefficients ∈ boundedCoefficientLists r (weight :: weights)) :
    ∃ head tail,
      coefficients = head :: tail ∧
      -(r : ℤ) ≤ head ∧ head ≤ (r : ℤ) ∧
      tail ∈ boundedCoefficientLists r weights := by
  classical
  simp only [boundedCoefficientLists] at hcoeff
  rcases Finset.mem_image.mp hcoeff with ⟨⟨index, tail⟩, hpair, hcoefficients⟩
  have hindex : index.val < 2 * r + 1 := index.isLt
  refine ⟨(index.val : ℤ) - (r : ℤ), tail, hcoefficients.symm, ?_, ?_, ?_⟩
  · omega
  · omega
  · exact (Finset.mem_product.mp hpair).2


/-!
## Consecutive coefficient-center coverage

This lemma turns the adjacent-interval fact into an existence theorem:
every integer in the full outer range belongs to one of the intervals
centered at c * a, for some integer coefficient c in [-r,r].
It is the arithmetic core of the bounded signed-sum induction.
-/

/-- If a positive step is at most 2C+1, the radius-C intervals centered
at c*a for -r ≤ c ≤ r cover every integer in their combined outer range. -/
theorem exists_bounded_coefficient_interval
    (r : ℕ) (a C target : ℤ)
    (_ha : 0 < a) (hC : 0 ≤ C) (hgap : a ≤ 2 * C + 1)
    (hlo : -((r : ℤ) * a) - C ≤ target)
    (hhi : target ≤ (r : ℤ) * a + C) :
    ∃ c : ℤ,
      -(r : ℤ) ≤ c ∧ c ≤ (r : ℤ) ∧
      c * a - C ≤ target ∧ target ≤ c * a + C := by
  induction r with
  | zero =>
      refine ⟨0, by simp, by simp, ?_, ?_⟩
      · simpa using hlo
      · simpa using hhi
  | succ r ih =>
      have hlo' : -(((r : ℤ) + 1) * a) - C ≤ target := by
        simpa [Nat.cast_add] using hlo
      by_cases hleft : target ≤ -(r : ℤ) * a + C
      · have hgap' :
            (-(r : ℤ) * a) - (-(((r : ℤ) + 1) * a)) ≤ 2 * C + 1 := by
          nlinarith
        rcases adjacent_integer_intervals_union
            (-(((r : ℤ) + 1) * a)) (-(r : ℤ) * a) C target
            hlo' hleft hgap' with hfirst | hsecond
        · have hrCast : ((r + 1 : ℕ) : ℤ) = (r : ℤ) + 1 := by simp
          have hcenter :
              -(((r : ℤ) + 1) * a) = (-((r : ℤ) + 1)) * a := by ring
          refine ⟨-((r : ℤ) + 1), ?_, ?_, ?_, ?_⟩
          · have hrNonneg : 0 ≤ (r : ℤ) := Int.natCast_nonneg r
            omega
          · rw [hrCast]
            have hrNonneg : 0 ≤ (r : ℤ) := Int.natCast_nonneg r
            omega
          · simpa [hcenter] using hfirst.1
          · simpa [hcenter] using hfirst.2
        · have hrCast : ((r + 1 : ℕ) : ℤ) = (r : ℤ) + 1 := by simp
          refine ⟨-(r : ℤ), ?_, ?_, hsecond.1, hsecond.2⟩
          · rw [hrCast]
            omega
          · have hrNonneg : 0 ≤ (r : ℤ) := Int.natCast_nonneg r
            rw [hrCast]
            omega
      · by_cases hmiddle : target ≤ (r : ℤ) * a + C
        · have hmiddle_lower : -((r : ℤ) * a) - C ≤ target := by
            nlinarith
          obtain ⟨c, hc_lower, hc_upper, hc_left, hc_right⟩ :=
            ih hmiddle_lower hmiddle
          exact ⟨c, by omega, by omega, hc_left, hc_right⟩
        · have hstep : (r : ℤ) * a + C + 1 ≤ target := by
            omega
          have hnew_lower : ((r : ℤ) + 1) * a - C ≤ target := by
            nlinarith
          refine ⟨(r : ℤ) + 1, by omega, by omega, hnew_lower, ?_⟩
          simpa [Nat.cast_add] using hhi


/-!
## One-step extension of a covered bounded signed-sum set

This is the first composition theorem: if the old weights represent every
integer in [-C,C], then adjoining a positive weight whose step is at most
2C+1 extends that representation to the full outer interval. The result
keeps the coefficient-list witness explicit, so it can be composed by
induction over a sequence of weights.
-/

/-- Extend a bounded signed-sum representation by one new weight. -/
theorem bounded_signed_sum_cons_extension
    (r : ℕ) (a C target : ℤ) (weights : List ℤ)
    (ha : 0 < a) (hC : 0 ≤ C) (hgap : a ≤ 2 * C + 1)
    (hlo : -((r : ℤ) * a) - C ≤ target)
    (hhi : target ≤ (r : ℤ) * a + C)
    (hcover : ∀ x : ℤ, -C ≤ x → x ≤ C →
      ∃ tail ∈ boundedCoefficientLists r weights,
        listWeightedSum weights tail = x) :
    ∃ c : ℤ, ∃ tail : List ℤ,
      -(r : ℤ) ≤ c ∧ c ≤ (r : ℤ) ∧
      tail ∈ boundedCoefficientLists r weights ∧
      listWeightedSum (a :: weights) (c :: tail) = target := by
  obtain ⟨c, hcLower, hcUpper, hcLeft, hcRight⟩ :=
    exists_bounded_coefficient_interval r a C target ha hC hgap hlo hhi
  have htailLower : -C ≤ target - c * a := by
    omega
  have htailUpper : target - c * a ≤ C := by
    omega
  obtain ⟨tail, htailMem, htailSum⟩ :=
    hcover (target - c * a) htailLower htailUpper
  refine ⟨c, tail, hcLower, hcUpper, htailMem, ?_⟩
  simp only [listWeightedSum]
  rw [htailSum]
  ring

/-!
## Recursive admissibility and full coverage for a normalized ordered list

The list is written with its largest/newest weight at the head and the
already-covered smaller weights in the tail. The local gap condition is
therefore checked against the tail's total signed capacity.
-/

/-- Introduce a bounded head coefficient in the finite coefficient oracle. -/
theorem bounded_coefficient_lists_cons_intro
    (r : ℕ) (weight : ℤ) (weights : List ℤ)
    (head : ℤ) (tail : List ℤ)
    (hheadLower : -(r : ℤ) ≤ head)
    (hheadUpper : head ≤ (r : ℤ))
    (htail : tail ∈ boundedCoefficientLists r weights) :
    head :: tail ∈ boundedCoefficientLists r (weight :: weights) := by
  classical
  have hnonneg : 0 ≤ head + (r : ℤ) := by omega
  have hbound : head + (r : ℤ) < (2 * r + 1 : ℤ) := by omega
  have hindex : (head + (r : ℤ)).toNat < 2 * r + 1 := by
    have hcast : (((head + (r : ℤ)).toNat : ℕ) : ℤ) = head + (r : ℤ) :=
      Int.toNat_of_nonneg hnonneg
    exact_mod_cast (by simpa [hcast] using hbound)
  let index : Fin (2 * r + 1) := ⟨(head + (r : ℤ)).toNat, hindex⟩
  simp only [boundedCoefficientLists]
  apply Finset.mem_image.mpr
  refine ⟨(index, tail), Finset.mem_product.mpr ⟨Finset.mem_univ _, htail⟩, ?_⟩
  change (((index.val : ℤ) - (r : ℤ)) :: tail) = head :: tail
  congr 1
  simp [index, Int.toNat_of_nonneg hnonneg]

/-- Recursive gap admissibility for a list whose head is appended before
its already-covered tail. The explicit nonnegative-tail-sum premise makes
the interval capacity nonnegative at every induction step. -/
def SignedSumCoverageAdmissible (r : ℕ) : List ℤ → Prop
  | [] => True
  | weight :: weights =>
      0 < weight ∧
      0 ≤ weights.sum ∧
      weight ≤ 2 * ((r : ℤ) * weights.sum) + 1 ∧
      SignedSumCoverageAdmissible r weights

/-- Every integer in the full signed interval is represented by bounded
coefficients whenever the recursive no-gap hypotheses hold. -/
theorem bounded_signed_sum_coverage_of_admissible
    (r : ℕ) (weights : List ℤ)
    (hadmissible : SignedSumCoverageAdmissible r weights) :
    ∀ target : ℤ,
      -((r : ℤ) * weights.sum) ≤ target →
      target ≤ (r : ℤ) * weights.sum →
      ∃ coefficients ∈ boundedCoefficientLists r weights,
        listWeightedSum weights coefficients = target := by
  induction weights with
  | nil =>
      intro target hlo hhi
      have hlo0 : 0 ≤ target := by simpa using hlo
      have hhi0 : target ≤ 0 := by simpa using hhi
      have hzero : target = 0 := by omega
      subst target
      exact ⟨[], by
        simp only [boundedCoefficientLists, Finset.mem_singleton],
        by rfl⟩
  | cons weight weights ih =>
      rcases hadmissible with ⟨hweight, htailNonneg, hgap, htailAdmissible⟩
      intro target hlo hhi
      let C : ℤ := (r : ℤ) * weights.sum
      have hC : 0 ≤ C := by
        dsimp [C]
        exact mul_nonneg (Int.natCast_nonneg r) htailNonneg
      have hlo' : -((r : ℤ) * weight) - C ≤ target := by
        dsimp [C] at *
        nlinarith
      have hhi' : target ≤ (r : ℤ) * weight + C := by
        dsimp [C] at *
        nlinarith
      have hcover : ∀ x : ℤ, -C ≤ x → x ≤ C →
          ∃ tail ∈ boundedCoefficientLists r weights,
            listWeightedSum weights tail = x := by
        intro x hxlo hxhi
        exact ih htailAdmissible x (by simpa [C] using hxlo)
          (by simpa [C] using hxhi)
      obtain ⟨head, tail, hheadLower, hheadUpper, htailMem, hsum⟩ :=
        bounded_signed_sum_cons_extension
          r weight C target weights hweight hC
          (by simpa [C] using hgap) hlo' hhi' hcover
      refine ⟨head :: tail,
        bounded_coefficient_lists_cons_intro r weight weights head tail
          hheadLower hheadUpper htailMem, ?_⟩
      simpa [listWeightedSum] using hsum


/-- Appending one matching pair adds exactly its weighted contribution. -/
theorem listWeightedSum_append_singleton
    (weights coefficients : List ℤ) (weight coefficient : ℤ)
    (hlen : weights.length = coefficients.length) :
    listWeightedSum (weights ++ [weight]) (coefficients ++ [coefficient]) =
      listWeightedSum weights coefficients + coefficient * weight := by
  induction weights generalizing coefficients with
  | nil =>
      cases coefficients with
      | nil => simp [listWeightedSum]
      | cons c cs => simp at hlen
  | cons w ws ih =>
      cases coefficients with
      | nil => simp at hlen
      | cons c cs =>
          have htail : ws.length = cs.length := by simp at hlen; omega
          simp only [List.cons_append, listWeightedSum]
          rw [ih cs htail]
          ring

/-- Reversing weights and matching coefficients preserves the dot product. -/
theorem listWeightedSum_reverse
    (weights coefficients : List ℤ)
    (hlen : weights.length = coefficients.length) :
    listWeightedSum weights.reverse coefficients.reverse =
      listWeightedSum weights coefficients := by
  induction weights generalizing coefficients with
  | nil =>
      cases coefficients with
      | nil => rfl
      | cons c cs => simp at hlen
  | cons w ws ih =>
      cases coefficients with
      | nil => simp at hlen
      | cons c cs =>
          have htail : ws.length = cs.length := by simp at hlen; omega
          calc
            listWeightedSum (w :: ws).reverse (c :: cs).reverse =
                listWeightedSum (ws.reverse ++ [w]) (cs.reverse ++ [c]) := by
                  simp
            _ = listWeightedSum ws.reverse cs.reverse + c * w := by
                  exact listWeightedSum_append_singleton
                    ws.reverse cs.reverse w c (by simpa using htail)
            _ = listWeightedSum ws cs + c * w := by
                  rw [ih cs htail]
            _ = listWeightedSum (w :: ws) (c :: cs) := by
                  simp [listWeightedSum, add_comm]



/--
Translating every signed coefficient by r adds exactly r times the
sum of the weights to the weighted sum.  This is the algebraic bridge
from coefficients in [-r,r] to nonnegative digits in [0,2r].
-/
theorem listWeightedSum_add_constant_shift
    (r : ℤ) (weights coefficients : List ℤ)
    (hlen : weights.length = coefficients.length) :
    listWeightedSum weights (coefficients.map (fun c => c + r)) =
      listWeightedSum weights coefficients + r * weights.sum := by
  induction weights generalizing coefficients with
  | nil =>
      cases coefficients with
      | nil => simp [listWeightedSum]
      | cons c cs => simp at hlen
  | cons w ws ih =>
      cases coefficients with
      | nil => simp at hlen
      | cons c cs =>
          have htail : ws.length = cs.length := by
            simp at hlen
            omega
          simp only [List.map_cons, listWeightedSum, List.sum_cons]
          rw [ih cs htail]
          ring


/-- Every coefficient generated by the bounded search lies in [-r, r]. -/
theorem bounded_coefficient_lists_mem_bounds
    (r : ℕ) (weights : List ℤ) :
    ∀ coefficients ∈ boundedCoefficientLists r weights,
      ∀ coefficient ∈ coefficients,
        -(r : ℤ) ≤ coefficient ∧ coefficient ≤ (r : ℤ) := by
  induction weights with
  | nil =>
      intro coefficients hcoeff coefficient hmem
      simp [boundedCoefficientLists] at hcoeff
      subst coefficients
      simp at hmem
  | cons weight weights ih =>
      intro coefficients hcoeff coefficient hmem
      have hcoeff' :
          coefficients ∈
            ((Finset.univ : Finset (Fin (2 * r + 1))).product
              (boundedCoefficientLists r weights)).image
              (fun pair => (((pair.1.val : ℤ) - (r : ℤ)) :: pair.2)) := by
        simpa only [boundedCoefficientLists] using hcoeff
      rcases Finset.mem_image.mp hcoeff' with ⟨pair, hp, hEq⟩
      rcases pair with ⟨head, tail⟩
      have htail : tail ∈ boundedCoefficientLists r weights :=
        (Finset.mem_product.mp hp).2
      subst coefficients
      simp only [List.mem_cons] at hmem
      rcases hmem with hhead | htailMem
      · subst coefficient
        have hvalNonneg : 0 ≤ (head.val : ℤ) := by
          exact_mod_cast Nat.zero_le head.val
        have hvalBound : (head.val : ℤ) ≤ 2 * (r : ℤ) := by
          have hlt := head.isLt
          omega
        constructor <;> omega
      · exact ih tail htail coefficient htailMem

/--
After shifting a generated signed coefficient list by r, every digit is
in the nonnegative bounded range [0, 2r].
-/
theorem bounded_coefficient_lists_shifted_mem_bounds
    (r : ℕ) (weights : List ℤ) :
    ∀ coefficients ∈ boundedCoefficientLists r weights,
      ∀ digit ∈ coefficients.map (fun c => c + (r : ℤ)),
        0 ≤ digit ∧ digit ≤ 2 * (r : ℤ) := by
  intro coefficients hcoeff digit hdigit
  rcases List.mem_map.mp hdigit with ⟨coefficient, hmem, rfl⟩
  have hbounds :=
    bounded_coefficient_lists_mem_bounds r weights coefficients hcoeff
      coefficient hmem
  constructor <;> omega



/-- Nonnegative digit lists with each digit in [0, 2r]. -/
def boundedDigitLists (r : ℕ) : List ℤ → Finset (List ℤ)
  | [] => {[]}
  | _ :: weights =>
      ((Finset.univ : Finset (Fin (2 * r + 1))).product
        (boundedDigitLists r weights)).image
        (fun pair => ((pair.1.val : ℤ) :: pair.2))

/--
The coefficient shift is a bijection between the existing signed
coefficient search space and the nonnegative digit search space.
-/
theorem bounded_digit_lists_eq_shifted
    (r : ℕ) (weights : List ℤ) :
    boundedDigitLists r weights =
      (boundedCoefficientLists r weights).image
        (fun coefficients => coefficients.map (fun c => c + (r : ℤ))) := by
  induction weights with
  | nil =>
      simp [boundedDigitLists, boundedCoefficientLists]
  | cons weight weights ih =>
      classical
      ext digits
      constructor
      · intro hdigits
        have hdigits' :
            digits ∈
              ((Finset.univ : Finset (Fin (2 * r + 1))).product
                (boundedDigitLists r weights)).image
                (fun pair => ((pair.1.val : ℤ) :: pair.2)) := by
          simpa only [boundedDigitLists] using hdigits
        rcases Finset.mem_image.mp hdigits' with ⟨pair, hp, hEq⟩
        rcases pair with ⟨head, tailDigits⟩
        have htailDigits : tailDigits ∈ boundedDigitLists r weights :=
          (Finset.mem_product.mp hp).2
        have htailShift :
            tailDigits ∈
              (boundedCoefficientLists r weights).image
                (fun coefficients => coefficients.map
                  (fun c => c + (r : ℤ))) := by
          rw [← ih]
          exact htailDigits
        rcases Finset.mem_image.mp htailShift with
          ⟨tailCoefficients, htailCoefficients, htailEq⟩
        have hcoefficients :
            (((head.val : ℤ) - (r : ℤ)) :: tailCoefficients) ∈
              boundedCoefficientLists r (weight :: weights) := by
          apply Finset.mem_image.mpr
          refine ⟨(head, tailCoefficients),
            Finset.mem_product.mpr ⟨Finset.mem_univ _, htailCoefficients⟩, rfl⟩
        apply Finset.mem_image.mpr
        refine ⟨((head.val : ℤ) - (r : ℤ)) :: tailCoefficients,
          hcoefficients, ?_⟩
        simp only [List.map_cons]
        rw [htailEq]
        simpa [sub_add_cancel] using hEq
      · intro hdigits
        rcases Finset.mem_image.mp hdigits with
          ⟨coefficients, hcoefficients, hEq⟩
        have hcoefficients' :
            coefficients ∈
              ((Finset.univ : Finset (Fin (2 * r + 1))).product
                (boundedCoefficientLists r weights)).image
                (fun pair => (((pair.1.val : ℤ) - (r : ℤ)) :: pair.2)) := by
          simpa only [boundedCoefficientLists] using hcoefficients
        rcases Finset.mem_image.mp hcoefficients' with
          ⟨pair, hp, hCoefficientsEq⟩
        rcases pair with ⟨head, tailCoefficients⟩
        have htailCoefficients : tailCoefficients ∈
            boundedCoefficientLists r weights :=
          (Finset.mem_product.mp hp).2
        have htailDigits : tailCoefficients.map
            (fun c => c + (r : ℤ)) ∈ boundedDigitLists r weights := by
          rw [ih]
          apply Finset.mem_image.mpr
          exact ⟨tailCoefficients, htailCoefficients, rfl⟩
        apply Finset.mem_image.mpr
        refine ⟨(head, tailCoefficients.map
          (fun c => c + (r : ℤ))),
          Finset.mem_product.mpr ⟨Finset.mem_univ _, htailDigits⟩, ?_⟩
        rw [← hCoefficientsEq] at hEq
        simpa [List.map_cons] using hEq



/-- The weighted sum after shifting all coefficients by r. -/
theorem listWeightedSum_map_add_constant
    (r : ℤ) (weights coefficients : List ℤ)
    (hlen : weights.length = coefficients.length) :
    listWeightedSum weights (coefficients.map (fun c => c + r)) =
      listWeightedSum weights coefficients + r * weights.sum :=
  listWeightedSum_add_constant_shift r weights coefficients hlen

/--
Coverage of the signed coefficient interval is equivalent to coverage
of the translated nonnegative digit interval.  This isolates the standard
coin-system problem from the signed-coefficient notation.
-/
theorem bounded_signed_coverage_iff_digit_coverage
    (r : ℕ) (weights : List ℤ) :
    (∀ target : ℤ,
      -((r : ℤ) * weights.sum) ≤ target →
      target ≤ (r : ℤ) * weights.sum →
      ∃ coefficients ∈ boundedCoefficientLists r weights,
        listWeightedSum weights coefficients = target) ↔
    (∀ target : ℤ,
      0 ≤ target →
      target ≤ 2 * ((r : ℤ) * weights.sum) →
      ∃ digits ∈ boundedDigitLists r weights,
        listWeightedSum weights digits = target) := by
  constructor
  · intro hsigned target hlo hhi
    let signedTarget := target - (r : ℤ) * weights.sum
    have hsignedLo : -((r : ℤ) * weights.sum) ≤ signedTarget := by
      dsimp [signedTarget]
      omega
    have hsignedHi : signedTarget ≤ (r : ℤ) * weights.sum := by
      dsimp [signedTarget]
      omega
    obtain ⟨coefficients, hcoefficients, hvalue⟩ :=
      hsigned signedTarget hsignedLo hsignedHi
    have hlen := bounded_coefficient_lists_length r weights
      coefficients hcoefficients
    have hdigits : coefficients.map (fun c => c + (r : ℤ)) ∈
        boundedDigitLists r weights := by
      rw [bounded_digit_lists_eq_shifted]
      exact Finset.mem_image.mpr ⟨coefficients, hcoefficients, rfl⟩
    refine ⟨coefficients.map (fun c => c + (r : ℤ)), hdigits, ?_⟩
    rw [listWeightedSum_map_add_constant (r : ℤ) weights coefficients hlen.symm]
    dsimp [signedTarget] at hvalue
    rw [hvalue]
    ring
  · intro hdigit target hlo hhi
    let digitTarget := target + (r : ℤ) * weights.sum
    have hdigitLo : 0 ≤ digitTarget := by
      dsimp [digitTarget]
      nlinarith
    have hdigitHi : digitTarget ≤ 2 * ((r : ℤ) * weights.sum) := by
      dsimp [digitTarget]
      nlinarith
    obtain ⟨digits, hdigits, hvalue⟩ :=
      hdigit digitTarget hdigitLo hdigitHi
    rw [bounded_digit_lists_eq_shifted] at hdigits
    rcases Finset.mem_image.mp hdigits with
      ⟨coefficients, hcoefficients, hdigitsEq⟩
    have hlen := bounded_coefficient_lists_length r weights
      coefficients hcoefficients
    have hsumShift := listWeightedSum_map_add_constant
      (r : ℤ) weights coefficients hlen.symm
    have hdigitsValue : listWeightedSum weights
        (coefficients.map (fun c => c + (r : ℤ))) = digitTarget := by
      rw [hdigitsEq]
      exact hvalue
    refine ⟨coefficients, hcoefficients, ?_⟩
    dsimp [digitTarget] at hdigitsValue
    rw [hsumShift] at hdigitsValue
    linarith



/-- Every digit generated by the nonnegative oracle lies in [0, 2r]. -/
theorem bounded_digit_lists_mem_bounds
    (r : ℕ) (weights : List ℤ) :
    ∀ digits ∈ boundedDigitLists r weights,
      ∀ digit ∈ digits,
        0 ≤ digit ∧ digit ≤ 2 * (r : ℤ) := by
  intro digits hdigits digit hmem
  rw [bounded_digit_lists_eq_shifted] at hdigits
  rcases Finset.mem_image.mp hdigits with
    ⟨coefficients, hcoefficients, hEq⟩
  have hmem' : digit ∈
      coefficients.map (fun c => c + (r : ℤ)) := by
    rw [hEq]
    exact hmem
  exact bounded_coefficient_lists_shifted_mem_bounds
    r weights coefficients hcoefficients digit hmem'

/-- The nonnegative digit oracle preserves the weight-list length. -/
theorem bounded_digit_lists_length
    (r : ℕ) (weights digits : List ℤ)
    (hdigits : digits ∈ boundedDigitLists r weights) :
    digits.length = weights.length := by
  rw [bounded_digit_lists_eq_shifted] at hdigits
  rcases Finset.mem_image.mp hdigits with
    ⟨coefficients, hcoefficients, hEq⟩
  rw [← hEq]
  simp [bounded_coefficient_lists_length r weights coefficients hcoefficients]

/-- The dot product splits over concatenated aligned lists. -/
theorem listWeightedSum_append
    (weights₁ weights₂ coefficients₁ coefficients₂ : List ℤ)
    (hlen₁ : weights₁.length = coefficients₁.length)
    (_hlen₂ : weights₂.length = coefficients₂.length) :
    listWeightedSum (weights₁ ++ weights₂) (coefficients₁ ++ coefficients₂) =
      listWeightedSum weights₁ coefficients₁ +
        listWeightedSum weights₂ coefficients₂ := by
  induction weights₁ generalizing coefficients₁ with
  | nil =>
      cases coefficients₁ with
      | nil => simp [listWeightedSum]
      | cons c cs => simp at hlen₁
  | cons w ws ih =>
      cases coefficients₁ with
      | nil => simp at hlen₁
      | cons c cs =>
          have htail : ws.length = cs.length := by
            simp at hlen₁
            omega
          simp only [List.cons_append, listWeightedSum]
          rw [ih cs htail]
          ring


/--
A bounded coefficient list is characterized exactly by its length and
the coordinate-wise interval [-r,r]. This characterization is independent
of the values and order of the associated weights.
-/
theorem bounded_coefficient_lists_iff_length_and_bounds
    (r : ℕ) (weights coefficients : List ℤ) :
    coefficients ∈ boundedCoefficientLists r weights ↔
      coefficients.length = weights.length ∧
        ∀ coefficient ∈ coefficients,
          -(r : ℤ) ≤ coefficient ∧ coefficient ≤ (r : ℤ) := by
  induction weights generalizing coefficients with
  | nil =>
      constructor
      · intro hcoeff
        have hnil : coefficients = [] := by
          simpa [boundedCoefficientLists] using hcoeff
        subst coefficients
        simp
      · rintro ⟨hlen, _⟩
        have hnil : coefficients = [] := by
          cases coefficients with
          | nil => rfl
          | cons head tail => simp at hlen
        subst coefficients
        simp [boundedCoefficientLists]
  | cons weight weights ih =>
      constructor
      · intro hcoeff
        obtain ⟨head, tail, hEq, hheadLo, hheadHi, htail⟩ :=
          bounded_coefficient_lists_cons_decomposition
            r weight weights coefficients hcoeff
        subst coefficients
        have htail' := (ih tail).mp htail
        constructor
        · simp [htail'.1]
        · intro coefficient hmem
          simp only [List.mem_cons] at hmem
          rcases hmem with hhead | htailMem
          · subst coefficient
            exact ⟨hheadLo, hheadHi⟩
          · exact htail'.2 coefficient htailMem
      · rintro ⟨hlen, hbounds⟩
        cases coefficients with
        | nil =>
            simp at hlen
        | cons head tail =>
            have htailLen : tail.length = weights.length := by
              simp at hlen
              omega
            have hheadBounds := hbounds head (by simp)
            have htailBounds :
                ∀ coefficient ∈ tail,
                  -(r : ℤ) ≤ coefficient ∧ coefficient ≤ (r : ℤ) := by
              intro coefficient hmem
              exact hbounds coefficient (by simp [hmem])
            have htailMem := (ih tail).mpr ⟨htailLen, htailBounds⟩
            obtain ⟨index, hindex⟩ :=
              centered_coefficient_representation_complete
                r head hheadBounds.1 hheadBounds.2
            apply Finset.mem_image.mpr
            refine ⟨(index, tail),
              Finset.mem_product.mpr ⟨Finset.mem_univ _, htailMem⟩, ?_⟩
            simp [hindex]

/--
Reversing a bounded coefficient list preserves admissibility when the
weight list is reversed as well.
-/
theorem bounded_coefficient_lists_reverse_iff
    (r : ℕ) (weights coefficients : List ℤ) :
    coefficients ∈ boundedCoefficientLists r weights ↔
      coefficients.reverse ∈ boundedCoefficientLists r weights.reverse := by
  rw [bounded_coefficient_lists_iff_length_and_bounds,
    bounded_coefficient_lists_iff_length_and_bounds]
  constructor
  · rintro ⟨hlen, hbounds⟩
    constructor
    · simp [hlen]
    · intro coefficient hmem
      exact hbounds coefficient (List.mem_reverse.mp hmem)
  · rintro ⟨hlen, hbounds⟩
    constructor
    · simpa using hlen
    · intro coefficient hmem
      exact hbounds coefficient (List.mem_reverse.mpr hmem)

/-- A digit list with entries in [0,2r] has weighted sum between zero
and 2r times the sum of nonnegative weights. -/
theorem listWeightedSum_digit_capacity
    (r : ℕ) (weights digits : List ℤ)
    (hlen : weights.length = digits.length)
    (hweights : ∀ weight ∈ weights, 0 ≤ weight)
    (hdigits : ∀ digit ∈ digits,
      0 ≤ digit ∧ digit ≤ 2 * (r : ℤ)) :
    0 ≤ listWeightedSum weights digits ∧
      listWeightedSum weights digits ≤
        2 * (r : ℤ) * weights.sum := by
  induction weights generalizing digits with
  | nil =>
      cases digits with
      | nil => simp [listWeightedSum]
      | cons digit rest => simp at hlen
  | cons weight weights ih =>
      cases digits with
      | nil => simp at hlen
      | cons digit digits =>
          have htailLen : weights.length = digits.length := by
            simp at hlen
            omega
          have hweight : 0 ≤ weight := hweights weight (by simp)
          have hdigitBounds := hdigits digit (by simp)
          have htailWeights : ∀ item ∈ weights, 0 ≤ item := by
            intro item hitem
            exact hweights item (by simp [hitem])
          have htailDigits : ∀ item ∈ digits,
              0 ≤ item ∧ item ≤ 2 * (r : ℤ) := by
            intro item hitem
            exact hdigits item (by simp [hitem])
          have htail := ih digits htailLen htailWeights htailDigits
          constructor
          · simp only [listWeightedSum]
            exact add_nonneg (mul_nonneg hdigitBounds.1 hweight) htail.1
          · simp only [listWeightedSum, List.sum_cons] at *
            have hscaled :
                digit * weight ≤ (2 * (r : ℤ)) * weight :=
              mul_le_mul_of_nonneg_right hdigitBounds.2 hweight
            calc
              digit * weight + listWeightedSum weights digits
                  ≤ (2 * (r : ℤ)) * weight +
                    (2 * (r : ℤ)) * weights.sum :=
                      add_le_add hscaled htail.2
              _ = (2 * (r : ℤ)) * (weight + weights.sum) := by ring


/-!
## Bridge from ascending weights to the recursive coverage invariant

The input list is ordered from smallest to largest.  The accumulated parameter
stores the sum of all earlier weights.  Reversing the list then puts the
largest weight first, matching `SignedSumCoverageAdmissible`.
-/

/-- A positive ascending list whose next weight never leaves an integer gap. -/
def AscendingNoGap (r : ℕ) : ℤ → List ℤ → Prop
  | _, [] => True
  | accumulated, weight :: weights =>
      0 < weight ∧
      0 ≤ (weight :: weights).sum ∧
      weight ≤ 2 * ((r : ℤ) * accumulated) + 1 ∧
      AscendingNoGap r (accumulated + weight) weights

/-- Split the ascending-list invariant immediately before its last weight. -/
theorem ascendingNoGap_append_singleton
    (r : ℕ) (accumulated : ℤ) (weights : List ℤ) (last : ℤ)
    (h : AscendingNoGap r accumulated (weights ++ [last])) :
    AscendingNoGap r accumulated weights ∧
      0 < last ∧
      last ≤ 2 * ((r : ℤ) * (accumulated + weights.sum)) + 1 := by
  induction weights generalizing accumulated with
  | nil =>
      rcases h with ⟨hlast, _, hbound, _⟩
      refine ⟨trivial, hlast, ?_⟩
      simpa using hbound
  | cons weight weights ih =>
      simp only [List.cons_append, AscendingNoGap, List.sum_cons] at h
      rcases h with ⟨hweight, _, hbound, htail⟩
      have htail' := ih (accumulated + weight) htail
      rcases htail' with ⟨hweights, hlast, hlastbound⟩
      have hweightsNonneg : 0 ≤ weights.sum := by
        cases weights with
        | nil => simp
        | cons next rest =>
            rcases hweights with ⟨_, hnonneg, _, _⟩
            exact hnonneg
      have hconsNonneg : 0 ≤ (weight :: weights).sum := by
        simp only [List.sum_cons]
        omega
      refine ⟨⟨hweight, hconsNonneg, hbound, hweights⟩, hlast, ?_⟩
      simpa [List.sum_cons, add_assoc] using hlastbound

/--
Every ascending no-gap list, when reversed, satisfies the recursive
admissibility predicate used by the already-proved interval coverage theorem.
-/
theorem ascendingNoGap_to_admissible
    (r : ℕ) (weights : List ℤ)
    (h : AscendingNoGap r 0 weights) :
    SignedSumCoverageAdmissible r weights.reverse := by
  revert h
  induction weights using List.reverseRecOn with
  | nil =>
      intro h
      simp [SignedSumCoverageAdmissible]
  | append_singleton weights last ih =>
      intro h
      have hsplit :=
        ascendingNoGap_append_singleton r 0 weights last h
      rcases hsplit with ⟨hprefix, hlastpos, hlastbound⟩
      have htail := ih hprefix
      have hsum : weights.reverse.sum = weights.sum := by
        simp
      have hnonneg : 0 ≤ weights.reverse.sum := by
        rw [hsum]
        cases weights with
        | nil => simp
        | cons first rest =>
            rcases hprefix with ⟨_, hsumWeights, _, _⟩
            exact hsumWeights
      have hgap :
          last ≤ 2 * ((r : ℤ) * weights.reverse.sum) + 1 := by
        simpa [hsum] using hlastbound
      simpa [SignedSumCoverageAdmissible, List.reverse_append] using
        (show 0 < last ∧
          0 ≤ weights.reverse.sum ∧
          last ≤ 2 * ((r : ℤ) * weights.reverse.sum) + 1 ∧
          SignedSumCoverageAdmissible r weights.reverse from
          ⟨hlastpos, hnonneg, hgap, htail⟩)

/-- Small concrete instance of the ascending-to-reversed-admissible bridge. -/
example : SignedSumCoverageAdmissible 1 ([1, 2, 5].reverse) := by
  apply ascendingNoGap_to_admissible
  norm_num [AscendingNoGap]



/-!
## Scaling witnesses across a common positive factor

These lemmas isolate the coefficient-witness transport needed after
normalizing all weights by their positive GCD.  The coefficient bounds
depend only on the list length, so scaling weights leaves the finite
coefficient search space unchanged.
-/

/-- The bounded coefficient search space depends on list length, not values. -/
theorem boundedCoefficientLists_scale_weights
    (r : ℕ) (factor : ℤ) (weights : List ℤ) :
    boundedCoefficientLists r (weights.map (fun weight => factor * weight)) =
      boundedCoefficientLists r weights := by
  induction weights with
  | nil => rfl
  | cons weight weights ih =>
      simp [boundedCoefficientLists, ih]

/-- Scaling every weight scales every matching weighted sum by the same factor. -/
theorem listWeightedSum_scale_weights
    (factor : ℤ) (weights coefficients : List ℤ) :
    listWeightedSum (weights.map (fun weight => factor * weight)) coefficients =
      factor * listWeightedSum weights coefficients := by
  induction weights generalizing coefficients with
  | nil =>
      cases coefficients <;> simp [listWeightedSum]
  | cons weight weights ih =>
      cases coefficients with
      | nil => simp [listWeightedSum]
      | cons coefficient coefficients =>
          simp only [List.map_cons, listWeightedSum]
          rw [ih]
          ring

/--
A bounded representation of q by normalized weights transports to a
bounded representation of factor*q by the weights scaled by factor.
No positivity assumption is needed for this witness identity.
-/
theorem bounded_signed_sum_coverage_scale_weights
    (r : ℕ) (factor : ℤ) (weights : List ℤ) (target : ℤ)
    (hcover :
      ∃ coefficients ∈ boundedCoefficientLists r weights,
        listWeightedSum weights coefficients = target) :
    ∃ coefficients ∈
        boundedCoefficientLists r (weights.map (fun weight => factor * weight)),
      listWeightedSum (weights.map (fun weight => factor * weight)) coefficients =
        factor * target := by
  obtain ⟨coefficients, hmem, hsum⟩ := hcover
  refine ⟨coefficients, ?_, ?_⟩
  · simpa [boundedCoefficientLists_scale_weights] using hmem
  · rw [listWeightedSum_scale_weights, hsum]


/-!
## End-to-end coverage transport from ascending normalized weights

This theorem combines the ascending no-gap bridge, interval coverage, and
scaling-witness transport.  The normalized list is ascending; the actual
weight list is its reverse, scaled by a common integer factor.
-/

/-- Every multiple of a common factor in the normalized signed interval has
a bounded representation by the correspondingly scaled (reversed) weights. -/
theorem bounded_signed_sum_coverage_of_scaled_ascending
    (r : ℕ) (factor : ℤ) (normalized : List ℤ) (target : ℤ)
    (hnoGap : AscendingNoGap r 0 normalized)
    (hlo : -((r : ℤ) * normalized.sum) ≤ target)
    (hhi : target ≤ (r : ℤ) * normalized.sum) :
    ∃ coefficients ∈
        boundedCoefficientLists r
          (normalized.reverse.map (fun weight => factor * weight)),
      listWeightedSum
          (normalized.reverse.map (fun weight => factor * weight))
          coefficients = factor * target := by
  have hadmissible :
      SignedSumCoverageAdmissible r normalized.reverse :=
    ascendingNoGap_to_admissible r normalized hnoGap
  have hcover :=
    bounded_signed_sum_coverage_of_admissible
      r normalized.reverse hadmissible target
      (by simpa using hlo) (by simpa using hhi)
  exact bounded_signed_sum_coverage_scale_weights
    r factor normalized.reverse target hcover


/-!
## GCD factorization interface for the end-to-end coverage theorem

This interface separates the arithmetic normalization obligation from the
coverage argument: once an ascending weight list is exhibited as a positive
common factor times an ascending normalized list satisfying AscendingNoGap,
the bounded signed-sum witness follows.
-/

/-- Coverage for an ascending list with an explicit positive common-factor
factorization. The caller must separately establish that the factor is the
actual list GCD and that the normalized list satisfies the no-gap condition. -/
theorem bounded_signed_sum_coverage_of_factorization
    (r : ℕ) (factor : ℤ) (weights normalized : List ℤ) (target : ℤ)
    (_hfactor_pos : 0 < factor)
    (hweights : weights = normalized.map (fun weight => factor * weight))
    (hnoGap : AscendingNoGap r 0 normalized)
    (hlo : -((r : ℤ) * normalized.sum) ≤ target)
    (hhi : target ≤ (r : ℤ) * normalized.sum) :
    ∃ coefficients ∈ boundedCoefficientLists r weights.reverse,
      listWeightedSum weights.reverse coefficients = factor * target := by
  have hreverse :
      weights.reverse =
        normalized.reverse.map (fun weight => factor * weight) := by
    rw [hweights]
    simp
  rw [hreverse]
  exact bounded_signed_sum_coverage_of_scaled_ascending
    r factor normalized target hnoGap hlo hhi


/-!
## Automatic quotient normalization by the computed list GCD

The quotient list is now constructed directly from the weights and their
computed GCD.  The reconstruction theorem below proves that multiplying
each quotient by that GCD recovers the original list exactly.
-/

/-- Divide every weight by the positive GCD computed from the full list. -/
def gcdNormalizedWeights (weights : List ℤ) : List ℤ :=
  weights.map (fun weight => weight / (listWeightGcd weights : ℤ))

/-- The computed positive list GCD reconstructs every weight from its quotient. -/
theorem list_weight_gcd_quotient_factorization
    (weights : List ℤ)
    (_hg : 0 < (listWeightGcd weights : ℤ)) :
    weights =
      (gcdNormalizedWeights weights).map
        (fun quotient => (listWeightGcd weights : ℤ) * quotient) := by
  have hpointwise :
      List.map id weights =
        List.map (fun weight =>
          (listWeightGcd weights : ℤ) *
            (weight / (listWeightGcd weights : ℤ))) weights := by
    apply List.map_congr_left
    intro weight hweight
    have hdiv :
        (listWeightGcd weights : ℤ) ∣ weight :=
      list_weight_gcd_common_divisor weights weight hweight
    have hcancel :=
      Int.ediv_mul_cancel hdiv
    calc
      weight =
          (weight / (listWeightGcd weights : ℤ)) *
            (listWeightGcd weights : ℤ) := hcancel.symm
      _ =
          (listWeightGcd weights : ℤ) *
            (weight / (listWeightGcd weights : ℤ)) := by ring
  unfold gcdNormalizedWeights
  rw [List.map_map]
  change weights = List.map (fun weight =>
    (listWeightGcd weights : ℤ) *
      (weight / (listWeightGcd weights : ℤ))) weights
  simpa using hpointwise


/-- The GCD of a nonempty list of positive integers is positive. -/
theorem list_weight_gcd_pos_of_all_pos
    (weights : List ℤ)
    (hne : weights ≠ [])
    (hpos : ∀ weight ∈ weights, 0 < weight) :
    0 < listWeightGcd weights := by
  cases weights with
  | nil =>
      contradiction
  | cons head tail =>
      have hhead : 0 < head := hpos head (by simp)
      have hheadAbs : 0 < head.natAbs :=
        Int.natAbs_pos.mpr (ne_of_gt hhead)
      simpa [listWeightGcd] using
        (Nat.gcd_pos_of_pos_left (listWeightGcd tail) hheadAbs)

/-- Every quotient by the computed GCD remains positive when all
original weights are positive. -/
theorem gcdNormalizedWeights_pos_of_all_pos
    (weights : List ℤ)
    (hpos : ∀ weight ∈ weights, 0 < weight) :
    ∀ quotient ∈ gcdNormalizedWeights weights, 0 < quotient := by
  intro quotient hquotient
  have hne : weights ≠ [] := by
    intro hempty
    subst weights
    simp [gcdNormalizedWeights] at hquotient
  have hgnat : 0 < listWeightGcd weights :=
    list_weight_gcd_pos_of_all_pos weights hne hpos
  have hg : 0 < (listWeightGcd weights : ℤ) := by
    exact_mod_cast hgnat
  rcases List.mem_map.mp hquotient with ⟨weight, hweight, rfl⟩
  have hw : 0 < weight := hpos weight hweight
  have hdiv : (listWeightGcd weights : ℤ) ∣ weight :=
    list_weight_gcd_common_divisor weights weight hweight
  have hcancel := Int.ediv_mul_cancel hdiv
  by_contra hq
  have hqle : weight / (listWeightGcd weights : ℤ) ≤ 0 :=
    le_of_not_gt hq
  have hmul :
      (weight / (listWeightGcd weights : ℤ)) *
        (listWeightGcd weights : ℤ) ≤ 0 :=
    mul_nonpos_of_nonpos_of_nonneg hqle (le_of_lt hg)
  rw [hcancel] at hmul
  omega


/-- Concrete sanity check: the GCD quotient of [2, 4] is [1, 2]. -/
example : gcdNormalizedWeights [2, 4] = [1, 2] := by
  norm_num [gcdNormalizedWeights, listWeightGcd]



/-!
## End-to-end theorem using the computed list GCD

This composes the quotient reconstruction theorem with the ascending
no-gap coverage theorem. The remaining arithmetic hypothesis is stated
on the computed normalized list, so callers do not need to provide an
independent factorization witness.
-/

/-- Bounded signed-sum coverage for the original weights, using their
computed positive list GCD as the common scaling factor. The target is
measured in normalized units; the represented original sum is its GCD
multiple. -/
theorem bounded_signed_sum_coverage_of_computed_gcd
    (r : ℕ) (weights : List ℤ) (target : ℤ)
    (hne : weights ≠ [])
    (hpos : ∀ weight ∈ weights, 0 < weight)
    (hnoGap : AscendingNoGap r 0 (gcdNormalizedWeights weights))
    (hlo :
      -((r : ℤ) * (gcdNormalizedWeights weights).sum) ≤ target)
    (hhi :
      target ≤ (r : ℤ) * (gcdNormalizedWeights weights).sum) :
    ∃ coefficients ∈ boundedCoefficientLists r weights.reverse,
      listWeightedSum weights.reverse coefficients =
        (listWeightGcd weights : ℤ) * target := by
  have hgNat : 0 < listWeightGcd weights :=
    list_weight_gcd_pos_of_all_pos weights hne hpos
  have hg : 0 < (listWeightGcd weights : ℤ) := by
    exact_mod_cast hgNat
  have hfactor :
      weights =
        (gcdNormalizedWeights weights).map
          (fun quotient => (listWeightGcd weights : ℤ) * quotient) :=
    list_weight_gcd_quotient_factorization weights hg
  exact bounded_signed_sum_coverage_of_factorization
    r (listWeightGcd weights : ℤ) weights
    (gcdNormalizedWeights weights) target hg hfactor hnoGap hlo hhi


/-!
## Arithmetic transport of a no-gap inequality through GCD normalization

This lemma isolates the division step: if both the new weight and the
previous accumulated sum are exact multiples of a positive factor, then
the original no-gap inequality descends to their quotients.
-/

/-- A no-gap inequality is preserved after dividing an exactly factored
weight and accumulated sum by the same positive integer factor. -/
theorem quotient_preserves_no_gap_inequality
    (r : ℕ) (factor weightSum weight quotientSum quotient : ℤ)
    (hfactor : 0 < factor)
    (hweight : weight = factor * quotient)
    (hsum : weightSum = factor * quotientSum)
    (hgap : weight ≤ 2 * (r : ℤ) * weightSum + factor) :
    quotient ≤ 2 * (r : ℤ) * quotientSum + 1 := by
  by_contra hnot
  have hquotient : 2 * (r : ℤ) * quotientSum + 1 < quotient :=
    lt_of_not_ge hnot
  have hscaled :
      factor * (2 * (r : ℤ) * quotientSum + 1) <
        factor * quotient :=
    mul_lt_mul_of_pos_left hquotient hfactor
  rw [hweight, hsum] at hgap
  nlinarith



/-!
## Recursive source condition with the actual GCD allowance

The original ascending inequalities use the GCD as the additive allowance.
This predicate records those inequalities before division; the theorem
below transports the complete recursive invariant to the normalized list.
-/

/-- Positivity, nonnegative suffix sum, and the GCD-adjusted no-gap
inequality for an ascending list. -/
def AscendingGcdNoGap (r : ℕ) (factor : ℤ) :
    ℤ → List ℤ → Prop
  | _, [] => True
  | accumulated, weight :: weights =>
      0 < weight ∧
      0 ≤ (weight :: weights).sum ∧
      weight ≤ 2 * ((r : ℤ) * accumulated) + factor ∧
      AscendingGcdNoGap r factor (accumulated + weight) weights

/-- Multiplication by a fixed factor commutes with the sum of a list. -/
theorem list_sum_map_mul (factor : ℤ) (weights : List ℤ) :
    (weights.map (fun weight => factor * weight)).sum =
      factor * weights.sum := by
  induction weights with
  | nil => simp
  | cons weight weights ih =>
      simp only [List.map_cons, List.sum_cons]
      rw [ih]
      ring

/-- Dividing a complete GCD-adjusted ascending invariant by its positive
common factor yields the unit-adjusted invariant required by coverage. -/
theorem ascendingGcdNoGap_to_ascendingNoGap
    (r : ℕ) (factor accumulated : ℤ) (normalized : List ℤ)
    (hfactor : 0 < factor)
    (hsource :
      AscendingGcdNoGap r factor (factor * accumulated)
        (normalized.map (fun weight => factor * weight))) :
    AscendingNoGap r accumulated normalized := by
  induction normalized generalizing accumulated with
  | nil =>
      simp [AscendingNoGap]
  | cons weight weights ih =>
      simp only [AscendingGcdNoGap, List.map_cons, List.sum_cons] at hsource
      rcases hsource with ⟨hscaledPos, hscaledSum, hscaledGap, htail⟩
      have hweightPos : 0 < weight := by
        by_contra hnot
        have hweightNonpos : weight ≤ 0 := le_of_not_gt hnot
        have hscaledNonpos : factor * weight ≤ 0 :=
          mul_nonpos_of_nonneg_of_nonpos (le_of_lt hfactor) hweightNonpos
        omega
      have hmapSum :
          (weights.map (fun item => factor * item)).sum =
            factor * weights.sum :=
        list_sum_map_mul factor weights
      have hscaledSum' :
          0 ≤ factor * weight + factor * weights.sum := by
        simpa [hmapSum] using hscaledSum
      have hsumNonneg : 0 ≤ (weight :: weights).sum := by
        simp only [List.sum_cons]
        nlinarith
      have hgapRaw :=
        quotient_preserves_no_gap_inequality r factor
          (factor * accumulated) (factor * weight)
          accumulated weight hfactor rfl rfl (by
            simpa [mul_assoc, mul_left_comm, mul_comm] using hscaledGap)
      have hgap : weight ≤ 2 * ((r : ℤ) * accumulated) + 1 := by
        simpa [mul_assoc] using hgapRaw
      refine ⟨hweightPos, hsumNonneg, hgap, ?_⟩
      apply ih (accumulated + weight)
      simpa [mul_add, add_comm, add_left_comm, add_assoc] using htail



/-- Division by a positive common factor preserves order on exact
multiples. This is the pointwise arithmetic fact needed to show that
GCD-normalization preserves an ascending list. -/
theorem quotient_preserves_le
    (factor x y : ℤ)
    (hfactor : 0 < factor)
    (hxy : x ≤ y)
    (hxdvd : factor ∣ x)
    (hydvd : factor ∣ y) :
    x / factor ≤ y / factor := by
  by_contra hnot
  have hquotient : y / factor < x / factor := lt_of_not_ge hnot
  have hscaled :
      (y / factor) * factor < (x / factor) * factor :=
    mul_lt_mul_of_pos_right hquotient hfactor
  rw [Int.ediv_mul_cancel hydvd, Int.ediv_mul_cancel hxdvd] at hscaled
  omega



/-- GCD-normalization preserves pairwise ascending order for a
nonempty list of positive weights. -/
theorem gcdNormalizedWeights_pairwise_le
    (weights : List ℤ)
    (hne : weights ≠ [])
    (hpos : ∀ weight ∈ weights, 0 < weight)
    (hordered : List.Pairwise (· ≤ ·) weights) :
    List.Pairwise (· ≤ ·) (gcdNormalizedWeights weights) := by
  cases weights with
  | nil =>
      contradiction
  | cons head tail =>
      have hhead : 0 < head := hpos head (by simp)
      have hfactorNat : 0 < listWeightGcd (head :: tail) :=
        list_weight_gcd_pos_of_all_pos (head :: tail) (by simp) hpos
      have hfactor : 0 < (listWeightGcd (head :: tail) : ℤ) := by
        exact_mod_cast hfactorNat
      have hheadDvd :
          (listWeightGcd (head :: tail) : ℤ) ∣ head :=
        list_weight_gcd_common_divisor (head :: tail) head (by simp)
      simp only [gcdNormalizedWeights, List.map_cons, List.pairwise_cons]
      constructor
      · intro quotient hquotient
        rcases List.mem_map.mp hquotient with ⟨weight, hweight, rfl⟩
        have hweightDvd :
            (listWeightGcd (head :: tail) : ℤ) ∣ weight :=
          list_weight_gcd_common_divisor (head :: tail) weight (by simp [hweight])
        have hle : head ≤ weight := by
          exact (List.pairwise_cons.mp hordered).1 weight hweight
        exact quotient_preserves_le
          (listWeightGcd (head :: tail) : ℤ) head weight
          hfactor hle hheadDvd hweightDvd
      · have htailMapped :
            ∀ items : List ℤ,
              (∀ x ∈ items, x ∈ tail) →
              List.Pairwise (· ≤ ·) items →
                List.Pairwise (· ≤ ·)
                  (items.map (fun weight =>
                    weight / (listWeightGcd (head :: tail) : ℤ))) := by
          intro items
          induction items with
          | nil =>
              intro _ _
              simp
          | cons x xs ihItems =>
              intro hmem hitems
              have hxmem : x ∈ tail := hmem x (by simp)
              have hxsMem : ∀ y ∈ xs, y ∈ tail := by
                intro y hy
                exact hmem y (by simp [hy])
              simp only [List.pairwise_cons, List.map_cons]
              constructor
              · intro quotient hquotient
                rcases List.mem_map.mp hquotient with ⟨y, hy, rfl⟩
                have hxy : x ≤ y :=
                  (List.pairwise_cons.mp hitems).1 y hy
                have hyMem : y ∈ tail := hxsMem y hy
                have hxdvd :
                    (listWeightGcd (head :: tail) : ℤ) ∣ x :=
                  list_weight_gcd_common_divisor (head :: tail) x (by simp [hxmem])
                have hydvd :
                    (listWeightGcd (head :: tail) : ℤ) ∣ y :=
                  list_weight_gcd_common_divisor (head :: tail) y (by simp [hyMem])
                exact quotient_preserves_le
                  (listWeightGcd (head :: tail) : ℤ) x y
                  hfactor hxy hxdvd hydvd
              · exact ihItems hxsMem (List.pairwise_cons.mp hitems).2
        exact htailMapped tail (by intro x hx; exact hx)
          (List.pairwise_cons.mp hordered).2


/-!
## End-to-end theorem from the original ascending GCD gap conditions

The recursive gap predicate below states the local inequality at each
weight, with the accumulated sum of all preceding weights.  Together with
positivity and the first-weight/GCD identity, it supplies the hypotheses
needed by the normalized coverage theorem.
-/

/-- Every weight is at most twice the bounded signed capacity of its
predecessors, plus the common GCD factor. -/
def AscendingGapBounded (r : ℕ) (factor : ℤ) :
    ℤ → List ℤ → Prop
  | _, [] => True
  | accumulated, weight :: weights =>
      weight ≤ 2 * ((r : ℤ) * accumulated) + factor ∧
      AscendingGapBounded r factor (accumulated + weight) weights

/-- Positive weights satisfying the recursive GCD-adjusted gap bounds
form the complete invariant required before normalization. -/
theorem ascendingGcdNoGap_of_gapBounds
    (r : ℕ) (factor accumulated : ℤ) (weights : List ℤ)
    (hpos : ∀ weight ∈ weights, 0 < weight)
    (hgap : AscendingGapBounded r factor accumulated weights) :
    AscendingGcdNoGap r factor accumulated weights := by
  have hsumNonneg :
      ∀ items : List ℤ,
        (∀ item ∈ items, 0 ≤ item) → 0 ≤ items.sum := by
    intro items
    induction items with
    | nil =>
        intro _
        simp
    | cons item items ih =>
        intro hall
        simp only [List.sum_cons]
        apply add_nonneg
        · exact hall item (by simp)
        · apply ih
          intro next hnext
          exact hall next (by simp [hnext])
  induction weights generalizing accumulated with
  | nil =>
      simp [AscendingGcdNoGap]
  | cons weight weights ih =>
      simp only [AscendingGapBounded, AscendingGcdNoGap] at hgap ⊢
      rcases hgap with ⟨hbound, htailGap⟩
      have hweightPos : 0 < weight := hpos weight (by simp)
      have htailPos : ∀ item ∈ weights, 0 < item := by
        intro item hitem
        exact hpos item (by simp [hitem])
      have hnonneg : ∀ item ∈ weight :: weights, 0 ≤ item := by
        intro item hitem
        exact le_of_lt (hpos item hitem)
      exact ⟨hweightPos, hsumNonneg (weight :: weights) hnonneg,
        hbound, ih (accumulated + weight) htailPos htailGap⟩

/-- Full signed-sum coverage from positive ascending weights whose first
weight is their computed GCD and whose successive weights satisfy the
GCD-adjusted no-gap inequalities.  The target is any integer in the
normalized interval; the represented original sum is its GCD multiple. -/
theorem bounded_signed_sum_coverage_of_ascending_gcd_conditions
    (r : ℕ) (weights : List ℤ) (target : ℤ)
    (hne : weights ≠ [])
    (hpos : ∀ weight ∈ weights, 0 < weight)
    (_hfirst :
      weights.head? = some (listWeightGcd weights : ℤ))
    (hordered : List.Pairwise (· ≤ ·) weights)
    (hgap :
      AscendingGapBounded r (listWeightGcd weights : ℤ) 0 weights)
    (hlo :
      -((r : ℤ) * (gcdNormalizedWeights weights).sum) ≤ target)
    (hhi :
      target ≤ (r : ℤ) * (gcdNormalizedWeights weights).sum) :
    ∃ coefficients ∈ boundedCoefficientLists r weights.reverse,
      listWeightedSum weights.reverse coefficients =
        (listWeightGcd weights : ℤ) * target := by
  have hgNat : 0 < listWeightGcd weights :=
    list_weight_gcd_pos_of_all_pos weights hne hpos
  have hg : 0 < (listWeightGcd weights : ℤ) := by
    exact_mod_cast hgNat
  have hsource :
      AscendingGcdNoGap r (listWeightGcd weights : ℤ) 0 weights :=
    ascendingGcdNoGap_of_gapBounds
      r (listWeightGcd weights : ℤ) 0 weights hpos hgap
  have hfactor :
      weights =
        (gcdNormalizedWeights weights).map
          (fun quotient => (listWeightGcd weights : ℤ) * quotient) :=
    list_weight_gcd_quotient_factorization weights hg
  have hsourceNormalized :
      AscendingGcdNoGap r (listWeightGcd weights : ℤ) 0
        ((gcdNormalizedWeights weights).map
          (fun weight => (listWeightGcd weights : ℤ) * weight)) := by
    rw [← hfactor]
    exact hsource
  have hnoGap :
      AscendingNoGap r 0 (gcdNormalizedWeights weights) :=
    ascendingGcdNoGap_to_ascendingNoGap
      r (listWeightGcd weights : ℤ) 0
      (gcdNormalizedWeights weights) hg hsourceNormalized
  have _hnormalizedOrdered :=
    gcdNormalizedWeights_pairwise_le weights hne hpos hordered
  exact bounded_signed_sum_coverage_of_computed_gcd
    r weights target hne hpos hnoGap hlo hhi


/-!
## Soundness of the bounded signed-sum representation

The coverage theorem above proves that every admissible normalized target
is represented.  This section proves the converse direction: every
generated coefficient list produces a sum divisible by the computed GCD
and contained in the sharp outer interval.
-/

/-- Every bounded coefficient list produces a weighted sum in the
symmetric interval determined by the positive weights. -/
theorem bounded_signed_sum_interval
    (r : ℕ) (weights coefficients : List ℤ)
    (hcoeff : coefficients ∈ boundedCoefficientLists r weights)
    (hpos : ∀ weight ∈ weights, 0 < weight) :
    -((r : ℤ) * weights.sum) ≤
        listWeightedSum weights coefficients ∧
      listWeightedSum weights coefficients ≤
        (r : ℤ) * weights.sum := by
  induction weights generalizing coefficients with
  | nil =>
      simp [boundedCoefficientLists] at hcoeff
      subst coefficients
      simp [listWeightedSum]
  | cons weight weights ih =>
      obtain ⟨head, tail, hcoeffEq, hheadLo, hheadHi, htail⟩ :=
        bounded_coefficient_lists_cons_decomposition
          r weight weights coefficients hcoeff
      subst coefficients
      have hweightPos : 0 < weight := hpos weight (by simp)
      have htailPos : ∀ item ∈ weights, 0 < item := by
        intro item hitem
        exact hpos item (by simp [hitem])
      have htailBounds := ih tail htail htailPos
      have hheadLoScaled :
          -((r : ℤ) * weight) ≤ head * weight := by
        have hmul :=
          mul_le_mul_of_nonneg_right hheadLo (le_of_lt hweightPos)
        nlinarith
      have hheadHiScaled :
          head * weight ≤ (r : ℤ) * weight :=
        mul_le_mul_of_nonneg_right hheadHi (le_of_lt hweightPos)
      constructor
      · simp only [listWeightedSum, List.sum_cons]
        nlinarith
      · simp only [listWeightedSum, List.sum_cons]
        nlinarith

/-- Every bounded signed sum is divisible by the GCD computed from its
weight list, independently of whether the no-gap coverage condition holds. -/
theorem bounded_signed_sum_gcd_dvd
    (r : ℕ) (weights coefficients : List ℤ)
    (_hcoeff : coefficients ∈ boundedCoefficientLists r weights) :
    (listWeightGcd weights : ℤ) ∣
      listWeightedSum weights coefficients :=
  common_divisor_dvd_list_weighted_sum
    weights coefficients (listWeightGcd weights : ℤ)
    (list_weight_gcd_common_divisor weights)

/--
Every bounded coefficient suffix lies inside the exact absolute capacity
used by Python's interval filter. Unlike the older positive-weight interval
lemma, this statement permits negative, zero, duplicate, and unsorted weights.
-/
theorem bounded_coefficient_list_suffix_capacity
    (r : ℕ) (weights coefficients : List ℤ)
    (hcoeff : coefficients ∈ boundedCoefficientLists r weights) :
    -listSuffixCapacity (r : ℤ) weights ≤
        listWeightedSum weights coefficients ∧
      listWeightedSum weights coefficients ≤
        listSuffixCapacity (r : ℤ) weights := by
  induction weights generalizing coefficients with
  | nil =>
      simp [boundedCoefficientLists] at hcoeff
      subst coefficients
      simp [listSuffixCapacity, listWeightedSum]
  | cons weight weights ih =>
      obtain ⟨head, tail, hsplit, hheadLo, hheadHi, htail⟩ :=
        bounded_coefficient_lists_cons_decomposition
          r weight weights coefficients hcoeff
      subst coefficients
      have hhead := coefficient_contribution_bounds
        (r : ℤ) head weight (by omega) hheadLo hheadHi
      have htailBounds := ih tail htail
      constructor
      · simp only [listSuffixCapacity, listWeightedSum]
        nlinarith
      · simp only [listSuffixCapacity, listWeightedSum]
        nlinarith

/--
A genuine bounded suffix completion always survives every component of
Python's combined viability predicate: interval capacity, suffix GCD, and
each positive modular residue filter. This is the no-false-negative
direction needed before proving the concrete DFS loop invariant.
-/
theorem python_viable_target_of_bounded_completion
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum target : ℤ) (moduli : List ℕ)
    (coefficients : List ℤ)
    (hcoeff : coefficients ∈ boundedCoefficientLists r (weights.drop index))
    (hcompletion :
      partialSum + listWeightedSum (weights.drop index) coefficients = target) :
    pythonViableTarget r weights index partialSum target moduli := by
  let suffix := weights.drop index
  have hcapacity := bounded_coefficient_list_suffix_capacity r suffix coefficients hcoeff
  have hresidual :
      target - partialSum = listWeightedSum suffix coefficients := by
    dsimp [suffix]
    omega
  have hcapacityLo :
      -listSuffixCapacity (r : ℤ) suffix ≤ target - partialSum := by
    rw [hresidual]
    exact hcapacity.1
  have hcapacityHi :
      target - partialSum ≤ listSuffixCapacity (r : ℤ) suffix := by
    rw [hresidual]
    exact hcapacity.2
  have hdiv :
      (listWeightGcd suffix : ℤ) ∣ target - partialSum := by
    rw [hresidual]
    exact bounded_signed_sum_gcd_dvd r suffix coefficients hcoeff
  have hmodular :
      ∀ p ∈ moduli, 0 < p →
        Int.toNat ((target - partialSum) % (p : ℤ)) ∈
          pythonSuffixResidues p r suffix := by
    intro p hpmod hp
    rw [hresidual]
    exact Finset.mem_image.mpr ⟨coefficients, hcoeff, rfl⟩
  have hgcd :
      pythonGcdDivisibilityCheck (listWeightGcd suffix)
        (target - partialSum) := by
    exact (python_gcd_divisibility_check_iff_dvd
      (listWeightGcd suffix) (target - partialSum)).2 hdiv
  dsimp [pythonViableTarget, suffix]
  exact ⟨hcapacityLo, hcapacityHi, hgcd, hmodular⟩

/-- Python's candidate update as a stable filter by the complete viability
predicate. This keeps the original candidate order exactly as the list
comprehension in `viable_targets`. -/
noncomputable def pythonViableCandidates
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum : ℤ) (moduli : List ℕ) (candidates : List ℤ) : List ℤ := by
  classical
  exact candidates.filter (fun target =>
    decide (pythonViableTarget r weights index partialSum target moduli))

/-- Exact membership specification for the complete Python viability filter. -/
theorem python_viable_candidates_mem_iff
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum target : ℤ) (moduli : List ℕ) (candidates : List ℤ) :
    target ∈ pythonViableCandidates r weights index partialSum moduli candidates ↔
    target ∈ candidates ∧
      pythonViableTarget r weights index partialSum target moduli := by
  classical
  simp [pythonViableCandidates, pythonViableTarget]


/-- The same stable candidate filter, now driven by the ordered Boolean
checker that mirrors Python's short-circuit implementation. -/
def pythonViableCandidatesExecutable
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum : ℤ) (moduli : List ℕ) (candidates : List ℤ) : List ℤ :=
  candidates.filter (fun target =>
    pythonViableTargetCheck r weights index partialSum target moduli = true)

/-- Under the Python API's validated modulus constraint, filtering with the
concrete ordered Boolean checker returns exactly the same ordered candidates
as the proposition-level viability specification. -/
theorem python_viable_candidates_executable_eq_spec
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum : ℤ) (moduli : List ℕ) (candidates : List ℤ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p) :
    pythonViableCandidatesExecutable r weights index partialSum moduli candidates =
      pythonViableCandidates r weights index partialSum moduli candidates := by
  classical
  induction candidates with
  | nil =>
      rfl
  | cons target rest ih =>
      have ih' :
          List.filter
              (fun x => decide (pythonViableTargetCheck
                r weights index partialSum x moduli = true)) rest =
            List.filter
              (fun x => decide (pythonViableTarget
                r weights index partialSum x moduli)) rest := by
        simpa only [pythonViableCandidatesExecutable, pythonViableCandidates] using ih
      simp only [pythonViableCandidatesExecutable, pythonViableCandidates,
        List.filter_cons]
      rw [ih']
      have hcheck := python_viable_target_check_eq_true_iff
        r weights index partialSum target moduli hmoduli
      simp [hcheck]


/--
If a target was present in the parent's candidate list but is removed by
Python's complete viability filter, then no bounded coefficient suffix can
complete the current partial sum to that target. This turns the no-false-
negative theorem above into a branch-rejection correctness contract.
-/
theorem python_viable_candidate_rejection_has_no_completion
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum target : ℤ) (moduli : List ℕ) (candidates : List ℤ)
    (hcandidate : target ∈ candidates)
    (hrejected :
      target ∉ pythonViableCandidates r weights index partialSum moduli candidates) :
    ¬ ∃ coefficients ∈ boundedCoefficientLists r (weights.drop index),
      partialSum + listWeightedSum (weights.drop index) coefficients = target := by
  have hnotViable :
      ¬ pythonViableTarget r weights index partialSum target moduli := by
    intro hviable
    apply hrejected
    exact (python_viable_candidates_mem_iff
      r weights index partialSum target moduli candidates).2
      ⟨hcandidate, hviable⟩
  rintro ⟨coefficients, hcoefficients, hcompletion⟩
  exact hnotViable
    (python_viable_target_of_bounded_completion
      r weights index partialSum target moduli coefficients
      hcoefficients hcompletion)

/-- The complete viability update is an order-preserving subsequence
of its input candidate list, exactly as Python's list comprehension is. -/
theorem python_viable_candidates_sublist
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum : ℤ) (moduli : List ℕ) (candidates : List ℤ) :
    List.Sublist (pythonViableCandidates r weights index partialSum moduli candidates) candidates := by
  classical
  exact List.filter_sublist

/--
A bounded completion already represented in the parent candidate list is
never lost by the complete Python viability filter. This is the direct
preservation form of the no-false-negative theorem, suitable for a frame
candidate invariant: filtering may retain false positives, but it cannot
remove a target that has a genuine bounded suffix completion.
-/
theorem python_viable_candidates_preserve_bounded_completion
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum target : ℤ) (moduli : List ℕ) (candidates : List ℤ)
    (coefficients : List ℤ)
    (hcandidate : target ∈ candidates)
    (hcoeff : coefficients ∈ boundedCoefficientLists r (weights.drop index))
    (hcompletion :
      partialSum + listWeightedSum (weights.drop index) coefficients = target) :
    target ∈ pythonViableCandidates r weights index partialSum moduli candidates := by
  apply (python_viable_candidates_mem_iff
    r weights index partialSum target moduli candidates).2
  exact ⟨hcandidate,
    python_viable_target_of_bounded_completion
      r weights index partialSum target moduli coefficients hcoeff hcompletion⟩


/-- A genuine bounded suffix completion is retained by the concrete ordered
Boolean candidate filter that mirrors Python's short-circuit implementation. -/
theorem python_viable_candidates_executable_preserve_bounded_completion
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum target : ℤ) (moduli : List ℕ) (candidates : List ℤ)
    (coefficients : List ℤ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hcandidate : target ∈ candidates)
    (hcoeff : coefficients ∈ boundedCoefficientLists r (weights.drop index))
    (hcompletion :
      partialSum + listWeightedSum (weights.drop index) coefficients = target) :
    target ∈ pythonViableCandidatesExecutable
      r weights index partialSum moduli candidates := by
  rw [python_viable_candidates_executable_eq_spec
    r weights index partialSum moduli candidates hmoduli]
  exact python_viable_candidates_preserve_bounded_completion
    r weights index partialSum target moduli candidates
    coefficients hcandidate hcoeff hcompletion


/-- Soundness direction for the signed-sum set: every generated sum lies
in the GCD lattice and in the exact outer interval. -/
theorem bounded_signed_sum_sound
    (r : ℕ) (weights : List ℤ) (coefficients : List ℤ)
    (hcoeff : coefficients ∈ boundedCoefficientLists r weights.reverse)
    (hpos : ∀ weight ∈ weights, 0 < weight) :
    (listWeightGcd weights : ℤ) ∣
        listWeightedSum weights.reverse coefficients ∧
      -((r : ℤ) * weights.sum) ≤
        listWeightedSum weights.reverse coefficients ∧
      listWeightedSum weights.reverse coefficients ≤
        (r : ℤ) * weights.sum := by
  have hdiv :
      (listWeightGcd weights : ℤ) ∣
        listWeightedSum weights.reverse coefficients :=
    common_divisor_dvd_list_weighted_sum
      weights.reverse coefficients (listWeightGcd weights : ℤ)
      (by
        intro weight hweight
        exact list_weight_gcd_common_divisor weights weight
          (List.mem_reverse.mp hweight))
  have hinterval := bounded_signed_sum_interval
    r weights.reverse coefficients hcoeff
    (by
      intro weight hweight
      exact hpos weight (by simpa using hweight))
  refine ⟨hdiv, ?_, ?_⟩
  · simpa using hinterval.1
  · simpa using hinterval.2



/-- Exact characterization of the bounded signed sums in normalized
units. Under the ascending GCD-adjusted gap condition, a normalized target
is represented precisely when it lies in the full symmetric interval. -/
theorem bounded_signed_sum_coverage_iff_normalized_interval
    (r : ℕ) (weights : List ℤ) (target : ℤ)
    (hne : weights ≠ [])
    (hpos : ∀ weight ∈ weights, 0 < weight)
    (hfirst :
      weights.head? = some (listWeightGcd weights : ℤ))
    (hordered : List.Pairwise (· ≤ ·) weights)
    (hgap :
      AscendingGapBounded r (listWeightGcd weights : ℤ) 0 weights) :
    (∃ coefficients ∈ boundedCoefficientLists r weights.reverse,
      listWeightedSum weights.reverse coefficients =
        (listWeightGcd weights : ℤ) * target) ↔
      -((r : ℤ) * (gcdNormalizedWeights weights).sum) ≤ target ∧
        target ≤ (r : ℤ) * (gcdNormalizedWeights weights).sum := by
  constructor
  · rintro ⟨coefficients, hcoeff, hrepresented⟩
    have hsound :=
      bounded_signed_sum_sound r weights coefficients hcoeff hpos
    have hgNat : 0 < listWeightGcd weights :=
      list_weight_gcd_pos_of_all_pos weights hne hpos
    have hg : 0 < (listWeightGcd weights : ℤ) := by
      exact_mod_cast hgNat
    have hfactor :=
      list_weight_gcd_quotient_factorization weights hg
    have hsumFactor :
        weights.sum =
          (listWeightGcd weights : ℤ) *
            (gcdNormalizedWeights weights).sum := by
      calc
        weights.sum =
            ((gcdNormalizedWeights weights).map
              (fun quotient => (listWeightGcd weights : ℤ) * quotient)).sum := by
                rw [← hfactor]
        _ = (listWeightGcd weights : ℤ) *
              (gcdNormalizedWeights weights).sum :=
            list_sum_map_mul (listWeightGcd weights : ℤ)
              (gcdNormalizedWeights weights)
    have hlower :
        -((r : ℤ) * weights.sum) ≤
          (listWeightGcd weights : ℤ) * target := by
      simpa [hrepresented] using hsound.2.1
    have hupper :
        (listWeightGcd weights : ℤ) * target ≤
          (r : ℤ) * weights.sum := by
      simpa [hrepresented] using hsound.2.2
    rw [hsumFactor] at hlower hupper
    have hlower' :
        (listWeightGcd weights : ℤ) *
            (-((r : ℤ) * (gcdNormalizedWeights weights).sum)) ≤
          (listWeightGcd weights : ℤ) * target := by
      nlinarith [hlower]
    have hupper' :
        (listWeightGcd weights : ℤ) * target ≤
          (listWeightGcd weights : ℤ) *
            ((r : ℤ) * (gcdNormalizedWeights weights).sum) := by
      nlinarith [hupper]
    constructor
    · by_contra hnot
      have hbad :
          target < -((r : ℤ) * (gcdNormalizedWeights weights).sum) :=
        lt_of_not_ge hnot
      have hscaled :=
        mul_lt_mul_of_pos_left hbad hg
      exact (not_lt_of_ge hlower') hscaled
    · by_contra hnot
      have hbad :
          (r : ℤ) * (gcdNormalizedWeights weights).sum < target :=
        lt_of_not_ge hnot
      have hscaled :=
        mul_lt_mul_of_pos_left hbad hg
      exact (not_lt_of_ge hupper') hscaled
  · rintro ⟨hlo, hhi⟩
    exact bounded_signed_sum_coverage_of_ascending_gcd_conditions
      r weights target hne hpos hfirst hordered hgap hlo hhi


/-- Exact characterization of all bounded signed sums: the attainable
integers are precisely the multiples of the weight GCD inside the sharp
symmetric interval, provided the ascending GCD-adjusted no-gap condition
holds. -/
theorem bounded_signed_sum_exact_characterization
    (r : ℕ) (weights : List ℤ) (value : ℤ)
    (hne : weights ≠ [])
    (hpos : ∀ weight ∈ weights, 0 < weight)
    (hfirst :
      weights.head? = some (listWeightGcd weights : ℤ))
    (hordered : List.Pairwise (· ≤ ·) weights)
    (hgap :
      AscendingGapBounded r (listWeightGcd weights : ℤ) 0 weights) :
    (∃ coefficients ∈ boundedCoefficientLists r weights.reverse,
      listWeightedSum weights.reverse coefficients = value) ↔
      (listWeightGcd weights : ℤ) ∣ value ∧
        -((r : ℤ) * weights.sum) ≤ value ∧
        value ≤ (r : ℤ) * weights.sum := by
  constructor
  · rintro ⟨coefficients, hcoeff, hrepresented⟩
    simpa [hrepresented] using
      (bounded_signed_sum_sound r weights coefficients hcoeff hpos)
  · rintro ⟨hdiv, hlo, hhi⟩
    have hgNat : 0 < listWeightGcd weights :=
      list_weight_gcd_pos_of_all_pos weights hne hpos
    have hg : 0 < (listWeightGcd weights : ℤ) := by
      exact_mod_cast hgNat
    have hsumFactor :
        weights.sum =
          (listWeightGcd weights : ℤ) *
            (gcdNormalizedWeights weights).sum := by
      have hfactor :=
        list_weight_gcd_quotient_factorization weights hg
      calc
        weights.sum =
            ((gcdNormalizedWeights weights).map
              (fun quotient => (listWeightGcd weights : ℤ) * quotient)).sum := by
                rw [← hfactor]
        _ = (listWeightGcd weights : ℤ) *
              (gcdNormalizedWeights weights).sum :=
            list_sum_map_mul (listWeightGcd weights : ℤ)
              (gcdNormalizedWeights weights)
    rcases hdiv with ⟨target, hvalue⟩
    have hloNormalized :
        -((r : ℤ) * (gcdNormalizedWeights weights).sum) ≤ target := by
      by_contra hnot
      have hbad :
          target < -((r : ℤ) * (gcdNormalizedWeights weights).sum) :=
        lt_of_not_ge hnot
      have hscaled := mul_lt_mul_of_pos_left hbad hg
      have hlower :
          (listWeightGcd weights : ℤ) *
              (-((r : ℤ) * (gcdNormalizedWeights weights).sum)) ≤
            (listWeightGcd weights : ℤ) * target := by
        calc
          (listWeightGcd weights : ℤ) *
              (-((r : ℤ) * (gcdNormalizedWeights weights).sum)) =
              -((r : ℤ) * weights.sum) := by rw [hsumFactor]; ring
          _ ≤ value := hlo
          _ = (listWeightGcd weights : ℤ) * target := hvalue
      exact (not_lt_of_ge hlower) hscaled
    have hhiNormalized :
        target ≤ (r : ℤ) * (gcdNormalizedWeights weights).sum := by
      by_contra hnot
      have hbad :
          (r : ℤ) * (gcdNormalizedWeights weights).sum < target :=
        lt_of_not_ge hnot
      have hscaled := mul_lt_mul_of_pos_left hbad hg
      have hupper :
          (listWeightGcd weights : ℤ) * target ≤
            (listWeightGcd weights : ℤ) *
              ((r : ℤ) * (gcdNormalizedWeights weights).sum) := by
        calc
          (listWeightGcd weights : ℤ) * target = value := hvalue.symm
          _ ≤ (r : ℤ) * weights.sum := hhi
          _ = (listWeightGcd weights : ℤ) *
                ((r : ℤ) * (gcdNormalizedWeights weights).sum) := by
                  rw [hsumFactor]
                  ring
      exact (not_lt_of_ge hupper) hscaled
    have hcoverage :=
      (bounded_signed_sum_coverage_iff_normalized_interval
        r weights target hne hpos hfirst hordered hgap).2
        ⟨hloNormalized, hhiNormalized⟩
    rcases hcoverage with ⟨coefficients, hcoeff, hrepresented⟩
    refine ⟨coefficients, hcoeff, ?_⟩
    calc
      listWeightedSum weights.reverse coefficients =
          (listWeightGcd weights : ℤ) * target := hrepresented
      _ = value := hvalue.symm


/-- A nonnegative weighted sum when all participating weights and digits are nonnegative. -/
private theorem listWeightedSum_nonneg
    (w d : List ℤ)
    (hw_nonneg : ∀ x ∈ w, 0 ≤ x)
    (hd_nonneg : ∀ x ∈ d, 0 ≤ x) :
    0 ≤ listWeightedSum w d := by
  induction w generalizing d with
  | nil =>
      simp [listWeightedSum]
  | cons a as ih =>
      cases d with
      | nil =>
          simp [listWeightedSum]
      | cons b bs =>
          have ha : 0 ≤ a := hw_nonneg a (by simp)
          have hb : 0 ≤ b := hd_nonneg b (by simp)
          have hwa : ∀ x ∈ as, 0 ≤ x := by
            intro x hx
            exact hw_nonneg x (by simp [hx])
          have hdb : ∀ x ∈ bs, 0 ≤ x := by
            intro x hx
            exact hd_nonneg x (by simp [hx])
          simp only [listWeightedSum]
          exact add_nonneg (mul_nonneg hb ha) (ih bs hwa hdb)

/-- Each aligned nonnegative summand is bounded above by the full weighted sum. -/
private theorem listWeightedSum_ge_getElem
    (w d : List ℤ)
    (hlen : w.length = d.length)
    (hw_nonneg : ∀ x ∈ w, 0 ≤ x)
    (hd_nonneg : ∀ x ∈ d, 0 ≤ x)
    (i : Fin d.length) :
    w[i.val]'(by omega) * d[i] ≤ listWeightedSum w d := by
  induction w generalizing d i with
  | nil =>
      cases d with
      | nil => exact Fin.elim0 i
      | cons b bs => simp at hlen
  | cons a as ih =>
      cases d with
      | nil =>
          simp at hlen
      | cons b bs =>
          have htailLen : as.length = bs.length := by
            simp at hlen
            omega
          have ha : 0 ≤ a := hw_nonneg a (by simp)
          have hb : 0 ≤ b := hd_nonneg b (by simp)
          have hwa : ∀ x ∈ as, 0 ≤ x := by
            intro x hx
            exact hw_nonneg x (by simp [hx])
          have hdb : ∀ x ∈ bs, 0 ≤ x := by
            intro x hx
            exact hd_nonneg x (by simp [hx])
          refine Fin.cases ?_ (fun j => ?_) i
          · simp only [listWeightedSum]
            have htail : 0 ≤ listWeightedSum as bs :=
              listWeightedSum_nonneg as bs hwa hdb
            simpa [mul_comm] using (le_add_of_nonneg_right (a := b * a) htail)
          · have hrec := ih bs htailLen hwa hdb j
            have hprod : 0 ≤ b * a := mul_nonneg hb ha
            calc
              as[j] * bs[j] ≤ b * a + (as[j] * bs[j]) :=
                le_add_of_nonneg_left hprod
              _ ≤ b * a + listWeightedSum as bs :=
                by simpa [add_comm] using (add_le_add_left hrec (b * a))

/-- In an ascending list, its head is no greater than any indexed element. -/
private theorem list_headD_le_getElem
    (w : List ℤ)
    (hw_sorted : w.Pairwise (· ≤ ·))
    (i : Fin w.length) :
    w.headD 0 ≤ w[i] := by
  cases w with
  | nil =>
      exact Fin.elim0 i
  | cons a as =>
      cases hw_sorted with
      | cons hrel htail =>
          refine Fin.cases ?_ (fun j => ?_) i
          · simp
          · have hjmem : as[j] ∈ as := List.getElem_mem (l := as) j.isLt
            have hle : a ≤ as[j] := hrel _ hjmem
            simpa using hle

/--
A positive digit at any position forces the weighted sum to be at least
the first weight, provided the weights are positive and ascending.
-/
theorem listWeightedSum_ge_head_of_exists_pos
    (w d : List ℤ)
    (hlen : w.length = d.length)
    (hw_pos : ∀ x ∈ w, 0 < x)
    (hw_sorted : w.Pairwise (· ≤ ·))
    (hd_nonneg : ∀ x ∈ d, 0 ≤ x)
    (hex : ∃ (i : Fin d.length), 0 < d[i])
    : w.headD 0 ≤ listWeightedSum w d := by
  obtain ⟨i, hi⟩ := hex
  have hw_nonneg : ∀ x ∈ w, 0 ≤ x := by
    intro x hx
    exact le_of_lt (hw_pos x hx)
  have hw_i_pos : 0 < w[i.val]'(by omega) :=
    hw_pos _ (List.getElem_mem (l := w) (by omega))
  have hw_i_nonneg : 0 ≤ w[i.val]'(by omega) :=
    le_of_lt hw_i_pos
  have hd_i_nonneg : 0 ≤ d[i] :=
    hd_nonneg _ (List.getElem_mem (l := d) i.isLt)
  have hd_i_one : 1 ≤ d[i] := by
    omega
  have hmul : w[i.val]'(by omega) ≤ w[i.val]'(by omega) * d[i] := by
    have h := Int.mul_le_mul_of_nonneg_left hd_i_one hw_i_nonneg
    simpa using h
  have hhead : w.headD 0 ≤ w[i.val]'(by omega) :=
    list_headD_le_getElem w hw_sorted ⟨i.val, by omega⟩
  have hterm : w[i.val]'(by omega) * d[i] ≤ listWeightedSum w d :=
    listWeightedSum_ge_getElem w d hlen hw_nonneg hd_nonneg i
  calc
    w.headD 0 ≤ w[i.val]'(by omega) := hhead
    _ ≤ w[i.val]'(by omega) * d[i] := hmul
    _ ≤ listWeightedSum w d := hterm



/-- A zero coefficient list contributes zero to every aligned weighted sum. -/
private theorem listWeightedSum_zero_of_digits_zero
    (weights digits : List ℤ)
    (hdigits : ∀ digit ∈ digits, digit = 0) :
    listWeightedSum weights digits = 0 := by
  induction weights generalizing digits with
  | nil =>
      simp [listWeightedSum]
  | cons weight weights ih =>
      cases digits with
      | nil =>
          simp [listWeightedSum]
      | cons digit digits =>
          have hdigit : digit = 0 := hdigits digit (by simp)
          have htail : ∀ item ∈ digits, item = 0 := by
            intro item hitem
            exact hdigits item (by simp [hitem])
          simp [listWeightedSum, hdigit, ih digits htail]

/--
First-missing-target obstruction for nonnegative bounded digits.

If the first weight in the remaining suffix is larger than the entire
digit capacity of the prefix plus one, then the target immediately above
that prefix capacity cannot be represented.  A positive suffix digit
would force the suffix contribution to be at least its first weight;
if every suffix digit is zero, the prefix capacity bound applies.
-/
theorem listWeightedSum_first_missing_of_gap
    (r : ℕ)
    (prefixWeights suffixWeights prefixDigits suffixDigits : List ℤ)
    (hprefix_len : prefixWeights.length = prefixDigits.length)
    (hsuffix_len : suffixWeights.length = suffixDigits.length)
    (hprefix_nonneg : ∀ weight ∈ prefixWeights, 0 ≤ weight)
    (hsuffix_pos : ∀ weight ∈ suffixWeights, 0 < weight)
    (hsuffix_sorted : suffixWeights.Pairwise (· ≤ ·))
    (hprefix_digits :
      ∀ digit ∈ prefixDigits,
        0 ≤ digit ∧ digit ≤ 2 * (r : ℤ))
    (hsuffix_digits :
      ∀ digit ∈ suffixDigits,
        0 ≤ digit ∧ digit ≤ 2 * (r : ℤ))
    (hgap :
      2 * (r : ℤ) * prefixWeights.sum + 1 < suffixWeights.headD 0) :
    listWeightedSum (prefixWeights ++ suffixWeights)
      (prefixDigits ++ suffixDigits) ≠
        2 * (r : ℤ) * prefixWeights.sum + 1 := by
  intro hrepresented
  have hprefix_capacity :=
    listWeightedSum_digit_capacity r prefixWeights prefixDigits
      hprefix_len hprefix_nonneg hprefix_digits
  have hsuffix_nonneg : ∀ digit ∈ suffixDigits, 0 ≤ digit := by
    intro digit hdigit
    exact (hsuffix_digits digit hdigit).1
  rw [listWeightedSum_append prefixWeights suffixWeights
    prefixDigits suffixDigits hprefix_len hsuffix_len] at hrepresented
  by_cases hex : ∃ digit ∈ suffixDigits, 0 < digit
  · have hex_indexed : ∃ i : Fin suffixDigits.length, 0 < suffixDigits[i] := by
      rcases hex with ⟨digit, hdigit_mem, hdigit_pos⟩
      rcases List.mem_iff_getElem.mp hdigit_mem with ⟨i, hi⟩
      rcases hi with ⟨hbound, heq⟩
      have hpos : 0 < suffixDigits[i] := by
        rw [heq]
        exact hdigit_pos
      exact ⟨⟨i, hbound⟩, hpos⟩
    have htail_lower :=
      listWeightedSum_ge_head_of_exists_pos
        suffixWeights suffixDigits hsuffix_len
        hsuffix_pos hsuffix_sorted hsuffix_nonneg hex_indexed
    omega
  · have hzero : ∀ digit ∈ suffixDigits, digit = 0 := by
      intro digit hdigit
      have hnonneg := hsuffix_nonneg digit hdigit
      have hnotpos : ¬ 0 < digit := by
        intro hpos
        exact hex ⟨digit, hdigit, hpos⟩
      omega
    have htail_zero :=
      listWeightedSum_zero_of_digits_zero
        suffixWeights suffixDigits hzero
    rw [htail_zero] at hrepresented
    omega



/--
A complete signed interval representation rules out every local ascending
gap.  The proof translates signed coverage to digit coverage, then applies
the first-missing-target obstruction to the prefix/suffix split.
The condition r > 0 is essential: for r = 0 the translated digit interval
collapses and this argument does not establish a positive-capacity bound.
-/
theorem bounded_signed_coverage_forces_no_gap_at_split
    (r : ℕ) (prefixWeights suffixWeights : List ℤ)
    (hprefix_nonneg : ∀ weight ∈ prefixWeights, 0 ≤ weight)
    (hsuffix_pos : ∀ weight ∈ suffixWeights, 0 < weight)
    (hsuffix_sorted : suffixWeights.Pairwise (· ≤ ·))
    (hr : 0 < r)
    (hcoverage :
      ∀ target : ℤ,
        -((r : ℤ) * (prefixWeights ++ suffixWeights).sum) ≤ target →
        target ≤ (r : ℤ) * (prefixWeights ++ suffixWeights).sum →
        ∃ coefficients ∈
          boundedCoefficientLists r (prefixWeights ++ suffixWeights),
          listWeightedSum (prefixWeights ++ suffixWeights) coefficients =
            target) :
    ¬ (2 * (r : ℤ) * prefixWeights.sum + 1 <
        suffixWeights.headD 0) := by
  let weights := prefixWeights ++ suffixWeights
  have hsignedCoverage :
      (∀ target : ℤ,
        -((r : ℤ) * weights.sum) ≤ target →
        target ≤ (r : ℤ) * weights.sum →
        ∃ coefficients ∈ boundedCoefficientLists r weights,
          listWeightedSum weights coefficients = target) := by
    intro target hlo hhi
    simpa [weights] using hcoverage target (by simpa [weights] using hlo)
      (by simpa [weights] using hhi)
  have hdigitCoverage :=
    (bounded_signed_coverage_iff_digit_coverage r weights).mp
      hsignedCoverage
  have hprefix_sum_nonneg : 0 ≤ prefixWeights.sum := by
    have hsum_nonneg :
        ∀ items : List ℤ,
          (∀ item ∈ items, 0 ≤ item) → 0 ≤ items.sum := by
      intro items
      induction items with
      | nil =>
          intro _
          simp
      | cons item items ih =>
          intro hall
          simp only [List.sum_cons]
          apply add_nonneg
          · exact hall item (by simp)
          · apply ih
            intro next hnext
            exact hall next (by simp [hnext])
    exact hsum_nonneg prefixWeights hprefix_nonneg
  intro hgap
  cases suffixWeights with
  | nil =>
      simp at hgap
      have hproduct : 0 ≤ 2 * (r : ℤ) * prefixWeights.sum :=
        mul_nonneg (by omega) hprefix_sum_nonneg
      nlinarith
  | cons first rest =>
      have hfirst_pos : 0 < first := hsuffix_pos first (by simp)
      have hrest_pos : ∀ item ∈ rest, 0 < item := by
        intro item hitem
        exact hsuffix_pos item (by simp [hitem])
      have hrest_nonneg : 0 ≤ rest.sum := by
        have hsum_nonneg :
            ∀ items : List ℤ,
              (∀ item ∈ items, 0 ≤ item) → 0 ≤ items.sum := by
          intro items
          induction items with
          | nil =>
              intro _
              simp
          | cons item items ih =>
              intro hall
              simp only [List.sum_cons]
              apply add_nonneg
              · exact hall item (by simp)
              · apply ih
                intro next hnext
                exact hall next (by simp [hnext])
        apply hsum_nonneg
        intro item hitem
        exact le_of_lt (hrest_pos item hitem)
      have hfirst_le_sum : first ≤ (first :: rest).sum := by
        simp only [List.sum_cons]
        omega
      have hgap' :
          2 * (r : ℤ) * prefixWeights.sum + 1 < first := by
        simpa using hgap
      have hr_one : 1 ≤ (r : ℤ) := by
        exact_mod_cast (Nat.one_le_iff_ne_zero.mpr (Nat.ne_of_gt hr))
      have htarget_nonneg :
          0 ≤ 2 * (r : ℤ) * prefixWeights.sum + 1 := by
        nlinarith
      have hfactor_nonneg : 0 ≤ 2 * (r : ℤ) - 1 := by
        omega
      have hsuffix_sum_nonneg : 0 ≤ (first :: rest).sum := by
        simp only [List.sum_cons]
        omega
      have hsuffix_sum_cap :
          (first :: rest).sum ≤
            2 * (r : ℤ) * (first :: rest).sum := by
        nlinarith [
          mul_nonneg hfactor_nonneg hsuffix_sum_nonneg
        ]
      have hprefix_cap_nonneg :
          0 ≤ 2 * (r : ℤ) * prefixWeights.sum := by
        exact mul_nonneg (by omega) hprefix_sum_nonneg
      have htarget_lt_suffix_sum :
          2 * (r : ℤ) * prefixWeights.sum + 1 <
            (first :: rest).sum :=
        lt_of_lt_of_le hgap' hfirst_le_sum
      have htarget_upper :
          2 * (r : ℤ) * prefixWeights.sum + 1 ≤
            2 * ((r : ℤ) * (prefixWeights ++ first :: rest).sum) := by
        rw [List.sum_append]
        nlinarith [hprefix_cap_nonneg, hsuffix_sum_cap,
          htarget_lt_suffix_sum]
      obtain ⟨digits, hdigits, hvalue⟩ :=
        hdigitCoverage
          (2 * (r : ℤ) * prefixWeights.sum + 1)
          htarget_nonneg htarget_upper
      have hdigits_len :
          digits.length = (prefixWeights ++ first :: rest).length :=
        bounded_digit_lists_length r (prefixWeights ++ first :: rest)
          digits hdigits
      have hprefix_le_digits :
          prefixWeights.length ≤ digits.length := by
        simp only [List.length_append, List.length_cons] at hdigits_len
        omega
      let prefixDigits := digits.take prefixWeights.length
      let suffixDigits := digits.drop prefixWeights.length
      have hdigits_split : digits = prefixDigits ++ suffixDigits := by
        simp [prefixDigits, suffixDigits, List.take_append_drop]
      have hprefix_digits_len :
          prefixDigits.length = prefixWeights.length := by
        simp [prefixDigits, Nat.min_eq_left hprefix_le_digits]
      have hsuffix_digits_len :
          suffixDigits.length = (first :: rest).length := by
        have hlen' :
            digits.length =
              prefixWeights.length + (first :: rest).length := by
          simpa using hdigits_len
        rw [List.length_drop, hdigits_len]
        simp [List.length_append]
      have hdigit_bounds :=
        bounded_digit_lists_mem_bounds r (prefixWeights ++ first :: rest)
          digits hdigits
      have hprefix_digits :
          ∀ digit ∈ prefixDigits,
            0 ≤ digit ∧ digit ≤ 2 * (r : ℤ) := by
        intro digit hdigit
        have hmem : digit ∈ digits := by
          rw [hdigits_split]
          exact List.mem_append.mpr (Or.inl hdigit)
        exact hdigit_bounds digit hmem
      have hsuffix_digits :
          ∀ digit ∈ suffixDigits,
            0 ≤ digit ∧ digit ≤ 2 * (r : ℤ) := by
        intro digit hdigit
        have hmem : digit ∈ digits := by
          rw [hdigits_split]
          exact List.mem_append.mpr (Or.inr hdigit)
        exact hdigit_bounds digit hmem
      have hvalue_full :
          listWeightedSum (prefixWeights ++ first :: rest)
            (prefixDigits ++ suffixDigits) =
              2 * (r : ℤ) * prefixWeights.sum + 1 := by
        simpa [weights, hdigits_split] using hvalue
      exact
        (listWeightedSum_first_missing_of_gap r
          prefixWeights (first :: rest) prefixDigits suffixDigits
          hprefix_digits_len.symm hsuffix_digits_len.symm
          hprefix_nonneg
          (by
            intro weight hweight
            exact hsuffix_pos weight (by simp [hweight]))
          (by simpa using hsuffix_sorted)
          hprefix_digits hsuffix_digits hgap')
          hvalue_full


/--
Full interval coverage forces every successive positive ascending weight
to satisfy the unit-GCD no-gap bound. The prefix is carried explicitly:
the local obstruction is applied at each recursive suffix, while the
coverage hypothesis remains about the complete concatenated list.
-/
theorem bounded_signed_coverage_implies_ascending_gap_aux
    (r : ℕ) (priorWeights suffix : List ℤ)
    (hprefix_nonneg : ∀ weight ∈ priorWeights, 0 ≤ weight)
    (hsuffix_pos : ∀ weight ∈ suffix, 0 < weight)
    (hsuffix_sorted : suffix.Pairwise (· ≤ ·))
    (hr : 0 < r)
    (hcoverage :
      ∀ target : ℤ,
        -((r : ℤ) * (priorWeights ++ suffix).sum) ≤ target →
        target ≤ (r : ℤ) * (priorWeights ++ suffix).sum →
        ∃ coefficients ∈ boundedCoefficientLists r (priorWeights ++ suffix),
          listWeightedSum (priorWeights ++ suffix) coefficients = target) :
    AscendingGapBounded r 1 priorWeights.sum suffix := by
  induction suffix generalizing priorWeights hprefix_nonneg with
  | nil =>
      simp [AscendingGapBounded]
  | cons weight rest ih =>
      have hlocal :=
        bounded_signed_coverage_forces_no_gap_at_split
          r priorWeights (weight :: rest)
          hprefix_nonneg hsuffix_pos hsuffix_sorted hr hcoverage
      have hbound :
          weight ≤ 2 * ((r : ℤ) * priorWeights.sum) + 1 := by
        have hnot :
            ¬ (2 * ((r : ℤ) * priorWeights.sum) + 1 < weight) := by
          simpa [mul_assoc] using hlocal
        omega
      cases hsuffix_sorted with
      | cons _ hrest_sorted =>
          have hprefix_nonneg' :
              ∀ item ∈ priorWeights ++ [weight], 0 ≤ item := by
            intro item hitem
            rcases List.mem_append.mp hitem with hprefix | hlast
            · exact hprefix_nonneg item hprefix
            · simp only [List.mem_singleton] at hlast
              subst item
              exact le_of_lt (hsuffix_pos weight (by simp))
          have hrest_pos : ∀ item ∈ rest, 0 < item := by
            intro item hitem
            exact hsuffix_pos item (by simp [hitem])
          have happend :
              (priorWeights ++ [weight]) ++ rest = priorWeights ++ (weight :: rest) := by
            simp [List.append_assoc]
          have hcoverage' :
              ∀ target : ℤ,
                -((r : ℤ) * ((priorWeights ++ [weight]) ++ rest).sum) ≤ target →
                target ≤ (r : ℤ) * ((priorWeights ++ [weight]) ++ rest).sum →
                ∃ coefficients ∈
                    boundedCoefficientLists r ((priorWeights ++ [weight]) ++ rest),
                  listWeightedSum ((priorWeights ++ [weight]) ++ rest) coefficients =
                    target := by
            intro target hlo hhi
            have hlo' :
                -((r : ℤ) * (priorWeights ++ (weight :: rest)).sum) ≤ target := by
              simpa [happend] using hlo
            have hhi' :
                target ≤ (r : ℤ) * (priorWeights ++ (weight :: rest)).sum := by
              simpa [happend] using hhi
            obtain ⟨coefficients, hcoefficients, hvalue⟩ :=
              hcoverage target hlo' hhi'
            refine ⟨coefficients, ?_, ?_⟩
            · simpa [happend] using hcoefficients
            · simpa [happend] using hvalue
          have htailGap :=
            ih (priorWeights ++ [weight]) hprefix_nonneg' hrest_pos
              hrest_sorted hcoverage'
          refine ⟨hbound, ?_⟩
          simpa [List.sum_append] using htailGap

/--
For a positive ascending list, complete signed-interval coverage implies
the recursive unit-GCD no-gap inequalities at every position.
This is the global consequence of the local first-missing-target theorem.
-/
theorem bounded_signed_coverage_implies_ascending_gap
    (r : ℕ) (weights : List ℤ)
    (hpos : ∀ weight ∈ weights, 0 < weight)
    (hordered : weights.Pairwise (· ≤ ·))
    (hr : 0 < r)
    (hcoverage :
      ∀ target : ℤ,
        -((r : ℤ) * weights.sum) ≤ target →
        target ≤ (r : ℤ) * weights.sum →
        ∃ coefficients ∈ boundedCoefficientLists r weights,
          listWeightedSum weights coefficients = target) :
    AscendingGapBounded r 1 0 weights := by
  have hprefix_nonneg : ∀ weight ∈ ([] : List ℤ), 0 ≤ weight := by
    simp
  simpa using
    bounded_signed_coverage_implies_ascending_gap_aux
      r [] weights hprefix_nonneg hpos hordered hr hcoverage



/--
For a nonempty positive ascending list with unit first weight, the
ascending no-gap inequalities are sufficient for complete signed-sum
coverage.  The proof reuses the established GCD-normalized constructive
coverage theorem, then reverses its coefficient witness back to the
original ascending weight order.
-/
theorem ascending_gap_implies_bounded_signed_coverage
    (r : ℕ) (weights : List ℤ)
    (hne : weights ≠ [])
    (hpos : ∀ weight ∈ weights, 0 < weight)
    (hordered : weights.Pairwise (· ≤ ·))
    (_hr : 0 < r)
    (hgap : AscendingGapBounded r 1 0 weights) :
    ∀ target : ℤ,
      -((r : ℤ) * weights.sum) ≤ target →
      target ≤ (r : ℤ) * weights.sum →
      ∃ coefficients ∈ boundedCoefficientLists r weights,
        listWeightedSum weights coefficients = target := by
  cases weights with
  | nil =>
      contradiction
  | cons head tail =>
      have hgapHead : head ≤ 1 := by
        simpa [AscendingGapBounded] using hgap.1
      have hheadPos : 0 < head := hpos head (by simp)
      have hhead : head = 1 := by omega
      have hGcd : listWeightGcd (head :: tail) = 1 := by
        simpa [hhead] using
          (show listWeightGcd (1 :: tail) = 1 by simp [listWeightGcd])
      rw [hhead] at hGcd
      have hfirst :
          (head :: tail).head? = some (listWeightGcd (head :: tail) : ℤ) := by
        simp [hhead, hGcd]
      have hnormalized :
          gcdNormalizedWeights (head :: tail) = head :: tail := by
        simp [gcdNormalizedWeights, hhead, hGcd]
      have hgapGcd :
          AscendingGapBounded r (listWeightGcd (head :: tail) : ℤ)
            0 (head :: tail) := by
        simpa [hhead, hGcd] using hgap
      intro target hlo hhi
      obtain ⟨coefficients, hcoefficients, hvalue⟩ :=
        bounded_signed_sum_coverage_of_ascending_gcd_conditions
          r (head :: tail) target (by simp) hpos hfirst hordered hgapGcd
          (by simpa [hnormalized] using hlo)
          (by simpa [hnormalized] using hhi)
      have hlen :
          coefficients.length = (head :: tail).reverse.length :=
        bounded_coefficient_lists_length r (head :: tail).reverse
          coefficients hcoefficients
      have hcoefficientsReverse :
          coefficients.reverse ∈ boundedCoefficientLists r (head :: tail) := by
        have h := (bounded_coefficient_lists_reverse_iff r
          (head :: tail).reverse coefficients).mp hcoefficients
        simpa using h
      have hsumReverse :
          listWeightedSum (head :: tail) coefficients.reverse =
            listWeightedSum (head :: tail).reverse coefficients := by
        simpa using
          (listWeightedSum_reverse (head :: tail).reverse coefficients hlen.symm)
      refine ⟨coefficients.reverse, hcoefficientsReverse, ?_⟩
      rw [hsumReverse]
      simpa [hhead, hGcd] using hvalue

/-!
The complete characterization for positive, ascending, nonempty integer
weights and a positive coefficient radius: bounded signed-sum coverage
holds exactly when the recursive no-gap inequalities hold.
-/
theorem bounded_signed_coverage_iff_ascending_gap
    (r : ℕ) (weights : List ℤ)
    (hne : weights ≠ [])
    (hpos : ∀ weight ∈ weights, 0 < weight)
    (hordered : weights.Pairwise (· ≤ ·))
    (hr : 0 < r) :
    (∀ target : ℤ,
      -((r : ℤ) * weights.sum) ≤ target →
      target ≤ (r : ℤ) * weights.sum →
      ∃ coefficients ∈ boundedCoefficientLists r weights,
        listWeightedSum weights coefficients = target) ↔
      AscendingGapBounded r 1 0 weights := by
  constructor
  · intro hcoverage
    exact bounded_signed_coverage_implies_ascending_gap
      r weights hpos hordered hr hcoverage
  · intro hgap
    exact ascending_gap_implies_bounded_signed_coverage
      r weights hne hpos hordered hr hgap

#print axioms listWeightedSum_digit_capacity
#print axioms ascending_gap_implies_bounded_signed_coverage
#print axioms bounded_signed_coverage_iff_ascending_gap


/-!
## Explicit-stack structural transition model

This small abstract machine isolates the structural part of the Python DFS:
the top frame describes the active coefficient prefix, pushing creates one
child frame for one new coefficient, advancing changes only the top cursor,
and popping a non-root frame restores its parent prefix.  It deliberately
does not yet claim the arithmetic/pruning or Python-runtime refinement.
-/

/-- A frame carries the active prefix and the next coefficient cursor. -/
structure DFSAbstractFrame where
  prefixPath : List ℤ
  nextCoefficient : ℤ
  deriving DecidableEq, Repr

/--
The stack is stored top-first.  The active path is exactly the prefix stored
in the top frame; every child frame was created by appending one coefficient
to its parent's prefix.
-/
inductive DFSStackMatchesPath :
    List DFSAbstractFrame → List ℤ → Prop
  | root (cursor : ℤ) :
      DFSStackMatchesPath
        [{ prefixPath := [], nextCoefficient := cursor }] []
  | child {frames : List DFSAbstractFrame} {path : List ℤ}
      (cursor coefficient : ℤ)
      (hparent : DFSStackMatchesPath frames path) :
      DFSStackMatchesPath
        ({ prefixPath := path ++ [coefficient],
           nextCoefficient := cursor } :: frames)
        (path ++ [coefficient])

/-- Advance only the top frame's coefficient cursor by one. -/
def advanceDFSFrame (frame : DFSAbstractFrame) : DFSAbstractFrame :=
  { frame with nextCoefficient := frame.nextCoefficient + 1 }

/-- The concrete stack-level cursor update, leaving the parent frames intact. -/
def advanceDFSStack : List DFSAbstractFrame → List DFSAbstractFrame
  | [] => []
  | frame :: rest => advanceDFSFrame frame :: rest

/-- Cursor advancement preserves stack/path correspondence. -/
theorem advance_dfs_cursor_preserves_stack_path
    (frames : List DFSAbstractFrame) (path : List ℤ)
    (h : DFSStackMatchesPath frames path) :
    DFSStackMatchesPath (advanceDFSStack frames) path := by
  cases h with
  | root cursor =>
      simpa [advanceDFSStack, advanceDFSFrame] using
        (DFSStackMatchesPath.root (cursor + 1))
  | @child parentFrames parentPath cursor coefficient hparent =>
      simpa [advanceDFSStack, advanceDFSFrame] using
        (DFSStackMatchesPath.child (cursor + 1) coefficient hparent)

/-- Pushing one coefficient creates a child frame for the extended path. -/
theorem push_dfs_child_preserves_stack_path
    (frames : List DFSAbstractFrame) (path : List ℤ)
    (h : DFSStackMatchesPath frames path)
    (cursor coefficient : ℤ) :
    DFSStackMatchesPath
      ({ prefixPath := path ++ [coefficient],
         nextCoefficient := cursor } :: frames)
      (path ++ [coefficient]) :=
  DFSStackMatchesPath.child cursor coefficient h

/--
Popping a non-root frame restores the parent's path.  Requiring two frames
makes the root case impossible: a root frame is the sole frame.
-/
theorem pop_dfs_child_restores_parent_path
    (top parent : DFSAbstractFrame)
    (rest : List DFSAbstractFrame)
    (path : List ℤ)
    (h : DFSStackMatchesPath (top :: parent :: rest) path) :
    DFSStackMatchesPath (parent :: rest) path.dropLast := by
  cases h with
  | child cursor coefficient hparent =>
      simpa using hparent


/-!
## Enriched explicit-stack frame model

Unlike the earlier structural pilot, this frame records the concrete DFS
coordinate and accumulated weighted prefix sum as well as the coefficient
cursor. The stack is represented top-first (the reverse of Python's list),
so pushing a child is a head insertion. This is still a transition model,
not yet a theorem that Python execution refines it.
-/

/-- Weighted sum of two lists, stopping when either list is exhausted. -/
def dfsWeightedPrefixSum : List ℤ → List ℤ → ℤ
  | [], _ => 0
  | _, [] => 0
  | weight :: weights, coefficient :: coefficients =>
      coefficient * weight + dfsWeightedPrefixSum weights coefficients


/--
The operational prefix-sum update used by the iterative DFS: when the
already-consumed weight and coefficient prefixes have equal length, adding
one coefficient at the next weight changes the accumulated sum by exactly
coefficient * weight. The remaining weight suffix is irrelevant to this
one-step update.
-/
theorem dfsWeightedPrefixSum_append_one
    (prefixWeights suffixWeights prefixCoefficients : List ℤ)
    (weight coefficient : ℤ)
    (hprefix : prefixWeights.length = prefixCoefficients.length) :
    dfsWeightedPrefixSum
      (prefixWeights ++ weight :: suffixWeights)
      (prefixCoefficients ++ [coefficient]) =
      dfsWeightedPrefixSum prefixWeights prefixCoefficients +
        coefficient * weight := by
  induction prefixWeights generalizing prefixCoefficients with
  | nil =>
      cases prefixCoefficients with
      | nil =>
          have hzero : dfsWeightedPrefixSum suffixWeights ([] : List ℤ) = 0 := by
            cases suffixWeights <;> rfl
          simp [dfsWeightedPrefixSum, hzero]
      | cons coefficient' coefficients' => simp at hprefix
  | cons prefixWeight prefixWeights' ih =>
      cases prefixCoefficients with
      | nil => simp at hprefix
      | cons prefixCoefficient prefixCoefficients' =>
          have htail : prefixWeights'.length = prefixCoefficients'.length := by
            simp at hprefix
            omega
          simp only [List.cons_append, dfsWeightedPrefixSum]
          rw [ih prefixCoefficients' htail]
          ring

/-- The same update expressed as an explicit state transition. -/
def dfsAdvancePartialSum
    (partialSum coefficient weight : ℤ) : ℤ :=
  partialSum + coefficient * weight

/--
A child frame's recomputed prefix sum equals the incremental state update.
This is the arithmetic bridge needed before the stack invariant can be
strengthened to mirror the concrete Python loop.
-/
theorem dfs_weighted_child_partial_sum_incremental
    (prefixWeights suffixWeights prefixCoefficients : List ℤ)
    (weight coefficient : ℤ)
    (hprefix : prefixWeights.length = prefixCoefficients.length) :
    dfsWeightedPrefixSum
      (prefixWeights ++ weight :: suffixWeights)
      (prefixCoefficients ++ [coefficient]) =
      dfsAdvancePartialSum
        (dfsWeightedPrefixSum prefixWeights prefixCoefficients)
        coefficient weight := by
  exact dfsWeightedPrefixSum_append_one
    prefixWeights suffixWeights prefixCoefficients weight coefficient hprefix

/-- State stored in one explicit DFS frame. -/
structure DFSRefinementFrame where
  prefixPath : List ℤ
  depth : ℕ
  partialSum : ℤ
  nextCoefficient : ℤ
  deriving DecidableEq, Repr

/--
Every frame on the active stack describes the same active prefix as its
parent relation, with depth and weighted sum recorded explicitly. The
top-first stack's head is the active frame.
-/
inductive DFSRefinementStackMatchesPath (weights : List ℤ) :
    List DFSRefinementFrame → List ℤ → Prop
  | root (cursor : ℤ) :
      DFSRefinementStackMatchesPath weights
        [{ prefixPath := [], depth := 0, partialSum := 0,
           nextCoefficient := cursor }] []
  | child {frames : List DFSRefinementFrame} {path : List ℤ}
      (cursor coefficient : ℤ)
      (hbound : path.length < weights.length)
      (hparent : DFSRefinementStackMatchesPath weights frames path) :
      DFSRefinementStackMatchesPath weights
        ({ prefixPath := path ++ [coefficient],
           depth := path.length + 1,
           partialSum := dfsWeightedPrefixSum weights (path ++ [coefficient]),
           nextCoefficient := cursor } :: frames)
        (path ++ [coefficient])

/-- Advancing the active frame changes only its next-coefficient cursor. -/
def advanceDFSRefinementFrame
    (frame : DFSRefinementFrame) : DFSRefinementFrame :=
  { frame with nextCoefficient := frame.nextCoefficient + 1 }

/-- The top-first stack update used for one coefficient-cursor advance. -/
def advanceDFSRefinementStack :
    List DFSRefinementFrame → List DFSRefinementFrame
  | [] => []
  | frame :: rest => advanceDFSRefinementFrame frame :: rest

/-- Cursor advancement preserves the enriched stack/path relation. -/
theorem advance_dfs_refinement_cursor_preserves
    (weights : List ℤ) (frames : List DFSRefinementFrame)
    (path : List ℤ)
    (h : DFSRefinementStackMatchesPath weights frames path) :
    DFSRefinementStackMatchesPath weights
      (advanceDFSRefinementStack frames) path := by
  cases h with
  | root cursor =>
      simpa [advanceDFSRefinementStack, advanceDFSRefinementFrame] using
        (DFSRefinementStackMatchesPath.root (weights := weights) (cursor + 1))
  | @child parentFrames parentPath cursor coefficient hbound hparent =>
      simpa [advanceDFSRefinementStack, advanceDFSRefinementFrame] using
        (DFSRefinementStackMatchesPath.child
          (weights := weights) (cursor + 1) coefficient hbound hparent)

/-- Pushing an internal child records its exact prefix depth and sum. -/
theorem push_dfs_refinement_child_preserves
    (weights : List ℤ) (frames : List DFSRefinementFrame)
    (path : List ℤ)
    (h : DFSRefinementStackMatchesPath weights frames path)
    (hbound : path.length < weights.length)
    (cursor coefficient : ℤ) :
    DFSRefinementStackMatchesPath weights
      ({ prefixPath := path ++ [coefficient],
         depth := path.length + 1,
         partialSum := dfsWeightedPrefixSum weights (path ++ [coefficient]),
         nextCoefficient := cursor } :: frames)
      (path ++ [coefficient]) :=
  DFSRefinementStackMatchesPath.child
    (weights := weights) cursor coefficient hbound h

/-- Popping an active child restores the parent's path and frame stack. -/
theorem pop_dfs_refinement_child_restores
    (weights : List ℤ) (top parent : DFSRefinementFrame)
    (rest : List DFSRefinementFrame) (path : List ℤ)
    (h : DFSRefinementStackMatchesPath weights (top :: parent :: rest) path) :
    DFSRefinementStackMatchesPath weights
      (parent :: rest) path.dropLast := by
  cases h with
  | child cursor coefficient hbound hparent =>
      simpa using hparent


/-!
## Operational transition skeleton matching the Python DFS representation

Python stores frames bottom-first and reads the active frame at the end of
the list. The formal state below stores the reverse (active-first) order.
This makes the correspondence explicit: Python push becomes cons, and
Python pop becomes tail. The path remains the shared active coefficient
prefix, as in the implementation.
-/

/-- Operational frame fields used by the concrete Python loop. -/
structure DFSOperationalFrame where
  index : ℕ
  partialSum : ℤ
  candidates : List ℤ
  nextCoefficient : ℤ
  deriving DecidableEq, Repr

/-- Active-first representation of the Python stack plus its mutable path. -/
structure DFSOperationalState where
  frames : List DFSOperationalFrame
  path : List ℤ
  deriving DecidableEq, Repr

/-- Convert Python's bottom-first frame order to the active-first Lean order. -/
def pythonStackToLeanStack (pythonFrames : List DFSOperationalFrame) :
    List DFSOperationalFrame :=
  pythonFrames.reverse

/-- A Python append/push is a cons after reversing the stack. -/
theorem python_push_matches_lean_cons
    (pythonFrames : List DFSOperationalFrame) (child : DFSOperationalFrame) :
    pythonStackToLeanStack (pythonFrames ++ [child]) =
      child :: pythonStackToLeanStack pythonFrames := by
  simp [pythonStackToLeanStack]

/-- A Python pop of a nonempty stack is a tail after reversing it. -/
theorem python_pop_matches_lean_tail
    (pythonFrames : List DFSOperationalFrame) :
    pythonStackToLeanStack pythonFrames.dropLast =
      (pythonStackToLeanStack pythonFrames).drop 1 := by
  induction pythonFrames using List.reverseRecOn with
  | nil => simp [pythonStackToLeanStack]
  | append_singleton rest last ih =>
      simp [pythonStackToLeanStack]

/-- Increment only the active frame's coefficient cursor. -/
def advanceOperationalFrames :
    List DFSOperationalFrame → List DFSOperationalFrame
  | [] => []
  | frame :: rest =>
      { frame with nextCoefficient := frame.nextCoefficient + 1 } :: rest

/-- Python increments the parent cursor before considering a child. -/
def operationalAdvance (state : DFSOperationalState) :
    DFSOperationalState :=
  { state with frames := advanceOperationalFrames state.frames }

/-- Push a viable nonterminal child after advancing the parent's cursor. -/
def operationalPushChild
    (state : DFSOperationalState) (child : DFSOperationalFrame)
    (coefficient : ℤ) : DFSOperationalState :=
  { frames := child :: advanceOperationalFrames state.frames
    path := state.path ++ [coefficient] }

/-- Exhaust the active frame; the caller establishes the non-root case. -/
def operationalPop (state : DFSOperationalState) : DFSOperationalState :=
  { frames := state.frames.drop 1
    path := state.path.dropLast }

/-- The basic stack/path shape invariant for a live nonterminal DFS state. -/
def OperationalStackPathShape (state : DFSOperationalState) : Prop :=
  state.frames.length = state.path.length + 1


/-- Root exhaustion mirrors Python's final stack.pop(): the path is
left unchanged because there is no parent frame to backtrack to. -/
def operationalRootPop (state : DFSOperationalState) : DFSOperationalState :=
  { frames := state.frames.drop 1
    path := state.path }

/-- In a root-only live state, the shape invariant forces the path to be
empty. Therefore Python's conditional path.pop() is correctly skipped
when the root frame is exhausted, and the machine reaches the empty state. -/
theorem operational_root_pop_clears_state
    (state : DFSOperationalState) (root : DFSOperationalFrame)
    (hframes : state.frames = [root])
    (hshape : OperationalStackPathShape state) :
    operationalRootPop state = { frames := [], path := [] } := by
  cases state with
  | mk frames path =>
      have hframes' : frames = [root] := hframes
      subst frames
      cases path with
      | nil =>
          rfl
      | cons head tail =>
          simp [OperationalStackPathShape] at hshape


/-- The Python loop's root-exhaustion event: the active root frame has
advanced beyond the radius, and there is no parent frame to backtrack to. -/
inductive DFSRootExhaustion (r : ℕ) :
    DFSOperationalState → DFSOperationalState → Prop where
  | exhausted
      (state : DFSOperationalState)
      (root : DFSOperationalFrame)
      (hframes : state.frames = [root])
      (hcursor : (r : ℤ) < root.nextCoefficient) :
      DFSRootExhaustion r state (operationalRootPop state)

/-- A root-exhaustion event takes a well-shaped live root state to the
empty machine state, matching Python's stack.pop() with no path.pop(). -/
theorem dfs_root_exhaustion_clears_state
    (r : ℕ) (state next : DFSOperationalState)
    (hshape : OperationalStackPathShape state)
    (hevent : DFSRootExhaustion r state next) :
    next = { frames := [], path := [] } := by
  cases hevent with
  | exhausted root hframes _hcursor =>
      simpa [operationalRootPop] using
        operational_root_pop_clears_state state root hframes hshape


/-- Advancing the active frame preserves the number of frames. -/
theorem advanceOperationalFrames_length (frames : List DFSOperationalFrame) :
    (advanceOperationalFrames frames).length = frames.length := by
  cases frames <;> rfl

/-- Cursor advancement does not change the stack/path shape invariant. -/
theorem operational_advance_preserves_shape
    (state : DFSOperationalState)
    (hshape : OperationalStackPathShape state) :
    OperationalStackPathShape (operationalAdvance state) := by
  change (advanceOperationalFrames state.frames).length =
    state.path.length + 1
  rw [advanceOperationalFrames_length]
  exact hshape

/-- Pushing one child adds one frame and one coefficient to the active path. -/
theorem operational_push_child_preserves_shape
    (state : DFSOperationalState) (child : DFSOperationalFrame)
    (coefficient : ℤ)
    (hshape : OperationalStackPathShape state) :
    OperationalStackPathShape
      (operationalPushChild state child coefficient) := by
  change
    (child :: advanceOperationalFrames state.frames).length =
      (state.path ++ [coefficient]).length + 1
  simp only [List.length_cons, List.length_append, List.length_nil]
  rw [advanceOperationalFrames_length]
  change state.frames.length = state.path.length + 1 at hshape
  omega

/--
Popping a child restores the parent's path prefix and removes exactly one
active frame. The hypotheses expose the concrete non-root stack/path shape.
-/
theorem operational_pop_child_preserves_shape
    (state : DFSOperationalState)
    (child parent : DFSOperationalFrame)
    (rest : List DFSOperationalFrame) (pathPrefix : List ℤ)
    (coefficient : ℤ)
    (hframes : state.frames = child :: parent :: rest)
    (hpath : state.path = pathPrefix ++ [coefficient])
    (hshape : OperationalStackPathShape state) :
    OperationalStackPathShape (operationalPop state) := by
  have hlength : rest.length = pathPrefix.length := by
    change state.frames.length = state.path.length + 1 at hshape
    rw [hframes, hpath] at hshape
    have hframesLength :
        (child :: parent :: rest).length = rest.length + 2 := by
      simp
    have hpathLength :
        (pathPrefix ++ [coefficient]).length = pathPrefix.length + 1 := by
      simp
    rw [hframesLength, hpathLength] at hshape
    omega
  have hframesDrop :
      (child :: parent :: rest).drop 1 = parent :: rest := by
    rfl
  have hpathDrop :
      (pathPrefix ++ [coefficient]).dropLast = pathPrefix := by
    simp
  change (state.frames.drop 1).length = (state.path.dropLast).length + 1
  rw [hframes, hpath, hframesDrop, hpathDrop]
  simp [hlength]


/-!
## Exact coefficient-cursor exhaustion

The cursor starts at the negative radius and is incremented once for each
coefficient selected. At radius plus one, the closed interval of already
visited candidates is exactly the full bounded coefficient alphabet.
This isolates the arithmetic part of branch exhaustion. The local
incremental partial-sum identity is now proved by
`dfsWeightedPrefixSum_append_one` and
`dfs_weighted_child_partial_sum_incremental`; integrating that identity
into one invariant for the concrete operational stack remains open.
-/

/-- Coefficients strictly below the next cursor have already been visited. -/
def dfsVisitedCoefficientRange (radius cursor : ℤ) : Finset ℤ :=
  Finset.Icc (-radius) (cursor - 1)

/-- Reaching cursor radius plus one means the complete coefficient alphabet ran. -/
theorem dfs_cursor_exhaustion_exact (radius : ℤ) :
    dfsVisitedCoefficientRange radius (radius + 1) =
      Finset.Icc (-radius) radius := by
  ext coefficient
  simp [dfsVisitedCoefficientRange]

/-- Advancing a currently valid candidate keeps the cursor in its terminal range. -/
theorem dfs_cursor_advance_bounds
    (radius cursor : ℤ)
    (hlower : -radius ≤ cursor)
    (hupper : cursor ≤ radius) :
    -radius ≤ cursor + 1 ∧ cursor + 1 ≤ radius + 1 := by
  omega


/-!
## Operational frame refinement: index, weighted prefix, and stable candidates

The concrete Python list-comprehension in `viable_targets` retains candidates
in their original order. A child frame advances the index by one and updates
the partial sum by exactly the selected coefficient times the next weight.
The following local contract connects those runtime operations to the
weighted-prefix specification. It is deliberately stated independently of
the search policy: the caller supplies the exact Boolean viability predicate
used for the current suffix tables.
-/

/-- The prefix data represented by one operational Python DFS frame. -/
def OperationalFrameMatchesPrefix
    (frame : DFSOperationalFrame)
    (prefixWeights prefixCoefficients : List ℤ) : Prop :=
  frame.index = prefixWeights.length ∧
  prefixWeights.length = prefixCoefficients.length ∧
  frame.partialSum = dfsWeightedPrefixSum prefixWeights prefixCoefficients

/-- Python's list-comprehension candidate update, represented as a stable filter. -/
def pythonStableCandidateFilter
    (keep : ℤ → Bool) (candidates : List ℤ) : List ℤ :=
  candidates.filter keep

/-- Exact membership contract for Python's order-preserving candidate filter. -/
theorem python_stable_candidate_filter_spec
    (keep : ℤ → Bool) (candidates : List ℤ) (target : ℤ) :
    target ∈ pythonStableCandidateFilter keep candidates ↔
      target ∈ candidates ∧ keep target = true := by
  simp [pythonStableCandidateFilter]

/--
If the parent frame correctly represents an equal-length weight/coefficient
prefix, then a child whose cursor advances by one and whose partial sum uses
the Python incremental update represents the extended prefix exactly.
This is the arithmetic step needed when pushing a viable nonterminal child.
-/
theorem operational_child_frame_matches_extended_prefix
    (parent child : DFSOperationalFrame)
    (prefixWeights prefixCoefficients : List ℤ)
    (weight coefficient : ℤ)
    (hparent : OperationalFrameMatchesPrefix
      parent prefixWeights prefixCoefficients)
    (hchildIndex : child.index = prefixWeights.length + 1)
    (hchildSum : child.partialSum =
      parent.partialSum + coefficient * weight) :
    OperationalFrameMatchesPrefix
      child (prefixWeights ++ [weight]) (prefixCoefficients ++ [coefficient]) := by
  rcases hparent with ⟨hindex, hlength, hsum⟩
  constructor
  · simpa using hchildIndex
  constructor
  · simp [hlength]
  · rw [dfsWeightedPrefixSum_append_one
      prefixWeights [] prefixCoefficients weight coefficient hlength]
    rw [hchildSum, hsum]

/--
A Python child push is valid only after the parent cursor has already been
advanced. This equation records that exact evaluation order: the pushed
child is at the head of the active-first Lean stack and the advanced parent
is retained immediately beneath it.
-/
theorem operational_push_keeps_advanced_parent
    (parent child : DFSOperationalFrame)
    (rest : List DFSOperationalFrame)
    (coefficient : ℤ) :
    operationalPushChild
      { frames := parent :: rest, path := [] }
      child coefficient =
      { frames := child ::
          ({ parent with nextCoefficient := parent.nextCoefficient + 1 } :: rest),
        path := [coefficient] } := by
  rfl



/-!
## Reverse-fold refinement for Python suffix capacity and GCD tables

The Python implementation constructs both tables by starting with the
empty-suffix value and scanning the weights from right to left. These
folds model that exact iteration order. The per-index theorems identify
every produced entry with the corresponding mathematical suffix, including
the terminal empty suffix.
-/

/-- Capacity table built by the same reverse-order fold as Python. -/
def pythonSuffixCapacityReverseFold (r : ℤ) (weights : List ℤ) :
    List ℤ :=
  weights.reverse.foldl
    (fun table weight => (r * |weight| + table.headD 0) :: table)
    [0]

/-- The concrete reverse-order fold has exactly the recursive capacity
table specification. -/
theorem python_suffix_capacity_reverse_fold_eq
    (r : ℤ) (weights : List ℤ) :
    pythonSuffixCapacityReverseFold r weights =
      pythonSuffixCapacityTable r weights := by
  induction weights with
  | nil =>
      simp [pythonSuffixCapacityReverseFold, pythonSuffixCapacityTable]
  | cons weight weights ih =>
      simp only [pythonSuffixCapacityReverseFold, List.reverse_cons]
      rw [List.foldl_append]
      simp only [List.foldl_cons, List.foldl_nil]
      change
        (r * |weight| +
          (pythonSuffixCapacityReverseFold r weights).headD 0) ::
          pythonSuffixCapacityReverseFold r weights =
        pythonSuffixCapacityTable r (weight :: weights)
      rw [ih]
      rfl

/-- Every entry produced by the capacity reverse fold is the capacity of
the suffix beginning at that index. -/
theorem python_suffix_capacity_reverse_fold_get_eq_drop
    (r : ℤ) (weights : List ℤ) (i : ℕ)
    (hi : i ≤ weights.length) :
    (pythonSuffixCapacityReverseFold r weights)[i]? =
      some (listSuffixCapacity r (weights.drop i)) := by
  rw [python_suffix_capacity_reverse_fold_eq]
  exact python_suffix_capacity_table_get_eq_drop r weights i hi

/-- GCD table built by the same reverse-order fold as Python. -/
def pythonSuffixGcdReverseFold (weights : List ℤ) : List ℕ :=
  weights.reverse.foldl
    (fun table weight => Nat.gcd weight.natAbs (table.headD 0) :: table)
    [0]

/-- The concrete reverse-order GCD fold has exactly the recursive table
specification, including the terminal zero. -/
theorem python_suffix_gcd_reverse_fold_eq
    (weights : List ℤ) :
    pythonSuffixGcdReverseFold weights = pythonSuffixGcdTable weights := by
  induction weights with
  | nil =>
      simp [pythonSuffixGcdReverseFold, pythonSuffixGcdTable]
  | cons weight weights ih =>
      simp only [pythonSuffixGcdReverseFold, List.reverse_cons]
      rw [List.foldl_append]
      simp only [List.foldl_cons, List.foldl_nil]
      change
        Nat.gcd weight.natAbs
          ((pythonSuffixGcdReverseFold weights).headD 0) ::
          pythonSuffixGcdReverseFold weights =
        pythonSuffixGcdTable (weight :: weights)
      rw [ih]
      rfl

/-- Every entry produced by the GCD reverse fold is the GCD of the
matching remaining suffix. -/
theorem python_suffix_gcd_reverse_fold_get_eq_drop
    (weights : List ℤ) (i : ℕ)
    (hi : i ≤ weights.length) :
    (pythonSuffixGcdReverseFold weights)[i]? =
      some (listWeightGcd (weights.drop i)) := by
  rw [python_suffix_gcd_reverse_fold_eq]
  exact python_suffix_gcd_table_get_eq_drop weights i hi


/-!
## Indexed-write contract for the Python suffix-capacity loop

The reverse-fold theorems above characterize the mathematical table. The
Python helper, however, mutates one indexed list cell per iteration. The
following local contract isolates that concrete write: the newly written
cell receives the value computed from its already-built right neighbor, and
all other cells remain unchanged. This is a one-iteration bridge, not yet
the invariant for the entire loop.
-/

/-- One concrete indexed assignment in the right-to-left capacity loop. -/
def pythonSuffixCapacityIndexedWrite
    (table : List ℤ) (i : ℕ) (value : ℤ) : List ℤ :=
  table.set i value

/-- The indexed assignment writes the requested value at its target cell. -/
theorem python_suffix_capacity_indexed_write_target
    (table : List ℤ) (i : ℕ) (value : ℤ)
    (hi : i < table.length) :
    (pythonSuffixCapacityIndexedWrite table i value)[i]? = some value := by
  simp [pythonSuffixCapacityIndexedWrite, hi]

/-- An indexed assignment leaves every distinct cell unchanged. -/
theorem python_suffix_capacity_indexed_write_other
    (table : List ℤ) (i j : ℕ) (value : ℤ)
    (hji : j ≠ i) :
    (pythonSuffixCapacityIndexedWrite table i value)[j]? = table[j]? := by
  simp [pythonSuffixCapacityIndexedWrite, Ne.symm hji]

/--
If the right-neighbor cell already stores the capacity of the remaining
suffix, the Python update expression computes the capacity for the suffix
with the current weight prepended.
-/
theorem python_suffix_capacity_indexed_write_computes_prepend
    (r weight tailCapacity : ℤ)
    (hnext : tailCapacity = listSuffixCapacity r []) :
    r * |weight| + tailCapacity =
      listSuffixCapacity r [weight] := by
  simp [hnext, listSuffixCapacity]


/-!
## Generalized indexed suffix-table step contracts

The one-step arithmetic contracts above were restricted to the empty suffix.
These generalized forms state the recurrence for an arbitrary remaining
suffix. The GCD table receives the same explicit indexed-write contract as
the capacity table. These lemmas still describe one iteration; they do not
claim an invariant for the complete Python loop.
-/

/-- Prepending one weight applies the capacity recurrence to any suffix. -/
theorem python_suffix_capacity_indexed_write_computes_prepend_suffix
    (r weight tailCapacity : ℤ) (suffix : List ℤ)
    (hnext : tailCapacity = listSuffixCapacity r suffix) :
    r * |weight| + tailCapacity =
      listSuffixCapacity r (weight :: suffix) := by
  simp [hnext, listSuffixCapacity]

/-- Prepending one weight applies the suffix-GCD recurrence to any suffix. -/
theorem python_suffix_gcd_indexed_write_computes_prepend_suffix
    (weight : ℤ) (tailGcd : ℕ) (suffix : List ℤ)
    (hnext : tailGcd = listWeightGcd suffix) :
    Nat.gcd weight.natAbs tailGcd =
      listWeightGcd (weight :: suffix) := by
  simp [hnext, listWeightGcd]

/-- One concrete indexed assignment in the right-to-left GCD loop. -/
def pythonSuffixGcdIndexedWrite
    (table : List ℕ) (i : ℕ) (value : ℕ) : List ℕ :=
  table.set i value

/-- The GCD indexed assignment writes the requested value at its target. -/
theorem python_suffix_gcd_indexed_write_target
    (table : List ℕ) (i : ℕ) (value : ℕ)
    (hi : i < table.length) :
    (pythonSuffixGcdIndexedWrite table i value)[i]? = some value := by
  simp [pythonSuffixGcdIndexedWrite, hi]

/-- A GCD indexed assignment leaves every distinct cell unchanged. -/
theorem python_suffix_gcd_indexed_write_other
    (table : List ℕ) (i j : ℕ) (value : ℕ)
    (hji : j ≠ i) :
    (pythonSuffixGcdIndexedWrite table i value)[j]? = table[j]? := by
  simp [pythonSuffixGcdIndexedWrite, Ne.symm hji]

/-- Indexed capacity writes preserve the table length. -/
theorem python_suffix_capacity_indexed_write_length
    (table : List ℤ) (i : ℕ) (value : ℤ) :
    (pythonSuffixCapacityIndexedWrite table i value).length =
      table.length := by
  simp [pythonSuffixCapacityIndexedWrite]

/-- Indexed GCD writes preserve the table length. -/
theorem python_suffix_gcd_indexed_write_length
    (table : List ℕ) (i : ℕ) (value : ℕ) :
    (pythonSuffixGcdIndexedWrite table i value).length =
      table.length := by
  simp [pythonSuffixGcdIndexedWrite]


/-!
## Exact zero-table initialization used by the Python suffix loops

Both Python helpers allocate a table of length len(weights)+1 filled with
zero before scanning right-to-left. These definitions and lookup lemmas
record that initialization, including the terminal empty-suffix cell.
They do not yet establish the invariant after every loop iteration.
-/

/-- Initial capacity table corresponding to Python's [0] * (n + 1). -/
def pythonSuffixCapacityInitialTable (n : ℕ) : List ℤ :=
  List.replicate (n + 1) 0

/-- Initial GCD table corresponding to Python's [0] * (n + 1). -/
def pythonSuffixGcdInitialTable (n : ℕ) : List ℕ :=
  List.replicate (n + 1) 0

/-- Capacity initialization has exactly one cell per suffix, including
the terminal empty suffix. -/
theorem python_suffix_capacity_initial_table_length (n : ℕ) :
    (pythonSuffixCapacityInitialTable n).length = n + 1 := by
  simp [pythonSuffixCapacityInitialTable]

/-- Every in-range capacity cell is initially zero. -/
theorem python_suffix_capacity_initial_table_get
    (n i : ℕ) (hi : i < n + 1) :
    (pythonSuffixCapacityInitialTable n)[i]? = some 0 := by
  simp [pythonSuffixCapacityInitialTable, hi]

/-- The terminal capacity cell is zero, matching the empty suffix. -/
theorem python_suffix_capacity_initial_table_terminal (n : ℕ) :
    (pythonSuffixCapacityInitialTable n)[n]? =
      some (listSuffixCapacity 0 []) := by
  simp [pythonSuffixCapacityInitialTable, listSuffixCapacity]

/-- GCD initialization has exactly one cell per suffix, including
the terminal empty suffix. -/
theorem python_suffix_gcd_initial_table_length (n : ℕ) :
    (pythonSuffixGcdInitialTable n).length = n + 1 := by
  simp [pythonSuffixGcdInitialTable]

/-- Every in-range GCD cell is initially zero. -/
theorem python_suffix_gcd_initial_table_get
    (n i : ℕ) (hi : i < n + 1) :
    (pythonSuffixGcdInitialTable n)[i]? = some 0 := by
  simp [pythonSuffixGcdInitialTable, hi]

/-- The terminal GCD cell is zero, matching the empty suffix. -/
theorem python_suffix_gcd_initial_table_terminal (n : ℕ) :
    (pythonSuffixGcdInitialTable n)[n]? =
      some (listWeightGcd []) := by
  simp [pythonSuffixGcdInitialTable, listWeightGcd]


/-!
## Descending-loop state characterization: exact suffix/prefix split

At cursor `next`, the cells before `next` are still zero and the cells
from `next` onward are the mathematical suffix table for
`weights.drop next`. This is the intended inductive state shape for the
Python descending loops. The lemmas below establish initialization,
terminal characterization, and the mathematical one-step decomposition.
They do not yet identify Python's runtime list mutation with this state
transition; that bridge remains a separate proof obligation.
-/

/-- Updating the last cell of a replicated prefix replaces that cell
with the supplied value and leaves the suffix untouched. -/
theorem list_replicate_append_set_last
    {α : Type} (n : ℕ) (a b : α) (xs : List α) :
    (List.replicate (n + 1) a ++ xs).set n b =
      List.replicate n a ++ b :: xs := by
  induction n with
  | zero => rfl
  | succ n ih =>
      change a :: ((List.replicate (n + 1) a ++ xs).set n b) =
        a :: (List.replicate n a ++ b :: xs)
      rw [ih]

/-- Capacity-table state specified at the next descending-loop index. -/
def pythonSuffixCapacityLoopState
    (r : ℤ) (weights : List ℤ) (next : ℕ) : List ℤ :=
  List.replicate next 0 ++ pythonSuffixCapacityTable r (weights.drop next)

/-- GCD-table state specified at the next descending-loop index. -/
def pythonSuffixGcdLoopState
    (weights : List ℤ) (next : ℕ) : List ℕ :=
  List.replicate next 0 ++ pythonSuffixGcdTable (weights.drop next)

/-- Appending one copy to a replicated list is the same as
prepending that value to the replicated list. -/
theorem list_replicate_append_singleton_eq_cons
    {α : Type} (n : ℕ) (a : α) :
    List.replicate n a ++ [a] = a :: List.replicate n a := by
  induction n with
  | zero => rfl
  | succ n ih =>
      simp only [List.replicate_succ, List.cons_append]
      rw [ih]

/-- The capacity loop-state specification agrees with Python's all-zero
initial allocation when the cursor is at the end of the weights. -/
theorem python_suffix_capacity_loop_state_initial (r : ℤ) (weights : List ℤ) :
    pythonSuffixCapacityLoopState r weights weights.length =
      pythonSuffixCapacityInitialTable weights.length := by
  simpa [pythonSuffixCapacityLoopState, pythonSuffixCapacityInitialTable,
    pythonSuffixCapacityTable, List.replicate_succ] using
      (list_replicate_append_singleton_eq_cons weights.length (0 : ℤ))

/-- The GCD loop-state specification agrees with Python's all-zero
initial allocation when the cursor is at the end of the weights. -/
theorem python_suffix_gcd_loop_state_initial (weights : List ℤ) :
    pythonSuffixGcdLoopState weights weights.length =
      pythonSuffixGcdInitialTable weights.length := by
  simpa [pythonSuffixGcdLoopState, pythonSuffixGcdInitialTable,
    pythonSuffixGcdTable, List.replicate_succ] using
      (list_replicate_append_singleton_eq_cons weights.length (0 : ℕ))

/-- At cursor zero, the capacity loop-state specification is the complete
recursive suffix-capacity table. -/
theorem python_suffix_capacity_loop_state_terminal
    (r : ℤ) (weights : List ℤ) :
    pythonSuffixCapacityLoopState r weights 0 =
      pythonSuffixCapacityTable r weights := by
  simp [pythonSuffixCapacityLoopState]

/-- At cursor zero, the GCD loop-state specification is the complete
recursive suffix-GCD table. -/
theorem python_suffix_gcd_loop_state_terminal (weights : List ℤ) :
    pythonSuffixGcdLoopState weights 0 = pythonSuffixGcdTable weights := by
  simp [pythonSuffixGcdLoopState]

/-- One mathematical capacity-loop iteration exposes the current weight
followed by the already-specified right suffix. The caller supplies the
drop decomposition, keeping list-index arithmetic explicit. -/
theorem python_suffix_capacity_loop_state_step
    (r : ℤ) (weights suffix : List ℤ) (next : ℕ) (weight : ℤ)
    (hdrop : weights.drop (next - 1) = weight :: suffix)
    (hsuffix : suffix = weights.drop next) :
    pythonSuffixCapacityTable r (weights.drop (next - 1)) =
      (r * |weight| +
        (pythonSuffixCapacityTable r (weights.drop next)).headD 0) ::
        pythonSuffixCapacityTable r (weights.drop next) := by
  rw [hdrop, hsuffix]
  rfl

/-- One mathematical GCD-loop iteration exposes the current weight
followed by the already-specified right suffix. -/
theorem python_suffix_gcd_loop_state_step
    (weights suffix : List ℤ) (next : ℕ) (weight : ℤ)
    (hdrop : weights.drop (next - 1) = weight :: suffix)
    (hsuffix : suffix = weights.drop next) :
    pythonSuffixGcdTable (weights.drop (next - 1)) =
      Nat.gcd weight.natAbs
        ((pythonSuffixGcdTable (weights.drop next)).headD 0) ::
        pythonSuffixGcdTable (weights.drop next) := by
  rw [hdrop, hsuffix]
  rfl


/-- A capacity-table indexed write at the current descending cursor
preserves the specified suffix/prefix state, provided the suffix drop
decomposition identifies the current weight. This is the abstract
List.set bridge; it does not yet model Python execution. -/
theorem python_suffix_capacity_loop_state_set_step
    (r : ℤ) (weights suffix : List ℤ) (n : ℕ) (weight : ℤ)
    (hdrop : weights.drop n = weight :: suffix)
    (hsuffix : suffix = weights.drop (n + 1)) :
    (pythonSuffixCapacityLoopState r weights (n + 1)).set n
      (r * |weight| +
        (pythonSuffixCapacityTable r (weights.drop (n + 1))).headD 0) =
      pythonSuffixCapacityLoopState r weights n := by
  change
    (List.replicate (n + 1) 0 ++
      pythonSuffixCapacityTable r (weights.drop (n + 1))).set n
        (r * |weight| +
          (pythonSuffixCapacityTable r (weights.drop (n + 1))).headD 0) =
      List.replicate n 0 ++ pythonSuffixCapacityTable r (weights.drop n)
  rw [list_replicate_append_set_last]
  rw [hdrop, hsuffix]
  rfl

/-- The analogous indexed-write preservation theorem for the suffix GCD
table. -/
theorem python_suffix_gcd_loop_state_set_step
    (weights suffix : List ℤ) (n : ℕ) (weight : ℤ)
    (hdrop : weights.drop n = weight :: suffix)
    (hsuffix : suffix = weights.drop (n + 1)) :
    (pythonSuffixGcdLoopState weights (n + 1)).set n
      (Nat.gcd weight.natAbs
        ((pythonSuffixGcdTable (weights.drop (n + 1))).headD 0)) =
      pythonSuffixGcdLoopState weights n := by
  change
    (List.replicate (n + 1) 0 ++
      pythonSuffixGcdTable (weights.drop (n + 1))).set n
        (Nat.gcd weight.natAbs
          ((pythonSuffixGcdTable (weights.drop (n + 1))).headD 0)) =
      List.replicate n 0 ++ pythonSuffixGcdTable (weights.drop n)
  rw [list_replicate_append_set_last]
  rw [hdrop, hsuffix]
  rfl


/-!
## Right-neighbor lookup bridge for the descending suffix loops

The Python assignments read `table[i + 1]`, not an abstract recursive
head. These lemmas identify that concrete right-neighbor lookup in the
cursor-indexed state with the first cell of the already-built suffix.
-/

/-- In the capacity loop state, the cell immediately to the right of the
current write position is the head cell of the remaining suffix table. -/
theorem python_suffix_capacity_loop_state_right_neighbor
    (r : ℤ) (weights : List ℤ) (n : ℕ) :
    (pythonSuffixCapacityLoopState r weights (n + 1))[n + 1]? =
      (pythonSuffixCapacityTable r (weights.drop (n + 1)))[0]? := by
  simp [pythonSuffixCapacityLoopState, List.getElem?_append]

/-- In the GCD loop state, the right-neighbor lookup is the first cell of
the remaining suffix-GCD table. -/
theorem python_suffix_gcd_loop_state_right_neighbor
    (weights : List ℤ) (n : ℕ) :
    (pythonSuffixGcdLoopState weights (n + 1))[n + 1]? =
      (pythonSuffixGcdTable (weights.drop (n + 1)))[0]? := by
  simp [pythonSuffixGcdLoopState, List.getElem?_append]


/-!
## Totality of the concrete right-neighbor reads

The Python loop reads an actual cell at index `i + 1`. The previous
lemmas identified the optional lookup with index zero of the suffix table.
These corollaries show that the lookup is present (not `None`) and equals
the recursive table head used by the Lean recurrence.
-/

/-- The capacity loop's right-neighbor lookup is in bounds and returns
the head value consumed by the capacity recurrence. -/
theorem python_suffix_capacity_loop_state_right_neighbor_read
    (r : ℤ) (weights : List ℤ) (n : ℕ) :
    (pythonSuffixCapacityLoopState r weights (n + 1))[n + 1]? =
      some ((pythonSuffixCapacityTable r (weights.drop (n + 1))).headD 0) := by
  rw [python_suffix_capacity_loop_state_right_neighbor]
  cases htable : pythonSuffixCapacityTable r (weights.drop (n + 1)) with
  | nil =>
      have hlen := python_suffix_capacity_table_length r (weights.drop (n + 1))
      rw [htable] at hlen
      simp at hlen
  | cons head tail =>
      simp

/-- The GCD loop's right-neighbor lookup is in bounds and returns the
head value consumed by the GCD recurrence. -/
theorem python_suffix_gcd_loop_state_right_neighbor_read
    (weights : List ℤ) (n : ℕ) :
    (pythonSuffixGcdLoopState weights (n + 1))[n + 1]? =
      some ((pythonSuffixGcdTable (weights.drop (n + 1))).headD 0) := by
  rw [python_suffix_gcd_loop_state_right_neighbor]
  cases htable : pythonSuffixGcdTable (weights.drop (n + 1)) with
  | nil =>
      have hlen := python_suffix_gcd_table_length (weights.drop (n + 1))
      rw [htable] at hlen
      simp at hlen
  | cons head tail =>
      simp


/-!
## Read-compute-write transition using the actual right-neighbor lookup

The previous contracts separately established that the right-neighbor
lookup is present and that an indexed write preserves the suffix/prefix
state. These two transition theorems compose those facts into one operation:
read cell n+1 from the current state, compute the recurrence value, and
write cell n. This closes the one-iteration bridge for the capacity and
GCD arrays. The loop-wide induction and its connection to Python execution
remain separate obligations.
-/

/-- Capacity iteration driven by the right-neighbor cell actually read
from the current loop state. -/
theorem python_suffix_capacity_loop_state_indexed_iteration
    (r : ℤ) (weights suffix : List ℤ) (n : ℕ) (weight : ℤ)
    (hdrop : weights.drop n = weight :: suffix)
    (hsuffix : suffix = weights.drop (n + 1)) :
    (pythonSuffixCapacityLoopState r weights (n + 1)).set n
      (r * |weight| +
        ((pythonSuffixCapacityLoopState r weights (n + 1))[n + 1]?).getD 0) =
      pythonSuffixCapacityLoopState r weights n := by
  rw [python_suffix_capacity_loop_state_right_neighbor_read]
  simp only [Option.getD_some]
  exact python_suffix_capacity_loop_state_set_step
    r weights suffix n weight hdrop hsuffix

/-- GCD iteration driven by the right-neighbor cell actually read
from the current loop state. -/
theorem python_suffix_gcd_loop_state_indexed_iteration
    (weights suffix : List ℤ) (n : ℕ) (weight : ℤ)
    (hdrop : weights.drop n = weight :: suffix)
    (hsuffix : suffix = weights.drop (n + 1)) :
    (pythonSuffixGcdLoopState weights (n + 1)).set n
      (Nat.gcd weight.natAbs
        (((pythonSuffixGcdLoopState weights (n + 1))[n + 1]?).getD 0)) =
      pythonSuffixGcdLoopState weights n := by
  rw [python_suffix_gcd_loop_state_right_neighbor_read]
  simp only [Option.getD_some]
  exact python_suffix_gcd_loop_state_set_step
    weights suffix n weight hdrop hsuffix


/-!
## Indexed mutable-state contract for the suffix-residue table

The Python residue helper allocates an array of empty sets, initializes the
terminal empty-suffix entry to {0}, and fills earlier cells from right to
left. This state specification makes the unfilled prefix and completed
suffix explicit. The indexed transition below proves the abstract list
update at one cursor; it does not yet identify Python's mutable set objects
or interpreter execution with Lean.
-/

/-- Residue-table state at descending cursor `next`: the prefix remains
uninitialized and the suffix from `next` onward has its exact DP table. -/
def pythonSuffixResidueLoopState (p r : ℕ) (weights : List ℤ)
    (next : ℕ) : List (Finset (ZMod p)) :=
  List.replicate next ∅ ++ suffixResidueTable p r (weights.drop next)

/-- The terminal empty-suffix cell is the initialized {0} entry. -/
theorem python_suffix_residue_loop_state_initial
    (p r : ℕ) (weights : List ℤ) :
    pythonSuffixResidueLoopState p r weights weights.length =
      List.replicate weights.length ∅ ++ [{0}] := by
  simp [pythonSuffixResidueLoopState, suffixResidueTable]

/-- At cursor zero the residue state is the complete reverse-filled table. -/
theorem python_suffix_residue_loop_state_terminal
    (p r : ℕ) (weights : List ℤ) :
    pythonSuffixResidueLoopState p r weights 0 =
      suffixResidueTable p r weights := by
  simp [pythonSuffixResidueLoopState]

/-- One indexed write transforms the residue-table state for the completed
suffix into the state for the suffix including the current weight. -/
theorem python_suffix_residue_loop_state_set_step
    (p r : ℕ) (weights suffix : List ℤ) (n : ℕ) (weight : ℤ)
    (hdrop : weights.drop n = weight :: suffix)
    (hsuffix : suffix = weights.drop (n + 1)) :
    (pythonSuffixResidueLoopState p r weights (n + 1)).set n
      (suffixResidueStep p r weight
        ((suffixResidueTable p r (weights.drop (n + 1))).head?.getD {0})) =
      pythonSuffixResidueLoopState p r weights n := by
  change
    (List.replicate (n + 1) ∅ ++
      suffixResidueTable p r (weights.drop (n + 1))).set n
        (suffixResidueStep p r weight
          ((suffixResidueTable p r (weights.drop (n + 1))).head?.getD {0})) =
      List.replicate n ∅ ++ suffixResidueTable p r (weights.drop n)
  rw [list_replicate_append_set_last]
  rw [hdrop, hsuffix]
  rfl

/-- The right-neighbor cell in the indexed residue state is the first
entry of the already-completed suffix table. -/
theorem python_suffix_residue_loop_state_right_neighbor
    (p r : ℕ) (weights : List ℤ) (n : ℕ) :
    (pythonSuffixResidueLoopState p r weights (n + 1))[n + 1]? =
      (suffixResidueTable p r (weights.drop (n + 1)))[0]? := by
  simp [pythonSuffixResidueLoopState, List.getElem?_append]

/-- The residue loop's right-neighbor lookup is present and equals the
head-with-default value used by the DP recurrence. -/
theorem python_suffix_residue_loop_state_right_neighbor_read
    (p r : ℕ) (weights : List ℤ) (n : ℕ) :
    (pythonSuffixResidueLoopState p r weights (n + 1))[n + 1]? =
      some ((suffixResidueTable p r (weights.drop (n + 1))).head?.getD {0}) := by
  rw [python_suffix_residue_loop_state_right_neighbor]
  cases htable : suffixResidueTable p r (weights.drop (n + 1)) with
  | nil =>
      have hlen := suffix_residue_table_length p r (weights.drop (n + 1))
      rw [htable] at hlen
      simp at hlen
  | cons head tail =>
      simp

/-- Residue-table read-compute-write iteration, driven by the actual
optional right-neighbor lookup in the indexed loop state. -/
theorem python_suffix_residue_loop_state_indexed_iteration
    (p r : ℕ) (weights suffix : List ℤ) (n : ℕ) (weight : ℤ)
    (hdrop : weights.drop n = weight :: suffix)
    (hsuffix : suffix = weights.drop (n + 1)) :
    (pythonSuffixResidueLoopState p r weights (n + 1)).set n
      (suffixResidueStep p r weight
        (((pythonSuffixResidueLoopState p r weights (n + 1))[n + 1]?).getD {0})) =
      pythonSuffixResidueLoopState p r weights n := by
  rw [python_suffix_residue_loop_state_right_neighbor_read]
  simp only [Option.getD_some]
  exact python_suffix_residue_loop_state_set_step
    p r weights suffix n weight hdrop hsuffix




/-!
## A1 — unified operational DFS state invariant

This definition is authored on the approved baseline. It does not import
the later PR #425 implementation. The recursive stack/path relation follows
the independently retrieved executable specification and explicitly
requires a nonempty path whenever a child has a parent.
-/

/-- Recursive correspondence between the active-first operational stack
and the root-to-active coefficient path. Every recursive parent step
consumes exactly one path coefficient. -/
def OperationalFramesMatchPath (weights : List ℤ) :
    List DFSOperationalFrame → List ℤ → Prop
  | [], _ => False
  | [frame], path =>
      OperationalFrameMatchesPrefix
        frame (weights.take path.length) path
  | frame :: parent :: rest, path =>
      path ≠ [] ∧
      OperationalFrameMatchesPrefix
        frame (weights.take path.length) path ∧
      OperationalFramesMatchPath weights
        (parent :: rest) path.dropLast

/-- The active child's final path coefficient is the coefficient that
created it. Its parent cursor has already advanced to coefficient + 1
before the child is processed. -/
def OperationalFramesParentCursorAdvanced :
    List DFSOperationalFrame → List ℤ → Prop
  | [], _ => False
  | [_], _ => True
  | _child :: parent :: rest, path =>
      ∃ pathPrefix coefficient,
        path = pathPrefix ++ [coefficient] ∧
        parent.nextCoefficient = coefficient + 1 ∧
        OperationalFramesParentCursorAdvanced (parent :: rest) pathPrefix

/-- The solver's ordered initial target list: zero is deduplicated, while
nonzero scale preserves the concrete (+scale, -scale) order. -/
def pythonSignedInitialTargets (scale : ℤ) : List ℤ :=
  if scale = 0 then [0] else [scale, -scale]

/-- Every frame's candidates are the stable executable viability filter
of its parent's ordered candidates. The root is filtered from the exact
ordered initial target list. -/
def OperationalFramesCandidateProvenance
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ) :
    List DFSOperationalFrame → List ℤ → Prop
  | [], _ => False
  | [root], _ =>
      root.candidates =
        pythonViableCandidatesExecutable r weights 0 0 moduli
          (pythonSignedInitialTargets scale)
  | child :: parent :: rest, path =>
      ∃ pathPrefix coefficient,
        path = pathPrefix ++ [coefficient] ∧
        child.candidates =
          pythonViableCandidatesExecutable r weights child.index
            child.partialSum moduli parent.candidates ∧
        OperationalFramesCandidateProvenance
          r weights scale moduli (parent :: rest) pathPrefix

/-- Candidate membership is preserved backwards through every
stable executable filter in the active DFS frame stack. Thus every candidate
in the active frame originated in the exact signed initial target list. -/
theorem operational_frames_candidate_mem_initial
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ) :
    ∀ (rest : List DFSOperationalFrame) (frame : DFSOperationalFrame)
      (path : List ℤ),
      OperationalFramesCandidateProvenance
        r weights scale moduli (frame :: rest) path →
      ∀ target, target ∈ frame.candidates →
        target ∈ pythonSignedInitialTargets scale := by
  intro rest
  induction rest with
  | nil =>
      intro frame path hprov target hmem
      change frame.candidates =
        pythonViableCandidatesExecutable r weights 0 0 moduli
          (pythonSignedInitialTargets scale) at hprov
      rw [hprov] at hmem
      simp only [pythonViableCandidatesExecutable, List.mem_filter] at hmem
      exact hmem.1
  | cons parent tail ih =>
      intro frame path hprov target hmem
      rcases hprov with
        ⟨pathPrefix, coefficient, _hpath, hchild, hparent⟩
      rw [hchild] at hmem
      simp only [pythonViableCandidatesExecutable, List.mem_filter] at hmem
      exact ih parent pathPrefix hparent target hmem.1


/-- Every candidate removed by a root or parent-to-child viability filter
has no bounded completion from that frame's exact suffix and partial sum.
Retained candidates are not required to have a completion. -/
def OperationalFramesPruningSound
    (r : ℕ) (weights : List ℤ) (scale : ℤ) :
    List DFSOperationalFrame → List ℤ → Prop
  | [], _ => False
  | [root], _ =>
      ∀ target ∈ pythonSignedInitialTargets scale,
        target ∉ root.candidates →
          ¬ ∃ coefficients ∈ boundedCoefficientLists r
              (weights.drop root.index),
            root.partialSum +
              listWeightedSum (weights.drop root.index) coefficients = target
  | child :: parent :: rest, path =>
      ∃ pathPrefix coefficient,
        path = pathPrefix ++ [coefficient] ∧
        (∀ target ∈ parent.candidates,
          target ∉ child.candidates →
            ¬ ∃ coefficients ∈ boundedCoefficientLists r
                (weights.drop child.index),
              child.partialSum +
                listWeightedSum (weights.drop child.index) coefficients = target) ∧
        OperationalFramesPruningSound
          r weights scale (parent :: rest) pathPrefix

/-- Executable rejection soundness: the ordered Boolean filter is equal
to the proposition-level viability filter under the validated Python
modulus constraint, so a rejected candidate has no bounded completion. -/
theorem python_viable_candidate_rejection_executable_has_no_completion
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum target : ℤ) (moduli : List ℕ) (candidates : List ℤ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hcandidate : target ∈ candidates)
    (hrejected :
      target ∉ pythonViableCandidatesExecutable
        r weights index partialSum moduli candidates) :
    ¬ ∃ coefficients ∈ boundedCoefficientLists r (weights.drop index),
      partialSum + listWeightedSum (weights.drop index) coefficients = target := by
  have hspec :
      target ∉ pythonViableCandidates r weights index partialSum moduli candidates := by
    rw [← python_viable_candidates_executable_eq_spec
      r weights index partialSum moduli candidates hmoduli]
    exact hrejected
  exact python_viable_candidate_rejection_has_no_completion
    r weights index partialSum target moduli candidates hcandidate hspec

/-- Initial live DFS state. As in the Python implementation, an empty
initial candidate list produces no live stack; otherwise the root cursor
starts at -r and the path is empty. -/
def dfsOperationalInitialState
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ) :
    DFSOperationalState :=
  if pythonViableCandidatesExecutable r weights 0 0 moduli
      (pythonSignedInitialTargets scale) = [] then
    { frames := [], path := [] }
  else
    { frames :=
        [{ index := 0,
           partialSum := 0,
           candidates :=
             pythonViableCandidatesExecutable r weights 0 0 moduli
               (pythonSignedInitialTargets scale),
           nextCoefficient := -(r : ℤ) }],
      path := [] }

/-- Every coefficient already committed to the mutable DFS path is bounded. -/
def OperationalPathBounded (r : ℕ) (path : List ℤ) : Prop :=
  ∀ c ∈ path, -(r : ℤ) ≤ c ∧ c ≤ (r : ℤ)

/-- Unified invariant for a live nonempty-input DFS execution.
It records the recursive stack/path relation, stack shape, cursor range,
parent-before-child advancement, stable candidate provenance, soundness
of every removed candidate, and bounds on the committed path. -/
def DFSOperationalStateInvariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ)
    (moduli : List ℕ) (s : DFSOperationalState) : Prop :=
  weights ≠ [] ∧
  moduli.Nodup ∧
  OperationalFramesMatchPath weights s.frames s.path ∧
  OperationalStackPathShape s ∧
  (∀ frame ∈ s.frames,
    -(r : ℤ) ≤ frame.nextCoefficient ∧
      frame.nextCoefficient ≤ (r : ℤ) + 1) ∧
  OperationalFramesParentCursorAdvanced s.frames s.path ∧
  OperationalFramesCandidateProvenance
    r weights scale moduli s.frames s.path ∧
  OperationalFramesPruningSound
    r weights scale s.frames s.path ∧
  (s.frames.length > 1 → s.path ≠ []) ∧
  OperationalPathBounded r s.path

/-- Pointwise-equivalent Boolean predicates produce the same stable list
filter. The induction follows `List.filter_cons`, preserving the order of
surviving elements. -/
theorem list_filter_eq_of_pointwise_eq
    {α : Type} (xs : List α) (p q : α → Bool)
    (h : ∀ x ∈ xs, p x = q x) :
    xs.filter p = xs.filter q := by
  induction xs with
  | nil =>
      rfl
  | cons x xs ih =>
      have hx : p x = q x := h x (by simp)
      have htail : ∀ y ∈ xs, p y = q y := by
        intro y hy
        exact h y (by simp [hy])
      simp only [List.filter_cons, hx]
      rw [ih htail]


/-- A1 initialization theorem. The hypotheses describe precisely the
nonempty-input DFS branch: validated, already-deduplicated moduli and at
least one initially viable target. -/
theorem initial_state_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ [])
    (hnodup : moduli.Nodup)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hinitial :
      pythonViableCandidatesExecutable r weights 0 0 moduli
        (pythonSignedInitialTargets scale) ≠ []) :
    DFSOperationalStateInvariant r weights scale moduli
      (dfsOperationalInitialState r weights scale moduli) := by
  classical
  unfold DFSOperationalStateInvariant
  refine ⟨hweights, hnodup, ?_, ?_, ?_, ?_, ?_, ?_, ?_, ?_⟩
  · simp [OperationalFramesMatchPath, OperationalFrameMatchesPrefix,
      dfsOperationalInitialState, hinitial, dfsWeightedPrefixSum]
  · simp [OperationalStackPathShape, dfsOperationalInitialState, hinitial]
  · intro frame hframe
    simp [dfsOperationalInitialState, hinitial] at hframe
    subst frame
    change (-(r : ℤ) ≤ -(r : ℤ)) ∧ (-(r : ℤ) ≤ (r : ℤ) + 1)
    omega
  · simp [OperationalFramesParentCursorAdvanced,
      dfsOperationalInitialState, hinitial]
  · have hinitial' :
        pythonViableCandidatesExecutable r weights 0 0 moduli
          (if scale = 0 then [0] else [scale, -scale]) ≠ [] := by
      simpa [pythonSignedInitialTargets] using hinitial
    have horderedFilter :
        pythonViableCandidatesExecutable r weights 0 0 moduli
          (pythonSignedInitialTargets scale) =
        pythonViableCandidatesExecutable r weights 0 0 moduli
          (pythonSignedInitialTargets scale) := by
      unfold pythonViableCandidatesExecutable
      exact list_filter_eq_of_pointwise_eq
        (pythonSignedInitialTargets scale)
        (fun target =>
          pythonViableTargetCheck r weights 0 0 target moduli = true)
        (fun target =>
          pythonViableTargetCheck r weights 0 0 target moduli = true)
        (by intro target htarget; rfl)
    simp [OperationalFramesCandidateProvenance,
      dfsOperationalInitialState, hinitial', pythonSignedInitialTargets]
  · simp only [dfsOperationalInitialState, hinitial]
    intro target htarget hrejected
    exact python_viable_candidate_rejection_executable_has_no_completion
      r weights 0 0 target moduli
      (pythonSignedInitialTargets scale) hmoduli htarget hrejected
  · simp [dfsOperationalInitialState, hinitial]
  · simp [OperationalPathBounded, dfsOperationalInitialState, hinitial]


-- Exact A1 acceptance declarations; audited on the final branch head.
#print axioms DFSOperationalStateInvariant
#print axioms initial_state_invariant










end AksiLatticeFormal

#print axioms AksiLatticeFormal.listWeightedSum_ge_head_of_exists_pos
#print axioms AksiLatticeFormal.listWeightedSum_add_constant_shift
#print axioms AksiLatticeFormal.bounded_signed_coverage_iff_digit_coverage
#print axioms AksiLatticeFormal.bounded_signed_coverage_forces_no_gap_at_split

#print axioms AksiLatticeFormal.bounded_signed_coverage_implies_ascending_gap_aux
#print axioms AksiLatticeFormal.bounded_signed_coverage_implies_ascending_gap
#print axioms AksiLatticeFormal.ascending_gap_implies_bounded_signed_coverage

namespace AksiLatticeFormal

/-! ## Total cursor decomposition for descending suffix loops -/

/-- Every in-range cursor splits a list into its current element and the
remaining suffix. This removes the caller-supplied drop decomposition from
the one-step loop contracts. -/
theorem list_drop_cursor_eq_cons_drop_succ
    {α : Type} (weights : List α) (n : ℕ)
    (hcursor : n < weights.length) :
    weights.drop n = weights[n]'hcursor :: weights.drop (n + 1) := by
  induction n generalizing weights with
  | zero =>
      cases weights with
      | nil => simp at hcursor
      | cons head tail => simp [List.drop]
  | succ n ih =>
      cases weights with
      | nil => simp at hcursor
      | cons head tail =>
          have htail : n < tail.length := by
            simp only [List.length_cons] at hcursor
            omega
          change tail.drop n = tail[n] :: tail.drop (n + 1)
          exact ih tail htail



/-! ## Cursor-derived one-step contracts for all suffix tables

These corollaries derive the current element and the next suffix directly
from the in-range cursor. Callers no longer need to provide separate
suffix/drop equations.
-/

/-- Capacity-table iteration with its current weight derived from the cursor. -/
theorem python_suffix_capacity_loop_state_indexed_iteration_of_cursor
    (r : ℤ) (weights : List ℤ) (n : ℕ)
    (hcursor : n < weights.length) :
    (pythonSuffixCapacityLoopState r weights (n + 1)).set n
      (r * |(weights[n]'hcursor)| +
        ((pythonSuffixCapacityLoopState r weights (n + 1))[n + 1]?).getD 0) =
      pythonSuffixCapacityLoopState r weights n := by
  have hdrop := list_drop_cursor_eq_cons_drop_succ weights n hcursor
  exact python_suffix_capacity_loop_state_indexed_iteration
    r weights (weights.drop (n + 1)) n (weights[n]'hcursor)
    hdrop rfl

/-- GCD-table iteration with its current weight derived from the cursor. -/
theorem python_suffix_gcd_loop_state_indexed_iteration_of_cursor
    (weights : List ℤ) (n : ℕ)
    (hcursor : n < weights.length) :
    (pythonSuffixGcdLoopState weights (n + 1)).set n
      (Nat.gcd (weights[n]'hcursor).natAbs
        (((pythonSuffixGcdLoopState weights (n + 1))[n + 1]?).getD 0)) =
      pythonSuffixGcdLoopState weights n := by
  have hdrop := list_drop_cursor_eq_cons_drop_succ weights n hcursor
  exact python_suffix_gcd_loop_state_indexed_iteration
    weights (weights.drop (n + 1)) n (weights[n]'hcursor)
    hdrop rfl

/-- Residue-table iteration with its current weight derived from the cursor. -/
theorem python_suffix_residue_loop_state_indexed_iteration_of_cursor
    (p r : ℕ) (weights : List ℤ) (n : ℕ)
    (hcursor : n < weights.length) :
    (pythonSuffixResidueLoopState p r weights (n + 1)).set n
      (suffixResidueStep p r (weights[n]'hcursor)
        (((pythonSuffixResidueLoopState p r weights (n + 1))[n + 1]?).getD {0})) =
      pythonSuffixResidueLoopState p r weights n := by
  have hdrop := list_drop_cursor_eq_cons_drop_succ weights n hcursor
  exact python_suffix_residue_loop_state_indexed_iteration
    p r weights (weights.drop (n + 1)) n (weights[n]'hcursor)
    hdrop rfl

end AksiLatticeFormal


namespace AksiLatticeFormal

/-!
## Loop-wide induction for the indexed suffix-capacity builder

The preceding cursor theorem proves one right-to-left write. This section
defines the complete finite sequence of those writes, starting from the
all-zero allocation, and proves by induction that every intermediate
mutable-list state equals the corresponding cursor-indexed suffix state.
The model is over Lean lists; it is not a proof of Python interpreter
execution.
-/

/-- Execute the first n descending writes of the capacity loop.
When all weights have been visited, the resulting list is the complete
suffix-capacity table. -/
def pythonSuffixCapacityIndexedRun (r : ℤ) (weights : List ℤ) :
    ℕ → List ℤ
  | 0 => pythonSuffixCapacityInitialTable weights.length
  | k + 1 =>
      if hk : k < weights.length then
        let n := weights.length - (k + 1)
        (pythonSuffixCapacityIndexedRun r weights k).set n
          (r * |weights[n]'(by dsimp [n]; omega)| +
            ((pythonSuffixCapacityIndexedRun r weights k)[n + 1]?).getD 0)
      else
        pythonSuffixCapacityIndexedRun r weights k

/-- After k descending writes, the capacity list is exactly the
cursor-indexed state whose uninitialized prefix has length length-k. -/
theorem python_suffix_capacity_indexed_run_eq_loop_state
    (r : ℤ) (weights : List ℤ) (k : ℕ)
    (hk : k ≤ weights.length) :
    pythonSuffixCapacityIndexedRun r weights k =
      pythonSuffixCapacityLoopState r weights (weights.length - k) := by
  induction k with
  | zero =>
      exact (python_suffix_capacity_loop_state_initial r weights).symm
  | succ k ih =>
      have hklt : k < weights.length := by omega
      have hih : pythonSuffixCapacityIndexedRun r weights k =
          pythonSuffixCapacityLoopState r weights (weights.length - k) :=
        ih (by omega)
      let n := weights.length - (k + 1)
      have hn : n < weights.length := by
        dsimp [n]
        omega
      have hnext : weights.length - k = n + 1 := by
        dsimp [n]
        omega
      simp [pythonSuffixCapacityIndexedRun, hklt]
      rw [hih]
      simpa [n, hnext] using
        (python_suffix_capacity_loop_state_indexed_iteration_of_cursor
          r weights n hn)

/-- Running exactly weights.length indexed capacity updates produces
the complete recursive suffix-capacity table. -/
theorem python_suffix_capacity_indexed_run_complete
    (r : ℤ) (weights : List ℤ) :
    pythonSuffixCapacityIndexedRun r weights weights.length =
      pythonSuffixCapacityTable r weights := by
  rw [python_suffix_capacity_indexed_run_eq_loop_state
    r weights weights.length (by omega)]
  simpa using python_suffix_capacity_loop_state_terminal r weights

end AksiLatticeFormal

namespace AksiLatticeFormal

/-!
## Loop-wide induction for the indexed suffix-GCD builder

The preceding cursor theorem proves one right-to-left write. This section
executes those writes in order and identifies every intermediate list with
the cursor-indexed mathematical suffix state. This remains a Lean list-state
model, not a proof of Python interpreter execution.
-/

/-- Execute the first k descending writes of the suffix-GCD loop. -/
def pythonSuffixGcdIndexedRun (weights : List ℤ) :
    ℕ → List ℕ
  | 0 => pythonSuffixGcdInitialTable weights.length
  | k + 1 =>
      if hk : k < weights.length then
        let n := weights.length - (k + 1)
        (pythonSuffixGcdIndexedRun weights k).set n
          (Nat.gcd (weights[n]'(by dsimp [n]; omega)).natAbs
            (((pythonSuffixGcdIndexedRun weights k)[n + 1]?).getD 0))
      else
        pythonSuffixGcdIndexedRun weights k

/-- After k descending writes, the GCD list is the cursor-indexed state. -/
theorem python_suffix_gcd_indexed_run_eq_loop_state
    (weights : List ℤ) (k : ℕ)
    (hk : k ≤ weights.length) :
    pythonSuffixGcdIndexedRun weights k =
      pythonSuffixGcdLoopState weights (weights.length - k) := by
  induction k with
  | zero =>
      exact (python_suffix_gcd_loop_state_initial weights).symm
  | succ k ih =>
      have hklt : k < weights.length := by omega
      have hih : pythonSuffixGcdIndexedRun weights k =
          pythonSuffixGcdLoopState weights (weights.length - k) :=
        ih (by omega)
      let n := weights.length - (k + 1)
      have hn : n < weights.length := by
        dsimp [n]
        omega
      have hnext : weights.length - k = n + 1 := by
        dsimp [n]
        omega
      simp [pythonSuffixGcdIndexedRun, hklt]
      rw [hih]
      simpa [n, hnext] using
        (python_suffix_gcd_loop_state_indexed_iteration_of_cursor
          weights n hn)

/-- Running exactly weights.length indexed GCD updates produces the
complete recursive suffix-GCD table. -/
theorem python_suffix_gcd_indexed_run_complete
    (weights : List ℤ) :
    pythonSuffixGcdIndexedRun weights weights.length =
      pythonSuffixGcdTable weights := by
  rw [python_suffix_gcd_indexed_run_eq_loop_state
    weights weights.length (by omega)]
  simpa using python_suffix_gcd_loop_state_terminal weights


/-!
## Loop-wide induction for the indexed suffix-residue builder

As for capacity and GCD, the finite indexed run records every descending
write and proves that its intermediate list is the corresponding
cursor-indexed residue state. The result is a Lean Finset/ZMod list model;
it is not a proof of Python interpreter execution.
-/

/-- Execute the first k descending writes of the suffix-residue loop. -/
def pythonSuffixResidueIndexedRun (p r : ℕ) (weights : List ℤ) :
    ℕ → List (Finset (ZMod p))
  | 0 => List.replicate weights.length ∅ ++ [{0}]
  | k + 1 =>
      if hk : k < weights.length then
        let n := weights.length - (k + 1)
        (pythonSuffixResidueIndexedRun p r weights k).set n
          (suffixResidueStep p r (weights[n]'(by dsimp [n]; omega))
            (((pythonSuffixResidueIndexedRun p r weights k)[n + 1]?).getD {0}))
      else
        pythonSuffixResidueIndexedRun p r weights k

/-- After k descending writes, the residue list is the cursor-indexed state. -/
theorem python_suffix_residue_indexed_run_eq_loop_state
    (p r : ℕ) (weights : List ℤ) (k : ℕ)
    (hk : k ≤ weights.length) :
    pythonSuffixResidueIndexedRun p r weights k =
      pythonSuffixResidueLoopState p r weights (weights.length - k) := by
  induction k with
  | zero =>
      exact (python_suffix_residue_loop_state_initial p r weights).symm
  | succ k ih =>
      have hklt : k < weights.length := by omega
      have hih : pythonSuffixResidueIndexedRun p r weights k =
          pythonSuffixResidueLoopState p r weights (weights.length - k) :=
        ih (by omega)
      let n := weights.length - (k + 1)
      have hn : n < weights.length := by
        dsimp [n]
        omega
      have hnext : weights.length - k = n + 1 := by
        dsimp [n]
        omega
      simp [pythonSuffixResidueIndexedRun, hklt]
      rw [hih]
      simpa [n, hnext] using
        (python_suffix_residue_loop_state_indexed_iteration_of_cursor
          p r weights n hn)

/-- Running exactly weights.length indexed residue updates produces the
complete recursive suffix-residue table. -/
theorem python_suffix_residue_indexed_run_complete
    (p r : ℕ) (weights : List ℤ) :
    pythonSuffixResidueIndexedRun p r weights weights.length =
      suffixResidueTable p r weights := by
  rw [python_suffix_residue_indexed_run_eq_loop_state
    p r weights weights.length (by omega)]
  simpa using python_suffix_residue_loop_state_terminal p r weights


/-!
## Synchronized contract for all three suffix tables

The capacity, GCD, and residue builders traverse the same weight list in
the same descending cursor order. Package their indexed states into one
product state so later pruning proofs can consume a single synchronized
invariant rather than three unrelated loop facts. This combines the Lean
list/Finset models; it does not assert interpreter-level Python equivalence.
-/

/-- Product state of the three suffix-table builders after k writes. -/
def pythonSuffixTablesIndexedRun (r p : ℕ) (weights : List ℤ) (k : ℕ) :
    (List ℤ × List ℕ) × List (Finset (ZMod p)) :=
  ((pythonSuffixCapacityIndexedRun (r : ℤ) weights k,
    pythonSuffixGcdIndexedRun weights k),
    pythonSuffixResidueIndexedRun p r weights k)

/-- All three intermediate table states share the same descending cursor. -/
theorem python_suffix_tables_indexed_run_eq_loop_state
    (r p : ℕ) (weights : List ℤ) (k : ℕ)
    (hk : k ≤ weights.length) :
    pythonSuffixTablesIndexedRun r p weights k =
      ((pythonSuffixCapacityLoopState (r : ℤ) weights (weights.length - k),
        pythonSuffixGcdLoopState weights (weights.length - k)),
        pythonSuffixResidueLoopState p r weights (weights.length - k)) := by
  simp [pythonSuffixTablesIndexedRun,
    python_suffix_capacity_indexed_run_eq_loop_state
      (r : ℤ) weights k hk,
    python_suffix_gcd_indexed_run_eq_loop_state weights k hk,
    python_suffix_residue_indexed_run_eq_loop_state p r weights k hk]

/-- At the terminal cursor, the synchronized product state is exactly the
triple of complete recursive suffix tables. -/
theorem python_suffix_tables_indexed_run_complete
    (r p : ℕ) (weights : List ℤ) :
    pythonSuffixTablesIndexedRun r p weights weights.length =
      ((pythonSuffixCapacityTable (r : ℤ) weights,
        pythonSuffixGcdTable weights),
        suffixResidueTable p r weights) := by
  simp [pythonSuffixTablesIndexedRun,
    python_suffix_capacity_indexed_run_complete (r : ℤ) weights,
    python_suffix_gcd_indexed_run_complete weights,
    python_suffix_residue_indexed_run_complete p r weights]

/-!
## Synchronized suffix-table lookup contract

This composes the per-index capacity and GCD table invariants with the
residue-table exhaustive specification.  At every valid suffix index, the
three stored mathematical table values simultaneously denote the exact
capacity, GCD, and Python-style canonical residue set of that suffix.
This is the lookup-level bridge needed before refining concrete mutable
Python arrays and sets.
-/

/-- The three recursive suffix tables, read at the same index, equal the
capacity, GCD, and Python-style residue specification for that suffix. -/
theorem python_suffix_tables_get_eq_viability_components
    (p r : ℕ) (weights : List ℤ) (i : ℕ)
    (hi : i ≤ weights.length) (hp : 0 < p) :
    ((pythonSuffixCapacityTable (r : ℤ) weights)[i]?.getD 0,
      (pythonSuffixGcdTable weights)[i]?.getD 0,
      Finset.image (fun residue : ZMod p => residue.val)
        ((suffixResidueTable p r weights)[i]?.getD ∅)) =
      (listSuffixCapacity (r : ℤ) (weights.drop i),
        listWeightGcd (weights.drop i),
        pythonSuffixResidues p r (weights.drop i)) := by
  have hcapacity :=
    python_suffix_capacity_table_get_eq_drop (r : ℤ) weights i hi
  have hgcd := python_suffix_gcd_table_get_eq_drop weights i hi
  have hresidue :=
    suffix_residue_table_get_eq_exhaustive_drop p r weights i hi
  simp only [hcapacity, hgcd, hresidue, Option.getD_some]
  exact congrArg
    (fun residues : Finset ℕ =>
      (listSuffixCapacity (r : ℤ) (weights.drop i),
        listWeightGcd (weights.drop i), residues))
    (zmod_exhaustive_image_val_eq_python_suffix_residues
      p r (weights.drop i) hp)


/-! ## A2 — operational DFS transitions -/

/-- Nonterminal operational transitions; terminal success and root exhaustion
are separate events. -/
inductive DFSStep
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ) :
    DFSOperationalState → DFSOperationalState → Prop where
  /-- Both guards use the OLD cursor before operationalAdvance, the
  coefficient selected by Python. -/
  | advance
      (s : DFSOperationalState)
      (frame : DFSOperationalFrame)
      (rest : List DFSOperationalFrame)
      (weight : ℤ)
      (hframes : s.frames = frame :: rest)
      (_hcursor : frame.nextCoefficient ≤ (r : ℤ))
      (hweight : weights[frame.index]? = some weight)
      (hnotPush :
        ¬ (frame.index + 1 < weights.length ∧
          pythonViableCandidatesExecutable
            r weights (frame.index + 1)
            (frame.partialSum + frame.nextCoefficient * weight)
            moduli frame.candidates ≠ []))
      (hnotSuccess :
        ¬ (frame.index + 1 = weights.length ∧
          ∃ target ∈ pythonViableCandidatesExecutable
            r weights (frame.index + 1)
            (frame.partialSum + frame.nextCoefficient * weight)
            moduli frame.candidates,
            frame.partialSum + frame.nextCoefficient * weight = target)) :
      DFSStep r weights moduli s (operationalAdvance s)

  /-- The coefficient is the OLD parent cursor. operationalPushChild
  increments that cursor itself before adding the child. -/
  | push
      (s : DFSOperationalState)
      (parent child : DFSOperationalFrame)
      (rest : List DFSOperationalFrame)
      (coefficient weight : ℤ)
      (hframes : s.frames = parent :: rest)
      (hcursor : parent.nextCoefficient ≤ (r : ℤ))
      (hcoefficient : coefficient = parent.nextCoefficient)
      (hweight : weights[parent.index]? = some weight)
      (hindex : child.index = parent.index + 1)
      (hsum : child.partialSum =
        parent.partialSum + coefficient * weight)
      (hchildCursor : child.nextCoefficient = -(r : ℤ))
      (hcandidates : child.candidates =
        pythonViableCandidatesExecutable
          r weights child.index child.partialSum
          moduli parent.candidates)
      (hnonterminal : child.index < weights.length)
      (hviable : child.candidates ≠ []) :
      DFSStep r weights moduli s
        (operationalPushChild s child coefficient)

  /-- Python uses next_coefficient > radius. Under the cursor invariant
  nextCoefficient ≤ r + 1, this is equivalent to nextCoefficient = r + 1.
  Root completion is excluded. -/
  | pop
      (s : DFSOperationalState)
      (child parent : DFSOperationalFrame)
      (rest : List DFSOperationalFrame)
      (hframes : s.frames = child :: parent :: rest)
      (hcursor : child.nextCoefficient = (r : ℤ) + 1) :
      DFSStep r weights moduli s (operationalPop s)

#print axioms DFSStep


/-- If the optional lookup at n returns x, taking one more list cell
is equivalent to appending that exact value to the previous prefix. -/
theorem list_take_succ_eq_append_of_getElem?_eq_some
    {α : Type} (weights : List α) (n : ℕ) (x : α)
    (h : weights[n]? = some x) :
    weights.take (n + 1) = weights.take n ++ [x] := by
  induction weights generalizing n with
  | nil =>
      simp at h
  | cons head tail ih =>
      cases n with
      | zero =>
          simp at h
          subst x
          rfl
      | succ n =>
          have h' : tail[n]? = some x := by
            simpa using h
          change head :: tail.take (n + 1) =
            head :: (tail.take n ++ [x])
          exact congrArg (List.cons head) (ih n h')

/-- The recursive list sum and the operational DFS prefix sum agree.
This is proved structurally rather than relying on simplifier unfolding. -/
private theorem listWeightedSum_eq_dfsWeightedPrefixSum
    (weights coefficients : List ℤ) :
    listWeightedSum weights coefficients =
      dfsWeightedPrefixSum weights coefficients := by
  induction weights generalizing coefficients with
  | nil => rfl
  | cons weight weights ih =>
      cases coefficients with
      | nil => rfl
      | cons coefficient coefficients =>
          change coefficient * weight + listWeightedSum weights coefficients =
            coefficient * weight + dfsWeightedPrefixSum weights coefficients
          exact congrArg (fun total : ℤ => coefficient * weight + total)
            (ih coefficients)

/-- A terminal DFS choice that reaches a signed target is a bounded,
exact weighted-sum witness. This isolates return soundness from the later
proof that the loop eventually reaches the terminal branch. -/
theorem operational_terminal_success_sound
    (r : ℕ) (weights : List ℤ) (frame : DFSOperationalFrame)
    (path : List ℤ) (weight coefficient target : ℤ)
    (hframe : OperationalFrameMatchesPrefix
      frame (weights.take path.length) path)
    (hpathBounded : ∀ c ∈ path,
      -(r : ℤ) ≤ c ∧ c ≤ (r : ℤ))
    (hweight : weights[frame.index]? = some weight)
    (hterminal : frame.index + 1 = weights.length)
    (hcoefficient : -(r : ℤ) ≤ coefficient ∧ coefficient ≤ (r : ℤ))
    (hsuccess : frame.partialSum + coefficient * weight = target) :
    (∀ c ∈ path ++ [coefficient],
      -(r : ℤ) ≤ c ∧ c ≤ (r : ℤ)) ∧
      listWeightedSum weights (path ++ [coefficient]) = target := by
  rcases hframe with ⟨hindex, hlength, hpartial⟩
  have hpathIndex : path.length = frame.index := by
    calc
      path.length = (weights.take path.length).length := hlength.symm
      _ = frame.index := hindex.symm
  have htake := list_take_succ_eq_append_of_getElem?_eq_some
    weights frame.index weight hweight
  have hweights : weights = weights.take path.length ++ [weight] := by
    calc
      weights = weights.take weights.length := by simp
      _ = weights.take (frame.index + 1) := by rw [← hterminal]
      _ = weights.take frame.index ++ [weight] := htake
      _ = weights.take path.length ++ [weight] := by rw [hpathIndex]
  constructor
  · intro c hc
    rcases List.mem_append.mp hc with hc | hc
    · exact hpathBounded c hc
    · simp at hc
      subst c
      exact hcoefficient
  · calc
      listWeightedSum weights (path ++ [coefficient]) =
          dfsWeightedPrefixSum
            (weights.take path.length ++ [weight])
            (path ++ [coefficient]) := by
        conv_lhs => rw [hweights]
        exact listWeightedSum_eq_dfsWeightedPrefixSum
          (weights.take path.length ++ [weight]) (path ++ [coefficient])
      _ = dfsWeightedPrefixSum (weights.take path.length) path +
            coefficient * weight :=
        dfsWeightedPrefixSum_append_one
          (weights.take path.length) [] path weight coefficient hlength
      _ = target := by
        rw [← hpartial, hsuccess]


/-- The active frame's cursor is irrelevant to its path/prefix match. -/
theorem operational_frames_match_path_top_cursor_irrel
    (weights : List ℤ) (frame : DFSOperationalFrame)
    (rest : List DFSOperationalFrame) (path : List ℤ) (cursor : ℤ) :
    OperationalFramesMatchPath weights
        ({ frame with nextCoefficient := cursor } :: rest) path ↔
      OperationalFramesMatchPath weights (frame :: rest) path := by
  cases rest <;> simp [OperationalFramesMatchPath, OperationalFrameMatchesPrefix]

/-- The top frame's cursor is irrelevant to the parent-cursor relation:
the relation reads the second frame's cursor. -/
theorem operational_frames_parent_cursor_advanced_top_cursor_irrel
    (frame : DFSOperationalFrame) (rest : List DFSOperationalFrame)
    (path : List ℤ) (cursor : ℤ) :
    OperationalFramesParentCursorAdvanced
        ({ frame with nextCoefficient := cursor } :: rest) path ↔
      OperationalFramesParentCursorAdvanced (frame :: rest) path := by
  cases rest <;> simp [OperationalFramesParentCursorAdvanced]

/-- Candidate provenance does not inspect the active frame's cursor. -/
theorem operational_frames_candidate_provenance_top_cursor_irrel
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (frame : DFSOperationalFrame) (rest : List DFSOperationalFrame)
    (path : List ℤ) (cursor : ℤ) :
    OperationalFramesCandidateProvenance r weights scale moduli
        ({ frame with nextCoefficient := cursor } :: rest) path ↔
      OperationalFramesCandidateProvenance r weights scale moduli
        (frame :: rest) path := by
  cases rest <;> simp [OperationalFramesCandidateProvenance]

/-- Pruning soundness does not inspect the active frame's cursor. -/
theorem operational_frames_pruning_sound_top_cursor_irrel
    (r : ℕ) (weights : List ℤ) (scale : ℤ)
    (frame : DFSOperationalFrame) (rest : List DFSOperationalFrame)
    (path : List ℤ) (cursor : ℤ) :
    OperationalFramesPruningSound r weights scale
        ({ frame with nextCoefficient := cursor } :: rest) path ↔
      OperationalFramesPruningSound r weights scale
        (frame :: rest) path := by
  cases rest <;> simp [OperationalFramesPruningSound]

/-- If path is a prefix followed by one coefficient, that prefix is path.dropLast. -/
theorem list_eq_prefix_of_append_singleton_eq
    {α : Type} (path pathPrefix : List α) (x : α)
    (h : path = pathPrefix ++ [x]) : pathPrefix = path.dropLast := by
  rw [h]
  induction pathPrefix with
  | nil => rfl
  | cons head tail ih => simp [List.dropLast]

/-- Pushing a child preserves the already-advanced-parent cursor relation
for an arbitrary existing path (not only the empty root path). -/
theorem operational_push_child_preserves_parent_cursor_advanced
    (s : DFSOperationalState) (parent child : DFSOperationalFrame)
    (rest : List DFSOperationalFrame) (coefficient : ℤ)
    (hframes : s.frames = parent :: rest)
    (hcursorAdv : OperationalFramesParentCursorAdvanced s.frames s.path)
    (hcoefficient : coefficient = parent.nextCoefficient) :
    OperationalFramesParentCursorAdvanced
      (operationalPushChild s child coefficient).frames
      (operationalPushChild s child coefficient).path := by
  cases s with
  | mk frames path =>
      simp at hframes
      subst frames
      change OperationalFramesParentCursorAdvanced
        (child :: ({ parent with
          nextCoefficient := parent.nextCoefficient + 1 } :: rest))
        (path ++ [coefficient])
      have hcursorAdv' :
          OperationalFramesParentCursorAdvanced
            ({ parent with
              nextCoefficient := parent.nextCoefficient + 1 } :: rest) path :=
        (operational_frames_parent_cursor_advanced_top_cursor_irrel
          parent rest path (parent.nextCoefficient + 1)).2 hcursorAdv
      change ∃ pathPrefix selectedCoefficient,
        path ++ [coefficient] = pathPrefix ++ [selectedCoefficient] ∧
        ({ parent with
          nextCoefficient := parent.nextCoefficient + 1 }).nextCoefficient =
          selectedCoefficient + 1 ∧
        OperationalFramesParentCursorAdvanced
          ({ parent with
            nextCoefficient := parent.nextCoefficient + 1 } :: rest)
          pathPrefix
      refine ⟨path, coefficient, by simp, ?_, hcursorAdv'⟩
      simp [hcoefficient]

#print axioms operational_frames_match_path_top_cursor_irrel
#print axioms operational_frames_parent_cursor_advanced_top_cursor_irrel
#print axioms operational_frames_candidate_provenance_top_cursor_irrel
#print axioms operational_frames_pruning_sound_top_cursor_irrel
#print axioms list_eq_prefix_of_append_singleton_eq
#print axioms operational_push_child_preserves_parent_cursor_advanced

/-! ## A3 — terminal success event matching the executable DFS branch -/

/-- A terminal success event records the exact guards used by the Python
loop: the active frame is in range, the next coefficient is the old cursor,
the next index is terminal, the executable viability filter retains the
target, and the updated partial sum equals that target. -/
inductive DFSTerminalSuccess
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ) :
    DFSOperationalState → Prop where
  | found
      (s : DFSOperationalState)
      (frame : DFSOperationalFrame)
      (rest : List DFSOperationalFrame)
      (weight coefficient target : ℤ)
      (hframes : s.frames = frame :: rest)
      (hcursor : frame.nextCoefficient ≤ (r : ℤ))
      (hweight : weights[frame.index]? = some weight)
      (hterminal : frame.index + 1 = weights.length)
      (hcoefficient : coefficient = frame.nextCoefficient)
      (hviable :
        target ∈ pythonViableCandidatesExecutable
          r weights (frame.index + 1)
          (frame.partialSum + coefficient * weight)
          moduli frame.candidates)
      (hsuccess :
        frame.partialSum + coefficient * weight = target) :
      DFSTerminalSuccess r weights moduli s

/-- A terminal event's target is one of the solver's original signed
targets. This closes the candidate-provenance chain from the active frame
back to the root's exact initial list. -/
theorem dfs_terminal_success_target_is_signed
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    {s : DFSOperationalState}
    (hinv : DFSOperationalStateInvariant r weights scale moduli s)
    (_hevent : DFSTerminalSuccess r weights moduli s) :
    ∀ target, (∃ frame rest weight coefficient,
      s.frames = frame :: rest ∧
      weights[frame.index]? = some weight ∧
      coefficient = frame.nextCoefficient ∧
      target ∈ pythonViableCandidatesExecutable
        r weights (frame.index + 1)
        (frame.partialSum + coefficient * weight) moduli frame.candidates ∧
      frame.partialSum + coefficient * weight = target) →
      target = scale ∨ target = -scale := by
  intro target hdata
  rcases hdata with
    ⟨frame, rest, weight, coefficient, hframes, hweight,
      hcoefficient, hviable, _hsuccess⟩
  rcases hinv with
    ⟨_hweights, _hnodup, _hmatch, _hshape, _hcursor,
      _hparent, hprovenance, _hpruning, _hpath, _hbounded⟩
  rw [hframes] at hprovenance
  have hframeMem : target ∈ frame.candidates := by
    simp only [pythonViableCandidatesExecutable, List.mem_filter] at hviable
    exact hviable.1
  have hinitial := operational_frames_candidate_mem_initial
    r weights scale moduli rest frame s.path hprovenance target hframeMem
  by_cases hscale : scale = 0
  · subst scale
    simp [pythonSignedInitialTargets] at hinitial
    omega
  · simpa [pythonSignedInitialTargets, hscale] using hinitial


/-- Every terminal event matching the executable branch returns a bounded
coefficient vector whose weighted sum is exactly the selected signed target.
The event's viability premise is deliberately the executable ordered filter,
not an abstract replacement predicate. -/
theorem dfs_terminal_success_sound
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    {s : DFSOperationalState}
    (hinv : DFSOperationalStateInvariant r weights scale moduli s)
    (hevent : DFSTerminalSuccess r weights moduli s) :
    ∃ (coefficient target : ℤ) (frame : DFSOperationalFrame),
      (∀ c ∈ s.path ++ [coefficient],
        -(r : ℤ) ≤ c ∧ c ≤ (r : ℤ)) ∧
      listWeightedSum weights (s.path ++ [coefficient]) = target ∧
      coefficient = frame.nextCoefficient ∧
      target ∈ pythonViableCandidatesExecutable
        r weights (frame.index + 1)
        (frame.partialSum + frame.nextCoefficient *
          (weights[frame.index]?.getD 0)) moduli frame.candidates := by
  cases hevent with
  | found frame rest weight coefficient target hframes hcursor
      hweight hterminal hcoefficient _hviable hsuccess =>
      rcases hinv with
        ⟨_hweights, _hnodup, hmatch, _hshape, hcursorInv,
          _hparent, _hprovenance, _hpruning, _hpath, hpathBounded⟩
      have hframeMatch :
          OperationalFrameMatchesPrefix frame
            (weights.take s.path.length) s.path := by
        rw [hframes] at hmatch
        cases rest with
        | nil =>
            simpa [OperationalFramesMatchPath] using hmatch
        | cons next tail =>
            simpa [OperationalFramesMatchPath] using hmatch.2.1
      have hframeCursor := hcursorInv frame (by rw [hframes]; simp)
      have hcoefficientBounded :
          -(r : ℤ) ≤ coefficient ∧ coefficient ≤ (r : ℤ) := by
        constructor
        · rw [hcoefficient]
          exact hframeCursor.1
        · rw [hcoefficient]
          exact hcursor
      have hsound := operational_terminal_success_sound
        r weights frame s.path weight coefficient target
        hframeMatch hpathBounded hweight hterminal
        hcoefficientBounded hsuccess
      have hweightValue :
          weights[frame.index]?.getD 0 = weight := by
        simp [hweight]
      refine ⟨coefficient, target, frame, hsound.1, hsound.2,
        hcoefficient, ?_⟩
      rw [hweightValue]
      simpa [hcoefficient] using _hviable


/-! ## A2 — preservation of the unified operational DFS invariant -/

/-- Every approved nonterminal operational transition preserves the A1
invariant. The modulus-validity hypothesis is used only to justify that
an executable candidate rejected by the child filter has no completion. -/
theorem dfs_step_preserves_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    {s s' : DFSOperationalState}
    (hinv : DFSOperationalStateInvariant r weights scale moduli s)
    (hstep : DFSStep r weights moduli s s') :
    DFSOperationalStateInvariant r weights scale moduli s' := by
  classical
  cases hstep with
  | advance frame rest weight hframes hcursor hweight hnotPush hnotSuccess =>
      cases s with
      | mk frames path =>
          simp at hframes
          subst frames
          rcases hinv with
            ⟨hweights, hnodup, hmatch, hshape, hcursorInv,
              hparent, hprovenance, hpruning, hpath, hpathBounded⟩
          have hmatchAdvance :=
            (operational_frames_match_path_top_cursor_irrel
              weights frame rest path (frame.nextCoefficient + 1)).2 hmatch
          have hparentAdvance :=
            (operational_frames_parent_cursor_advanced_top_cursor_irrel
              frame rest path (frame.nextCoefficient + 1)).2 hparent
          have hprovenanceAdvance :=
            (operational_frames_candidate_provenance_top_cursor_irrel
              r weights scale moduli frame rest path
              (frame.nextCoefficient + 1)).2 hprovenance
          have hpruningAdvance :=
            (operational_frames_pruning_sound_top_cursor_irrel
              r weights scale frame rest path
              (frame.nextCoefficient + 1)).2 hpruning
          refine ⟨hweights, hnodup, ?_, ?_, ?_, ?_, ?_, ?_, ?_, ?_⟩
          · simpa [operationalAdvance, advanceOperationalFrames] using hmatchAdvance
          · exact operational_advance_preserves_shape
              ⟨frame :: rest, path⟩ hshape
          · intro f hf
            simp only [operationalAdvance, advanceOperationalFrames,
              List.mem_cons] at hf
            rcases hf with hf | hf
            · cases hf
              have hold := hcursorInv frame (by simp)
              have hnewLower : -(r : ℤ) ≤ frame.nextCoefficient + 1 := by
                omega
              have hnewUpper : frame.nextCoefficient + 1 ≤ (r : ℤ) + 1 := by
                omega
              exact ⟨hnewLower, hnewUpper⟩
            · exact hcursorInv f (by simp [hf])
          · simpa [operationalAdvance, advanceOperationalFrames] using hparentAdvance
          · simpa [operationalAdvance, advanceOperationalFrames] using hprovenanceAdvance
          · simpa [operationalAdvance, advanceOperationalFrames] using hpruningAdvance
          · exact hpath
          · exact hpathBounded

  | pop child parent rest hframes hcursor =>
      cases s with
      | mk frames path =>
          simp at hframes
          subst frames
          rcases hinv with
            ⟨hweights, hnodup, hmatch, hshape, hcursorInv,
              hparent, hprovenance, hpruning, hpath, hpathBounded⟩
          change path ≠ [] ∧
            OperationalFrameMatchesPrefix child (weights.take path.length) path ∧
            OperationalFramesMatchPath weights (parent :: rest) path.dropLast
            at hmatch
          rcases hmatch with ⟨hpathNonempty, hchildMatch, hmatchRest⟩
          change
            (∃ pathPrefix coefficient,
              path = pathPrefix ++ [coefficient] ∧
              parent.nextCoefficient = coefficient + 1 ∧
              OperationalFramesParentCursorAdvanced (parent :: rest) pathPrefix)
            at hparent
          rcases hparent with
            ⟨pathPrefix, coefficient, hpathEq, hparentCursor, hparentRest⟩
          have hparentPrefix :
              pathPrefix = path.dropLast :=
            list_eq_prefix_of_append_singleton_eq
              path pathPrefix coefficient hpathEq
          rw [hparentPrefix] at hparentRest
          change
            (∃ pathPrefix coefficient,
              path = pathPrefix ++ [coefficient] ∧
              child.candidates =
                pythonViableCandidatesExecutable r weights child.index
                  child.partialSum moduli parent.candidates ∧
              OperationalFramesCandidateProvenance
                r weights scale moduli (parent :: rest) pathPrefix)
            at hprovenance
          rcases hprovenance with
            ⟨provPrefix, provCoefficient, hprovPath, hchildCandidates, hprovRest⟩
          have hprovPrefix :
              provPrefix = path.dropLast :=
            list_eq_prefix_of_append_singleton_eq
              path provPrefix provCoefficient hprovPath
          rw [hprovPrefix] at hprovRest
          change
            (∃ pathPrefix coefficient,
              path = pathPrefix ++ [coefficient] ∧
              (∀ target ∈ parent.candidates,
                target ∉ child.candidates →
                  ¬ ∃ coefficients ∈ boundedCoefficientLists r
                      (weights.drop child.index),
                    child.partialSum +
                      listWeightedSum (weights.drop child.index) coefficients = target) ∧
              OperationalFramesPruningSound
                r weights scale (parent :: rest) pathPrefix)
            at hpruning
          rcases hpruning with
            ⟨prunePrefix, pruneCoefficient, hprunePath, hchildPruning, hpruneRest⟩
          have hprunePrefix :
              prunePrefix = path.dropLast :=
            list_eq_prefix_of_append_singleton_eq
              path prunePrefix pruneCoefficient hprunePath
          rw [hprunePrefix] at hpruneRest
          refine ⟨hweights, hnodup, hmatchRest, ?_, ?_,
            hparentRest, hprovRest, hpruneRest, ?_, ?_⟩
          · exact operational_pop_child_preserves_shape
              ⟨child :: parent :: rest, path⟩ child parent rest
              pathPrefix coefficient rfl hpathEq hshape
          · intro f hf
            exact hcursorInv f (by
              change f ∈ parent :: rest at hf
              change f ∈ child :: parent :: rest
              exact List.mem_cons_of_mem _ hf)
          · intro hframesLong hdropNil
            have hnewShape : (parent :: rest).length =
                path.dropLast.length + 1 := by
              have hdropLength : path.dropLast.length + 1 = path.length := by
                cases path with
                | nil => contradiction
                | cons head tail => simp
              change (child :: parent :: rest).length = path.length + 1 at hshape
              simp only [List.length_cons] at hshape ⊢
              omega
            have hdropZero : path.dropLast.length = 0 := by
              change path.dropLast = [] at hdropNil
              rw [hdropNil]
              rfl
            simp only [hdropZero] at hnewShape
            change (child :: parent :: rest).length = path.length + 1 at hshape
            change 1 < (parent :: rest).length at hframesLong
            simp only [List.length_cons] at hframesLong hnewShape
            omega
          · intro c hc
            exact hpathBounded c (List.mem_of_mem_dropLast hc)

  | push parent child rest coefficient weight hframes hcursor
      hcoefficient hweight hindex hsum hchildCursor hcandidates
      hnonterminal hviable =>
      cases s with
      | mk frames path =>
          simp at hframes
          subst frames
          rcases hinv with
            ⟨hweights, hnodup, hmatch, hshape, hcursorInv,
              hparent, hprovenance, hpruning, hpath, hpathBounded⟩
          have hparentMatch :
              OperationalFrameMatchesPrefix parent
                (weights.take path.length) path := by
            cases rest with
            | nil =>
                simpa [OperationalFramesMatchPath] using hmatch
            | cons next tail =>
                change path ≠ [] ∧
                  OperationalFrameMatchesPrefix parent
                    (weights.take path.length) path ∧
                  OperationalFramesMatchPath weights (next :: tail) path.dropLast
                  at hmatch
                exact hmatch.2.1
          have hparentMatchCopy := hparentMatch
          rcases hparentMatchCopy with ⟨hparentIndex, hprefixLength, hparentSum⟩
          have hparentAdvanced :=
            (operational_frames_parent_cursor_advanced_top_cursor_irrel
              parent rest path (parent.nextCoefficient + 1)).2 hparent
          have hprovenanceAdvanced :=
            (operational_frames_candidate_provenance_top_cursor_irrel
              r weights scale moduli parent rest path
              (parent.nextCoefficient + 1)).2 hprovenance
          have hpruningAdvanced :=
            (operational_frames_pruning_sound_top_cursor_irrel
              r weights scale parent rest path
              (parent.nextCoefficient + 1)).2 hpruning
          have hparentIndexPath : parent.index = path.length := by
            simpa using hparentIndex.trans hprefixLength
          have hweightPath : weights[path.length]? = some weight := by
            simpa [hparentIndexPath] using hweight
          have htake :
              weights.take (path.length + 1) =
                weights.take path.length ++ [weight] :=
            list_take_succ_eq_append_of_getElem?_eq_some
              weights path.length weight hweightPath
          have hchildIndex :
              child.index = (weights.take path.length).length + 1 := by
            rw [hprefixLength]
            simpa [hparentIndexPath] using hindex
          have hchildSum :
              child.partialSum = parent.partialSum + coefficient * weight :=
            hsum
          have hchildMatch :
              OperationalFrameMatchesPrefix child
                (weights.take path.length ++ [weight])
                (path ++ [coefficient]) :=
            operational_child_frame_matches_extended_prefix
              parent child (weights.take path.length) path weight coefficient
              hparentMatch hchildIndex hchildSum
          have hmatchAdvanced :
              OperationalFramesMatchPath weights
                (advanceOperationalFrames (parent :: rest)) path := by
            exact (operational_frames_match_path_top_cursor_irrel
              weights parent rest path (parent.nextCoefficient + 1)).2 hmatch
          refine ⟨hweights, hnodup, ?_, ?_, ?_, ?_, ?_, ?_, ?_, ?_⟩
          · change OperationalFramesMatchPath weights
              (child :: advanceOperationalFrames (parent :: rest))
              (path ++ [coefficient])
            simp only [advanceOperationalFrames, OperationalFramesMatchPath]
            refine ⟨by simp, ?_, ?_⟩
            · simpa [htake] using hchildMatch
            · simpa [advanceOperationalFrames] using hmatchAdvanced
          · exact operational_push_child_preserves_shape
              ⟨parent :: rest, path⟩ child coefficient hshape
          · intro f hf
            simp only [operationalPushChild, advanceOperationalFrames,
              List.mem_cons] at hf
            rcases hf with hf | hf
            · cases hf
              rw [hchildCursor]
              constructor <;> omega
            · try simp only [advanceOperationalFrames, List.mem_cons] at hf
              try rcases hf with hf | hf
              · cases hf
                have hold := hcursorInv parent (by simp)
                simp only [advanceOperationalFrames] at *
                constructor <;> omega
              · exact hcursorInv f (by simp [hf])
          · refine ⟨path, coefficient, by rfl, ?_, ?_⟩
            · simpa [advanceOperationalFrames] using congrArg (fun x : ℤ => x + 1) hcoefficient.symm
            · simpa only [advanceOperationalFrames] using hparentAdvanced
          · refine ⟨path, coefficient, by rfl, hcandidates, ?_⟩
            simpa only [advanceOperationalFrames] using hprovenanceAdvanced
          · refine ⟨path, coefficient, by rfl, ?_, ?_⟩
            · intro target htarget hrejected
              exact python_viable_candidate_rejection_executable_has_no_completion
                r weights child.index child.partialSum target moduli
                parent.candidates hmoduli htarget
                (by simpa [hcandidates] using hrejected)
            · simpa only [advanceOperationalFrames] using hpruningAdvanced
          · intro _
            simp [operationalPushChild, advanceOperationalFrames]
          · intro c hc
            rcases List.mem_append.mp hc with hc | hc
            · exact hpathBounded c hc
            · simp at hc
              subst c
              have hold := hcursorInv parent (by simp)
              rw [hcoefficient]
              exact ⟨hold.1, hcursor⟩

#print axioms dfs_step_preserves_invariant


/-! ## A3 — finite reachability

Reachability is the reflexive, forward closure of the operational step.
This does not assert termination or refinement of the Python implementation. -/

inductive DFSReachable (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (start : DFSOperationalState) : DFSOperationalState → Prop where
  | refl : DFSReachable r weights moduli start start
  | step {s s' : DFSOperationalState}
      (h : DFSReachable r weights moduli start s)
      (hs : DFSStep r weights moduli s s') :
      DFSReachable r weights moduli start s'

theorem dfs_reachable_preserves_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    {start s : DFSOperationalState}
    (hstart : DFSOperationalStateInvariant r weights scale moduli start)
    (h : DFSReachable r weights moduli start s) :
    DFSOperationalStateInvariant r weights scale moduli s := by
  induction h with
  | refl => exact hstart
  | step h hs ih =>
      exact dfs_step_preserves_invariant r weights scale moduli hmoduli ih hs

theorem dfs_reachable_from_initial_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ [])
    (hnodup : moduli.Nodup)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hinitial : pythonViableCandidatesExecutable r weights 0 0 moduli
      (pythonSignedInitialTargets scale) ≠ [])
    {s : DFSOperationalState}
    (h : DFSReachable r weights moduli
      (dfsOperationalInitialState r weights scale moduli) s) :
    DFSOperationalStateInvariant r weights scale moduli s :=
  dfs_reachable_preserves_invariant r weights scale moduli hmoduli
    (initial_state_invariant r weights scale moduli
      hweights hnodup hmoduli hinitial) h

#print axioms dfs_reachable_preserves_invariant
#print axioms dfs_reachable_from_initial_invariant


/-! ## A3 — frame-index bound for live reachable states

The recursive path invariant alone permits an artificial frame at or beyond
the terminal index. Reachability from the initial state excludes such frames:
the root starts at index zero, child pushes require a nonterminal index, and
advance/pop do not increase any frame index. This bound is required before
stating a total next-event theorem for every live state.
-/

/-- A nonempty stack frame always refers to an actual weight position. -/
theorem dfs_step_preserves_frame_index_bound
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {s s' : DFSOperationalState}
    (hbound : ∀ frame ∈ s.frames, frame.index < weights.length)
    (hstep : DFSStep r weights moduli s s') :
    ∀ frame ∈ s'.frames, frame.index < weights.length := by
  cases hstep with
  | advance frame rest weight hframes _hcursor _hweight _hnotPush _hnotSuccess =>
      have hbound' : ∀ f ∈ frame :: rest, f.index < weights.length := by
        simpa [hframes] using hbound
      intro f hf
      have hf' : f ∈ advanceOperationalFrames (frame :: rest) := by
        simpa [operationalAdvance, hframes] using hf
      simp [advanceOperationalFrames] at hf'
      rcases hf' with heq | htail
      · subst f
        simpa [advanceOperationalFrames] using hbound' frame (by simp)
      · exact hbound' f (by simp [htail])
  | push parent child rest coefficient weight hframes _hcursor
      _hcoefficient _hweight _hindex _hsum _hchildCursor _hcandidates
      hnonterminal _hviable =>
      have hbound' : ∀ f ∈ parent :: rest, f.index < weights.length := by
        simpa [hframes] using hbound
      intro f hf
      have hf' : f ∈ child :: advanceOperationalFrames (parent :: rest) := by
        simpa [operationalPushChild, hframes] using hf
      simp only [List.mem_cons] at hf'
      rcases hf' with heq | htail
      · subst f
        exact hnonterminal
      · simp [advanceOperationalFrames] at htail
        rcases htail with heq | hrest
        · subst f
          simpa [advanceOperationalFrames] using hbound' parent (by simp)
        · exact hbound' f (by simp [hrest])
  | pop child parent rest hframes _hcursor =>
      have hbound' : ∀ f ∈ child :: parent :: rest, f.index < weights.length := by
        simpa [hframes] using hbound
      intro f hf
      have hf' : f ∈ (child :: parent :: rest).drop 1 := by
        simpa [operationalPop, hframes] using hf
      simp at hf'
      exact hbound' f (by simp [hf'])


/-- The initial live root frame is in range whenever the nonempty-input
initialization branch is active. -/
theorem dfs_initial_state_frame_index_bound
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ [])
    (hinitial : pythonViableCandidatesExecutable r weights 0 0 moduli
      (pythonSignedInitialTargets scale) ≠ []) :
    ∀ frame ∈ (dfsOperationalInitialState r weights scale moduli).frames,
      frame.index < weights.length := by
  intro frame hframe
  simp [dfsOperationalInitialState, hinitial] at hframe
  subst frame
  cases weights with
  | nil => contradiction
  | cons weight rest => simp


/-- The frame-index bound is preserved along every finite operational
reachability trace. -/
theorem dfs_reachable_preserves_frame_index_bound
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {start state : DFSOperationalState}
    (hstart : ∀ frame ∈ start.frames, frame.index < weights.length)
    (hreachable : DFSReachable r weights moduli start state) :
    ∀ frame ∈ state.frames, frame.index < weights.length := by
  induction hreachable with
  | refl => exact hstart
  | step hreach hstep ih =>
      exact dfs_step_preserves_frame_index_bound r weights moduli ih hstep


/-- The strengthened live-state invariant adds the index bound that is
not implied by the original recursive path/cursor clauses alone. -/
def DFSOperationalStateInvariantWithIndexBound
    (r : ℕ) (weights : List ℤ) (scale : ℤ)
    (moduli : List ℕ) (state : DFSOperationalState) : Prop :=
  DFSOperationalStateInvariant r weights scale moduli state ∧
    ∀ frame ∈ state.frames, frame.index < weights.length


/-- Every state reachable from a valid nonempty initial DFS state satisfies
both the preserved operational invariant and the terminal-index bound. -/
theorem dfs_reachable_from_initial_invariant_with_index_bound
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ [])
    (hnodup : moduli.Nodup)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hinitial : pythonViableCandidatesExecutable r weights 0 0 moduli
      (pythonSignedInitialTargets scale) ≠ [])
    {state : DFSOperationalState}
    (hreachable : DFSReachable r weights moduli
      (dfsOperationalInitialState r weights scale moduli) state) :
    DFSOperationalStateInvariantWithIndexBound r weights scale moduli state := by
  constructor
  · exact dfs_reachable_from_initial_invariant r weights scale moduli
      hweights hnodup hmoduli hinitial hreachable
  · exact dfs_reachable_preserves_frame_index_bound r weights moduli
      (dfs_initial_state_frame_index_bound r weights scale moduli
        hweights hinitial) hreachable

#print axioms dfs_step_preserves_frame_index_bound
#print axioms dfs_reachable_preserves_frame_index_bound
#print axioms dfs_reachable_from_initial_invariant_with_index_bound


/-! ## A3 — terminal candidate collapse and end-to-end witness contract -/

/-- At the terminal suffix, executable viability can retain only the
candidate equal to the current partial sum: the remaining capacity is zero. -/
theorem python_viable_terminal_candidate_eq_partial
    (r : ℕ) (weights : List ℤ) (index : ℕ)
    (partialSum target : ℤ) (moduli : List ℕ) (candidates : List ℤ)
    (hindex : index = weights.length)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hmem : target ∈ pythonViableCandidatesExecutable
      r weights index partialSum moduli candidates) :
    target = partialSum := by
  have hcheck :
      pythonViableTargetCheck r weights index partialSum target moduli = true :=
    of_decide_eq_true (List.mem_filter.mp hmem).2
  have hv := (python_viable_target_check_eq_true_iff
    r weights index partialSum target moduli hmoduli).mp hcheck
  have hdrop : weights.drop index = [] := by
    simp [hindex]
  simp [pythonViableTarget, hdrop, listSuffixCapacity] at hv
  omega


/-- End-to-end terminal soundness: every reachable operational terminal
event yields a full-length bounded coefficient vector summing to one of
the original signed targets. This theorem concerns the Lean operational
machine; it does not claim global termination or completeness of Python. -/
theorem dfs_reachable_terminal_end_to_end
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ [])
    (hnodup : moduli.Nodup)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hinitial : pythonViableCandidatesExecutable r weights 0 0 moduli
      (pythonSignedInitialTargets scale) ≠ [])
    {state : DFSOperationalState}
    (hreachable : DFSReachable r weights moduli
      (dfsOperationalInitialState r weights scale moduli) state)
    (hevent : DFSTerminalSuccess r weights moduli state) :
    ∃ coefficients : List ℤ,
      coefficients.length = weights.length ∧
      (∀ c ∈ coefficients, -(r : ℤ) ≤ c ∧ c ≤ (r : ℤ)) ∧
      (listWeightedSum weights coefficients = scale ∨
        listWeightedSum weights coefficients = -scale) := by
  have hinv := dfs_reachable_from_initial_invariant
    r weights scale moduli hweights hnodup hmoduli hinitial hreachable
  cases hevent with
  | found frame rest weight coefficient target hframes hcursor
      hweight hterminal hcoefficient hviable hsuccess =>
      rcases hinv with
        ⟨_hweights, _hnodup, hmatch, _hshape, hcursorInv,
          _hparent, _hprovenance, _hpruning, _hpath, hpathBounded⟩
      have hframeMatch :
          OperationalFrameMatchesPrefix frame
            (weights.take state.path.length) state.path := by
        rw [hframes] at hmatch
        cases rest with
        | nil =>
            simpa [OperationalFramesMatchPath] using hmatch
        | cons next tail =>
            simpa [OperationalFramesMatchPath] using hmatch.2.1
      have hframeCursor := hcursorInv frame (by rw [hframes]; simp)
      have hcoefficientBounded :
          -(r : ℤ) ≤ coefficient ∧ coefficient ≤ (r : ℤ) := by
        constructor
        · rw [hcoefficient]
          exact hframeCursor.1
        · rw [hcoefficient]
          exact hcursor
      have hsound := operational_terminal_success_sound
        r weights frame state.path weight coefficient target
        hframeMatch hpathBounded hweight hterminal
        hcoefficientBounded hsuccess
      have htargetSigned :=
        dfs_terminal_success_target_is_signed r weights scale moduli
          (dfs_reachable_from_initial_invariant r weights scale moduli
            hweights hnodup hmoduli hinitial hreachable)
          (DFSTerminalSuccess.found state frame rest weight coefficient target
            hframes hcursor hweight hterminal hcoefficient hviable hsuccess)
          target
          ⟨frame, rest, weight, coefficient, hframes, hweight,
            hcoefficient, hviable, hsuccess⟩
      have hpathIndex : frame.index = state.path.length := by
        rcases hframeMatch with ⟨hindex, hlength, _hsum⟩
        exact hindex.trans hlength
      have hlength : (state.path ++ [coefficient]).length = weights.length := by
        simp only [List.length_append, List.length_singleton]
        omega
      refine ⟨state.path ++ [coefficient], hlength, hsound.1, ?_⟩
      rcases htargetSigned with hpos | hneg
      · left
        rw [hsound.2]
        exact hpos
      · right
        rw [hsound.2]
        exact hneg

/-! ## A3 — total event existence for live operational states -/

/-- Every nonempty state satisfying the operational invariant and frame-index
bound has at least one next event: a nonterminal step, terminal success, or
root exhaustion. This is an existence theorem; event exclusivity is separate. -/
theorem dfs_live_state_has_next_event
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    {state : DFSOperationalState}
    (hinv : DFSOperationalStateInvariantWithIndexBound r weights scale moduli state)
    (hlive : state.frames ≠ []) :
    (∃ next, DFSStep r weights moduli state next) ∨
      DFSTerminalSuccess r weights moduli state ∨
      (∃ next, DFSRootExhaustion r state next) := by
  rcases state with ⟨frames, path⟩
  cases frames with
  | nil =>
      exact False.elim (hlive rfl)
  | cons frame rest =>
      let state : DFSOperationalState := ⟨frame :: rest, path⟩
      have hframes : state.frames = frame :: rest := rfl
      rcases hinv.1 with
        ⟨_hweights, _hnodup, _hmatch, _hshape, hcursorBounds,
          _hparent, _hprovenance, _hpruning, _hpath, _hbounded⟩
      have hcursorBound := hcursorBounds frame (by simp)
      have hindexBound := hinv.2 frame (by simp)
      by_cases hexhausted : (r : ℤ) < frame.nextCoefficient
      · have hcursor : frame.nextCoefficient = (r : ℤ) + 1 := by
          omega
        cases rest with
        | nil =>
            right
            right
            refine ⟨operationalRootPop state, ?_⟩
            exact DFSRootExhaustion.exhausted state frame (by simp [state]) hexhausted
        | cons parent tail =>
            left
            refine ⟨operationalPop state, ?_⟩
            exact DFSStep.pop state frame parent tail (by simp [state]) hcursor
      · have hcursor : frame.nextCoefficient ≤ (r : ℤ) := by omega
        obtain ⟨weight, hweight⟩ : ∃ weight, weights[frame.index]? = some weight := by
          cases hlookup : weights[frame.index]? with
          | none =>
              have hlen : weights.length ≤ frame.index :=
                (List.getElem?_eq_none_iff).mp hlookup
              omega
          | some weight =>
              exact ⟨weight, rfl⟩
        let childIndex := frame.index + 1
        let childPartial := frame.partialSum + frame.nextCoefficient * weight
        let childCandidates :=
          pythonViableCandidatesExecutable r weights childIndex childPartial
            moduli frame.candidates
        by_cases hempty : childCandidates = []
        · left
          refine ⟨operationalAdvance state, ?_⟩
          apply DFSStep.advance state frame rest weight (by simp [state])
            hcursor hweight
          · intro hpush
            rcases hpush with ⟨hnonterminal, hviable⟩
            exact hviable hempty
          · intro hsuccess
            rcases hsuccess with ⟨hterminal, target, htarget, _heq⟩
            have htarget' : target ∈ childCandidates := by
              simpa [childCandidates, childIndex, childPartial] using htarget
            rw [hempty] at htarget'
            simp at htarget'
        · by_cases hnonterminal : childIndex < weights.length
          · let child : DFSOperationalFrame :=
              ⟨childIndex, childPartial, childCandidates, -(r : ℤ)⟩
            left
            refine ⟨operationalPushChild state child frame.nextCoefficient, ?_⟩
            exact DFSStep.push state frame child rest frame.nextCoefficient weight
              (by simp [state]) hcursor rfl hweight rfl rfl rfl rfl
              hnonterminal hempty
          · have hterminal : childIndex = weights.length := by
              dsimp [childIndex] at *
              omega
            obtain ⟨target, htarget⟩ : ∃ target, target ∈ childCandidates := by
              cases hlist : childCandidates with
              | nil => exact False.elim (hempty hlist)
              | cons target tail =>
                  exact ⟨target, by simp⟩
            have htargetPartial : target = childPartial := by
              exact python_viable_terminal_candidate_eq_partial
                r weights childIndex childPartial target moduli frame.candidates
                hterminal hmoduli (by
                  simpa [childCandidates] using htarget)
            right
            left
            refine DFSTerminalSuccess.found state frame rest weight frame.nextCoefficient
              target (by simp [state]) hcursor hweight hterminal rfl
              (by simpa [childCandidates, childIndex, childPartial] using htarget)
              ?_
            dsimp [childPartial] at htargetPartial
            exact htargetPartial.symm


end AksiLatticeFormal


namespace AksiLatticeFormal


/-! ## A3 — pairwise exclusivity of live DFS event categories

The existence theorem above is complemented by pairwise disjointness.
The three categories are: an ordinary operational step (advance/push/pop),
a terminal success, and root exhaustion. These lemmas establish that no
single live state can satisfy two distinct categories at once. -/

/-- An ordinary DFS step and terminal success cannot coexist at one state. -/
theorem dfs_step_exclusive_terminal
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {state : DFSOperationalState} :
    ¬ ((∃ next, DFSStep r weights moduli state next) ∧
        DFSTerminalSuccess r weights moduli state) := by
  rintro ⟨⟨next, hstep⟩, hterminal⟩
  cases hstep with
  | advance frame rest weight hframes hcursor hweight hnotPush hnotSuccess =>
      cases hterminal with
      | found terminalFrame terminalRest terminalWeight coefficient target
          hterminalFrames hterminalCursor hterminalWeight hterminalIndex
          hcoefficient hviable hsuccess =>
          have hframeEq : frame = terminalFrame :=
            (List.cons.inj (hframes.symm.trans hterminalFrames)).1
          subst terminalFrame
          have hweightEq : terminalWeight = weight :=
            Option.some.inj (hterminalWeight.symm.trans hweight)
          have hviable' :
              target ∈ pythonViableCandidatesExecutable r weights
                (frame.index + 1)
                (frame.partialSum + frame.nextCoefficient * weight)
                moduli frame.candidates := by
            simpa [hcoefficient, hweightEq] using hviable
          have hsuccess' :
              frame.partialSum + frame.nextCoefficient * weight = target := by
            simpa [hcoefficient, hweightEq] using hsuccess
          exact hnotSuccess
            ⟨hterminalIndex, target, hviable', hsuccess'⟩
  | push parent child rest coefficient weight hframes hcursor
      hcoefficient hweight hindex hsum hchildCursor hcandidates
      hnonterminal hviable =>
      cases hterminal with
      | found terminalFrame terminalRest terminalWeight terminalCoefficient target
          hterminalFrames hterminalCursor hterminalWeight hterminalIndex
          hterminalCoefficient hterminalViable hsuccess =>
          have hframeEq : parent = terminalFrame :=
            (List.cons.inj (hframes.symm.trans hterminalFrames)).1
          subst terminalFrame
          omega
  | pop child parent rest hframes hcursor =>
      cases hterminal with
      | found terminalFrame terminalRest terminalWeight coefficient target
          hterminalFrames hterminalCursor hterminalWeight hterminalIndex
          hcoefficient hviable hsuccess =>
          have hframeEq : child = terminalFrame :=
            (List.cons.inj (hframes.symm.trans hterminalFrames)).1
          subst terminalFrame
          omega

/-- An ordinary DFS step and root exhaustion cannot coexist at one state. -/
theorem dfs_step_exclusive_root_exhaustion
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {state : DFSOperationalState} :
    ¬ ((∃ next, DFSStep r weights moduli state next) ∧
        (∃ next, DFSRootExhaustion r state next)) := by
  rintro ⟨⟨next, hstep⟩, ⟨rootNext, hroot⟩⟩
  cases hstep with
  | advance frame rest weight hframes hcursor hweight hnotPush hnotSuccess =>
      cases hroot with
      | exhausted root hrootFrames hrootCursor =>
          have hframeEq : frame = root :=
            (List.cons.inj (hframes.symm.trans hrootFrames)).1
          subst root
          omega
  | push parent child rest coefficient weight hframes hcursor
      hcoefficient hweight hindex hsum hchildCursor hcandidates
      hnonterminal hviable =>
      cases hroot with
      | exhausted root hrootFrames hrootCursor =>
          have hframeEq : parent = root :=
            (List.cons.inj (hframes.symm.trans hrootFrames)).1
          subst root
          omega
  | pop child parent rest hframes hcursor =>
      cases hroot with
      | exhausted root hrootFrames hrootCursor =>
          have hframesEq : child :: parent :: rest = [root] :=
            hframes.symm.trans hrootFrames
          have htailEq : parent :: rest = [] :=
            (List.cons.inj hframesEq).2
          cases htailEq

/-- Terminal success and root exhaustion cannot coexist at one state. -/
theorem dfs_terminal_exclusive_root_exhaustion
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {state : DFSOperationalState} :
    ¬ (DFSTerminalSuccess r weights moduli state ∧
        (∃ next, DFSRootExhaustion r state next)) := by
  rintro ⟨hterminal, ⟨next, hroot⟩⟩
  cases hterminal with
  | found frame rest weight coefficient target hframes hcursor
      hweight hterminalIndex hcoefficient hviable hsuccess =>
      cases hroot with
      | exhausted root hrootFrames hrootCursor =>
          have hframeEq : frame = root :=
            (List.cons.inj (hframes.symm.trans hrootFrames)).1
          subst root
          omega

/-- Pairwise disjointness of the three possible next-event categories. -/
theorem dfs_live_event_categories_pairwise_disjoint
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {state : DFSOperationalState} :
    (¬ ((∃ next, DFSStep r weights moduli state next) ∧
        DFSTerminalSuccess r weights moduli state)) ∧
    (¬ ((∃ next, DFSStep r weights moduli state next) ∧
        (∃ next, DFSRootExhaustion r state next))) ∧
    (¬ (DFSTerminalSuccess r weights moduli state ∧
        (∃ next, DFSRootExhaustion r state next))) := by
  exact ⟨dfs_step_exclusive_terminal r weights moduli,
    dfs_step_exclusive_root_exhaustion r weights moduli,
    dfs_terminal_exclusive_root_exhaustion r weights moduli⟩

#print axioms dfs_live_state_has_next_event
#print axioms dfs_live_event_categories_pairwise_disjoint


end AksiLatticeFormal


namespace AksiLatticeFormal

/-! ## A3 refinement — exact forward-step / pop partition

The frame-count delta separates the three constructors of DFSStep:
advance preserves the frame count, push increases it by one, and pop
decreases it by one. -/

/-- A forward operational event: exactly an advance or a push,
classified by its non-decreasing frame count. -/
def DFSAdvanceOrPushEvent
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (state next : DFSOperationalState) : Prop :=
  ∃ _hstep : DFSStep r weights moduli state next,
    state.frames.length ≤ next.frames.length

/-- A backtracking operational event: exactly a pop,
classified by its strictly decreasing frame count. -/
def DFSPopEvent
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (state next : DFSOperationalState) : Prop :=
  ∃ _hstep : DFSStep r weights moduli state next,
    next.frames.length < state.frames.length

/-- Every operational step is either non-decreasing (advance/push)
or strictly decreasing (pop) in its frame count. -/
theorem dfs_step_frame_delta
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {state next : DFSOperationalState}
    (hstep : DFSStep r weights moduli state next) :
    state.frames.length ≤ next.frames.length ∨
      next.frames.length < state.frames.length := by
  cases hstep with
  | advance frame rest weight hframes hcursor hweight hnotPush hnotSuccess =>
      left
      simp [operationalAdvance, advanceOperationalFrames_length]
  | push parent child rest coefficient weight hframes hcursor
      hcoefficient hweight hindex hsum hchildCursor hcandidates
      hnonterminal hviable =>
      left
      simp [operationalPushChild, advanceOperationalFrames_length]
  | pop child parent rest hframes hcursor =>
      right
      simp [operationalPop, hframes]

/-- Every live state has one of the requested three next-event groups:
advance/push, terminal success, or pop/root exhaustion. -/
theorem dfs_live_state_has_exact_next_event
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    {state : DFSOperationalState}
    (hinv : DFSOperationalStateInvariantWithIndexBound r weights scale moduli state)
    (hlive : state.frames ≠ []) :
    (∃ next, DFSAdvanceOrPushEvent r weights moduli state next) ∨
      DFSTerminalSuccess r weights moduli state ∨
      ((∃ next, DFSPopEvent r weights moduli state next) ∨
        (∃ next, DFSRootExhaustion r state next)) := by
  rcases dfs_live_state_has_next_event r weights scale moduli
      hmoduli hinv hlive with hstep | hterminal | hroot
  · rcases hstep with ⟨next, hstep⟩
    rcases dfs_step_frame_delta r weights moduli hstep with hforward | hpop
    · exact Or.inl ⟨next, hstep, hforward⟩
    · exact Or.inr (Or.inr (Or.inl ⟨next, hstep, hpop⟩))
  · exact Or.inr (Or.inl hterminal)
  · exact Or.inr (Or.inr (Or.inr hroot))

/-- A forward event and a pop event cannot both be enabled at one state.
Advance/push require the active cursor to be at most r; pop requires it
to equal r+1. Frame-count inequalities rule out the other constructors. -/
theorem dfs_forward_pop_events_exclusive
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {state : DFSOperationalState} :
    ¬ ((∃ next, DFSAdvanceOrPushEvent r weights moduli state next) ∧
        (∃ next, DFSPopEvent r weights moduli state next)) := by
  rintro ⟨⟨nextForward, hforward, hforwardLen⟩,
    ⟨nextPop, hpop, hpopLen⟩⟩
  cases hpop with
  | advance popFrame popRest popWeight hpopFrames hpopCursor
      hpopWeight hpopNotPush hpopNotSuccess =>
      simp [operationalAdvance, advanceOperationalFrames_length] at hpopLen
  | push popParent popChild popRest popCoefficient popWeight
      hpopFrames hpopCursor hpopCoefficient hpopWeight hpopIndex
      hpopSum hpopChildCursor hpopCandidates hpopNonterminal hpopViable =>
      simp [operationalPushChild, advanceOperationalFrames_length] at hpopLen
  | pop popChild popParent popRest hpopFrames hpopCursor =>
      cases hforward with
      | advance frame rest weight hframes hcursor hweight hnotPush hnotSuccess =>
          have htop : frame = popChild := by
            have heq : frame :: rest = popChild :: popParent :: popRest :=
              hframes.symm.trans hpopFrames
            exact (List.cons.inj heq).1
          subst popChild
          omega
      | push parent child rest coefficient weight hframes hcursor
          hcoefficient hweight hindex hsum hchildCursor hcandidates
          hnonterminal hviable =>
          have htop : parent = popChild := by
            have heq : parent :: rest = popChild :: popParent :: popRest :=
              hframes.symm.trans hpopFrames
            exact (List.cons.inj heq).1
          subst popChild
          omega
      | pop child parent rest hframes hcursor =>
          simp [operationalPop, hframes] at hforwardLen

/-- The three exact event groups are pairwise disjoint. -/
theorem dfs_live_exact_event_groups_pairwise_disjoint
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {state : DFSOperationalState} :
    (¬ ((∃ next, DFSAdvanceOrPushEvent r weights moduli state next) ∧
        DFSTerminalSuccess r weights moduli state)) ∧
    (¬ ((∃ next, DFSAdvanceOrPushEvent r weights moduli state next) ∧
        ((∃ next, DFSPopEvent r weights moduli state next) ∨
          (∃ next, DFSRootExhaustion r state next)))) ∧
    (¬ (DFSTerminalSuccess r weights moduli state ∧
        ((∃ next, DFSPopEvent r weights moduli state next) ∨
          (∃ next, DFSRootExhaustion r state next)))) := by
  constructor
  · intro h
    apply dfs_step_exclusive_terminal r weights moduli
    rcases h with ⟨⟨next, hstep, _hlen⟩, hterminal⟩
    exact ⟨⟨next, hstep⟩, hterminal⟩
  constructor
  · intro h
    rcases h with ⟨⟨nextForward, hforward, hforwardLen⟩, hbacktrack⟩
    rcases hbacktrack with ⟨nextPop, hpop, hpopLen⟩ | hroot
    · exact dfs_forward_pop_events_exclusive r weights moduli
        ⟨⟨nextForward, hforward, hforwardLen⟩,
          ⟨nextPop, hpop, hpopLen⟩⟩
    · apply dfs_step_exclusive_root_exhaustion r weights moduli
      exact ⟨⟨nextForward, hforward⟩, hroot⟩
  · intro h
    rcases h with ⟨hterminal, hbacktrack⟩
    rcases hbacktrack with ⟨nextPop, hpop, _hpopLen⟩ | hroot
    · apply dfs_step_exclusive_terminal r weights moduli
      exact ⟨⟨nextPop, hpop⟩, hterminal⟩
    · exact dfs_terminal_exclusive_root_exhaustion r weights moduli
        ⟨hterminal, hroot⟩

#print axioms dfs_live_state_has_exact_next_event
#print axioms dfs_live_exact_event_groups_pairwise_disjoint

end AksiLatticeFormal


namespace AksiLatticeFormal

/-! ## A3 termination measure — recursive work remaining in a DFS frame

A frame at depth d has one unit of work for each coefficient still to be
tested. Each such test reserves the complete work of a possible child.
The final unit is the frame-pop operation. This recurrence is chosen so
that pushing a child transfers already-counted work rather than increasing
the global measure.
-/

/-- Remaining work in one frame with d weights left and cursor c. -/
def dfsFrameWork (radius : ℕ) : ℕ → ℤ → ℕ
  | 0, _ => 0
  | d + 1, cursor =>
      1 + Int.toNat ((radius : ℤ) + 1 - cursor) *
        (1 + dfsFrameWork radius d (-(radius : ℤ)))

/-- At the exhausted cursor, a nonterminal frame has exactly its one
cleanup/pop unit left. -/
theorem dfsFrameWork_exhausted (radius depth : ℕ) :
    dfsFrameWork radius (depth + 1) ((radius : ℤ) + 1) = 1 := by
  simp [dfsFrameWork]

/-- Processing one coefficient consumes one unit. If it creates a child,
the child's complete remaining work was already reserved in the parent's
rank, so the parent remainder plus child rank is exactly one smaller. -/
theorem dfsFrameWork_cursor_decomposition
    (radius depth : ℕ) (cursor : ℤ)
    (hdepth : 0 < depth)
    (_hcursorLower : -(radius : ℤ) ≤ cursor)
    (hcursorUpper : cursor ≤ (radius : ℤ)) :
    dfsFrameWork radius depth cursor =
      1 + dfsFrameWork radius depth (cursor + 1) +
        dfsFrameWork radius (depth - 1) (-(radius : ℤ)) := by
  cases depth with
  | zero =>
      omega
  | succ depth =>
      have hdepthEq : depth + 1 - 1 = depth := by omega
      rw [hdepthEq]
      simp only [dfsFrameWork]
      have hcurrent : 0 ≤ (radius : ℤ) + 1 - cursor := by omega
      have hnext : 0 ≤ (radius : ℤ) - cursor := by omega
      have hnatCast :
          (((radius : ℤ) + 1 - cursor).toNat : ℤ) =
            (((radius : ℤ) - cursor).toNat : ℤ) + 1 := by
        rw [Int.toNat_of_nonneg hcurrent, Int.toNat_of_nonneg hnext]
        omega
      have hnat :
          ((radius : ℤ) + 1 - cursor).toNat =
            ((radius : ℤ) - cursor).toNat + 1 := by
        exact_mod_cast hnatCast
      rw [hnat]
      ring_nf

#print axioms dfsFrameWork_exhausted
#print axioms dfsFrameWork_cursor_decomposition

end AksiLatticeFormal


namespace AksiLatticeFormal

/-! ## A3 termination measure — connect frame work to concrete DFS frames -/

/-- Remaining work of a concrete operational frame. The remaining depth is
the number of weights from the frame's current index to the end. -/
def dfsFrameRank (radius : ℕ) (weights : List ℤ)
    (frame : DFSOperationalFrame) : ℕ :=
  dfsFrameWork radius (weights.length - frame.index) frame.nextCoefficient

/-- Global remaining work is the sum of the active-first frame ranks. -/
def dfsStateWork (radius : ℕ) (weights : List ℤ)
    (state : DFSOperationalState) : ℕ :=
  (state.frames.map (dfsFrameRank radius weights)).sum

/-- The frame-rank recurrence applies whenever the frame index is in range
and its cursor is still a coefficient that may be tested. -/
theorem dfsFrameRank_cursor_decomposition
    (radius : ℕ) (weights : List ℤ) (frame : DFSOperationalFrame)
    (hindex : frame.index < weights.length)
    (hcursorLower : -(radius : ℤ) ≤ frame.nextCoefficient)
    (hcursorUpper : frame.nextCoefficient ≤ (radius : ℤ)) :
    dfsFrameRank radius weights frame =
      1 + dfsFrameWork radius (weights.length - frame.index)
          (frame.nextCoefficient + 1) +
        dfsFrameWork radius (weights.length - (frame.index + 1))
          (-(radius : ℤ)) := by
  unfold dfsFrameRank
  have hdepth : 0 < weights.length - frame.index := by omega
  have hdepthSub :
      weights.length - frame.index - 1 =
        weights.length - (frame.index + 1) := by omega
  calc
    dfsFrameWork radius (weights.length - frame.index) frame.nextCoefficient =
        1 + dfsFrameWork radius (weights.length - frame.index)
            (frame.nextCoefficient + 1) +
          dfsFrameWork radius ((weights.length - frame.index) - 1)
            (-(radius : ℤ)) :=
      dfsFrameWork_cursor_decomposition radius
        (weights.length - frame.index) frame.nextCoefficient
        hdepth hcursorLower hcursorUpper
    _ = 1 + dfsFrameWork radius (weights.length - frame.index)
            (frame.nextCoefficient + 1) +
          dfsFrameWork radius (weights.length - (frame.index + 1))
            (-(radius : ℤ)) := by rw [hdepthSub]

/-- Advancing a concrete frame selects the next-cursor remainder from the
same pre-reserved frame rank. -/
theorem dfsFrameRank_after_advance
    (radius : ℕ) (weights : List ℤ) (frame : DFSOperationalFrame) :
    dfsFrameRank radius weights
        { frame with nextCoefficient := frame.nextCoefficient + 1 } =
      dfsFrameWork radius (weights.length - frame.index)
        (frame.nextCoefficient + 1) := by
  rfl

/-- A pushed child at the next index and initial cursor has exactly the
child-work term already reserved by its parent frame. -/
theorem dfsFrameRank_child_initial
    (radius : ℕ) (weights : List ℤ)
    (parent child : DFSOperationalFrame)
    (hindex : child.index = parent.index + 1)
    (hcursor : child.nextCoefficient = -(radius : ℤ)) :
    dfsFrameRank radius weights child =
      dfsFrameWork radius (weights.length - (parent.index + 1))
        (-(radius : ℤ)) := by
  unfold dfsFrameRank
  rw [hindex, hcursor]

/-- An in-range frame at the exhausted cursor has exactly one unit of
remaining work: the pop/cleanup operation. -/
theorem dfsFrameRank_exhausted
    (radius : ℕ) (weights : List ℤ) (frame : DFSOperationalFrame)
    (hindex : frame.index < weights.length)
    (hcursor : frame.nextCoefficient = (radius : ℤ) + 1) :
    dfsFrameRank radius weights frame = 1 := by
  unfold dfsFrameRank
  have hdepthEq :
      weights.length - frame.index =
        (weights.length - frame.index - 1) + 1 := by omega
  rw [hcursor, hdepthEq]
  exact dfsFrameWork_exhausted radius
    (weights.length - frame.index - 1)

#print axioms dfsFrameRank_cursor_decomposition
#print axioms dfsFrameRank_after_advance
#print axioms dfsFrameRank_child_initial
#print axioms dfsFrameRank_exhausted

end AksiLatticeFormal


namespace AksiLatticeFormal

/-! ## A3 termination measure — strict decrease for concrete stack transitions -/

/-- Advancing the active frame consumes one unit of the global reserved work.
The child-work term remains reserved in the parent rank, whether or not a
child is actually pushed. -/
theorem dfsStateWork_advance_head_decreases
    (radius : ℕ) (weights : List ℤ)
    (frame : DFSOperationalFrame) (rest : List DFSOperationalFrame)
    (path : List ℤ)
    (hindex : frame.index < weights.length)
    (hcursorLower : -(radius : ℤ) ≤ frame.nextCoefficient)
    (hcursorUpper : frame.nextCoefficient ≤ (radius : ℤ)) :
    dfsStateWork radius weights
        (operationalAdvance ⟨frame :: rest, path⟩) <
      dfsStateWork radius weights ⟨frame :: rest, path⟩ := by
  simp only [dfsStateWork, operationalAdvance, advanceOperationalFrames,
    List.map_cons, List.sum_cons]
  rw [dfsFrameRank_cursor_decomposition
    radius weights frame hindex hcursorLower hcursorUpper]
  simp only [dfsFrameRank_after_advance]
  omega

/-- Pushing a child transfers exactly the child-work term already reserved
by its parent. The global rank therefore drops by one, not merely by a
lexicographic or frame-count argument. -/
theorem dfsStateWork_push_child_head_decreases
    (radius : ℕ) (weights : List ℤ)
    (parent child : DFSOperationalFrame) (rest : List DFSOperationalFrame)
    (path : List ℤ) (coefficient : ℤ)
    (hparentIndex : parent.index < weights.length)
    (hparentCursorLower : -(radius : ℤ) ≤ parent.nextCoefficient)
    (hparentCursorUpper : parent.nextCoefficient ≤ (radius : ℤ))
    (hchildIndex : child.index = parent.index + 1)
    (hchildCursor : child.nextCoefficient = -(radius : ℤ)) :
    dfsStateWork radius weights
        (operationalPushChild ⟨parent :: rest, path⟩ child coefficient) <
      dfsStateWork radius weights ⟨parent :: rest, path⟩ := by
  simp only [dfsStateWork, operationalPushChild, advanceOperationalFrames,
    List.map_cons, List.sum_cons]
  rw [dfsFrameRank_child_initial radius weights parent child
    hchildIndex hchildCursor]
  rw [dfsFrameRank_cursor_decomposition
    radius weights parent hparentIndex
    hparentCursorLower hparentCursorUpper]
  simp only [dfsFrameRank_after_advance]
  omega

/-- Popping an exhausted non-root child consumes its final unit of work. -/
theorem dfsStateWork_pop_child_head_decreases
    (radius : ℕ) (weights : List ℤ)
    (child parent : DFSOperationalFrame) (rest : List DFSOperationalFrame)
    (path : List ℤ)
    (hchildIndex : child.index < weights.length)
    (hchildCursor : child.nextCoefficient = (radius : ℤ) + 1) :
    dfsStateWork radius weights
        (operationalPop ⟨child :: parent :: rest, path⟩) <
      dfsStateWork radius weights ⟨child :: parent :: rest, path⟩ := by
  simp only [dfsStateWork, operationalPop, List.drop, List.map_cons,
    List.sum_cons]
  rw [dfsFrameRank_exhausted radius weights child
    hchildIndex hchildCursor]
  omega

#print axioms dfsStateWork_advance_head_decreases
#print axioms dfsStateWork_push_child_head_decreases
#print axioms dfsStateWork_pop_child_head_decreases

end AksiLatticeFormal


namespace AksiLatticeFormal

/-! ## A3 termination measure — root exhaustion and transition-level decrease -/

/-- Removing the exhausted root consumes its final unit of reserved work.
The invariant supplies the in-range index and the cursor upper bound. -/
theorem dfsStateWork_root_exhaustion_decreases
    (radius : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (state next : DFSOperationalState)
    (hinv : DFSOperationalStateInvariantWithIndexBound
      radius weights scale moduli state)
    (hevent : DFSRootExhaustion radius state next) :
    dfsStateWork radius weights next <
      dfsStateWork radius weights state := by
  cases hevent with
  | exhausted root hframes hcursor =>
      have hindex : root.index < weights.length :=
        hinv.2 root (by simp [hframes])
      rcases hinv.1 with
        ⟨_hweights, _hnodup, _hmatch, _hshape, hcursorBounds,
          _hparent, _hprovenance, _hpruning, _hpath, _hbounded⟩
      have hcursorBound := hcursorBounds root (by simp [hframes])
      have hcursorEq : root.nextCoefficient = (radius : ℤ) + 1 := by
        omega
      have hrank := dfsFrameRank_exhausted radius weights root
        hindex hcursorEq
      simp [dfsStateWork, operationalRootPop, hframes, hrank]

/-- Every ordinary DFS transition strictly decreases the global remaining
work measure, provided its source satisfies the operational invariant and
the frame-index bound. -/
theorem dfsStateWork_strictly_decreases_on_step
    (radius : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    {state next : DFSOperationalState}
    (hinv : DFSOperationalStateInvariantWithIndexBound
      radius weights scale moduli state)
    (hstep : DFSStep radius weights moduli state next) :
    dfsStateWork radius weights next <
      dfsStateWork radius weights state := by
  cases hstep with
  | advance frame rest weight hframes hcursor hweight hnotPush hnotSuccess =>
      cases state with
      | mk frames path =>
          simp at hframes
          subst frames
          have hindex : frame.index < weights.length :=
            hinv.2 frame (by simp)
          rcases hinv.1 with
            ⟨_hweights, _hnodup, _hmatch, _hshape, hcursorBounds,
              _hparent, _hprovenance, _hpruning, _hpath, _hbounded⟩
          have hcursorLower := (hcursorBounds frame (by simp)).1
          simpa [operationalAdvance] using
            dfsStateWork_advance_head_decreases
              radius weights frame rest path hindex hcursorLower hcursor
  | push parent child rest coefficient weight hframes hcursor
      hcoefficient hweight hindex hsum hchildCursor hcandidates
      hnonterminal hviable =>
      cases state with
      | mk frames path =>
          simp at hframes
          subst frames
          have hparentIndex : parent.index < weights.length :=
            hinv.2 parent (by simp)
          rcases hinv.1 with
            ⟨_hweights, _hnodup, _hmatch, _hshape, hcursorBounds,
              _hparent, _hprovenance, _hpruning, _hpath, _hbounded⟩
          have hparentCursorLower :=
            (hcursorBounds parent (by simp)).1
          simpa [operationalPushChild] using
            dfsStateWork_push_child_head_decreases
              radius weights parent child rest path coefficient
              hparentIndex hparentCursorLower hcursor
              hindex hchildCursor
  | pop child parent rest hframes hcursor =>
      cases state with
      | mk frames path =>
          simp at hframes
          subst frames
          have hchildIndex : child.index < weights.length :=
            hinv.2 child (by simp)
          simpa [operationalPop] using
            dfsStateWork_pop_child_head_decreases
              radius weights child parent rest path
              hchildIndex hcursor

#print axioms dfsStateWork_root_exhaustion_decreases
#print axioms dfsStateWork_strictly_decreases_on_step

end AksiLatticeFormal


namespace AksiLatticeFormal

/-! ## A4 — well-founded operational progress -/

/-- Progress is oriented from successor to predecessor for well-founded induction.
Only invariant states are allowed as sources. -/
def DFSProgress (r : ℕ) (weights : List ℤ) (scale : ℤ)
    (moduli : List ℕ) (next state : DFSOperationalState) : Prop :=
  DFSOperationalStateInvariantWithIndexBound r weights scale moduli state ∧
    (DFSStep r weights moduli state next ∨ DFSRootExhaustion r state next)

theorem dfs_progress_decreases
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    {next state : DFSOperationalState}
    (h : DFSProgress r weights scale moduli next state) :
    dfsStateWork r weights next < dfsStateWork r weights state := by
  rcases h with ⟨hi, hs | hr⟩
  · exact dfsStateWork_strictly_decreases_on_step r weights scale moduli hi hs
  · exact dfsStateWork_root_exhaustion_decreases r weights scale moduli
      state next hi hr

theorem dfs_progress_wellFounded
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ) :
    WellFounded (DFSProgress r weights scale moduli) := by
  exact (measure (dfsStateWork r weights)).wf.mono
    (fun _ _ h => dfs_progress_decreases r weights scale moduli h)

/-- Prepending one ordinary step to a finite operational trace. -/
theorem dfs_reachable_prepend
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {a b c : DFSOperationalState}
    (hab : DFSStep r weights moduli a b)
    (hbc : DFSReachable r weights moduli b c) :
    DFSReachable r weights moduli a c := by
  induction hbc with
  | refl => exact DFSReachable.step (DFSReachable.refl) hab
  | step h hs ih => exact DFSReachable.step ih hs

theorem dfs_step_keeps_live
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {state next : DFSOperationalState}
    (h : DFSStep r weights moduli state next) :
    next.frames ≠ [] := by
  cases h with
  | advance frame rest weight hf hc hw hp ht =>
      simp [operationalAdvance, hf, advanceOperationalFrames]
  | push parent child rest coefficient weight hf hc hco hw hi hs hcc hca hn hv =>
      simp [operationalPushChild]
  | pop child parent rest hf hc =>
      simp [operationalPop, hf]

/-- From a live invariant state, a finite sequence of ordinary steps reaches
success or a state at which root exhaustion is enabled. -/
theorem dfs_execution_terminates
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (state : DFSOperationalState)
    (hi : DFSOperationalStateInvariantWithIndexBound r weights scale moduli state)
    (hlive : state.frames ≠ []) :
    ∃ finalState, DFSReachable r weights moduli state finalState ∧
      (DFSTerminalSuccess r weights moduli finalState ∨
       ∃ emptyState, DFSRootExhaustion r finalState emptyState) := by
  classical
  induction state using (dfs_progress_wellFounded r weights scale moduli).induction with
  | h state ih =>
    rcases dfs_live_state_has_exact_next_event r weights scale moduli
        hmoduli hi hlive with hf | ht | hp | hr
    · rcases hf with ⟨next, hs, _⟩
      have hnext : DFSOperationalStateInvariantWithIndexBound
          r weights scale moduli next :=
        ⟨dfs_step_preserves_invariant r weights scale moduli hmoduli hi.1 hs,
         dfs_step_preserves_frame_index_bound r weights moduli hi.2 hs⟩
      obtain ⟨t, hrt, ht⟩ := ih next ⟨hi, Or.inl hs⟩ hnext
        (dfs_step_keeps_live r weights moduli hs)
      exact ⟨t, dfs_reachable_prepend r weights moduli hs hrt, ht⟩
    · exact ⟨state, DFSReachable.refl, Or.inl ht⟩
    · rcases hp with ⟨next, hs, _⟩
      have hnext : DFSOperationalStateInvariantWithIndexBound
          r weights scale moduli next :=
        ⟨dfs_step_preserves_invariant r weights scale moduli hmoduli hi.1 hs,
         dfs_step_preserves_frame_index_bound r weights moduli hi.2 hs⟩
      obtain ⟨t, hrt, ht⟩ := ih next ⟨hi, Or.inl hs⟩ hnext
        (dfs_step_keeps_live r weights moduli hs)
      exact ⟨t, dfs_reachable_prepend r weights moduli hs hrt, ht⟩
    · exact ⟨state, DFSReachable.refl, Or.inr hr⟩

#print axioms dfs_progress_decreases
#print axioms dfs_progress_wellFounded
#print axioms dfs_reachable_prepend
#print axioms dfs_step_keeps_live
#print axioms dfs_execution_terminates


/-!
## Explicit operational machine for Python's suffix-capacity loop

This machine records the list, radius, remaining cursor, and concrete table.
A transition uses bounded indexed reads for both the current weight and the
right-neighbor cell, then performs one persistent-list update at the current
index. This is an abstract operational model; it does not claim CPython
interpreter or AST refinement.
-/

/-- One state of the right-to-left suffix-capacity loop. The field next is
the number of unprocessed weights; the next index is next - 1. -/
structure PythonSuffixCapacityMachine where
  weights : List ℤ
  radius : ℤ
  next : ℕ
  table : List ℤ
  next_le_weights : next ≤ weights.length
  table_length : table.length = weights.length + 1

/-- Initial machine state: Python's zero-filled allocation, with every
weight still unprocessed. -/
def pythonSuffixCapacityMachineInitial
    (radius : ℤ) (weights : List ℤ) :
    PythonSuffixCapacityMachine :=
  { weights := weights
    radius := radius
    next := weights.length
    table := pythonSuffixCapacityInitialTable weights.length
    next_le_weights := le_rfl
    table_length := by simp [pythonSuffixCapacityInitialTable] }

/-- The operational table is exactly the cursor-indexed mathematical
suffix state. -/
def PythonSuffixCapacityMachineMatches
    (m : PythonSuffixCapacityMachine) : Prop :=
  m.table = pythonSuffixCapacityLoopState m.radius m.weights m.next

/-- The allocated machine starts in the specified all-zero loop state. -/
theorem python_suffix_capacity_machine_initial_matches
    (radius : ℤ) (weights : List ℤ) :
    PythonSuffixCapacityMachineMatches
      (pythonSuffixCapacityMachineInitial radius weights) := by
  exact (python_suffix_capacity_loop_state_initial radius weights).symm

/-- Execute one explicit read-compute-write iteration. Both indexed reads
are justified by local bounds before they are performed. -/
def pythonSuffixCapacityMachineStep
    (m : PythonSuffixCapacityMachine) (hnext : 0 < m.next) :
    PythonSuffixCapacityMachine := by
  let i := m.next - 1
  have hbound := m.next_le_weights
  have hi : i < m.weights.length := by
    dsimp [i]
    omega
  have hright : i + 1 < m.table.length := by
    rw [m.table_length]
    dsimp [i]
    omega
  exact
    { weights := m.weights
      radius := m.radius
      next := i
      table :=
        m.table.set i
          (m.radius * |m.weights[i]| + m.table[i + 1])
      next_le_weights := by
        dsimp [i]
        omega
      table_length := by
        simp [m.table_length] }

/-- Transport a bounded read and its enclosing update together. The bounds
are quantified independently so equality elimination occurs before the read. -/
private theorem capacity_set_transport
    (a b : List ℤ) (i k : ℕ) (v : ℤ)
    (ha : k < a.length) (hb : k < b.length) (h : a = b) :
    a.set i (v + a[k]'ha) = b.set i (v + b[k]'hb) := by
  subst b
  rfl

/-- One machine transition preserves the cursor-indexed suffix-table
specification. The right-neighbor read is in bounds by the table-length
invariant; no default-valued read is used by the machine. -/
theorem python_suffix_capacity_machine_step_matches
    (m : PythonSuffixCapacityMachine)
    (hnext : 0 < m.next)
    (hmatch : PythonSuffixCapacityMachineMatches m) :
    PythonSuffixCapacityMachineMatches
      (pythonSuffixCapacityMachineStep m hnext) := by
  let i := m.next - 1
  have hbound := m.next_le_weights
  have hi : i < m.weights.length := by
    dsimp [i]
    omega
  have hright : i + 1 < m.table.length := by
    rw [m.table_length]
    dsimp [i]
    omega
  have hnextEq : m.next = i + 1 := by
    dsimp [i]
    omega
  have hrightSpec :
      i + 1 <
        (pythonSuffixCapacityLoopState m.radius m.weights (i + 1)).length := by
    rw [hmatch, hnextEq] at hright
    exact hright
  have hstep :=
    python_suffix_capacity_loop_state_indexed_iteration_of_cursor
      m.radius m.weights i hi
  change
    (m.table.set i (m.radius * |m.weights[i]| + m.table[i + 1])) =
      pythonSuffixCapacityLoopState m.radius m.weights i
  change m.table = pythonSuffixCapacityLoopState m.radius m.weights m.next at hmatch
  have heq : m.table = pythonSuffixCapacityLoopState m.radius m.weights (i + 1) :=
    hmatch.trans (congrArg (pythonSuffixCapacityLoopState m.radius m.weights) hnextEq)
  have hread :
      (pythonSuffixCapacityLoopState m.radius m.weights (i + 1))[i + 1]'hrightSpec =
        ((pythonSuffixCapacityLoopState m.radius m.weights (i + 1))[i + 1]?).getD 0 := by
    simp [List.getElem?_eq_getElem hrightSpec]
  calc
    m.table.set i (m.radius * |m.weights[i]| + m.table[i + 1]) =
        (pythonSuffixCapacityLoopState m.radius m.weights (i + 1)).set i
          (m.radius * |m.weights[i]| +
            (pythonSuffixCapacityLoopState m.radius m.weights (i + 1))[i + 1]'hrightSpec) :=
      capacity_set_transport _ _ _ _ _ hright hrightSpec heq
    _ = _ := by
      rw [hread]
      exact hstep

/-- The machine's right-to-left cursor is strictly decreased by one
successful transition. -/
theorem python_suffix_capacity_machine_step_next
    (m : PythonSuffixCapacityMachine) (hnext : 0 < m.next) :
    (pythonSuffixCapacityMachineStep m hnext).next = m.next - 1 := by
  rfl


/-!
## Complete finite execution of the explicit suffix-capacity machine

The fuel-bounded runner repeatedly invokes the concrete read-compute-write
transition. Its fuel is a proof-relevant upper bound on the remaining cursor;
the cursor theorem proves that every recursive call consumes exactly one unit.
-/

/-- Execute at most `fuel` concrete machine transitions, stopping when the
right-to-left cursor reaches zero. -/
def pythonSuffixCapacityMachineRun
    (fuel : ℕ) (m : PythonSuffixCapacityMachine) :
    PythonSuffixCapacityMachine :=
  match fuel with
  | 0 => m
  | fuel + 1 =>
      if hnext : 0 < m.next then
        pythonSuffixCapacityMachineRun fuel
          (pythonSuffixCapacityMachineStep m hnext)
      else m

/-- A run with enough fuel terminates at cursor zero. -/
theorem python_suffix_capacity_machine_run_next_zero
    (fuel : ℕ) (m : PythonSuffixCapacityMachine)
    (hfuel : m.next ≤ fuel) :
    (pythonSuffixCapacityMachineRun fuel m).next = 0 := by
  induction fuel generalizing m with
  | zero =>
      have hzero : m.next = 0 := by omega
      simp [pythonSuffixCapacityMachineRun, hzero]
  | succ fuel ih =>
      by_cases hnext : 0 < m.next
      · simp [pythonSuffixCapacityMachineRun, hnext]
        apply ih
        rw [python_suffix_capacity_machine_step_next]
        omega
      · have hzero : m.next = 0 := by omega
        simp [pythonSuffixCapacityMachineRun, hzero]

/-- Every intermediate result of a sufficiently fueled concrete machine
run remains equal to the cursor-indexed suffix-capacity specification. -/
theorem python_suffix_capacity_machine_run_matches
    (fuel : ℕ) (m : PythonSuffixCapacityMachine)
    (hfuel : m.next ≤ fuel)
    (hmatch : PythonSuffixCapacityMachineMatches m) :
    PythonSuffixCapacityMachineMatches
      (pythonSuffixCapacityMachineRun fuel m) := by
  induction fuel generalizing m with
  | zero =>
      exact hmatch
  | succ fuel ih =>
      by_cases hnext : 0 < m.next
      · simp [pythonSuffixCapacityMachineRun, hnext]
        apply ih
        · rw [python_suffix_capacity_machine_step_next]
          omega
        · exact python_suffix_capacity_machine_step_matches m hnext hmatch
      · simpa [pythonSuffixCapacityMachineRun, hnext] using hmatch

/-- The runner does not change the machine's fixed radius or weights. -/
theorem python_suffix_capacity_machine_run_parameters
    (fuel : ℕ) (m : PythonSuffixCapacityMachine) :
    (pythonSuffixCapacityMachineRun fuel m).radius = m.radius ∧
      (pythonSuffixCapacityMachineRun fuel m).weights = m.weights := by
  induction fuel generalizing m with
  | zero => simp [pythonSuffixCapacityMachineRun]
  | succ fuel ih =>
      by_cases hnext : 0 < m.next
      · simp [pythonSuffixCapacityMachineRun, hnext, ih,
          pythonSuffixCapacityMachineStep]
      · simp [pythonSuffixCapacityMachineRun, hnext]

/-- End-to-end correctness of the explicit right-to-left capacity machine:
starting from its allocated zero table, a finite run reaches cursor zero
and its concrete final table equals the recursive suffix-capacity table. -/
theorem python_suffix_capacity_machine_complete
    (radius : ℤ) (weights : List ℤ) :
    let finalState :=
      pythonSuffixCapacityMachineRun weights.length
        (pythonSuffixCapacityMachineInitial radius weights)
    finalState.next = 0 ∧
      finalState.table = pythonSuffixCapacityTable radius weights := by
  dsimp
  have hinitial :=
    python_suffix_capacity_machine_initial_matches radius weights
  have hfinal :=
    python_suffix_capacity_machine_run_matches
      weights.length (pythonSuffixCapacityMachineInitial radius weights)
      le_rfl hinitial
  have hzero :=
    python_suffix_capacity_machine_run_next_zero
      weights.length (pythonSuffixCapacityMachineInitial radius weights)
      le_rfl
  obtain ⟨hradius, hweights⟩ :=
    python_suffix_capacity_machine_run_parameters
      weights.length (pythonSuffixCapacityMachineInitial radius weights)
  constructor
  · exact hzero
  · rw [hfinal, hradius, hweights, hzero]
    exact python_suffix_capacity_loop_state_terminal radius weights

#print axioms python_suffix_capacity_machine_run_next_zero
#print axioms python_suffix_capacity_machine_run_matches
#print axioms python_suffix_capacity_machine_complete



/-!
## Source-level loop bridge for Python `_suffix_capacity`

The Python source uses `range(len(weights) - 1, -1, -1)`.  The index
function below is its mathematical iteration-order denotation: iteration
zero selects the final list cell, and each later iteration selects the
immediately preceding cell.  The source-write function records the exact
read/compute/replace expression from the Python loop.  This is a proof about
the source-level list algorithm under mathematical integer/list semantics;
it is not a theorem about CPython bytecode or interpreter execution.
-/

/-- Zero-based iteration number mapped to the corresponding descending
Python range index. -/
def pythonSuffixCapacitySourceRangeIndex (length iteration : ℕ) : ℕ :=
  length - (iteration + 1)

/-- The first element of `range(length - 1, -1, -1)` is `length - 1`. -/
theorem python_suffix_capacity_source_range_first (length : ℕ) :
    pythonSuffixCapacitySourceRangeIndex length 0 = length - 1 := by
  simp [pythonSuffixCapacitySourceRangeIndex]

/-- Every index selected by the descending range is in bounds. -/
theorem python_suffix_capacity_source_range_index_bound
    (length iteration : ℕ) (hiteration : iteration < length) :
    pythonSuffixCapacitySourceRangeIndex length iteration < length := by
  change length - (iteration + 1) < length
  exact Nat.sub_lt (by omega) (by omega)

/-- Consecutive iterations of the descending range select adjacent cells,
moving strictly from right to left. -/
theorem python_suffix_capacity_source_range_descends
    (length iteration : ℕ) (hiteration : iteration + 1 < length) :
    pythonSuffixCapacitySourceRangeIndex length (iteration + 1) + 1 =
      pythonSuffixCapacitySourceRangeIndex length iteration := by
  change length - ((iteration + 1) + 1) + 1 = length - (iteration + 1)
  omega

/-- The descending range visits every valid list index exactly once:
the iteration number corresponding to index `i` is `length - (i + 1)`. -/
theorem python_suffix_capacity_source_range_covers
    (length index : ℕ) (hindex : index < length) :
    ∃ iteration, iteration < length ∧
      pythonSuffixCapacitySourceRangeIndex length iteration = index := by
  refine ⟨length - (index + 1), ?_, ?_⟩
  · omega
  · simp [pythonSuffixCapacitySourceRangeIndex]
    omega

/-- One source-level iteration of Python's capacity loop.  It reads
`weights[i]` and `table[i+1]`, computes
`radius * abs(weights[i]) + table[i+1]`, and replaces `table[i]`.
The out-of-range branch is inert, matching the finite range guard. -/
def pythonSuffixCapacitySourceWrite
    (radius : ℤ) (weights : List ℤ) (iteration : ℕ)
    (table : List ℤ) : List ℤ :=
  if hiteration : iteration < weights.length then
    let i := pythonSuffixCapacitySourceRangeIndex weights.length iteration
    table.set i
      (radius * |weights[i]'(by
        change weights.length - (iteration + 1) < weights.length
        exact Nat.sub_lt (by omega) (by omega))| + ((table[i + 1]?).getD 0))
  else
    table

/-- The indexed source-loop model performs exactly the source write at the
index selected by the corresponding descending-range iteration. -/
theorem python_suffix_capacity_source_indexed_step
    (radius : ℤ) (weights : List ℤ) (iteration : ℕ)
    (hiteration : iteration < weights.length) :
    pythonSuffixCapacityIndexedRun radius weights (iteration + 1) =
      pythonSuffixCapacitySourceWrite radius weights iteration
        (pythonSuffixCapacityIndexedRun radius weights iteration) := by
  simp [pythonSuffixCapacityIndexedRun, pythonSuffixCapacitySourceWrite,
    pythonSuffixCapacitySourceRangeIndex, hiteration]

/-- The explicit machine runner preserves the cursor-indexed loop
specification after any number of steps, including partial runs. -/
theorem python_suffix_capacity_machine_run_matches_any
    (fuel : ℕ) (m : PythonSuffixCapacityMachine)
    (hmatch : PythonSuffixCapacityMachineMatches m) :
    PythonSuffixCapacityMachineMatches
      (pythonSuffixCapacityMachineRun fuel m) := by
  induction fuel generalizing m with
  | zero =>
      exact hmatch
  | succ fuel ih =>
      by_cases hnext : 0 < m.next
      · simp [pythonSuffixCapacityMachineRun, hnext]
        exact ih (pythonSuffixCapacityMachineStep m hnext)
          (python_suffix_capacity_machine_step_matches m hnext hmatch)
      · simpa [pythonSuffixCapacityMachineRun, hnext] using hmatch

/-- As long as the initial cursor contains at least `fuel` cells, the
machine runner consumes exactly `fuel` cells from that cursor. -/
theorem python_suffix_capacity_machine_run_next_subtract
    (fuel : ℕ) (m : PythonSuffixCapacityMachine)
    (hfuel : fuel ≤ m.next) :
    (pythonSuffixCapacityMachineRun fuel m).next = m.next - fuel := by
  induction fuel generalizing m with
  | zero =>
      simp [pythonSuffixCapacityMachineRun]
  | succ fuel ih =>
      have hnext : 0 < m.next := by omega
      have hremaining :
          fuel ≤ (pythonSuffixCapacityMachineStep m hnext).next := by
        rw [python_suffix_capacity_machine_step_next]
        omega
      simp [pythonSuffixCapacityMachineRun, hnext]
      rw [ih (pythonSuffixCapacityMachineStep m hnext) hremaining]
      rw [python_suffix_capacity_machine_step_next]
      omega

/-- Main source-to-machine refinement theorem for the capacity loop.
After every valid prefix of the Python descending range, the concrete
source-level list state equals the table of the independently defined
read/compute/write machine after the same number of iterations. -/
theorem python_suffix_capacity_source_loop_refines_lean
    (radius : ℤ) (weights : List ℤ) (iterations : ℕ)
    (hiterations : iterations ≤ weights.length) :
    pythonSuffixCapacityIndexedRun radius weights iterations =
      (pythonSuffixCapacityMachineRun iterations
        (pythonSuffixCapacityMachineInitial radius weights)).table := by
  have hsource :=
    python_suffix_capacity_indexed_run_eq_loop_state
      radius weights iterations hiterations
  have hmachine :=
    python_suffix_capacity_machine_run_matches_any iterations
      (pythonSuffixCapacityMachineInitial radius weights)
      (python_suffix_capacity_machine_initial_matches radius weights)
  have hcursor :=
    python_suffix_capacity_machine_run_next_subtract iterations
      (pythonSuffixCapacityMachineInitial radius weights) (by
        simpa [pythonSuffixCapacityMachineInitial] using hiterations)
  have hcursor' :
      (pythonSuffixCapacityMachineRun iterations
        (pythonSuffixCapacityMachineInitial radius weights)).next =
          weights.length - iterations := by
    simpa [pythonSuffixCapacityMachineInitial] using hcursor
  unfold PythonSuffixCapacityMachineMatches at hmachine
  rw [hcursor'] at hmachine
  obtain ⟨hradius, hweights⟩ :=
    python_suffix_capacity_machine_run_parameters iterations
      (pythonSuffixCapacityMachineInitial radius weights)
  rw [hradius, hweights] at hmachine
  rw [hsource]
  exact hmachine.symm


/-- Distinct iterations of the descending range cannot select the same
list index. Together with coverage and the adjacent-step theorem, this
establishes that the range enumerates every valid index exactly once. -/
theorem python_suffix_capacity_source_range_injective
    (length first second : ℕ)
    (hfirst : first < length) (hsecond : second < length)
    (heq : pythonSuffixCapacitySourceRangeIndex length first =
      pythonSuffixCapacitySourceRangeIndex length second) :
    first = second := by
  change length - (first + 1) = length - (second + 1) at heq
  omega

/-- The source-loop table retains the Python allocation length at every
valid iteration prefix. This is obtained through the source-to-machine
refinement and the machine's structural length invariant. -/
theorem python_suffix_capacity_source_table_length
    (radius : ℤ) (weights : List ℤ) (iterations : ℕ)
    (hiterations : iterations ≤ weights.length) :
    (pythonSuffixCapacityIndexedRun radius weights iterations).length =
      weights.length + 1 := by
  rw [python_suffix_capacity_source_loop_refines_lean
    radius weights iterations hiterations]
  have hmachineLength :=
    (pythonSuffixCapacityMachineRun iterations
      (pythonSuffixCapacityMachineInitial radius weights)).table_length
  have hparameters :=
    python_suffix_capacity_machine_run_parameters iterations
      (pythonSuffixCapacityMachineInitial radius weights)
  have hweights :
      (pythonSuffixCapacityMachineRun iterations
        (pythonSuffixCapacityMachineInitial radius weights)).weights = weights :=
    hparameters.2
  rw [hweights] at hmachineLength
  exact hmachineLength

/-- The Python source loop's right-neighbor read is always in bounds:
the descending index is valid and the allocated table has length n+1. -/
theorem python_suffix_capacity_source_right_read_in_bounds
    (radius : ℤ) (weights : List ℤ) (iteration : ℕ)
    (hiteration : iteration < weights.length) :
    pythonSuffixCapacitySourceRangeIndex weights.length iteration + 1 <
      (pythonSuffixCapacityIndexedRun radius weights iteration).length := by
  rw [python_suffix_capacity_source_table_length radius weights iteration
    (by omega)]
  have hi :=
    python_suffix_capacity_source_range_index_bound
      weights.length iteration hiteration
  omega

/-- With the source table's length invariant, the defaulted optional read
used in the total Lean encoding is exactly Python's direct `table[i+1]`
read; the fallback value is unreachable. -/
theorem python_suffix_capacity_source_write_uses_direct_right_read
    (radius : ℤ) (weights : List ℤ) (iteration : ℕ)
    (table : List ℤ)
    (hiteration : iteration < weights.length)
    (htable : table.length = weights.length + 1) :
    pythonSuffixCapacitySourceWrite radius weights iteration table =
      let i := pythonSuffixCapacitySourceRangeIndex weights.length iteration
      table.set i
        (radius * |weights[i]'(by
          change weights.length - (iteration + 1) < weights.length
          exact Nat.sub_lt (by omega) (by omega))| +
          table[i + 1]'(by
            have hi :=
              python_suffix_capacity_source_range_index_bound
                weights.length iteration hiteration
            rw [htable]
            omega)) := by
  unfold pythonSuffixCapacitySourceWrite
  rw [dite_eq_left hiteration]
  let i := pythonSuffixCapacitySourceRangeIndex weights.length iteration
  have hright : i + 1 < table.length := by
    rw [htable]
    have hi :=
      python_suffix_capacity_source_range_index_bound
        weights.length iteration hiteration
    omega
  simp [i, List.getElem?_eq_getElem hright]


/-- End-to-end source refinement at loop completion.  The source-level
indexed execution and the explicit read/compute/write machine have the same
final table; the machine cursor is zero and that table is the recursive
suffix-capacity specification.  This packages the partial-run refinement
and machine-completeness results into one terminal correctness statement. -/
theorem python_suffix_capacity_source_loop_final_refinement
    (radius : ℤ) (weights : List ℤ) :
    pythonSuffixCapacityIndexedRun radius weights weights.length =
        (pythonSuffixCapacityMachineRun weights.length
          (pythonSuffixCapacityMachineInitial radius weights)).table ∧
      (pythonSuffixCapacityMachineRun weights.length
        (pythonSuffixCapacityMachineInitial radius weights)).next = 0 ∧
      (pythonSuffixCapacityMachineRun weights.length
        (pythonSuffixCapacityMachineInitial radius weights)).table =
          pythonSuffixCapacityTable radius weights := by
  constructor
  · exact python_suffix_capacity_source_loop_refines_lean
      radius weights weights.length le_rfl
  · exact python_suffix_capacity_machine_complete radius weights


/-- The empty-input boundary case agrees across the source-loop model,
the concrete machine, and the mathematical table: the loop performs no
writes and returns the single terminal zero cell. -/
theorem python_suffix_capacity_source_empty_input
    (radius : ℤ) :
    pythonSuffixCapacityIndexedRun radius [] 0 = [0] ∧
      (pythonSuffixCapacityMachineRun 0
        (pythonSuffixCapacityMachineInitial radius [])).next = 0 ∧
      (pythonSuffixCapacityMachineRun 0
        (pythonSuffixCapacityMachineInitial radius [])).table = [0] ∧
      pythonSuffixCapacityTable radius [] = [0] := by
  simp [pythonSuffixCapacityIndexedRun, pythonSuffixCapacityInitialTable,
    pythonSuffixCapacityMachineRun, pythonSuffixCapacityMachineInitial,
    pythonSuffixCapacityTable]

#print axioms python_suffix_capacity_source_empty_input

#print axioms python_suffix_capacity_source_loop_final_refinement

#print axioms python_suffix_capacity_source_range_covers
#print axioms python_suffix_capacity_source_indexed_step
#print axioms python_suffix_capacity_source_loop_refines_lean


/-!
## Explicit source-state semantics for Python `_suffix_capacity`

The source-level model is now exposed as a state and a transition relation,
separate from the operational Capacity Machine.  The iteration counter is
the number of completed descending-range writes; the table is the mutable
Python list represented persistently.  The transition relation preserves
the source parameters, advances the iteration counter once, and performs
the exact source read/compute/write operation.
-/

/-- Source-level state of Python's descending suffix-capacity loop. -/
structure PythonSuffixCapacitySourceState where
  radius : ℤ
  weights : List ℤ
  iterations : ℕ
  table : List ℤ

/-- One valid source-level loop transition. -/
def PythonSuffixCapacitySourceStep
    (before after : PythonSuffixCapacitySourceState) : Prop :=
  before.iterations < before.weights.length ∧
  after.radius = before.radius ∧
  after.weights = before.weights ∧
  after.iterations = before.iterations + 1 ∧
  after.table =
    pythonSuffixCapacitySourceWrite before.radius before.weights
      before.iterations before.table

/-- The source state after exactly `iterations` descending-range writes. -/
def pythonSuffixCapacitySourceStateAt
    (radius : ℤ) (weights : List ℤ) (iterations : ℕ) :
    PythonSuffixCapacitySourceState :=
  { radius := radius
    weights := weights
    iterations := iterations
    table := pythonSuffixCapacityIndexedRun radius weights iterations }

/-- Initial source state: zero completed iterations and Python's zero table. -/
def pythonSuffixCapacitySourceInitialState
    (radius : ℤ) (weights : List ℤ) : PythonSuffixCapacitySourceState :=
  pythonSuffixCapacitySourceStateAt radius weights 0

/-- The explicit source initial state is exactly `[0] * (n + 1)`. -/
theorem python_suffix_capacity_source_initial_state
    (radius : ℤ) (weights : List ℤ) :
    pythonSuffixCapacitySourceInitialState radius weights =
      { radius := radius
        weights := weights
        iterations := 0
        table := pythonSuffixCapacityInitialTable weights.length } := by
  rfl

/-- Every valid source iteration is one transition in the explicit source
state relation.  The table update is the source-level read/compute/write
function, not the Capacity Machine transition. -/
theorem python_suffix_capacity_source_state_at_step
    (radius : ℤ) (weights : List ℤ) (iterations : ℕ)
    (hiterations : iterations < weights.length) :
    PythonSuffixCapacitySourceStep
      (pythonSuffixCapacitySourceStateAt radius weights iterations)
      (pythonSuffixCapacitySourceStateAt radius weights (iterations + 1)) := by
  refine ⟨hiterations, rfl, rfl, rfl, ?_⟩
  exact python_suffix_capacity_source_indexed_step
    radius weights iterations hiterations

/-- The source transition relation is deterministic. -/
theorem python_suffix_capacity_source_step_deterministic
    {before after₁ after₂ : PythonSuffixCapacitySourceState}
    (h₁ : PythonSuffixCapacitySourceStep before after₁)
    (h₂ : PythonSuffixCapacitySourceStep before after₂) :
    after₁ = after₂ := by
  rcases h₁ with ⟨_, hr₁, hw₁, hi₁, ht₁⟩
  rcases h₂ with ⟨_, hr₂, hw₂, hi₂, ht₂⟩
  cases after₁
  cases after₂
  simp_all

/-- Each nonterminal source transition decreases the number of unprocessed
weights by exactly one.  This is the source loop's finite termination rank. -/
theorem python_suffix_capacity_source_step_decreases_remaining
    {before after : PythonSuffixCapacitySourceState}
    (hstep : PythonSuffixCapacitySourceStep before after) :
    after.weights.length - after.iterations <
      before.weights.length - before.iterations := by
  rcases hstep with ⟨hvalid, _, hweights, hiterations, _⟩
  rw [hweights, hiterations]
  omega

/-- Every source-state prefix retains the original Python allocation length. -/
theorem python_suffix_capacity_source_state_at_table_length
    (radius : ℤ) (weights : List ℤ) (iterations : ℕ)
    (hiterations : iterations ≤ weights.length) :
    (pythonSuffixCapacitySourceStateAt radius weights iterations).table.length =
      weights.length + 1 := by
  exact python_suffix_capacity_source_table_length
    radius weights iterations hiterations

/-- Every source-state prefix agrees with the independent operational
Capacity Machine after the same number of iterations. -/
theorem python_suffix_capacity_source_state_at_refines_machine
    (radius : ℤ) (weights : List ℤ) (iterations : ℕ)
    (hiterations : iterations ≤ weights.length) :
    (pythonSuffixCapacitySourceStateAt radius weights iterations).table =
      (pythonSuffixCapacityMachineRun iterations
        (pythonSuffixCapacityMachineInitial radius weights)).table := by
  exact python_suffix_capacity_source_loop_refines_lean
    radius weights iterations hiterations

/-- The source state at the end of the descending range has the complete
mathematical suffix-capacity table. -/
theorem python_suffix_capacity_source_state_at_terminal
    (radius : ℤ) (weights : List ℤ) :
    (pythonSuffixCapacitySourceStateAt radius weights weights.length).iterations =
        weights.length ∧
      (pythonSuffixCapacitySourceStateAt radius weights weights.length).table =
        pythonSuffixCapacityTable radius weights := by
  constructor
  · rfl
  · exact python_suffix_capacity_indexed_run_complete radius weights

/-- No source transition is possible after the descending range is exhausted. -/
theorem python_suffix_capacity_source_terminal_has_no_step
    (radius : ℤ) (weights : List ℤ) :
    ¬ ∃ after,
      PythonSuffixCapacitySourceStep
        (pythonSuffixCapacitySourceStateAt radius weights weights.length)
        after := by
  rintro ⟨after, hstep⟩
  have hfalse : weights.length < weights.length := by
    simpa [pythonSuffixCapacitySourceStateAt] using hstep.1
  exact (Nat.lt_irrefl _) hfalse

#print axioms python_suffix_capacity_source_state_at_step
#print axioms python_suffix_capacity_source_step_deterministic
#print axioms python_suffix_capacity_source_step_decreases_remaining
#print axioms python_suffix_capacity_source_state_at_terminal


/-!
## Exact mathematical meaning of suffix capacity

The interval bound above is not merely a loose upper estimate. For every
nonnegative integer radius and every finite integer weight list, the bound
is attained by choosing the extreme coefficient with the sign of each
weight. Thus the suffix capacity is exactly the maximum possible absolute
contribution over the full coefficient box.
-/

/-- Choose the extreme legal coefficient that makes each coordinate
contribute positively to the absolute capacity. -/
def capacityAttainingCoefficients
    (r : ℕ) (weights : List ℤ) : List ℤ :=
  weights.map (fun weight =>
    if 0 ≤ weight then (r : ℤ) else -(r : ℤ))

/-- The coefficient vector attaining capacity belongs to the complete
finite coefficient box with every coefficient in [-r,r]. -/
theorem capacity_attaining_coefficients_mem
    (r : ℕ) (weights : List ℤ) :
    capacityAttainingCoefficients r weights ∈
      boundedCoefficientLists r weights := by
  apply (bounded_coefficient_lists_iff_length_and_bounds
    r weights (capacityAttainingCoefficients r weights)).2
  constructor
  · simp [capacityAttainingCoefficients]
  · intro coefficient hmem
    rcases List.mem_map.mp (by
      simpa [capacityAttainingCoefficients] using hmem) with
      ⟨weight, hweight, rfl⟩
    by_cases hw : 0 ≤ weight
    · simp [hw]
    · simp [hw]

/-- The chosen legal coefficients realize the full sum of absolute
coordinate contributions, exactly equal to suffix capacity. -/
theorem list_weighted_sum_capacity_attaining_coefficients
    (r : ℕ) (weights : List ℤ) :
    listWeightedSum weights (capacityAttainingCoefficients r weights) =
      listSuffixCapacity (r : ℤ) weights := by
  induction weights with
  | nil =>
      simp [listWeightedSum, listSuffixCapacity]
  | cons weight weights ih =>
      change
        (if 0 ≤ weight then (r : ℤ) else -(r : ℤ)) * weight +
            listWeightedSum weights (capacityAttainingCoefficients r weights) =
          (r : ℤ) * |weight| + listSuffixCapacity (r : ℤ) weights
      rw [ih]
      by_cases hw : 0 ≤ weight
      · simp [hw, abs_of_nonneg hw]
      · have hw' : weight ≤ 0 := le_of_not_ge hw
        simp [hw, abs_of_nonpos hw']


/-- Capacity is nonnegative for every nonnegative radius. -/
theorem list_suffix_capacity_nonneg
    (r : ℕ) (weights : List ℤ) :
    0 ≤ listSuffixCapacity (r : ℤ) weights := by
  induction weights with
  | nil =>
      simp [listSuffixCapacity]
  | cons weight weights ih =>
      simp only [listSuffixCapacity]
      exact add_nonneg
        (mul_nonneg (Int.natCast_nonneg r) (abs_nonneg weight)) ih

/-- Exact maximum theorem: every legal bounded coefficient vector has
absolute contribution at most capacity, and an explicit legal vector
attains that bound. This establishes that listSuffixCapacity is the
maximum, not merely an upper bound. -/
theorem list_suffix_capacity_is_exact_maximum
    (r : ℕ) (weights : List ℤ) :
    (∀ coefficients ∈ boundedCoefficientLists r weights,
      |listWeightedSum weights coefficients| ≤
        listSuffixCapacity (r : ℤ) weights) ∧
    (∃ coefficients ∈ boundedCoefficientLists r weights,
      |listWeightedSum weights coefficients| =
        listSuffixCapacity (r : ℤ) weights) := by
  constructor
  · intro coefficients hcoeff
    exact abs_le.mpr
      (bounded_coefficient_list_suffix_capacity r weights coefficients hcoeff)
  · refine ⟨capacityAttainingCoefficients r weights,
      capacity_attaining_coefficients_mem r weights, ?_⟩
    rw [list_weighted_sum_capacity_attaining_coefficients]
    exact abs_of_nonneg (list_suffix_capacity_nonneg r weights)


/-!
## Transition relation and ranking function for the operational machine

The executable runner above is fuel-recursive. This relation exposes the
underlying one-step machine semantics directly, making its determinism,
strict ranking decrease, and terminal state explicit.
-/

/-- A successful operational transition of the Capacity Machine. -/
def PythonSuffixCapacityMachineTransition
    (before after : PythonSuffixCapacityMachine) : Prop :=
  ∃ hnext : 0 < before.next,
    after = pythonSuffixCapacityMachineStep before hnext

/-- The operational machine transition is deterministic. -/
theorem python_suffix_capacity_machine_transition_deterministic
    {before after₁ after₂ : PythonSuffixCapacityMachine}
    (h₁ : PythonSuffixCapacityMachineTransition before after₁)
    (h₂ : PythonSuffixCapacityMachineTransition before after₂) :
    after₁ = after₂ := by
  rcases h₁ with ⟨hnext₁, rfl⟩
  rcases h₂ with ⟨hnext₂, rfl⟩
  have hproof : hnext₁ = hnext₂ := Subsingleton.elim _ _
  subst hnext₂
  rfl

/-- Every nonterminal machine transition strictly decreases the natural
cursor rank. -/
theorem python_suffix_capacity_machine_transition_decreases
    {before after : PythonSuffixCapacityMachine}
    (hstep : PythonSuffixCapacityMachineTransition before after) :
    after.next < before.next := by
  rcases hstep with ⟨hnext, rfl⟩
  rw [python_suffix_capacity_machine_step_next]
  omega

/-- A machine state with cursor zero has no outgoing transition. -/
theorem python_suffix_capacity_machine_terminal_has_no_step
    (m : PythonSuffixCapacityMachine) (hzero : m.next = 0) :
    ¬ ∃ after, PythonSuffixCapacityMachineTransition m after := by
  rintro ⟨after, ⟨hnext, _⟩⟩
  omega

#print axioms list_suffix_capacity_is_exact_maximum
#print axioms python_suffix_capacity_machine_transition_deterministic
#print axioms python_suffix_capacity_machine_transition_decreases


/-!
## Mathematical consequences of exact suffix capacity
-/

/-- Capacity is monotone in the nonnegative radius. -/
theorem list_suffix_capacity_mono_radius
    (r₁ r₂ : ℕ) (weights : List ℤ) (hr : r₁ ≤ r₂) :
    listSuffixCapacity (r₁ : ℤ) weights ≤
      listSuffixCapacity (r₂ : ℤ) weights := by
  induction weights with
  | nil =>
      simp [listSuffixCapacity]
  | cons weight weights ih =>
      simp only [listSuffixCapacity]
      have hr' : (r₁ : ℤ) ≤ (r₂ : ℤ) := by
        exact_mod_cast hr
      exact add_le_add
        (mul_le_mul_of_nonneg_right hr' (abs_nonneg weight)) ih

/-- Adding a new head weight cannot decrease suffix capacity when the
radius is nonnegative. -/
theorem list_suffix_capacity_cons_ge_tail
    (r : ℕ) (weight : ℤ) (weights : List ℤ) :
    listSuffixCapacity (r : ℤ) weights ≤
      listSuffixCapacity (r : ℤ) (weight :: weights) := by
  have hterm : 0 ≤ (r : ℤ) * |weight| :=
    mul_nonneg (Int.natCast_nonneg r) (abs_nonneg weight)
  simp [listSuffixCapacity]
  omega

/-- Adding a nonzero head weight strictly increases suffix capacity when
the radius is positive. -/
theorem list_suffix_capacity_cons_gt_tail
    (r : ℕ) (weight : ℤ) (weights : List ℤ)
    (hr : 0 < r) (hweight : weight ≠ 0) :
    listSuffixCapacity (r : ℤ) weights <
      listSuffixCapacity (r : ℤ) (weight :: weights) := by
  have hr' : (0 : ℤ) < (r : ℤ) := by
    exact_mod_cast hr
  have hw' : (0 : ℤ) < |weight| := abs_pos.mpr hweight
  have hterm : 0 < (r : ℤ) * |weight| := mul_pos hr' hw'
  simp [listSuffixCapacity]
  omega

/-- A zero radius annihilates every suffix capacity. -/
theorem list_suffix_capacity_zero_radius
    (weights : List ℤ) :
    listSuffixCapacity 0 weights = 0 := by
  induction weights with
  | nil =>
      simp [listSuffixCapacity]
  | cons weight weights ih =>
      simp [listSuffixCapacity, ih]

/-- A zero head weight contributes nothing and leaves the tail capacity
unchanged. -/
theorem list_suffix_capacity_zero_head
    (r : ℤ) (weights : List ℤ) :
    listSuffixCapacity r (0 :: weights) = listSuffixCapacity r weights := by
  simp [listSuffixCapacity]

/-- Capacity is additive under list concatenation. This is the scalar
composition law for the maximum absolute contribution of two adjacent
segments. -/
theorem list_suffix_capacity_append
    (r : ℤ) (left right : List ℤ) :
    listSuffixCapacity r (left ++ right) =
      listSuffixCapacity r left + listSuffixCapacity r right := by
  induction left with
  | nil =>
      simp [listSuffixCapacity]
  | cons weight left ih =>
      change
        r * |weight| + listSuffixCapacity r (left ++ right) =
          (r * |weight| + listSuffixCapacity r left) +
            listSuffixCapacity r right
      rw [ih]
      ring

/-- The machine progress relation orients each operational transition
toward its successor, for well-founded induction. -/
def PythonSuffixCapacityMachineProgress
    (next state : PythonSuffixCapacityMachine) : Prop :=
  PythonSuffixCapacityMachineTransition state next

/-- The Capacity Machine has no infinite transition chain: its natural
cursor is a strictly decreasing well-founded rank. -/
theorem python_suffix_capacity_machine_progress_wellFounded :
    WellFounded PythonSuffixCapacityMachineProgress := by
  exact (measure (fun state : PythonSuffixCapacityMachine => state.next)).wf.mono
    (fun next state h =>
      python_suffix_capacity_machine_transition_decreases h)

#print axioms list_suffix_capacity_mono_radius
#print axioms list_suffix_capacity_cons_gt_tail
#print axioms list_suffix_capacity_append
#print axioms python_suffix_capacity_machine_progress_wellFounded




/-!
## DFS coefficient-cursor history

The main operational invariant bounds each cursor, but a bound alone does
not prove that the DFS has visited every earlier coefficient. This separate
history invariant records that each live frame cursor is exactly the initial
negative-radius cursor plus a natural number of completed attempts. Since
advance and push increment the parent cursor by one, and pop only removes a
child, the invariant proves that no coefficient is skipped.
-/

/-- A frame cursor is the initial coefficient cursor plus a count of
completed attempts, bounded by the size of the coefficient alphabet. -/
def DFSFrameCursorHistory (r : ℕ) (frame : DFSOperationalFrame) : Prop :=
  ∃ attempts : ℕ,
    frame.nextCoefficient = -(r : ℤ) + (attempts : ℤ) ∧
    attempts ≤ 2 * r + 1

/-- Every active frame carries a valid no-skipped-coefficient history. -/
def DFSFramesCursorHistory
    (r : ℕ) (frames : List DFSOperationalFrame) : Prop :=
  ∀ frame ∈ frames, DFSFrameCursorHistory r frame

/-- The initial root cursor has completed zero coefficient attempts. -/
theorem dfs_initial_state_cursor_history
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hinitial : pythonViableCandidatesExecutable r weights 0 0 moduli
      (pythonSignedInitialTargets scale) ≠ []) :
    DFSFramesCursorHistory r
      (dfsOperationalInitialState r weights scale moduli).frames := by
  intro frame hframe
  simp [dfsOperationalInitialState, hinitial] at hframe
  subst frame
  exact ⟨0, by simp, by omega⟩

/-- Every ordinary DFS transition preserves the cursor-history invariant.
A forward advance or push consumes exactly one coefficient attempt; a pop
removes the exhausted child and leaves the parent's history unchanged. -/
theorem dfs_step_preserves_cursor_history
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {s s' : DFSOperationalState}
    (hhistory : DFSFramesCursorHistory r s.frames)
    (hstep : DFSStep r weights moduli s s') :
    DFSFramesCursorHistory r s'.frames := by
  classical
  cases hstep with
  | advance frame rest weight hframes hcursor hweight hnotPush hnotSuccess =>
      intro f hf
      have hf' : f ∈ advanceOperationalFrames (frame :: rest) := by
        simpa [operationalAdvance, hframes] using hf
      simp [advanceOperationalFrames] at hf'
      rcases hf' with hactive | hrest
      · subst f
        rcases hhistory frame (by simp [hframes]) with
          ⟨attempts, hcursorEq, hattempts⟩
        refine ⟨attempts + 1, ?_, ?_⟩
        · rw [hcursorEq]
          push_cast
          omega
        · omega
      · exact hhistory f (by simp [hframes, hrest])

  | push parent child rest coefficient weight hframes hcursor
      hcoefficient hweight hindex hsum hchildCursor hcandidates
      hnonterminal hviable =>
      intro f hf
      have hf' : f ∈ child :: advanceOperationalFrames (parent :: rest) := by
        simpa [operationalPushChild, hframes] using hf
      simp only [List.mem_cons] at hf'
      rcases hf' with hchild | hparentRest
      · subst f
        refine ⟨0, ?_, by omega⟩
        rw [hchildCursor]
        simp
      · simp [advanceOperationalFrames] at hparentRest
        rcases hparentRest with hparent | hrest
        · subst f
          rcases hhistory parent (by simp [hframes]) with
            ⟨attempts, hcursorEq, hattempts⟩
          refine ⟨attempts + 1, ?_, ?_⟩
          · rw [hcursorEq]
            push_cast
            omega
          · omega
        · exact hhistory f (by simp [hframes, hrest])

  | pop child parent rest hframes hcursor =>
      intro f hf
      have hf' : f ∈ (child :: parent :: rest).drop 1 := by
        simpa [operationalPop, hframes] using hf
      have hf'' : f ∈ parent :: rest := by
        simpa using hf'
      exact hhistory f (by simp [hframes, hf''])

/-- Cursor history is preserved along every finite operational DFS trace. -/
theorem dfs_reachable_preserves_cursor_history
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {start state : DFSOperationalState}
    (hstart : DFSFramesCursorHistory r start.frames)
    (hreachable : DFSReachable r weights moduli start state) :
    DFSFramesCursorHistory r state.frames := by
  induction hreachable with
  | refl => exact hstart
  | step hreach hstep ih =>
      exact dfs_step_preserves_cursor_history r weights moduli ih hstep

/-- Every state reachable from the concrete Python-shaped initial state
has a cursor history for every active frame. -/
theorem dfs_reachable_from_initial_cursor_history
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hinitial : pythonViableCandidatesExecutable r weights 0 0 moduli
      (pythonSignedInitialTargets scale) ≠ [])
    {state : DFSOperationalState}
    (hreachable : DFSReachable r weights moduli
      (dfsOperationalInitialState r weights scale moduli) state) :
    DFSFramesCursorHistory r state.frames :=
  dfs_reachable_preserves_cursor_history r weights moduli
    (dfs_initial_state_cursor_history r weights scale moduli hinitial)
    hreachable

/-- The cursor-history invariant implies the operational cursor bounds. -/
theorem dfs_cursor_history_implies_cursor_bounds
    (r : ℕ) (frame : DFSOperationalFrame)
    (hhistory : DFSFrameCursorHistory r frame) :
    -(r : ℤ) ≤ frame.nextCoefficient ∧
      frame.nextCoefficient ≤ (r : ℤ) + 1 := by
  rcases hhistory with ⟨attempts, hcursor, hattempts⟩
  omega

#print axioms dfs_step_preserves_cursor_history
#print axioms dfs_reachable_preserves_cursor_history
#print axioms dfs_reachable_from_initial_cursor_history


/-!
## DFS cursor coverage — every earlier coefficient is accounted for

The cursor-history invariant is stronger than a simple range bound. It
records the exact number of completed coefficient attempts from the initial
cursor -r. Consequently, every integer coefficient strictly below the
current cursor and at least -r has a natural-number position in the attempted prefix.
At exhaustion, the attempt count is exactly the size of the coefficient
alphabet, so the complete interval [-r, r] has been traversed.
-/

/-- A frame's exhausted cursor records exactly all coefficient attempts. -/
theorem dfs_frame_cursor_history_exhausted_attempt_count
    (r : ℕ) (frame : DFSOperationalFrame)
    (hhistory : DFSFrameCursorHistory r frame)
    (hexhausted : frame.nextCoefficient = (r : ℤ) + 1) :
    ∃ attempts : ℕ,
      attempts = 2 * r + 1 ∧
      frame.nextCoefficient = -(r : ℤ) + (attempts : ℤ) := by
  rcases hhistory with ⟨attempts, hcursor, hattempts⟩
  refine ⟨attempts, ?_, hcursor⟩
  omega

/-- Every coefficient in the already-passed part of a frame's cursor range
has an exact natural-number position in the attempted prefix. -/
theorem dfs_frame_cursor_history_covers_prior_coefficients
    (r : ℕ) (frame : DFSOperationalFrame)
    (hhistory : DFSFrameCursorHistory r frame) :
    ∀ coefficient : ℤ,
      -(r : ℤ) ≤ coefficient →
      coefficient < frame.nextCoefficient →
      ∃ attempt : ℕ,
        attempt < 2 * r + 1 ∧
        coefficient = -(r : ℤ) + (attempt : ℤ) := by
  rcases hhistory with ⟨attempts, hcursor, hattempts⟩
  intro coefficient hlow hbefore
  have hoffset_nonneg : 0 ≤ coefficient + (r : ℤ) := by omega
  have hoffset_lt : coefficient + (r : ℤ) < (attempts : ℤ) := by
    rw [hcursor] at hbefore
    omega
  let attempt := (coefficient + (r : ℤ)).toNat
  have hattempt_cast : (attempt : ℤ) = coefficient + (r : ℤ) := by
    dsimp [attempt]
    exact Int.toNat_of_nonneg hoffset_nonneg
  have hltInt : (attempt : ℤ) < (attempts : ℤ) := by
    rw [hattempt_cast]
    exact hoffset_lt
  have hltNat : attempt < attempts := by
    exact_mod_cast hltInt
  refine ⟨attempt, ?_, ?_⟩
  · omega
  · omega

/-- The prior-coefficient coverage theorem applies to every active frame
after any finite trace from the Python-shaped initial state. -/
theorem dfs_reachable_from_initial_cursor_covers_prior_coefficients
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hinitial : pythonViableCandidatesExecutable r weights 0 0 moduli
      (pythonSignedInitialTargets scale) ≠ [])
    {state : DFSOperationalState}
    (hreachable : DFSReachable r weights moduli
      (dfsOperationalInitialState r weights scale moduli) state)
    (frame : DFSOperationalFrame) (hframe : frame ∈ state.frames) :
    ∀ coefficient : ℤ,
      -(r : ℤ) ≤ coefficient →
      coefficient < frame.nextCoefficient →
      ∃ attempt : ℕ,
        attempt < 2 * r + 1 ∧
        coefficient = -(r : ℤ) + (attempt : ℤ) := by
  have hhistory :=
    dfs_reachable_from_initial_cursor_history
      r weights scale moduli hinitial hreachable
  exact dfs_frame_cursor_history_covers_prior_coefficients
    r frame (hhistory frame hframe)

#print axioms dfs_frame_cursor_history_exhausted_attempt_count
#print axioms dfs_frame_cursor_history_covers_prior_coefficients

/-- The position assigned to a prior coefficient by cursor history is
unique: the affine map k ↦ -r + k is injective over natural numbers. -/
theorem dfs_frame_cursor_history_prior_coefficient_position_unique
    (r : ℕ) (frame : DFSOperationalFrame)
    (hhistory : DFSFrameCursorHistory r frame) :
    ∀ coefficient : ℤ,
      -(r : ℤ) ≤ coefficient →
      coefficient < frame.nextCoefficient →
      ∃! attempt : ℕ,
        attempt < 2 * r + 1 ∧
        coefficient = -(r : ℤ) + (attempt : ℤ) := by
  intro coefficient hlow hbefore
  obtain ⟨attempt, hlt, heq⟩ :=
    dfs_frame_cursor_history_covers_prior_coefficients
      r frame hhistory coefficient hlow hbefore
  refine ⟨attempt, ⟨hlt, heq⟩, ?_⟩
  intro other hother
  rcases hother with ⟨_hotherLt, hotherEq⟩
  have hcast : (attempt : ℤ) = (other : ℤ) := by omega
  exact_mod_cast hcast.symm

#print axioms dfs_frame_cursor_history_prior_coefficient_position_unique
#print axioms dfs_reachable_from_initial_cursor_covers_prior_coefficients


/-! ## T7.7 — result-bearing terminal outcome bridge -/

/-- A concrete mathematical value corresponding to a successful solver
return. The target is stored explicitly rather than inferred from a
terminal-event proposition. -/
structure DFSReturnedWitness
    (r : ℕ) (weights : List ℤ) (scale : ℤ) where
  coefficients : List ℤ
  target : ℤ
  length_eq : coefficients.length = weights.length
  bounded : ∀ c ∈ coefficients, -(r : ℤ) ≤ c ∧ c ≤ (r : ℤ)
  weighted_sum_eq : listWeightedSum weights coefficients = target
  target_signed : target = scale ∨ target = -scale

/-- Result-bearing terminal outcomes are distinct from a live search,
root exhaustion, invalid input, and execution failure. This is an outcome
type; it does not yet claim a transition-level refinement of Python. -/
inductive DFSResultState (r : ℕ) (weights : List ℤ) (scale : ℤ) where
  | running (state : DFSOperationalState)
  | success (result : DFSReturnedWitness r weights scale)
  | rootExhausted
  | invalidInput
  | executionError

/-- Every reachable Lean terminal-success event can be materialized as
an explicit result-bearing success value. This closes the event-to-value
gap inside the Lean model, but not the Python-to-Lean simulation gap. -/
noncomputable def dfs_reachable_terminal_produces_result
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ [])
    (hnodup : moduli.Nodup)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hinitial : pythonViableCandidatesExecutable r weights 0 0 moduli
      (pythonSignedInitialTargets scale) ≠ [])
    {state : DFSOperationalState}
    (hreachable : DFSReachable r weights moduli
      (dfsOperationalInitialState r weights scale moduli) state)
    (hevent : DFSTerminalSuccess r weights moduli state) :
    DFSReturnedWitness r weights scale := by
  have hexists :=
    dfs_reachable_terminal_end_to_end r weights scale moduli
      hweights hnodup hmoduli hinitial hreachable hevent
  let coefficients := Classical.choose hexists
  have hspec := Classical.choose_spec hexists
  have hlength : coefficients.length = weights.length := hspec.1
  have hbounded :
      ∀ c ∈ coefficients, -(r : ℤ) ≤ c ∧ c ≤ (r : ℤ) := hspec.2.1
  have hsigned :
      listWeightedSum weights coefficients = scale ∨
        listWeightedSum weights coefficients = -scale := hspec.2.2
  let target := listWeightedSum weights coefficients
  have htarget : target = scale ∨ target = -scale := by
    simpa [target] using hsigned
  exact
    { coefficients := coefficients
      target := target
      length_eq := hlength
      bounded := hbounded
      weighted_sum_eq := rfl
      target_signed := htarget }

#print axioms dfs_reachable_terminal_produces_result


/-! ## T7.8 — explicit result-state transition system

The operational DFS relation previously described live-state steps and
terminal events separately. This layer makes the solver's observable
outcomes explicit: a live search can continue, return a verified witness,
or terminate by exhausting the root. Invalid inputs are outside this
typed transition system and are handled by the Python boundary validator.
-/

/-- One transition in the result-bearing DFS machine. -/
inductive DFSResultStep
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ) :
    DFSResultState r weights scale → DFSResultState r weights scale → Prop where
  | continue
      {before after : DFSOperationalState}
      (hstep : DFSStep r weights moduli before after) :
      DFSResultStep r weights scale moduli
        (.running before) (.running after)
  | returnSuccess
      {state : DFSOperationalState}
      (hweights : weights ≠ [])
      (hnodup : moduli.Nodup)
      (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
      (hinitial : pythonViableCandidatesExecutable r weights 0 0 moduli
        (pythonSignedInitialTargets scale) ≠ [])
      (hreachable : DFSReachable r weights moduli
        (dfsOperationalInitialState r weights scale moduli) state)
      (hevent : DFSTerminalSuccess r weights moduli state) :
      DFSResultStep r weights scale moduli
        (.running state)
        (.success (dfs_reachable_terminal_produces_result
          r weights scale moduli hweights hnodup hmoduli hinitial
          hreachable hevent))
  | rootExhausted
      {state next : DFSOperationalState}
      (hevent : DFSRootExhaustion r state next) :
      DFSResultStep r weights scale moduli
        (.running state) (.rootExhausted)

/-- Every reachable live state of a valid nonempty-input execution has
exactly one kind of next result-machine event: continue operationally,
return a concrete successful witness, or finish with root exhaustion.
The event categories are disjoint by the previously proved partition. -/
theorem dfs_reachable_live_state_has_result_step
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ [])
    (hnodup : moduli.Nodup)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hinitial : pythonViableCandidatesExecutable r weights 0 0 moduli
      (pythonSignedInitialTargets scale) ≠ [])
    {state : DFSOperationalState}
    (hreachable : DFSReachable r weights moduli
      (dfsOperationalInitialState r weights scale moduli) state)
    (hlive : state.frames ≠ []) :
    ∃ next, DFSResultStep r weights scale moduli
      (.running state) next := by
  have hinv :=
    dfs_reachable_from_initial_invariant_with_index_bound
      r weights scale moduli hweights hnodup hmoduli hinitial hreachable
  rcases dfs_live_state_has_exact_next_event
      r weights scale moduli hmoduli hinv hlive with
    hforward | hterminal | hbacktrack
  · rcases hforward with ⟨next, hstep, _hframes⟩
    exact ⟨.running next, DFSResultStep.continue hstep⟩
  · exact ⟨
      .success (dfs_reachable_terminal_produces_result
        r weights scale moduli hweights hnodup hmoduli hinitial
        hreachable hterminal),
      DFSResultStep.returnSuccess hweights hnodup hmoduli hinitial
        hreachable hterminal⟩
  · rcases hbacktrack with hpop | hroot
    · rcases hpop with ⟨next, hstep, _hframes⟩
      exact ⟨.running next, DFSResultStep.continue hstep⟩
    · rcases hroot with ⟨next, hevent⟩
      exact ⟨.rootExhausted, DFSResultStep.rootExhausted hevent⟩

#print axioms DFSResultStep
#print axioms dfs_reachable_live_state_has_result_step


/-! ## T7.9 — finite execution in the result-bearing machine -/

/-- Finite reachability for the result-bearing machine, including its
observable terminal outcomes. -/
inductive DFSResultReachable
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ) :
    DFSResultState r weights scale → DFSResultState r weights scale → Prop where
  | refl (state : DFSResultState r weights scale) :
      DFSResultReachable r weights scale moduli state state
  | step {state middle final : DFSResultState r weights scale}
      (hreach : DFSResultReachable r weights scale moduli state middle)
      (hstep : DFSResultStep r weights scale moduli middle final) :
      DFSResultReachable r weights scale moduli state final

/-- Every finite operational DFS trace lifts step-for-step to the
result-bearing machine while both executions are still running. -/
theorem dfs_reachable_lifts_to_result_reachable
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    {start final : DFSOperationalState}
    (hreach : DFSReachable r weights moduli start final) :
    DFSResultReachable r weights scale moduli
      (.running start) (.running final) := by
  induction hreach with
  | refl =>
      exact DFSResultReachable.refl _
  | step hprior hstep ih =>
      exact DFSResultReachable.step ih (DFSResultStep.continue hstep)

/-- For every validated nonempty input whose initial signed-target list
contains a viable target, the result-bearing machine terminates after
finitely many transitions in either a certified success or root exhaustion.
The proof uses the existing well-founded DFS work measure and appends the
corresponding observable terminal transition. -/
theorem dfs_nonempty_result_execution_terminates
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ [])
    (hnodup : moduli.Nodup)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hinitial : pythonViableCandidatesExecutable r weights 0 0 moduli
      (pythonSignedInitialTargets scale) ≠ []) :
    ∃ final, DFSResultReachable r weights scale moduli
      (.running (dfsOperationalInitialState r weights scale moduli)) final ∧
      ((∃ witness : DFSReturnedWitness r weights scale,
          final = .success witness) ∨ final = .rootExhausted) := by
  let initial := dfsOperationalInitialState r weights scale moduli
  have hreachableInitial : DFSReachable r weights moduli initial initial :=
    DFSReachable.refl
  have hinvariant :=
    dfs_reachable_from_initial_invariant_with_index_bound
      r weights scale moduli hweights hnodup hmoduli hinitial
      hreachableInitial
  have hlive : initial.frames ≠ [] := by
    simp [initial, dfsOperationalInitialState, hinitial]
  obtain ⟨terminal, htrace, hterminal⟩ :=
    dfs_execution_terminates r weights scale moduli hmoduli
      initial hinvariant hlive
  have hresultTrace :=
    dfs_reachable_lifts_to_result_reachable
      r weights scale moduli htrace
  rcases hterminal with hsuccess | ⟨emptyState, hexhausted⟩
  · let witness := dfs_reachable_terminal_produces_result
      r weights scale moduli hweights hnodup hmoduli hinitial
      htrace hsuccess
    refine ⟨.success witness, ?_, Or.inl ⟨witness, rfl⟩⟩
    exact DFSResultReachable.step hresultTrace
      (DFSResultStep.returnSuccess hweights hnodup hmoduli hinitial
        htrace hsuccess)
  · refine ⟨.rootExhausted, ?_, Or.inr rfl⟩
    exact DFSResultReachable.step hresultTrace
      (DFSResultStep.rootExhausted hexhausted)

/-- If no signed target is viable at the root, Python's nonempty-input
search returns no witness without entering the DFS loop. The result-state
wrapper therefore starts directly in root exhaustion. -/
def dfsNonemptyInitialResultState
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ) :
    DFSResultState r weights scale :=
  if pythonViableCandidatesExecutable r weights 0 0 moduli
      (pythonSignedInitialTargets scale) = [] then
    .rootExhausted
  else
    .running (dfsOperationalInitialState r weights scale moduli)

/-- The initial result-state wrapper always chooses either the immediate
no-solution outcome or the live operational root. -/
theorem dfs_nonempty_initial_result_state_cases
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ) :
    dfsNonemptyInitialResultState r weights scale moduli = .rootExhausted ∨
      ∃ state, dfsNonemptyInitialResultState r weights scale moduli =
        .running state := by
  unfold dfsNonemptyInitialResultState
  split
  · exact Or.inl rfl
  · exact Or.inr ⟨_, rfl⟩

/-- Total finite termination from the result-state wrapper for every
validated nonempty input: the empty-root case is immediate; otherwise the
well-founded operational DFS reaches a certified success or exhaustion. -/
theorem dfs_nonempty_initial_result_terminates
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ [])
    (hnodup : moduli.Nodup)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p) :
    ∃ final, DFSResultReachable r weights scale moduli
      (dfsNonemptyInitialResultState r weights scale moduli) final ∧
      ((∃ witness : DFSReturnedWitness r weights scale,
          final = .success witness) ∨ final = .rootExhausted) := by
  by_cases hinitial :
      pythonViableCandidatesExecutable r weights 0 0 moduli
        (pythonSignedInitialTargets scale) = []
  · refine ⟨.rootExhausted, ?_, Or.inr rfl⟩
    simpa [dfsNonemptyInitialResultState, hinitial] using
      (DFSResultReachable.refl .rootExhausted)
  · have hnonempty := dfs_nonempty_result_execution_terminates
      r weights scale moduli hweights hnodup hmoduli hinitial
    rcases hnonempty with ⟨final, hreach, hresult⟩
    refine ⟨final, ?_, hresult⟩
    simpa [dfsNonemptyInitialResultState, hinitial] using hreach

#print axioms DFSResultReachable
#print axioms dfs_reachable_lifts_to_result_reachable
#print axioms dfs_nonempty_result_execution_terminates
#print axioms dfs_nonempty_initial_result_terminates



/-! ## T7.10 — exact empty-weight result semantics

The concrete Python solver has a dedicated `if not ws` branch. Its
candidate filter is still the exact signed-target viability filter, but it
does not enter the operational DFS stack: it returns `(0, ())` only when
the signed target list contains zero, and otherwise returns `None`.
The lemmas below formalize that boundary behavior in the existing Lean
viability and result-state models.
-/

/-- On an empty weight suffix, a signed target is viable exactly when it is
zero: capacity and suffix GCD both collapse to zero, and every modular
residue table contains only residue zero. -/
theorem python_viable_target_empty_weights_iff
    (r : ℕ) (target : ℤ) (moduli : List ℕ) :
    pythonViableTarget r [] 0 0 target moduli ↔ target = 0 := by
  constructor
  · intro h
    rcases h with ⟨_, _, hgcd, _⟩
    simpa [listWeightGcd, pythonGcdDivisibilityCheck] using hgcd
  · intro htarget
    subst target
    refine ⟨by simp [listSuffixCapacity], by simp [listSuffixCapacity],
      by simp [listWeightGcd, pythonGcdDivisibilityCheck], ?_⟩
    intro p hp hpPos
    simp [pythonSuffixResidues, boundedCoefficientLists, listWeightedSum]

/-- The executable Python-order candidate filter on empty weights returns
exactly `[0]` for scale zero and the empty list for every nonzero scale. -/
theorem python_viable_candidates_empty_weights_exact
    (r : ℕ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p) :
    pythonViableCandidatesExecutable r [] 0 0 moduli
      (pythonSignedInitialTargets scale) =
        (if scale = 0 then [0] else []) := by
  rw [python_viable_candidates_executable_eq_spec
    r [] 0 0 moduli (pythonSignedInitialTargets scale) hmoduli]
  calc
    pythonViableCandidates r [] 0 0 moduli
        (pythonSignedInitialTargets scale) =
      (pythonSignedInitialTargets scale).filter
        (fun target => decide (target = 0)) := by
          unfold pythonViableCandidates
          apply list_filter_eq_of_pointwise_eq
          intro target htarget
          simp [python_viable_target_empty_weights_iff]
    _ = (if scale = 0 then [0] else []) := by
      by_cases hscale : scale = 0
      · simp [pythonSignedInitialTargets, hscale]
      · have hneg : -scale ≠ 0 := by
          intro hzero
          apply hscale
          exact neg_eq_zero.mp hzero
        simp [pythonSignedInitialTargets, hscale, hneg]

/-- The unique empty-weight successful witness. Its coefficient vector is
empty, its weighted sum is zero, and its signed target is zero. -/
def dfsEmptyWeightsWitness (r : ℕ) : DFSReturnedWitness r [] 0 :=
  { coefficients := []
    target := 0
    length_eq := by simp
    bounded := by simp
    weighted_sum_eq := by rfl
    target_signed := Or.inl rfl }

/-- Result state for Python's explicit empty-input branch. It returns the
empty witness at scale zero and root exhaustion for every nonzero scale;
there is no live DFS frame in either case. -/
def dfsEmptyInitialResultState (r : ℕ) (scale : ℤ) :
    DFSResultState r [] scale :=
  if hscale : scale = 0 then
    .success (hscale.symm ▸ dfsEmptyWeightsWitness r)
  else
    .rootExhausted

/-- The empty-input result-state terminates immediately in a certified
success or root exhaustion. -/
theorem dfs_empty_weights_result_terminates
    (r : ℕ) (scale : ℤ) (moduli : List ℕ) :
    ∃ final, DFSResultReachable r [] scale moduli
      (dfsEmptyInitialResultState r scale) final ∧
      ((∃ witness : DFSReturnedWitness r [] scale,
          final = .success witness) ∨ final = .rootExhausted) := by
  by_cases hscale : scale = 0
  · refine ⟨.success (hscale.symm ▸ dfsEmptyWeightsWitness r), ?_,
      Or.inl ⟨_, rfl⟩⟩
    simpa [dfsEmptyInitialResultState, hscale] using
      (DFSResultReachable.refl
        (.success (hscale.symm ▸ dfsEmptyWeightsWitness r)))
  · refine ⟨.rootExhausted, ?_, Or.inr rfl⟩
    simpa [dfsEmptyInitialResultState, hscale] using
      (DFSResultReachable.refl (.rootExhausted))

/-- The result-state wrapper's root-exhaustion outcome agrees exactly with
the empty-input executable viability filter returning no signed target. -/
theorem dfs_empty_weights_exhaustion_matches_python_filter
    (r : ℕ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p) :
    (dfsEmptyInitialResultState r scale = .rootExhausted) ↔
      pythonViableCandidatesExecutable r [] 0 0 moduli
        (pythonSignedInitialTargets scale) = [] := by
  rw [python_viable_candidates_empty_weights_exact r scale moduli hmoduli]
  by_cases hscale : scale = 0 <;>
    simp [dfsEmptyInitialResultState, hscale]

#print axioms python_viable_target_empty_weights_iff
#print axioms python_viable_candidates_empty_weights_exact
#print axioms dfs_empty_weights_result_terminates
#print axioms dfs_empty_weights_exhaustion_matches_python_filter

end AksiLatticeFormal


namespace AksiLatticeFormal

/-! ## T7.11 — concrete Python bottom-first DFS state and Lean refinement

The executable Python stores frames in append order (root at index zero,
active frame at stack[-1]). Lean stores the same frames in reverse order.
The transition constructors below are stated over the Python order and
perform the same list updates as the while-loop. Terminal success is an
event, not a fake state transition: Python breaks and returns immediately.
Root exhaustion is a separate event because Python pops the root without
calling path.pop().
-/

/-- Concrete Python-side mutable DFS state. The stack is bottom-first. -/
structure PythonDFSState where
  stack : List DFSOperationalFrame
  path : List ℤ
  deriving DecidableEq, Repr

/-- Translate Python's bottom-first stack to Lean's active-first state. -/
def pythonDFSStateToLean (s : PythonDFSState) : DFSOperationalState :=
  { frames := pythonStackToLeanStack s.stack, path := s.path }

/-- Exact state correspondence: reverse(stack) is the Lean frame list,
and the mutable path is unchanged. -/
def PythonDFSStateMatchesLean
    (python : PythonDFSState) (lean : DFSOperationalState) : Prop :=
  pythonDFSStateToLean python = lean

/-- Concrete nonempty-input Python initialization. The empty-weight special
branch is intentionally handled by T7.10 and never creates this root frame. -/
def pythonDFSInitialState
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ) :
    PythonDFSState :=
  if weights = [] then
    { stack := [], path := [] }
  else
    let candidates := pythonViableCandidatesExecutable
      r weights 0 0 moduli (pythonSignedInitialTargets scale)
    if candidates = [] then
      { stack := [], path := [] }
    else
      { stack :=
          [{ index := 0, partialSum := 0, candidates := candidates,
             nextCoefficient := -(r : ℤ) }],
        path := [] }

/-- The empty-weight special branch never constructs a DFS frame. -/
theorem python_empty_weights_initial_stack_is_empty
    (r : ℕ) (scale : ℤ) (moduli : List ℕ) :
    (pythonDFSInitialState r [] scale moduli).stack = [] := by
  simp [pythonDFSInitialState]

/-- On the nonempty-input branch, Python's initial state and the
established Lean initial state agree after reversing the Python stack. -/
theorem python_initial_state_refines_lean
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ []) :
    PythonDFSStateMatchesLean
      (pythonDFSInitialState r weights scale moduli)
      (dfsOperationalInitialState r weights scale moduli) := by
  unfold PythonDFSStateMatchesLean pythonDFSStateToLean
    pythonDFSInitialState dfsOperationalInitialState
    pythonStackToLeanStack
  simp [hweights]
  by_cases h :
      pythonViableCandidatesExecutable r weights 0 0 moduli
        (pythonSignedInitialTargets scale) = []
  · simp [h]
  · simp [h]

/-- Derive the Python-side initial invariant from the existing Lean
initialization theorem. This avoids asking a trace producer to supply the
invariant as an untrusted certificate field: the hypotheses are exactly the
validated nonempty-input initialization conditions. -/
theorem python_initial_state_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ [])
    (hnodup : moduli.Nodup)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hinitial :
      pythonViableCandidatesExecutable r weights 0 0 moduli
        (pythonSignedInitialTargets scale) ≠ []) :
    DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean (pythonDFSInitialState r weights scale moduli)) := by
  have hmatch := python_initial_state_refines_lean
    r weights scale moduli hweights
  change pythonDFSStateToLean
      (pythonDFSInitialState r weights scale moduli) =
    dfsOperationalInitialState r weights scale moduli at hmatch
  rw [hmatch]
  exact initial_state_invariant r weights scale moduli
    hweights hnodup hmoduli hinitial

/-- Cursor bounds transported from the Lean operational invariant.
This is a state predicate, not an extra guard in the Python transition. -/
def PythonDFSStateCursorBound (r : ℕ) (s : PythonDFSState) : Prop :=
  ∀ frame ∈ s.stack,
    -(r : ℤ) ≤ frame.nextCoefficient ∧
      frame.nextCoefficient ≤ (r : ℤ) + 1

theorem python_dfs_cursor_bound_of_lean_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (s : PythonDFSState)
    (hinv : DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean s)) :
    PythonDFSStateCursorBound r s := by
  intro frame hframe
  rcases hinv with
    ⟨_hweights, _hnodup, _hmatch, _hshape, hcursor, _hparent,
      _hprovenance, _hpruning, _hpath, _hbounded⟩
  have hlean : frame ∈ (pythonDFSStateToLean s).frames := by
    simp [pythonDFSStateToLean, pythonStackToLeanStack, List.mem_reverse]
    exact hframe
  exact hcursor frame hlean

/-- Python's nonterminal loop transitions in its native bottom-first
stack order. The cursor in each guard is the old cursor. In particular,
push records the parent's increment before appending the child. Pop has
exactly Python's guard next_coefficient > radius; its upper cursor bound
is supplied separately by the reachable-state invariant. -/
inductive PythonDFSStep
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ) :
    PythonDFSState → PythonDFSState → Prop where
  | advance
      (s : PythonDFSState)
      (rest : List DFSOperationalFrame)
      (frame : DFSOperationalFrame)
      (weight : ℤ)
      (hstack : s.stack = rest ++ [frame])
      (hcursor : frame.nextCoefficient ≤ (r : ℤ))
      (hweight : weights[frame.index]? = some weight)
      (hnotPush :
        ¬ (frame.index + 1 < weights.length ∧
          pythonViableCandidatesExecutable
            r weights (frame.index + 1)
            (frame.partialSum + frame.nextCoefficient * weight)
            moduli frame.candidates ≠ []))
      (hnotSuccess :
        ¬ (frame.index + 1 = weights.length ∧
          ∃ target ∈ pythonViableCandidatesExecutable
            r weights (frame.index + 1)
            (frame.partialSum + frame.nextCoefficient * weight)
            moduli frame.candidates,
            frame.partialSum + frame.nextCoefficient * weight = target)) :
      PythonDFSStep r weights moduli s
        { stack := rest ++
            [{ frame with nextCoefficient := frame.nextCoefficient + 1 }],
          path := s.path }

  | push
      (s : PythonDFSState)
      (rest : List DFSOperationalFrame)
      (parent child : DFSOperationalFrame)
      (coefficient weight : ℤ)
      (hstack : s.stack = rest ++ [parent])
      (hcursor : parent.nextCoefficient ≤ (r : ℤ))
      (hcoefficient : coefficient = parent.nextCoefficient)
      (hweight : weights[parent.index]? = some weight)
      (hindex : child.index = parent.index + 1)
      (hsum : child.partialSum = parent.partialSum + coefficient * weight)
      (hchildCursor : child.nextCoefficient = -(r : ℤ))
      (hcandidates : child.candidates =
        pythonViableCandidatesExecutable
          r weights child.index child.partialSum moduli parent.candidates)
      (hnonterminal : child.index < weights.length)
      (hviable : child.candidates ≠ []) :
      PythonDFSStep r weights moduli s
        { stack := rest ++
            [{ parent with nextCoefficient := parent.nextCoefficient + 1 },
              child],
          path := s.path ++ [coefficient] }

  | pop
      (s : PythonDFSState)
      (rest : List DFSOperationalFrame)
      (parent child : DFSOperationalFrame)
      (hstack : s.stack = rest ++ [parent, child])
      (hcursorBeyond : (r : ℤ) < child.nextCoefficient) :
      PythonDFSStep r weights moduli s
        { stack := rest ++ [parent], path := s.path.dropLast }

/-- Python's terminal-success branch is an event with no successor state:
the loop breaks and returns (target, path ++ [coefficient]). -/
inductive PythonDFSTerminalSuccess
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ) :
    PythonDFSState → Prop where
  | found
      (s : PythonDFSState)
      (rest : List DFSOperationalFrame)
      (frame : DFSOperationalFrame)
      (weight coefficient target : ℤ)
      (hstack : s.stack = rest ++ [frame])
      (hcursor : frame.nextCoefficient ≤ (r : ℤ))
      (hweight : weights[frame.index]? = some weight)
      (hterminal : frame.index + 1 = weights.length)
      (hcoefficient : coefficient = frame.nextCoefficient)
      (hviable :
        target ∈ pythonViableCandidatesExecutable
          r weights (frame.index + 1)
          (frame.partialSum + coefficient * weight)
          moduli frame.candidates)
      (hsuccess : frame.partialSum + coefficient * weight = target) :
      PythonDFSTerminalSuccess r weights moduli s

/-- Python root exhaustion performs stack.pop() but skips path.pop(),
because no parent frame remains. -/
inductive PythonDFSRootExhaustion (r : ℕ) :
    PythonDFSState → PythonDFSState → Prop where
  | exhausted
      (s : PythonDFSState)
      (root : DFSOperationalFrame)
      (hstack : s.stack = [root])
      (hcursorBeyond : (r : ℤ) < root.nextCoefficient) :
      PythonDFSRootExhaustion r s { stack := [], path := s.path }

/-- Every concrete Python nonterminal transition maps to the corresponding
existing Lean transition. This theorem uses the actual bottom-first update
forms rather than defining Python transitions as Lean transitions. -/
theorem python_dfs_step_refines_lean
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    {python python' : PythonDFSState}
    (hinv : DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean python))
    (hstep : PythonDFSStep r weights moduli python python') :
    DFSStep r weights moduli
      (pythonDFSStateToLean python) (pythonDFSStateToLean python') := by
  cases hstep with
  | advance rest frame weight hstack hcursor hweight hnotPush hnotSuccess =>
      have hframes :
          (pythonDFSStateToLean python).frames = frame :: rest.reverse := by
        simp [pythonDFSStateToLean, pythonStackToLeanStack, hstack]
      simpa [pythonDFSStateToLean, pythonStackToLeanStack,
        operationalAdvance, advanceOperationalFrames, hstack] using
        (DFSStep.advance (pythonDFSStateToLean python) frame rest.reverse
          weight hframes hcursor hweight hnotPush hnotSuccess)
  | push rest parent child coefficient weight hstack hcursor
      hcoefficient hweight hindex hsum hchildCursor hcandidates
      hnonterminal hviable =>
      have hframes :
          (pythonDFSStateToLean python).frames = parent :: rest.reverse := by
        simp [pythonDFSStateToLean, pythonStackToLeanStack, hstack]
      simpa [pythonDFSStateToLean, pythonStackToLeanStack,
        operationalPushChild, operationalAdvance, advanceOperationalFrames,
        hstack] using
        (DFSStep.push (pythonDFSStateToLean python) parent child rest.reverse
          coefficient weight hframes hcursor hcoefficient hweight hindex hsum
          hchildCursor hcandidates hnonterminal hviable)
  | pop rest parent child hstack hcursorBeyond =>
      have hframes :
          (pythonDFSStateToLean python).frames =
            child :: parent :: rest.reverse := by
        simp [pythonDFSStateToLean, pythonStackToLeanStack, hstack]
      have hcursorBound :
          child.nextCoefficient ≤ (r : ℤ) + 1 := by
        have hbound := python_dfs_cursor_bound_of_lean_invariant
          r weights scale moduli python hinv
        exact (hbound child (by simp [hstack])).2
      have hcursor : child.nextCoefficient = (r : ℤ) + 1 := by
        omega
      simpa [pythonDFSStateToLean, pythonStackToLeanStack,
        operationalPop, hstack] using
        (DFSStep.pop (pythonDFSStateToLean python) child parent rest.reverse
          hframes hcursor)

/-- Finite Python execution traces, with their own concrete transition
relation rather than an alias for the Lean trace relation. -/
inductive PythonDFSReachable
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (start : PythonDFSState) : PythonDFSState → Prop where
  | refl : PythonDFSReachable r weights moduli start start
  | step {s s' : PythonDFSState}
      (h : PythonDFSReachable r weights moduli start s)
      (hs : PythonDFSStep r weights moduli s s') :
      PythonDFSReachable r weights moduli start s'

theorem python_dfs_reachable_preserves_lean_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    {start state : PythonDFSState}
    (hstart : DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean start))
    (htrace : PythonDFSReachable r weights moduli start state) :
    DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean state) := by
  induction htrace with
  | refl => exact hstart
  | step htrace hstep ih =>
      have hleanStep := python_dfs_step_refines_lean
        r weights scale moduli ih hstep
      exact dfs_step_preserves_invariant r weights scale moduli
        hmoduli ih hleanStep

/-- Every finite concrete Python trace lifts step-for-step to the existing
Lean operational reachability relation. -/
theorem python_dfs_reachable_refines_lean
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    {start state : PythonDFSState}
    (hstart : DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean start))
    (htrace : PythonDFSReachable r weights moduli start state) :
    DFSReachable r weights moduli
      (pythonDFSStateToLean start) (pythonDFSStateToLean state) := by
  induction htrace with
  | refl => exact DFSReachable.refl
  | step htrace hstep ih =>
      have hinv := python_dfs_reachable_preserves_lean_invariant
        r weights scale moduli hmoduli hstart htrace
      exact DFSReachable.step ih
        (python_dfs_step_refines_lean r weights scale moduli hinv hstep)

/-- Python terminal success maps to the Lean terminal event without
inventing an ordinary state transition. -/
theorem python_terminal_success_refines_lean
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {python : PythonDFSState}
    (hevent : PythonDFSTerminalSuccess r weights moduli python) :
    DFSTerminalSuccess r weights moduli
      (pythonDFSStateToLean python) := by
  cases hevent with
  | found rest frame weight coefficient target hstack hcursor
      hweight hterminal hcoefficient hviable hsuccess =>
      have hframes :
          (pythonDFSStateToLean python).frames = frame :: rest.reverse := by
        simp [pythonDFSStateToLean, pythonStackToLeanStack, hstack]
      exact DFSTerminalSuccess.found (pythonDFSStateToLean python)
        frame rest.reverse weight coefficient target hframes hcursor
        hweight hterminal hcoefficient hviable hsuccess

/-- Python root exhaustion maps to the Lean root-exhaustion event. -/
theorem python_root_exhaustion_refines_lean
    (r : ℕ) {python python' : PythonDFSState}
    (hevent : PythonDFSRootExhaustion r python python') :
    DFSRootExhaustion r
      (pythonDFSStateToLean python) (pythonDFSStateToLean python') := by
  cases hevent with
  | exhausted root hstack hcursorBeyond =>
      have hframes :
          (pythonDFSStateToLean python).frames = [root] := by
        simp [pythonDFSStateToLean, pythonStackToLeanStack, hstack]
      simpa [pythonDFSStateToLean, pythonStackToLeanStack,
        operationalRootPop, hstack] using
        (DFSRootExhaustion.exhausted (pythonDFSStateToLean python)
          root hframes hcursorBeyond)

end AksiLatticeFormal


namespace AksiLatticeFormal

/-!
## T9: proof-carrying finite Python DFS traces

A list trace is accepted only when every adjacent pair carries an actual
proof of PythonDFSStep. This is intentionally a proof object, not a Bool
computed by an external checker. JSON and Python validation do not inhabit
this proposition.
-/

/-- A finite, nonempty list of Python DFS states whose adjacent states are
connected by the existing concrete Python transition relation. The
induction grows the trace at its right edge so reachability composes in the
same direction as the existing inductive relation. -/
inductive PythonDFSListTrace
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ) :
    PythonDFSState → PythonDFSState → List PythonDFSState → Prop where
  | singleton (state : PythonDFSState) :
      PythonDFSListTrace r weights moduli state state [state]
  | snoc {start previous finish : PythonDFSState}
      {statesPrefix : List PythonDFSState}
      (hprefix : PythonDFSListTrace r weights moduli start previous statesPrefix)
      (hstep : PythonDFSStep r weights moduli previous finish) :
      PythonDFSListTrace r weights moduli start finish (statesPrefix ++ [finish])

/-- Every proof-carrying list trace constructs the already-existing
inductive reachability proof. No transition is inferred from JSON or trusted
from Python: each transition is an explicit Lean proof input. -/
theorem python_dfs_list_trace_to_reachable
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    {start finish : PythonDFSState} {states : List PythonDFSState}
    (htrace : PythonDFSListTrace r weights moduli start finish states) :
    PythonDFSReachable r weights moduli start finish := by
  induction htrace with
  | singleton =>
      exact PythonDFSReachable.refl
  | snoc hprefix hstep ih =>
      exact PythonDFSReachable.step ih hstep

/-- A T9 certificate combines a nonempty proof-carrying trace, the invariant
needed by the existing Python-to-Lean refinement theorem, and an explicit
terminal event. It describes one finite execution only. -/
structure PythonDFSTraceCertificate
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ) where
  start : PythonDFSState
  finish : PythonDFSState
  states : List PythonDFSState
  trace : PythonDFSListTrace r weights moduli start finish states
  startIsInitial :
    start = pythonDFSInitialState r weights scale moduli
  startInvariant :
    DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean start)
  terminal :
    PythonDFSTerminalSuccess r weights moduli finish ∨
      ∃ exhausted, PythonDFSRootExhaustion r finish exhausted

/-- Extract concrete Python-state reachability from a T9 certificate. -/
theorem python_dfs_trace_certificate_reachable
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (certificate : PythonDFSTraceCertificate r weights scale moduli) :
    PythonDFSReachable r weights moduli certificate.start certificate.finish :=
  python_dfs_list_trace_to_reachable r weights moduli certificate.trace

/-- Lift the certificate's finite Python trace to the existing Lean
operational reachability relation. The only side condition is the same
modulus validity hypothesis already required by the established refinement
theorem. -/
theorem python_dfs_trace_certificate_lean_reachable
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (certificate : PythonDFSTraceCertificate r weights scale moduli) :
    DFSReachable r weights moduli
      (pythonDFSStateToLean certificate.start)
      (pythonDFSStateToLean certificate.finish) :=
  python_dfs_reachable_refines_lean r weights scale moduli hmoduli
    certificate.startInvariant
    (python_dfs_trace_certificate_reachable r weights scale moduli certificate)

/-- The certificate's terminal event also maps to the existing Lean
terminal-success or root-exhaustion event. -/
theorem python_dfs_trace_certificate_terminal_refines_lean
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (certificate : PythonDFSTraceCertificate r weights scale moduli) :
    DFSTerminalSuccess r weights moduli
        (pythonDFSStateToLean certificate.finish) ∨
      ∃ exhausted,
        DFSRootExhaustion r
          (pythonDFSStateToLean certificate.finish)
          (pythonDFSStateToLean exhausted) := by
  rcases certificate.terminal with hsuccess | ⟨exhausted, hexhausted⟩
  · exact Or.inl (python_terminal_success_refines_lean r weights moduli hsuccess)
  · exact Or.inr
      ⟨exhausted,
        python_root_exhaustion_refines_lean r hexhausted⟩

#print axioms python_dfs_list_trace_to_reachable
#print axioms python_dfs_trace_certificate_reachable
#print axioms python_dfs_trace_certificate_lean_reachable
#print axioms python_dfs_trace_certificate_terminal_refines_lean


/-- Constructive witness extracted from a concrete non-root pop transition.
The witness records the exact source decomposition, target state, and
exhaustion guard. -/
structure PythonDFSPopWitness
    (r : ℕ) (s s' : PythonDFSState) where
  rest : List DFSOperationalFrame
  parent : DFSOperationalFrame
  child : DFSOperationalFrame
  sourceStack : s.stack = rest ++ [parent, child]
  targetStack : s'.stack = rest ++ [parent]
  targetPath : s'.path = s.path.dropLast
  targetState : s' = { stack := rest ++ [parent], path := s.path.dropLast }
  childExhausted : (r : ℤ) < child.nextCoefficient

/-- A proof-carrying decomposition of the final two list elements. -/
structure PythonDFSLastTwoWitness (xs : List DFSOperationalFrame) where
  rest : List DFSOperationalFrame
  parent : DFSOperationalFrame
  child : DFSOperationalFrame
  sourceStack : xs = rest ++ [parent, child]

/-- Extract the final two frames. The match itself is non-dependent; the
reconstruction equality is checked explicitly with the structural decidable
equality on frames. This avoids an equation-binder reduction dependency; CI
separately audits this executable declaration for classical axioms. -/
def pythonDFSLastTwo (xs : List DFSOperationalFrame) :
    Option (PythonDFSLastTwoWitness xs) :=
  match xs.reverse with
  | child :: parent :: reversedRest =>
      if h : xs = reversedRest.reverse ++ [parent, child] then
        some ⟨reversedRest.reverse, parent, child, h⟩
      else none
  | _ => none

/-- Every stack with an explicit final-two decomposition is recognized. -/
theorem pythonDFSLastTwo_complete
    (rest : List DFSOperationalFrame)
    (parent child : DFSOperationalFrame) :
    pythonDFSLastTwo (rest ++ [parent, child]) =
      some ⟨rest, parent, child, by simp⟩ := by
  simp [pythonDFSLastTwo, List.reverse_append, List.reverse_reverse]

/-- Recognize a pop by extracting the last two frames from the concrete
bottom-first stack. Every comparison is executable. -/
def pythonDFSRecognizePop
    (r : ℕ) (s s' : PythonDFSState) :
    Option (PythonDFSPopWitness r s s') :=
  match pythonDFSLastTwo s.stack with
  | none => none
  | some split =>
      let rest := split.rest
      let parent := split.parent
      let child := split.child
      if hcursor : (r : ℤ) < child.nextCoefficient then
        if hstack : s'.stack = rest ++ [parent] then
          if hpath : s'.path = s.path.dropLast then
            some {
              rest := rest
              parent := parent
              child := child
              sourceStack := split.sourceStack
              targetStack := hstack
              targetPath := hpath
              targetState := by
                cases s' with
                | mk stack path =>
                    simp_all
              childExhausted := hcursor
            }
          else none
        else none
      else none

/-- Soundness is conditional on the recognizer actually returning this
witness for the exact caller-supplied target state. -/
theorem pythonDFSRecognizePop_sound
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (s s' : PythonDFSState)
    (w : PythonDFSPopWitness r s s')
    (hrecognized : pythonDFSRecognizePop r s s' = some w) :
    PythonDFSStep r weights moduli s s' := by
  cases hresult : pythonDFSRecognizePop r s s' with
  | none =>
      simp [hresult] at hrecognized
  | some found =>
      have hfound : found = w := by
        simpa [hresult] using hrecognized
      subst w
      rw [found.targetState]
      exact PythonDFSStep.pop s found.rest found.parent found.child
        found.sourceStack found.childExhausted

/-- Completeness for an arbitrary caller-supplied target state satisfying
the exact pop equations. The target is not restricted to a constructed
record literal. -/
theorem pythonDFSRecognizePop_complete
    (r : ℕ) (s s' : PythonDFSState)
    (rest : List DFSOperationalFrame)
    (parent child : DFSOperationalFrame)
    (hstack : s.stack = rest ++ [parent, child])
    (htargetStack : s'.stack = rest ++ [parent])
    (htargetPath : s'.path = s.path.dropLast)
    (hcursor : (r : ℤ) < child.nextCoefficient) :
    ∃ w : PythonDFSPopWitness r s s',
      pythonDFSRecognizePop r s s' = some w := by
  -- Destruct both state records first, then substitute their concrete fields.
  -- This reduces the recognizer's reverse-stack match by computation; it
  -- avoids rewriting the scrutinee of a dependent equation match.
  cases s with
  | mk sourceStack sourcePath =>
      cases s' with
      | mk targetStack targetPath =>
          change sourceStack = rest ++ [parent, child] at hstack
          change targetStack = rest ++ [parent] at htargetStack
          change targetPath = sourcePath.dropLast at htargetPath
          subst sourceStack
          subst targetStack
          subst targetPath
          refine ⟨{
            rest := rest
            parent := parent
            child := child
            sourceStack := rfl
            targetStack := rfl
            targetPath := rfl
            targetState := rfl
            childExhausted := hcursor
          }, ?_⟩
          simp [pythonDFSRecognizePop, pythonDFSLastTwo_complete, hcursor]

/-- These compile-time examples define the recognizer's rejection boundary.
Negative recognizer checks: stacks without two frames are rejected. -/
example (r : ℕ) (s' : PythonDFSState) :
    pythonDFSRecognizePop r { stack := [], path := [] } s' = none := by
  simp [pythonDFSRecognizePop, pythonDFSLastTwo]

example (r : ℕ) (frame : DFSOperationalFrame) (s' : PythonDFSState) :
    pythonDFSRecognizePop r { stack := [frame], path := [] } s' = none := by
  simp [pythonDFSRecognizePop, pythonDFSLastTwo]

/-- A child whose cursor has not passed the radius cannot be popped. -/
example (r : ℕ) (parent child : DFSOperationalFrame)
    (path : List ℤ) (s' : PythonDFSState)
    (hcursor : child.nextCoefficient ≤ (r : ℤ)) :
    pythonDFSRecognizePop r { stack := [parent, child], path := path } s' = none := by
  simp [pythonDFSRecognizePop, pythonDFSLastTwo, hcursor]

/-- A mismatching target stack is rejected even when the child is exhausted. -/
example (r : ℕ) (parent child : DFSOperationalFrame)
    (hcursor : (r : ℤ) < child.nextCoefficient) :
    pythonDFSRecognizePop r
      { stack := [parent, child], path := [] }
      { stack := [], path := [] } = none := by
  simp [pythonDFSRecognizePop, pythonDFSLastTwo, hcursor]

/-- A mismatching target path is rejected even when the target stack matches. -/
example (r : ℕ) (parent child : DFSOperationalFrame)
    (hcursor : (r : ℤ) < child.nextCoefficient) :
    pythonDFSRecognizePop r
      { stack := [parent, child], path := [] }
      { stack := [parent], path := [0] } = none := by
  simp [pythonDFSRecognizePop, pythonDFSLastTwo, hcursor]

/-! ## A5 — witness-pending frontier for DFS completeness

A pending frame records a genuine bounded completion whose next coefficient
has not yet been passed by that frame's cursor. The state-level predicate
allows the witness to be pending in any frame, not only the active child:
while a child is explored, its parent may still hold a later sibling choice.
This is the frontier invariant needed to rule out root exhaustion.
-/

/-- A frame has a not-yet-passed coefficient choice with a genuine bounded
completion of the remaining suffix to one of its retained targets. -/
def DFSFrameHasPendingCompletion
    (r : ℕ) (weights : List ℤ) (frame : DFSOperationalFrame) : Prop :=
  ∃ (weight coefficient : ℤ) (tail : List ℤ) (target : ℤ),
    weights[frame.index]? = some weight ∧
    -(r : ℤ) ≤ coefficient ∧
    coefficient ≤ (r : ℤ) ∧
    frame.nextCoefficient ≤ coefficient ∧
    target ∈ frame.candidates ∧
    tail ∈ boundedCoefficientLists r (weights.drop (frame.index + 1)) ∧
    frame.partialSum + coefficient * weight +
      listWeightedSum (weights.drop (frame.index + 1)) tail = target

/-- Some frame in the live DFS stack still owns an unvisited coefficient
choice with a genuine completion. -/
def DFSStateHasPendingCompletion
    (r : ℕ) (weights : List ℤ) (state : DFSOperationalState) : Prop :=
  ∃ frame, frame ∈ state.frames ∧
    DFSFrameHasPendingCompletion r weights frame

/-- Invert one constructor of the bounded coefficient-list family.
The head is a valid coefficient and the tail belongs to the remaining suffix. -/
private theorem boundedCoefficientLists_cons_inv
    (r : ℕ) (weight : ℤ) (weights coefficients : List ℤ)
    (hcoeff : coefficients ∈ boundedCoefficientLists r (weight :: weights)) :
    ∃ coefficient tail,
      coefficients = coefficient :: tail ∧
      -(r : ℤ) ≤ coefficient ∧
      coefficient ≤ (r : ℤ) ∧
      tail ∈ boundedCoefficientLists r weights := by
  have hcoeff' :
      coefficients ∈
        ((Finset.univ : Finset (Fin (2 * r + 1))).product
          (boundedCoefficientLists r weights)).image
          (fun pair => (((pair.1.val : ℤ) - (r : ℤ)) :: pair.2)) := by
    simpa only [boundedCoefficientLists] using hcoeff
  rcases Finset.mem_image.mp hcoeff' with ⟨⟨head, tail⟩, hpair, hEq⟩
  have htail : tail ∈ boundedCoefficientLists r weights :=
    (Finset.mem_product.mp hpair).2
  have hheadLt : head.val < 2 * r + 1 := head.isLt
  have hheadLower : -(r : ℤ) ≤ (head.val : ℤ) - (r : ℤ) := by
    omega
  have hheadUpper : (head.val : ℤ) - (r : ℤ) ≤ (r : ℤ) := by
    omega
  subst coefficients
  exact ⟨(head.val : ℤ) - (r : ℤ), tail, rfl,
    hheadLower, hheadUpper, htail⟩

/-- Popping an exhausted child cannot destroy a pending completion.
The pending witness cannot belong to the child: its coefficient is at most
the radius, while the exhausted child's cursor is radius plus one. Any
pending witness in the parent or an older ancestor remains in the stack. -/
theorem dfs_pop_preserves_pending_completion
    (r : ℕ) (weights : List ℤ)
    {state : DFSOperationalState}
    (child parent : DFSOperationalFrame)
    (rest : List DFSOperationalFrame)
    (hframes : state.frames = child :: parent :: rest)
    (hcursor : child.nextCoefficient = (r : ℤ) + 1)
    (hpending : DFSStateHasPendingCompletion r weights state) :
    DFSStateHasPendingCompletion r weights (operationalPop state) := by
  rcases hpending with ⟨frame, hframeMem, hframePending⟩
  rw [hframes] at hframeMem
  simp only [List.mem_cons] at hframeMem
  rcases hframeMem with hframeEq | hancestorMem
  · subst frame
    rcases hframePending with
      ⟨weight, coefficient, tail, target, _hweight,
        _hcoefficientLower, hcoefficientUpper, hcursorPending,
        _htarget, _htail, _hcompletion⟩
    omega
  · refine ⟨frame, ?_, hframePending⟩
    simpa [operationalPop, hframes] using hancestorMem

/-- Advancing the active frame preserves a genuine pending completion.
If the witness coefficient is later than the current cursor, it remains
unvisited. If it is the current coefficient, the executable no-false-negative
filter forces either a viable child or terminal success, contradicting the
guards of an advance event. -/
theorem dfs_advance_preserves_pending_completion
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    {state : DFSOperationalState}
    (frame : DFSOperationalFrame)
    (rest : List DFSOperationalFrame)
    (weight : ℤ)
    (hframes : state.frames = frame :: rest)
    (_hcursor : frame.nextCoefficient ≤ (r : ℤ))
    (hweight : weights[frame.index]? = some weight)
    (hnotPush :
      ¬ (frame.index + 1 < weights.length ∧
        pythonViableCandidatesExecutable
          r weights (frame.index + 1)
          (frame.partialSum + frame.nextCoefficient * weight)
          moduli frame.candidates ≠ []))
    (hnotSuccess :
      ¬ (frame.index + 1 = weights.length ∧
        ∃ target ∈ pythonViableCandidatesExecutable
          r weights (frame.index + 1)
          (frame.partialSum + frame.nextCoefficient * weight)
          moduli frame.candidates,
          frame.partialSum + frame.nextCoefficient * weight = target))
    (hpending : DFSStateHasPendingCompletion r weights state) :
    DFSStateHasPendingCompletion r weights (operationalAdvance state) := by
  rcases hpending with ⟨pendingFrame, hframeMem, hframePending⟩
  rw [hframes] at hframeMem
  simp only [List.mem_cons] at hframeMem
  rcases hframeMem with hactive | hancestor
  · subst pendingFrame
    rcases hframePending with
      ⟨pendingWeight, coefficient, tail, target, hpendingWeight,
        hcoefficientLower, hcoefficientUpper, hcursorPending,
        htarget, htail, hcompletion⟩
    have hindex : frame.index < weights.length := by
      by_contra hnot
      have hnone : weights[frame.index]? = none :=
        (List.getElem?_eq_none_iff).2 (by omega)
      rw [hweight] at hnone
      contradiction
    have hpendingWeightEq : pendingWeight = weight :=
      Option.some.inj (hpendingWeight.symm.trans hweight)
    by_cases hlater : frame.nextCoefficient < coefficient
    · refine ⟨{ frame with nextCoefficient := frame.nextCoefficient + 1 },
        ?_, ?_⟩
      · simp [operationalAdvance, advanceOperationalFrames, hframes]
      · refine ⟨pendingWeight, coefficient, tail, target,
          hpendingWeight, hcoefficientLower, hcoefficientUpper, ?_,
          htarget, htail, hcompletion⟩
        change frame.nextCoefficient + 1 ≤ coefficient
        omega
    · have hselected : frame.nextCoefficient = coefficient :=
        le_antisymm hcursorPending (le_of_not_gt hlater)
      have hselectedCompletion :
          frame.partialSum + frame.nextCoefficient * weight +
            listWeightedSum (weights.drop (frame.index + 1)) tail =
              target := by
        simpa [hselected, hpendingWeightEq] using hcompletion
      have hviable :
          target ∈ pythonViableCandidatesExecutable
            r weights (frame.index + 1)
            (frame.partialSum + frame.nextCoefficient * weight)
            moduli frame.candidates :=
        python_viable_candidates_executable_preserve_bounded_completion
          r weights (frame.index + 1)
          (frame.partialSum + frame.nextCoefficient * weight)
          target moduli frame.candidates tail hmoduli htarget htail
          hselectedCompletion
      by_cases hnonterminal : frame.index + 1 < weights.length
      · exfalso
        apply hnotPush
        refine ⟨hnonterminal, ?_⟩
        intro hempty
        rw [hempty] at hviable
        simp at hviable
      · have hterminal : frame.index + 1 = weights.length := by omega
        have hdrop : weights.drop (frame.index + 1) = [] := by
          simp [hterminal]
        have htailEmpty : tail = [] := by
          have htail' : tail ∈ boundedCoefficientLists r [] := by
            simpa [hdrop] using htail
          simpa [boundedCoefficientLists] using htail'
        subst tail
        have hsuccess :
            frame.partialSum + frame.nextCoefficient * weight = target := by
          simpa [hdrop, listWeightedSum] using hselectedCompletion
        exfalso
        exact hnotSuccess ⟨hterminal, target, hviable, hsuccess⟩
  · refine ⟨pendingFrame, ?_, hframePending⟩
    simpa [operationalAdvance, advanceOperationalFrames, hframes] using
      (Or.inr hancestor :
        pendingFrame =
          { frame with nextCoefficient := frame.nextCoefficient + 1 } ∨
        pendingFrame ∈ rest)

/-- A PUSH transition preserves a genuine pending completion.
A witness for a later sibling remains in the advanced parent. A witness for
the selected coefficient is transferred to the child: its remaining bounded
coefficient list is split at the child's first weight, and the executable
viability filter retains the target by the no-false-negative theorem. -/
theorem dfs_push_preserves_pending_completion
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    {state : DFSOperationalState}
    (parent child : DFSOperationalFrame)
    (rest : List DFSOperationalFrame)
    (coefficient weight : ℤ)
    (hframes : state.frames = parent :: rest)
    (hcoefficient : coefficient = parent.nextCoefficient)
    (hweight : weights[parent.index]? = some weight)
    (hindex : child.index = parent.index + 1)
    (hsum : child.partialSum =
      parent.partialSum + coefficient * weight)
    (hchildCursor : child.nextCoefficient = -(r : ℤ))
    (hcandidates : child.candidates =
      pythonViableCandidatesExecutable
        r weights child.index child.partialSum moduli parent.candidates)
    (hnonterminal : child.index < weights.length)
    (hpending : DFSStateHasPendingCompletion r weights state) :
    DFSStateHasPendingCompletion r weights
      (operationalPushChild state child coefficient) := by
  rcases hpending with ⟨pendingFrame, hframeMem, hframePending⟩
  rw [hframes] at hframeMem
  simp only [List.mem_cons] at hframeMem
  rcases hframeMem with hactive | hancestor
  · subst pendingFrame
    rcases hframePending with
      ⟨pendingWeight, pendingCoefficient, tail, target, hpendingWeight,
        hcoefficientLower, hcoefficientUpper, hcursorPending,
        htarget, htail, hcompletion⟩
    by_cases hlater : parent.nextCoefficient < pendingCoefficient
    · refine ⟨{ parent with nextCoefficient := parent.nextCoefficient + 1 },
        ?_, ?_⟩
      · simp [operationalPushChild, advanceOperationalFrames, hframes]
      · refine ⟨pendingWeight, pendingCoefficient, tail, target,
          hpendingWeight, hcoefficientLower, hcoefficientUpper, ?_,
          htarget, htail, hcompletion⟩
        change parent.nextCoefficient + 1 ≤ pendingCoefficient
        omega
    · have hselected : pendingCoefficient = coefficient := by
        omega
      have hpendingWeightEq : pendingWeight = weight :=
        Option.some.inj (hpendingWeight.symm.trans hweight)
      have hselectedCompletion :
          parent.partialSum + coefficient * weight +
            listWeightedSum (weights.drop child.index) tail = target := by
        simpa [hselected, hpendingWeightEq, hindex] using hcompletion
      have htailAtChild :
          tail ∈ boundedCoefficientLists r (weights.drop child.index) := by
        rw [hindex]
        exact htail
      have hdrop :
          weights.drop child.index =
            weights[child.index]'hnonterminal ::
              weights.drop (child.index + 1) :=
        list_drop_cursor_eq_cons_drop_succ weights child.index hnonterminal
      rw [hdrop] at htailAtChild
      rcases boundedCoefficientLists_cons_inv r
          (weights[child.index]'hnonterminal)
          (weights.drop (child.index + 1)) tail htailAtChild with
        ⟨nextCoefficient, tail', htailEq, hnextLower, hnextUpper, htail'⟩
      have hnextWeight :
          weights[child.index]? = some (weights[child.index]'hnonterminal) := by
        simp
      -- The child starts at child.index, so its viability filter needs
      -- the coefficient for that first child weight as well as the remaining tail.
      have hchildCoefficients :
          nextCoefficient :: tail' ∈
            boundedCoefficientLists r (weights.drop child.index) := by
        rw [hdrop, ← htailEq]
        exact htailAtChild
      have hchildTailSum :
          listWeightedSum (weights.drop child.index) (nextCoefficient :: tail') =
            listWeightedSum (weights.drop child.index) tail := by
        rw [htailEq]
      have hchildCompletion :
          child.partialSum +
              listWeightedSum (weights.drop child.index) (nextCoefficient :: tail') =
                target := by
        calc
          child.partialSum +
              listWeightedSum (weights.drop child.index) (nextCoefficient :: tail') =
              parent.partialSum + coefficient * weight +
                listWeightedSum (weights.drop child.index) tail := by
                  rw [hsum, hchildTailSum]
          _ = target := hselectedCompletion
      have htargetViable :
          target ∈ pythonViableCandidatesExecutable
            r weights child.index child.partialSum moduli parent.candidates :=
        python_viable_candidates_executable_preserve_bounded_completion
          r weights child.index child.partialSum target moduli parent.candidates
          (nextCoefficient :: tail') hmoduli htarget hchildCoefficients hchildCompletion
      have htargetChild : target ∈ child.candidates := by
        rw [hcandidates]
        exact htargetViable
      refine ⟨child, ?_, ?_⟩
      · simp [operationalPushChild, advanceOperationalFrames, hframes]
      · refine ⟨weights[child.index]'hnonterminal, nextCoefficient,
          tail', target, hnextWeight, hnextLower, hnextUpper, ?_,
          htargetChild, htail', (by
            rw [hdrop, listWeightedSum] at hchildCompletion
            simpa [add_assoc] using hchildCompletion)⟩
        rw [hchildCursor]
        exact hnextLower
  · refine ⟨pendingFrame, ?_, hframePending⟩
    simp [operationalPushChild, advanceOperationalFrames, hframes, hancestor]

/-- A root-only state with a pending completion cannot be exhausted:
the pending coefficient is bounded above by r and is not below the
root cursor, contradicting the root-exhaustion cursor guard. -/
theorem dfs_root_exhaustion_impossible_of_pending_completion
    (r : ℕ) (weights : List ℤ)
    {state next : DFSOperationalState}
    (hpending : DFSStateHasPendingCompletion r weights state)
    (hevent : DFSRootExhaustion r state next) : False := by
  rcases hevent with ⟨root, hframes, hrootCursor⟩
  rcases hpending with
    ⟨frame, hframeMem, weight, coefficient, tail, target,
      _hweight, _hcoefficientLower, hcoefficientUpper,
      hcursorPending, _htarget, _htail, _hcompletion⟩
  rw [hframes] at hframeMem
  simp only [List.mem_singleton] at hframeMem
  subst frame
  omega

/-- Any concrete bounded signed-sum witness creates a pending completion
in the actual initialized root frame. The root candidate is retained by
the executable viability filter using the existing no-false-negative
theorem; no new pruning assumption is introduced. -/
theorem dfs_initial_state_has_pending_completion
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ [])
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hinitial :
      pythonViableCandidatesExecutable r weights 0 0 moduli
        (pythonSignedInitialTargets scale) ≠ [])
    (target : ℤ) (coefficients : List ℤ)
    (htarget : target ∈ pythonSignedInitialTargets scale)
    (hcoeff : coefficients ∈ boundedCoefficientLists r weights)
    (hcompletion : listWeightedSum weights coefficients = target) :
    DFSStateHasPendingCompletion r weights
      (dfsOperationalInitialState r weights scale moduli) := by
  cases weights with
  | nil =>
      simp at hweights
  | cons weight rest =>
      obtain ⟨coefficient, tail, hsplit, hcoefficientLower,
        hcoefficientUpper, htail⟩ :=
        bounded_coefficient_lists_cons_decomposition
          r weight rest coefficients hcoeff
      subst coefficients
      have htargetCandidate :
          target ∈ pythonViableCandidatesExecutable
            r (weight :: rest) 0 0 moduli
              (pythonSignedInitialTargets scale) :=
        python_viable_candidates_executable_preserve_bounded_completion
          r (weight :: rest) 0 0 target moduli
          (pythonSignedInitialTargets scale) (coefficient :: tail)
          hmoduli htarget
          (by simpa using
            (bounded_coefficient_lists_cons_intro r weight rest
              coefficient tail hcoefficientLower hcoefficientUpper htail))
          (by simpa [listWeightedSum] using hcompletion)
      let root : DFSOperationalFrame :=
        { index := 0
          partialSum := 0
          candidates := pythonViableCandidatesExecutable
            r (weight :: rest) 0 0 moduli (pythonSignedInitialTargets scale)
          nextCoefficient := -(r : ℤ) }
      refine ⟨root, ?_, weight, coefficient, tail, target, ?_, 
        hcoefficientLower, hcoefficientUpper, ?_, htargetCandidate, ?_, ?_⟩
      · simp [root, dfsOperationalInitialState, hinitial]
      · simp [root]
      · simp [root]
        omega
      · simpa [root] using htail
      · simpa [root, listWeightedSum] using hcompletion


/-- Candidate composition of the three pending-completion preservation lemmas.
This concerns the operational relation only, not a proof of Python refinement. -/
theorem dfs_step_preserves_pending_completion
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    {s s' : DFSOperationalState}
    (hpending : DFSStateHasPendingCompletion r weights s)
    (hstep : DFSStep r weights moduli s s') :
    DFSStateHasPendingCompletion r weights s' := by
  cases hstep with
  | advance frame rest weight hframes hcursor hweight hnotPush hnotSuccess =>
      exact dfs_advance_preserves_pending_completion
        r weights moduli hmoduli frame rest weight hframes hcursor hweight
        hnotPush hnotSuccess hpending
  | push parent child rest coefficient weight hframes hcursor hcoefficient
      hweight hindex hsum hchildCursor hcandidates hnonterminal hviable =>
      exact dfs_push_preserves_pending_completion
        r weights moduli hmoduli parent child rest coefficient weight
        hframes hcoefficient hweight hindex hsum hchildCursor hcandidates
        hnonterminal hpending
  | pop child parent rest hframes hcursor =>
      exact dfs_pop_preserves_pending_completion
        r weights child parent rest hframes hcursor hpending



/-! ## T10.3 — constructive ADVANCE and PUSH transition recognition

The recognizers below inspect concrete bottom-first Python source and target
states. They do not define Python transitions by reusing the Lean relation:
they extract the final source frame(s), check the exact target update, and
return constructor-specific witnesses.
-/

/-- Executable decomposition of the final frame of a bottom-first stack. -/
structure PythonDFSLastWitness (xs : List DFSOperationalFrame) where
  rest : List DFSOperationalFrame
  frame : DFSOperationalFrame
  sourceStack : xs = rest ++ [frame]

/-- Extract the final frame using reverse/list pattern matching and a
decidable reconstruction equality. -/
def pythonDFSLast (xs : List DFSOperationalFrame) :
    Option (PythonDFSLastWitness xs) :=
  match xs.reverse with
  | frame :: reversedRest =>
      if h : xs = reversedRest.reverse ++ [frame] then
        some ⟨reversedRest.reverse, frame, h⟩
      else none
  | [] => none

/-- Completeness of the final-frame extractor. -/
theorem pythonDFSLast_complete
    (rest : List DFSOperationalFrame) (frame : DFSOperationalFrame) :
    pythonDFSLast (rest ++ [frame]) =
      some ⟨rest, frame, by simp⟩ := by
  simp [pythonDFSLast, List.reverse_append, List.reverse_reverse]

/-- A concrete ADVANCE witness contains every guard of the Python branch
and the exact bottom-first target update. -/
structure PythonDFSAdvanceWitness
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (s s' : PythonDFSState) where
  rest : List DFSOperationalFrame
  frame : DFSOperationalFrame
  weight : ℤ
  sourceStack : s.stack = rest ++ [frame]
  targetStack : s'.stack =
    rest ++ [{ frame with nextCoefficient := frame.nextCoefficient + 1 }]
  targetPath : s'.path = s.path
  targetState : s' =
    { stack := rest ++
        [{ frame with nextCoefficient := frame.nextCoefficient + 1 }],
      path := s.path }
  cursorBound : frame.nextCoefficient ≤ (r : ℤ)
  weightAt : weights[frame.index]? = some weight
  noViableChild :
    ¬ (frame.index + 1 < weights.length ∧
      pythonViableCandidatesExecutable
        r weights (frame.index + 1)
        (frame.partialSum + frame.nextCoefficient * weight)
        moduli frame.candidates ≠ [])
  noTerminalSuccess :
    ¬ (frame.index + 1 = weights.length ∧
      ∃ target ∈ pythonViableCandidatesExecutable
        r weights (frame.index + 1)
        (frame.partialSum + frame.nextCoefficient * weight)
        moduli frame.candidates,
        frame.partialSum + frame.nextCoefficient * weight = target)

/-- Recognize the concrete Python ADVANCE branch. A successful result
contains the exact source decomposition, arithmetic lookup, branch guards,
and target state. -/
def pythonDFSRecognizeAdvance
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (s s' : PythonDFSState) :
    Option (PythonDFSAdvanceWitness r weights moduli s s') :=
  match pythonDFSLast s.stack with
  | none => none
  | some split =>
      let rest := split.rest
      let frame := split.frame
      match weights[frame.index]? with
      | none => none
      | some weight =>
          if hweightAt : weights[frame.index]? = some weight then
            if hcursor : frame.nextCoefficient ≤ (r : ℤ) then
              if hnoChild :
                  ¬ (frame.index + 1 < weights.length ∧
                    pythonViableCandidatesExecutable
                      r weights (frame.index + 1)
                      (frame.partialSum + frame.nextCoefficient * weight)
                      moduli frame.candidates ≠ []) then
                if hnoSuccess :
                    ¬ (frame.index + 1 = weights.length ∧
                      ∃ target ∈ pythonViableCandidatesExecutable
                        r weights (frame.index + 1)
                        (frame.partialSum + frame.nextCoefficient * weight)
                        moduli frame.candidates,
                        frame.partialSum + frame.nextCoefficient * weight = target) then
                  if htargetStack :
                      s'.stack = rest ++
                        [{ frame with nextCoefficient := frame.nextCoefficient + 1 }] then
                    if htargetPath : s'.path = s.path then
                      some {
                        rest := rest
                        frame := frame
                        weight := weight
                        sourceStack := split.sourceStack
                        targetStack := htargetStack
                        targetPath := htargetPath
                        targetState := by
                          cases s' with
                          | mk stack path =>
                              simp_all
                        cursorBound := hcursor
                        weightAt := hweightAt
                        noViableChild := hnoChild
                        noTerminalSuccess := hnoSuccess
                      }
                    else none
                  else none
                else none
              else none
            else none
            else none

/-- Soundness: every recognized ADVANCE is an actual constructor of
PythonDFSStep for the exact caller-supplied target state. -/
theorem pythonDFSRecognizeAdvance_sound
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (s s' : PythonDFSState)
    (w : PythonDFSAdvanceWitness r weights moduli s s')
    (hrecognized : pythonDFSRecognizeAdvance r weights moduli s s' = some w) :
    PythonDFSStep r weights moduli s s' := by
  cases hresult : pythonDFSRecognizeAdvance r weights moduli s s' with
  | none =>
      simp [hresult] at hrecognized
  | some found =>
      have hfound : found = w := by
        simpa [hresult] using hrecognized
      subst w
      rw [found.targetState]
      exact PythonDFSStep.advance s found.rest found.frame found.weight
        found.sourceStack found.cursorBound found.weightAt
        found.noViableChild found.noTerminalSuccess

/-- Completeness for every concrete ADVANCE update satisfying the exact
Python branch guards. -/
theorem pythonDFSRecognizeAdvance_complete
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (s s' : PythonDFSState)
    (rest : List DFSOperationalFrame)
    (frame : DFSOperationalFrame) (weight : ℤ)
    (hsourceStack : s.stack = rest ++ [frame])
    (hcursor : frame.nextCoefficient ≤ (r : ℤ))
    (hweight : weights[frame.index]? = some weight)
    (hnoChild :
      ¬ (frame.index + 1 < weights.length ∧
        pythonViableCandidatesExecutable
          r weights (frame.index + 1)
          (frame.partialSum + frame.nextCoefficient * weight)
          moduli frame.candidates ≠ []))
    (hnoSuccess :
      ¬ (frame.index + 1 = weights.length ∧
        ∃ target ∈ pythonViableCandidatesExecutable
          r weights (frame.index + 1)
          (frame.partialSum + frame.nextCoefficient * weight)
          moduli frame.candidates,
          frame.partialSum + frame.nextCoefficient * weight = target))
    (htargetStack : s'.stack = rest ++
      [{ frame with nextCoefficient := frame.nextCoefficient + 1 }])
    (htargetPath : s'.path = s.path) :
    ∃ w : PythonDFSAdvanceWitness r weights moduli s s',
      pythonDFSRecognizeAdvance r weights moduli s s' = some w := by
  cases s with
  | mk sourceStack sourcePath =>
      cases s' with
      | mk targetStack targetPath =>
          change sourceStack = rest ++ [frame] at hsourceStack
          change targetStack = rest ++
            [{ frame with nextCoefficient := frame.nextCoefficient + 1 }] at htargetStack
          change targetPath = sourcePath at htargetPath
          subst sourceStack
          subst targetStack
          subst targetPath
          refine ⟨{
            rest := rest
            frame := frame
            weight := weight
            sourceStack := rfl
            targetStack := rfl
            targetPath := rfl
            targetState := rfl
            cursorBound := hcursor
            weightAt := hweight
            noViableChild := hnoChild
            noTerminalSuccess := hnoSuccess
          }, ?_⟩
          have hlast :
              pythonDFSLast (rest ++ [frame]) =
                some ⟨rest, frame, by simp⟩ :=
            pythonDFSLast_complete rest frame
          have hnoChildGuard :
              frame.index + 1 < weights.length →
                pythonViableCandidatesExecutable
                  r weights (frame.index + 1)
                  (frame.partialSum + frame.nextCoefficient * weight)
                  moduli frame.candidates = [] := by
            intro hindex
            by_contra hnonempty
            exact hnoChild ⟨hindex, hnonempty⟩
          have hnoSuccessGuard :
              frame.index + 1 = weights.length →
                frame.partialSum + frame.nextCoefficient * weight ∉
                  pythonViableCandidatesExecutable
                    r weights (frame.index + 1)
                    (frame.partialSum + frame.nextCoefficient * weight)
                    moduli frame.candidates := by
            intro hindex hmember
            apply hnoSuccess
            exact ⟨hindex, ⟨_, hmember, rfl⟩⟩
          simp [pythonDFSRecognizeAdvance, hlast, hweight, hcursor]
          exact ⟨hnoChildGuard, hnoSuccessGuard⟩

/-- A concrete PUSH witness records the old parent cursor, selected
coefficient, child frame, ordered candidate filter, and exact target lists. -/
structure PythonDFSPushWitness
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (s s' : PythonDFSState) where
  rest : List DFSOperationalFrame
  parent : DFSOperationalFrame
  child : DFSOperationalFrame
  weight : ℤ
  sourceStack : s.stack = rest ++ [parent]
  targetStack : s'.stack =
    rest ++ [{ parent with nextCoefficient := parent.nextCoefficient + 1 }, child]
  targetPath : s'.path = s.path ++ [parent.nextCoefficient]
  targetState : s' =
    { stack := rest ++
        [{ parent with nextCoefficient := parent.nextCoefficient + 1 }, child],
      path := s.path ++ [parent.nextCoefficient] }
  parentCursorBound : parent.nextCoefficient ≤ (r : ℤ)
  weightAt : weights[parent.index]? = some weight
  childIndex : child.index = parent.index + 1
  childPartialSum :
    child.partialSum = parent.partialSum + parent.nextCoefficient * weight
  childCursor : child.nextCoefficient = -(r : ℤ)
  childCandidates :
    child.candidates =
      pythonViableCandidatesExecutable
        r weights child.index child.partialSum moduli parent.candidates
  childNonterminal : child.index < weights.length
  childViable : child.candidates ≠ []

/-- Recognize the concrete Python PUSH branch by extracting the source
parent and target child, then checking every field of the append update. -/
def pythonDFSRecognizePush
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (s s' : PythonDFSState) :
    Option (PythonDFSPushWitness r weights moduli s s') :=
  match pythonDFSLast s.stack with
  | none => none
  | some source =>
      let rest := source.rest
      let parent := source.frame
      match pythonDFSLast s'.stack with
      | none => none
      | some target =>
          let child := target.frame
          match weights[parent.index]? with
          | none => none
          | some weight =>
              if hweightAt : weights[parent.index]? = some weight then
                if hcursor : parent.nextCoefficient ≤ (r : ℤ) then
                  if htargetStack :
                      s'.stack = rest ++
                        [{ parent with nextCoefficient := parent.nextCoefficient + 1 },
                          child] then
                    if htargetPath :
                        s'.path = s.path ++ [parent.nextCoefficient] then
                      if hchildIndex : child.index = parent.index + 1 then
                        if hchildSum :
                            child.partialSum =
                              parent.partialSum + parent.nextCoefficient * weight then
                          if hchildCursor : child.nextCoefficient = -(r : ℤ) then
                            if hchildCandidates :
                                child.candidates =
                                  pythonViableCandidatesExecutable
                                    r weights child.index child.partialSum moduli
                                    parent.candidates then
                              if hchildNonterminal : child.index < weights.length then
                                if hchildViable : child.candidates ≠ [] then
                                  some {
                                    rest := rest
                                    parent := parent
                                    child := child
                                    weight := weight
                                    sourceStack := source.sourceStack
                                    targetStack := htargetStack
                                    targetPath := htargetPath
                                    targetState := by
                                      cases s' with
                                      | mk stack path =>
                                          simp_all
                                    parentCursorBound := hcursor
                                    weightAt := hweightAt
                                    childIndex := hchildIndex
                                    childPartialSum := hchildSum
                                    childCursor := hchildCursor
                                    childCandidates := hchildCandidates
                                    childNonterminal := hchildNonterminal
                                    childViable := hchildViable
                                  }
                                else none
                              else none
                            else none
                          else none
                        else none
                      else none
                    else none
                  else none
                else none
              else none

/-- Soundness: every recognized PUSH is a PythonDFSStep.push transition. -/
theorem pythonDFSRecognizePush_sound
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (s s' : PythonDFSState)
    (w : PythonDFSPushWitness r weights moduli s s')
    (hrecognized : pythonDFSRecognizePush r weights moduli s s' = some w) :
    PythonDFSStep r weights moduli s s' := by
  cases hresult : pythonDFSRecognizePush r weights moduli s s' with
  | none =>
      simp [hresult] at hrecognized
  | some found =>
      have hfound : found = w := by
        simpa [hresult] using hrecognized
      subst w
      rw [found.targetState]
      exact PythonDFSStep.push s found.rest found.parent found.child
        found.parent.nextCoefficient found.weight found.sourceStack
        found.parentCursorBound rfl found.weightAt found.childIndex
        found.childPartialSum found.childCursor found.childCandidates
        found.childNonterminal found.childViable

/-- Completeness for every concrete PUSH update satisfying the Python
frame, arithmetic, candidate-filter, and target-state equations. -/
theorem pythonDFSRecognizePush_complete
    (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (s s' : PythonDFSState)
    (rest : List DFSOperationalFrame)
    (parent child : DFSOperationalFrame) (weight : ℤ)
    (hsourceStack : s.stack = rest ++ [parent])
    (hcursor : parent.nextCoefficient ≤ (r : ℤ))
    (hweight : weights[parent.index]? = some weight)
    (hchildIndex : child.index = parent.index + 1)
    (hchildSum :
      child.partialSum = parent.partialSum + parent.nextCoefficient * weight)
    (hchildCursor : child.nextCoefficient = -(r : ℤ))
    (hchildCandidates :
      child.candidates =
        pythonViableCandidatesExecutable
          r weights child.index child.partialSum moduli parent.candidates)
    (hchildNonterminal : child.index < weights.length)
    (hchildViable : child.candidates ≠ [])
    (htargetStack : s'.stack = rest ++
      [{ parent with nextCoefficient := parent.nextCoefficient + 1 }, child])
    (htargetPath : s'.path = s.path ++ [parent.nextCoefficient]) :
    ∃ w : PythonDFSPushWitness r weights moduli s s',
      pythonDFSRecognizePush r weights moduli s s' = some w := by
  cases s with
  | mk sourceStack sourcePath =>
      cases s' with
      | mk targetStack targetPath =>
          change sourceStack = rest ++ [parent] at hsourceStack
          change targetStack = rest ++
            [{ parent with nextCoefficient := parent.nextCoefficient + 1 }, child] at htargetStack
          change targetPath = sourcePath ++ [parent.nextCoefficient] at htargetPath
          subst sourceStack
          subst targetStack
          subst targetPath
          refine ⟨{
            rest := rest
            parent := parent
            child := child
            weight := weight
            sourceStack := rfl
            targetStack := rfl
            targetPath := rfl
            targetState := rfl
            parentCursorBound := hcursor
            weightAt := hweight
            childIndex := hchildIndex
            childPartialSum := hchildSum
            childCursor := hchildCursor
            childCandidates := hchildCandidates
            childNonterminal := hchildNonterminal
            childViable := hchildViable
          }, ?_⟩
          let updated : DFSOperationalFrame :=
            { parent with nextCoefficient := parent.nextCoefficient + 1 }
          have hsourceLast :
              pythonDFSLast (rest ++ [parent]) =
                some ⟨rest, parent, by simp⟩ :=
            pythonDFSLast_complete rest parent
          have htargetLast :
              pythonDFSLast (rest ++ [updated, child]) =
                some ⟨rest ++ [updated], child, by simp⟩ := by
            simp [pythonDFSLast, List.reverse_append, List.reverse_reverse]
          dsimp only [updated] at htargetLast
          simp [pythonDFSRecognizePush, hsourceLast, htargetLast, hweight,
            hcursor, hchildIndex, hchildSum, hchildCursor,
            hchildCandidates]
          refine ⟨?_, ?_⟩
          · simpa [hchildIndex] using hchildNonterminal
          ·
            have hnonempty :
                pythonViableCandidatesExecutable
                  r weights (parent.index + 1)
                  (parent.partialSum + parent.nextCoefficient * weight)
                  moduli parent.candidates ≠ [] := by
              rw [← hchildIndex, ← hchildSum, ← hchildCandidates]
              exact hchildViable
            exact hnonempty

/-! Negative checks for the new recognizers: missing source frames and
invalid cursor bounds are rejected rather than mapped to a transition. -/

example (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (s' : PythonDFSState) :
    pythonDFSRecognizeAdvance r weights moduli
      { stack := [], path := [] } s' = none := by
  simp [pythonDFSRecognizeAdvance, pythonDFSLast]

example (r : ℕ) (weights : List ℤ) (moduli : List ℕ)
    (s' : PythonDFSState) :
    pythonDFSRecognizePush r weights moduli
      { stack := [], path := [] } s' = none := by
  simp [pythonDFSRecognizePush, pythonDFSLast]

#print axioms pythonDFSLast
#print axioms pythonDFSRecognizeAdvance
#print axioms pythonDFSRecognizeAdvance_sound
#print axioms pythonDFSRecognizeAdvance_complete
#print axioms pythonDFSRecognizePush
#print axioms pythonDFSRecognizePush_sound
#print axioms pythonDFSRecognizePush_complete

end AksiLatticeFormal

namespace AksiLatticeFormal

/-! ## T10.3 — invariant preservation for recognized Python transitions

These corollaries are placed after all three recognizers and their soundness
theorems, so every referenced declaration is in scope. -/

/-- A recognized concrete ADVANCE preserves the Lean operational invariant. -/
theorem pythonDFSRecognizeAdvance_preserves_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    {s s' : PythonDFSState}
    (hinv : DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean s))
    (w : PythonDFSAdvanceWitness r weights moduli s s')
    (hrecognized : pythonDFSRecognizeAdvance r weights moduli s s' = some w) :
    DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean s') := by
  have hpython : PythonDFSStep r weights moduli s s' :=
    pythonDFSRecognizeAdvance_sound r weights moduli s s' w hrecognized
  have hlean : DFSStep r weights moduli
      (pythonDFSStateToLean s) (pythonDFSStateToLean s') :=
    python_dfs_step_refines_lean r weights scale moduli hinv hpython
  exact dfs_step_preserves_invariant r weights scale moduli hmoduli hinv hlean

/-- A recognized concrete PUSH preserves the Lean operational invariant. -/
theorem pythonDFSRecognizePush_preserves_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    {s s' : PythonDFSState}
    (hinv : DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean s))
    (w : PythonDFSPushWitness r weights moduli s s')
    (hrecognized : pythonDFSRecognizePush r weights moduli s s' = some w) :
    DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean s') := by
  have hpython : PythonDFSStep r weights moduli s s' :=
    pythonDFSRecognizePush_sound r weights moduli s s' w hrecognized
  have hlean : DFSStep r weights moduli
      (pythonDFSStateToLean s) (pythonDFSStateToLean s') :=
    python_dfs_step_refines_lean r weights scale moduli hinv hpython
  exact dfs_step_preserves_invariant r weights scale moduli hmoduli hinv hlean

/-- A recognized concrete POP preserves the Lean operational invariant. -/
theorem pythonDFSRecognizePop_preserves_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    {s s' : PythonDFSState}
    (hinv : DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean s))
    (w : PythonDFSPopWitness r s s')
    (hrecognized : pythonDFSRecognizePop r s s' = some w) :
    DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean s') := by
  have hpython : PythonDFSStep r weights moduli s s' :=
    pythonDFSRecognizePop_sound r weights moduli s s' w hrecognized
  have hlean : DFSStep r weights moduli
      (pythonDFSStateToLean s) (pythonDFSStateToLean s') :=
    python_dfs_step_refines_lean r weights scale moduli hinv hpython
  exact dfs_step_preserves_invariant r weights scale moduli hmoduli hinv hlean

#print axioms pythonDFSRecognizeAdvance_preserves_invariant
#print axioms pythonDFSRecognizePush_preserves_invariant
#print axioms pythonDFSRecognizePop_preserves_invariant

end AksiLatticeFormal


namespace AksiLatticeFormal

/-! ## T11 — Python DFS operational invariant preservation

The three branch lemmas below state preservation for the exact concrete
Python state updates. They reuse the established Python-to-Lean one-step
simulation and the unchanged abstract invariant-preservation theorem.
The final theorem covers every constructor of PythonDFSStep.
-/

/-- T11 ADVANCE: the concrete cursor-only update preserves the operational
invariant, assuming the source state already satisfies it. -/
theorem python_dfs_advance_preserves_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (s : PythonDFSState) (rest : List DFSOperationalFrame)
    (frame : DFSOperationalFrame) (weight : ℤ)
    (hstack : s.stack = rest ++ [frame])
    (hcursor : frame.nextCoefficient ≤ (r : ℤ))
    (hweight : weights[frame.index]? = some weight)
    (hnotPush :
      ¬ (frame.index + 1 < weights.length ∧
        pythonViableCandidatesExecutable
          r weights (frame.index + 1)
          (frame.partialSum + frame.nextCoefficient * weight)
          moduli frame.candidates ≠ []))
    (hnotSuccess :
      ¬ (frame.index + 1 = weights.length ∧
        ∃ target ∈ pythonViableCandidatesExecutable
          r weights (frame.index + 1)
          (frame.partialSum + frame.nextCoefficient * weight)
          moduli frame.candidates,
          frame.partialSum + frame.nextCoefficient * weight = target))
    (hinv : DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean s)) :
    DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean
        { stack := rest ++
            [{ frame with nextCoefficient := frame.nextCoefficient + 1 }],
          path := s.path }) := by
  have hstep : PythonDFSStep r weights moduli s
      { stack := rest ++
          [{ frame with nextCoefficient := frame.nextCoefficient + 1 }],
        path := s.path } :=
    PythonDFSStep.advance s rest frame weight hstack hcursor hweight
      hnotPush hnotSuccess
  have hlean := python_dfs_step_refines_lean
    r weights scale moduli hinv hstep
  exact dfs_step_preserves_invariant
    r weights scale moduli hmoduli hinv hlean

/-- T11 PUSH: the concrete parent-advance/child-append update preserves the
operational invariant, including the coupled path append. -/
theorem python_dfs_push_preserves_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (s : PythonDFSState) (rest : List DFSOperationalFrame)
    (parent child : DFSOperationalFrame) (coefficient weight : ℤ)
    (hstack : s.stack = rest ++ [parent])
    (hcursor : parent.nextCoefficient ≤ (r : ℤ))
    (hcoefficient : coefficient = parent.nextCoefficient)
    (hweight : weights[parent.index]? = some weight)
    (hindex : child.index = parent.index + 1)
    (hsum : child.partialSum = parent.partialSum + coefficient * weight)
    (hchildCursor : child.nextCoefficient = -(r : ℤ))
    (hcandidates : child.candidates =
      pythonViableCandidatesExecutable
        r weights child.index child.partialSum moduli parent.candidates)
    (hnonterminal : child.index < weights.length)
    (hviable : child.candidates ≠ [])
    (hinv : DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean s)) :
    DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean
        { stack := rest ++
            [{ parent with nextCoefficient := parent.nextCoefficient + 1 },
              child],
          path := s.path ++ [coefficient] }) := by
  have hstep : PythonDFSStep r weights moduli s
      { stack := rest ++
          [{ parent with nextCoefficient := parent.nextCoefficient + 1 },
            child],
        path := s.path ++ [coefficient] } :=
    PythonDFSStep.push s rest parent child coefficient weight hstack
      hcursor hcoefficient hweight hindex hsum hchildCursor hcandidates
      hnonterminal hviable
  have hlean := python_dfs_step_refines_lean
    r weights scale moduli hinv hstep
  exact dfs_step_preserves_invariant
    r weights scale moduli hmoduli hinv hlean

/-- T11 POP: popping an exhausted non-root child together with the matching
path suffix preserves the operational invariant. -/
theorem python_dfs_pop_preserves_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (s : PythonDFSState) (rest : List DFSOperationalFrame)
    (parent child : DFSOperationalFrame)
    (hstack : s.stack = rest ++ [parent, child])
    (hcursorBeyond : (r : ℤ) < child.nextCoefficient)
    (hinv : DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean s)) :
    DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean
        { stack := rest ++ [parent], path := s.path.dropLast }) := by
  have hstep : PythonDFSStep r weights moduli s
      { stack := rest ++ [parent], path := s.path.dropLast } :=
    PythonDFSStep.pop s rest parent child hstack hcursorBeyond
  have hlean := python_dfs_step_refines_lean
    r weights scale moduli hinv hstep
  exact dfs_step_preserves_invariant
    r weights scale moduli hmoduli hinv hlean

/-- T11 unified one-step theorem: every admissible concrete Python DFS
transition preserves the unchanged Lean operational invariant. The cases
are exactly ADVANCE, PUSH, and non-root POP; terminal success and root
exhaustion remain separate events, not PythonDFSStep constructors. -/
theorem python_dfs_step_preserves_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    {s s' : PythonDFSState}
    (hinv : DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean s))
    (hstep : PythonDFSStep r weights moduli s s') :
    DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean s') := by
  cases hstep with
  | advance rest frame weight hstack hcursor hweight hnotPush hnotSuccess =>
      exact python_dfs_advance_preserves_invariant
        r weights scale moduli hmoduli s rest frame weight
        hstack hcursor hweight hnotPush hnotSuccess hinv
  | push rest parent child coefficient weight hstack hcursor
      hcoefficient hweight hindex hsum hchildCursor hcandidates
      hnonterminal hviable =>
      exact python_dfs_push_preserves_invariant
        r weights scale moduli hmoduli s rest parent child
        coefficient weight hstack hcursor hcoefficient hweight hindex
        hsum hchildCursor hcandidates hnonterminal hviable hinv
  | pop rest parent child hstack hcursorBeyond =>
      exact python_dfs_pop_preserves_invariant
        r weights scale moduli hmoduli s rest parent child
        hstack hcursorBeyond hinv

#print axioms python_dfs_advance_preserves_invariant
#print axioms python_dfs_push_preserves_invariant
#print axioms python_dfs_pop_preserves_invariant
#print axioms python_dfs_step_preserves_invariant

end AksiLatticeFormal


namespace AksiLatticeFormal

/-! ## T12 — derive finite-trace invariant preservation from validated initialization

The earlier generic finite-trace theorem accepts the initial invariant as a
proof argument. This corollary derives that invariant from the concrete
Python initializer and validated input hypotheses, so callers do not need
to supply an independent invariant certificate.
-/

/-- Every finite concrete Python DFS trace starting at the validated
nonempty-input initializer preserves the operational invariant. -/
theorem python_dfs_initial_trace_preserves_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ [])
    (hnodup : moduli.Nodup)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hinitial :
      pythonViableCandidatesExecutable r weights 0 0 moduli
        (pythonSignedInitialTargets scale) ≠ [])
    {finish : PythonDFSState}
    (htrace : PythonDFSReachable r weights moduli
      (pythonDFSInitialState r weights scale moduli) finish) :
    DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean finish) := by
  have hstart := python_initial_state_invariant
    r weights scale moduli hweights hnodup hmoduli hinitial
  exact python_dfs_reachable_preserves_lean_invariant
    r weights scale moduli hmoduli hstart htrace

/-- A proof-carrying finite-trace certificate beginning at the concrete
initializer has its finish-state invariant derived from input validity.
The certificate's stored startInvariant field is deliberately not used. -/
theorem python_dfs_initial_trace_certificate_preserves_invariant
    (r : ℕ) (weights : List ℤ) (scale : ℤ) (moduli : List ℕ)
    (hweights : weights ≠ [])
    (hnodup : moduli.Nodup)
    (hmoduli : ∀ p ∈ moduli, 2 ≤ p)
    (hinitial :
      pythonViableCandidatesExecutable r weights 0 0 moduli
        (pythonSignedInitialTargets scale) ≠ [])
    (certificate : PythonDFSTraceCertificate r weights scale moduli)
    (hstart : certificate.start =
      pythonDFSInitialState r weights scale moduli) :
    DFSOperationalStateInvariant r weights scale moduli
      (pythonDFSStateToLean certificate.finish) := by
  have hinitialInvariant := python_initial_state_invariant
    r weights scale moduli hweights hnodup hmoduli hinitial
  have hcertificateStart :
      DFSOperationalStateInvariant r weights scale moduli
        (pythonDFSStateToLean certificate.start) := by
    simpa [hstart] using hinitialInvariant
  exact python_dfs_reachable_preserves_lean_invariant
    r weights scale moduli hmoduli hcertificateStart
    (python_dfs_trace_certificate_reachable
      r weights scale moduli certificate)

#print axioms python_dfs_initial_trace_preserves_invariant
#print axioms python_dfs_initial_trace_certificate_preserves_invariant

end AksiLatticeFormal
