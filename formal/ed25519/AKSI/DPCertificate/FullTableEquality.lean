import AKSI.DPCertificate.RecurrenceChecker
import AKSI.DPCertificate.TableVerifier

/-!
Full-table correspondence for the direct recurrence checker.
-/

namespace AKSI.DPCertificate

private theorem list_getD_eq_getElem {α : Type} (xs : List α)
    (i : Nat) (fallback : α) (hi : i < xs.length) :
    xs.getD i fallback = xs[i]'hi := by
  simp [List.getD, hi]

private theorem finiteRow_getD (capacity : Nat) (row : DPRow)
    (c : Nat) (hc : c ≤ capacity) :
    (finiteRow capacity row).getD c 0 = row c := by
  have hlt : c < (finiteRow capacity row).length := by
    simp [finiteRow]
    omega
  rw [list_getD_eq_getElem (finiteRow capacity row) c 0 hlt]
  exact finiteRow_get capacity row ⟨c, by omega⟩

/-- A canonical next row yields the canonical current row after one transition. -/
private theorem expectedRecurrenceRow_eq_finiteRow
    (item : Item) (capacity : Nat) (row : DPRow) :
    expectedRecurrenceRow item capacity (finiteRow capacity row) =
      finiteRow capacity (fun c =>
        max (row c)
          (if item.weight ≤ c then
            item.value + row (c - item.weight)
          else 0)) := by
  apply List.ext_get
  · simp [expectedRecurrenceRow, finiteRow]
  · intro i hleft hright
    have hi : i ≤ capacity := by
      have hlt : i < capacity + 1 := by
        simpa [expectedRecurrenceRow] using hleft
      omega
    have hcurrent := finiteRow_getD capacity row i hi
    have hsub := finiteRow_getD capacity row (i - item.weight) (by omega)
    have hcurrent' :
        (finiteRow capacity row)[i]?.getD 0 = row i := by
      simpa [List.getD] using hcurrent
    have hsub' :
        (finiteRow capacity row)[i - item.weight]?.getD 0 =
          row (i - item.weight) := by
      simpa [List.getD] using hsub
    have hleftVal :
        (expectedRecurrenceRow item capacity (finiteRow capacity row)).get
            ⟨i, hleft⟩ =
          (if item.weight ≤ i then
            max (row i) (item.value + row (i - item.weight))
          else row i) := by
      simp [expectedRecurrenceRow, List.get, hi]
      rw [hcurrent', hsub']
    have hrightVal :
        (finiteRow capacity
          (fun c => max (row c)
            (if item.weight ≤ c then item.value + row (c - item.weight) else 0))).get
            ⟨i, hright⟩ =
          max (row i)
            (if item.weight ≤ i then item.value + row (i - item.weight) else 0) := by
      simpa [List.get] using
        (finiteRow_get capacity
          (fun c => max (row c)
            (if item.weight ≤ c then item.value + row (c - item.weight) else 0))
          ⟨i, by omega⟩)
    rw [hleftVal, hrightVal]
    by_cases hfit : item.weight ≤ i <;> simp [hfit]

/--
If the direct recurrence invariant holds, the entire supplied table equals
the canonical finite suffix table, including every row and every cell.
-/
theorem recurrenceTableValid_eq_finiteSuffixTable
    (items : List Item) (capacity : Nat) (candidate : List (List Nat))
    (hvalid : RecurrenceTableValid items capacity candidate) :
    candidate = finiteSuffixTable items capacity := by
  induction items generalizing candidate with
  | nil =>
      cases candidate with
      | nil =>
          simp [RecurrenceTableValid] at hvalid
      | cons last tail =>
          cases tail with
          | nil =>
              have hlast : last = List.replicate (capacity + 1) 0 := hvalid
              subst last
              have hrow : List.replicate (capacity + 1) 0 =
                  finiteRow capacity (fun _ => 0) := by
                apply List.ext_get
                · simp [finiteRow]
                · intro j hleft' hright'
                  have hj : j < capacity + 1 := by
                    simpa [finiteRow] using hleft'
                  simp [finiteRow, hj]
              change [List.replicate (capacity + 1) 0] =
                [finiteRow capacity (fun _ => 0)]
              simp [hrow]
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
              have htailEq :
                  next :: tail = finiteSuffixTable rest capacity :=
                ih (next :: tail) htail
              cases hrows : suffixRows rest with
              | nil =>
                  have hnonempty := suffixRows_nonempty rest
                  simp [hrows] at hnonempty
              | cons tailRow tailRows =>
                  have hnext : next = finiteRow capacity tailRow := by
                    have hhead := congrArg
                      (fun table : List (List Nat) => table.headD [])
                      htailEq
                    simp [finiteSuffixTable, hrows] at hhead
                    exact hhead
                  have hrow :
                      current = finiteRow capacity
                        (fun c =>
                          max (tailRow c)
                            (if item.weight ≤ c then
                              item.value + tailRow (c - item.weight)
                            else 0)) := by
                    calc
                      current = expectedRecurrenceRow item capacity next := hcurrent
                      _ = expectedRecurrenceRow item capacity (finiteRow capacity tailRow) := by
                        rw [hnext]
                      _ = finiteRow capacity
                          (fun c =>
                            max (tailRow c)
                              (if item.weight ≤ c then
                                item.value + tailRow (c - item.weight)
                              else 0)) :=
                        expectedRecurrenceRow_eq_finiteRow item capacity tailRow
                  subst current
                  rw [htailEq]
                  simp [finiteSuffixTable, suffixRows_cons, hrows]

/-- Boolean acceptance therefore certifies full-table equality. -/
theorem acceptsRecurrenceTable_eq_finiteSuffixTable
    (items : List Item) (capacity : Nat) (candidate : List (List Nat))
    (haccepted : acceptsRecurrenceTable items capacity candidate = true) :
    candidate = finiteSuffixTable items capacity :=
  recurrenceTableValid_eq_finiteSuffixTable items capacity candidate
    (acceptsRecurrenceTable_sound items capacity candidate haccepted)

end AKSI.DPCertificate
