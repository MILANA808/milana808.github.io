import AKSI.DPCertificate.FiniteTable

/-!
Direct recurrence checker for externally supplied finite 0/1-knapsack DP
tables. It checks each supplied row against the following supplied row;
it does not construct the canonical suffix table or recompute the optimum.
-/

namespace AKSI.DPCertificate

/-- The expected current row, computed only from the supplied next row. -/
def expectedRecurrenceRow (item : Item) (capacity : Nat)
    (next : List Nat) : List Nat :=
  (List.range (capacity + 1)).map fun c =>
    if item.weight ≤ c then
      max (next.getD c 0)
        (item.value + next.getD (c - item.weight) 0)
    else
      next.getD c 0

/-- The table's mathematical local invariant. -/
def RecurrenceTableValid : List Item → Nat → List (List Nat) → Prop
  | [], capacity, [last] =>
      last = List.replicate (capacity + 1) 0
  | item :: rest, capacity, current :: next :: tail =>
      current = expectedRecurrenceRow item capacity next ∧
      RecurrenceTableValid rest capacity (next :: tail)
  | _, _, _ => False

/--
Structural Boolean checker. List equality checks both the exact row width
and every cell. The recursive shape rejects missing and extra rows.
-/
def checkRecurrenceRows : List Item → Nat → List (List Nat) → Bool
  | [], capacity, [last] =>
      decide (last = List.replicate (capacity + 1) 0)
  | item :: rest, capacity, current :: next :: tail =>
      decide (current = expectedRecurrenceRow item capacity next) &&
        checkRecurrenceRows rest capacity (next :: tail)
  | _, _, _ => false

/-- Public acceptance predicate for the supplied finite table. -/
def acceptsRecurrenceTable (items : List Item) (capacity : Nat)
    (candidate : List (List Nat)) : Bool :=
  checkRecurrenceRows items capacity candidate

/-- The direct checker accepts only tables satisfying every local equation. -/
theorem acceptsRecurrenceTable_sound (items : List Item) (capacity : Nat)
    (candidate : List (List Nat))
    (h : acceptsRecurrenceTable items capacity candidate = true) :
    RecurrenceTableValid items capacity candidate := by
  induction items generalizing candidate with
  | nil =>
      cases candidate with
      | nil =>
          simp [acceptsRecurrenceTable, checkRecurrenceRows] at h
      | cons last tail =>
          cases tail with
          | nil =>
              change decide (last = List.replicate (capacity + 1) 0) = true at h
              change last = List.replicate (capacity + 1) 0
              exact of_decide_eq_true h
          | cons extra rest =>
              simp [acceptsRecurrenceTable, checkRecurrenceRows] at h
  | cons item rest ih =>
      cases candidate with
      | nil =>
          simp [acceptsRecurrenceTable, checkRecurrenceRows] at h
      | cons current rows =>
          cases rows with
          | nil =>
              simp [acceptsRecurrenceTable, checkRecurrenceRows] at h
          | cons next tail =>
              change (decide (current = expectedRecurrenceRow item capacity next) &&
                checkRecurrenceRows rest capacity (next :: tail)) = true at h
              simp only [Bool.and_eq_true] at h
              obtain ⟨hrow, htail⟩ := h
              exact ⟨of_decide_eq_true hrow, ih (next :: tail) htail⟩

/-- Every table satisfying the invariant is accepted by the direct checker. -/
theorem acceptsRecurrenceTable_complete (items : List Item) (capacity : Nat)
    (candidate : List (List Nat))
    (h : RecurrenceTableValid items capacity candidate) :
    acceptsRecurrenceTable items capacity candidate = true := by
  induction items generalizing candidate with
  | nil =>
      cases candidate with
      | nil =>
          simp [RecurrenceTableValid] at h
      | cons last tail =>
          cases tail with
          | nil =>
              simpa [acceptsRecurrenceTable, checkRecurrenceRows,
                RecurrenceTableValid, h]
          | cons extra rest =>
              simp [RecurrenceTableValid] at h
  | cons item rest ih =>
      cases candidate with
      | nil =>
          simp [RecurrenceTableValid] at h
      | cons current rows =>
          cases rows with
          | nil =>
              simp [RecurrenceTableValid] at h
          | cons next tail =>
              rcases h with ⟨hrow, htail⟩
              have hrest :
                  checkRecurrenceRows rest capacity (next :: tail) = true := by
                simpa [acceptsRecurrenceTable] using ih (next :: tail) htail
              simp [acceptsRecurrenceTable, checkRecurrenceRows, hrow, hrest]

/-- A valid supplied table has exactly the canonical Bellman value in every
represented cell of its first row. -/
theorem recurrenceTableValid_firstRow_cell
    (items : List Item) (capacity : Nat) (candidate : List (List Nat))
    (hvalid : RecurrenceTableValid items capacity candidate)
    (c : Nat) (hc : c ≤ capacity) :
    (candidate.headD []).getD c 0 = dp items c := by
  induction items generalizing candidate c with
  | nil =>
      cases candidate with
      | nil =>
          simp [RecurrenceTableValid] at hvalid
      | cons last tail =>
          cases tail with
          | nil =>
              have hzero : last = List.replicate (capacity + 1) 0 := hvalid
              subst last
              have hlt : c < capacity + 1 := by omega
              simp [List.getD, hlt, dp]
          | cons extra rest =>
              simp [RecurrenceTableValid] at hvalid
  | cons item rest ih =>
      cases candidate with
      | nil =>
          simp [RecurrenceTableValid] at hvalid
      | cons current rows =>
          cases rows with
          | nil =>
              simp [RecurrenceTableValid] at hvalid
          | cons next tail =>
              rcases hvalid with ⟨hcurrent, htail⟩
              have hnext_c : next.getD c 0 = dp rest c := by
                simpa using ih (next :: tail) htail c hc
              have hnext_sub :
                  next.getD (c - item.weight) 0 =
                    dp rest (c - item.weight) := by
                simpa using ih (next :: tail) htail
                  (c - item.weight) (by omega)
              have hlt : c < capacity + 1 := by omega
              have hcurrent_cell :
                  current.getD c 0 =
                    if item.weight ≤ c then
                      max (next.getD c 0)
                        (item.value + next.getD (c - item.weight) 0)
                    else next.getD c 0 := by
                rw [hcurrent]
                simp [expectedRecurrenceRow, List.getD, hlt]
              change current.getD c 0 = dp (item :: rest) c
              rw [hcurrent_cell, hnext_c, hnext_sub]
              by_cases hfit : item.weight ≤ c <;> simp [dp, hfit]


/-- Main result: acceptance of the direct checker certifies that the first
row's value at the requested capacity is the exact 0/1-knapsack optimum. -/
theorem acceptsRecurrenceTable_optimality
    (items : List Item) (capacity : Nat) (candidate : List (List Nat))
    (haccepted : acceptsRecurrenceTable items capacity candidate = true) :
    (candidate.headD []).getD capacity 0 = dp items capacity := by
  exact recurrenceTableValid_firstRow_cell items capacity candidate
    (acceptsRecurrenceTable_sound items capacity candidate haccepted)
    capacity (Nat.le_refl capacity)

end AKSI.DPCertificate
