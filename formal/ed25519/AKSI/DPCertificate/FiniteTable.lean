import AKSI.DPCertificate.Table

/-!
Finite list representation of the suffix DP table.

Each row contains exactly capacities 0 through the requested capacity. The
representation uses List Nat, matching the finite nested-list shape emitted
by Python. This module proves dimensions and cell correspondence; it does
not parse JSON or prove Python implementation correctness.
-/

namespace AKSI.DPCertificate

/-- Restrict a mathematical DP row to capacities 0 through capacity. -/
def finiteRow (capacity : Nat) (row : DPRow) : List Nat :=
  (List.range (capacity + 1)).map row

/-- A finite row contains exactly one cell for every allowed capacity. -/
theorem finiteRow_length (capacity : Nat) (row : DPRow) :
    (finiteRow capacity row).length = capacity + 1 := by
  simp [finiteRow]

/-- Every finite-row cell agrees with its function-indexed source row. -/
theorem finiteRow_get (capacity : Nat) (row : DPRow)
    (c : Fin (capacity + 1)) :
    (finiteRow capacity row)[c.val]'(by simp [finiteRow]) = row c.val := by
  simp [finiteRow]

/-- Finite suffix table, preserving the same row order as Python. -/
def finiteSuffixTable (items : List Item) (capacity : Nat) :
    List (List Nat) :=
  (suffixRows items).map (finiteRow capacity)

/-- There is one table row for each suffix, including the empty suffix. -/
theorem suffixRows_length (items : List Item) :
    (suffixRows items).length = items.length + 1 := by
  induction items with
  | nil => simp [suffixRows]
  | cons item rest ih => simp [suffixRows, ih]

/-- The finite representation preserves the number of suffix rows. -/
theorem finiteSuffixTable_length (items : List Item) (capacity : Nat) :
    (finiteSuffixTable items capacity).length = items.length + 1 := by
  simp [finiteSuffixTable, suffixRows_length]

/-- Every row in the finite table has exactly capacity + 1 cells. -/
theorem finiteSuffixTable_row_length (items : List Item) (capacity : Nat)
    (i : Fin (finiteSuffixTable items capacity).length) :
    ((finiteSuffixTable items capacity).get i).length = capacity + 1 := by
  simp [finiteSuffixTable, finiteRow_length]

/--
Cell-level correspondence: each finite row cell equals the value at the
same capacity in its corresponding function-indexed suffix row.
-/
theorem finiteSuffixTable_cell (items : List Item) (capacity : Nat)
    (i : Fin (finiteSuffixTable items capacity).length)
    (c : Fin (capacity + 1)) :
    ((finiteSuffixTable items capacity).get i)[c.val]'(by
      simp [finiteSuffixTable, finiteRow]) =
      ((suffixRows items).get
        ⟨i.val, by simpa [finiteSuffixTable] using i.isLt⟩) c.val := by
  simp [finiteSuffixTable, finiteRow]

end AKSI.DPCertificate
