import AKSI.DPCertificate.FiniteTable

/-!
A small independent acceptance predicate for finite DP tables.

The checker compares an externally supplied finite nested-list table with
the canonical finite table generated from the Lean mathematical recurrence.
This is a typed-data boundary only: JSON parsing and byte-level transport
validation are intentionally outside this module.
-/

namespace AKSI.DPCertificate

/-- Boolean acceptance predicate for a finite suffix table. -/
def acceptsFiniteTable (items : List Item) (capacity : Nat)
    (candidate : List (List Nat)) : Bool :=
  decide (candidate = finiteSuffixTable items capacity)

/-- Acceptance is sound: an accepted table equals the Lean finite DP table. -/
theorem acceptsFiniteTable_sound (items : List Item) (capacity : Nat)
    (candidate : List (List Nat))
    (h : acceptsFiniteTable items capacity = true) :
    candidate = finiteSuffixTable items capacity := by
  simp [acceptsFiniteTable] at h
  exact h

/-- The canonical finite table is always accepted. -/
theorem acceptsFiniteTable_complete (items : List Item) (capacity : Nat) :
    acceptsFiniteTable items capacity (finiteSuffixTable items capacity) = true := by
  simp [acceptsFiniteTable]

/-- The first row of the canonical finite table is the finite Bellman row. -/
theorem finiteSuffixTable_head (items : List Item) (capacity : Nat) :
    (finiteSuffixTable items capacity).headD [] =
      finiteRow capacity ((suffixRows items).headD (fun _ => 0)) := by
  simp [finiteSuffixTable]

/--
The capacity-W cell in the first row of the canonical finite table is
exactly the Bellman optimum for the complete item list.
-/
theorem finiteSuffixTable_optimum_cell (items : List Item) (capacity : Nat) :
    ((finiteSuffixTable items capacity).headD [])[capacity]!'(by
      simp [finiteSuffixTable, finiteRow]) = dp items capacity := by
  rw [finiteSuffixTable_head]
  have hrow := finiteRow_get capacity
    ((suffixRows items).headD (fun _ => 0))
    (⟨capacity, by omega⟩ : Fin (capacity + 1))
  simpa [suffixRows_head_eq_dp] using hrow

/--
If the finite-table checker accepts a candidate, its first row's final
capacity cell is the mathematical optimum.
-/
theorem acceptsFiniteTable_optimum (items : List Item) (capacity : Nat)
    (candidate : List (List Nat))
    (h : acceptsFiniteTable items capacity candidate = true) :
    (candidate.headD [])[capacity]!'(by
      have heq := acceptsFiniteTable_sound items capacity candidate h
      rw [heq]
      simp [finiteSuffixTable, finiteRow]) = dp items capacity := by
  have heq := acceptsFiniteTable_sound items capacity candidate h
  rw [heq]
  exact finiteSuffixTable_optimum_cell items capacity

end AKSI.DPCertificate
