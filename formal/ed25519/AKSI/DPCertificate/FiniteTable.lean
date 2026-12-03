import AKSI.DPCertificate.Table

/-!
Finite representation of the suffix DP table.

Python serializes each row as a finite array/list of natural numbers. This
module makes the capacity bound explicit and proves that every finite row
has exactly capacity + 1 cells, with each cell equal to the corresponding
function-indexed Lean row. It does not parse JSON.
-/

namespace AKSI.DPCertificate

/-- Restrict a mathematical DP row to capacities 0 through capacity. -/
def finiteRow (capacity : Nat) (row : DPRow) : Array Nat :=
  Array.ofFn (fun c : Fin (capacity + 1) => row c.val)

/-- A finite row contains exactly one cell for every allowed capacity. -/
theorem finiteRow_size (capacity : Nat) (row : DPRow) :
    (finiteRow capacity row).size = capacity + 1 := by
  simp [finiteRow]

/-- Every finite-row cell agrees with its function-indexed source row. -/
theorem finiteRow_get (capacity : Nat) (row : DPRow)
    (c : Fin (capacity + 1)) :
    (finiteRow capacity row)[c.val]'(by simp [finiteRow]) = row c.val := by
  simp [finiteRow]

/-- Finite suffix table, preserving the same row order as Python. -/
def finiteSuffixTable (items : List Item) (capacity : Nat) :
    List (Array Nat) :=
  (suffixRows items).map (finiteRow capacity)

/-- There is one finite table row for each suffix, including the empty suffix. -/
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
theorem finiteSuffixTable_row_size (items : List Item) (capacity : Nat)
    (i : Fin (finiteSuffixTable items capacity).length) :
    ((finiteSuffixTable items capacity).get i).size = capacity + 1 := by
  simp [finiteSuffixTable, finiteRow_size]

/--
Cell-level correspondence: selecting a suffix row and a capacity index from
the finite table gives exactly the value of the mathematical suffix row.
-/
theorem finiteSuffixTable_cell (items : List Item) (capacity : Nat)
    (i : Fin (suffixRows items).length) (c : Fin (capacity + 1)) :
    ((finiteSuffixTable items capacity).get! i.val).get! c.val =
      ((suffixRows items).get! i.val) c.val := by
  simp [finiteSuffixTable, finiteRow]

end AKSI.DPCertificate/--
Cell-level correspondence: selecting a suffix row and a capacity index from
the finite table gives exactly the value of the mathematical suffix row.
-/
theorem finiteSuffixTable_cell (items : List Item) (capacity : Nat)
    (i : Fin (finiteSuffixTable items capacity).length)
    (c : Fin (capacity + 1)) :
    ((finiteSuffixTable items capacity).get i)[c.val]'(by
      simp [finiteSuffixTable, finiteRow]) =
      ((suffixRows items).get
        ⟨i.val, by simpa [finiteSuffixTable, suffixRows_length] using i.isLt⟩) c.val := by
  let j : Fin (suffixRows items).length :=
    ⟨i.val, by simpa [finiteSuffixTable, suffixRows_length] using i.isLt⟩
  have hrow :
      (finiteSuffixTable items capacity).get i =
        finiteRow capacity ((suffixRows items).get j) := by
    simp [finiteSuffixTable, j]
  rw [hrow]
  exact finiteRow_get capacity ((suffixRows items).get j) c

