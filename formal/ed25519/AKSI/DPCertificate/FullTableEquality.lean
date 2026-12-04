import AKSI.DPCertificate.RecurrenceChecker
import AKSI.DPCertificate.TableVerifier

/-!
Full-table correspondence for the direct recurrence checker.

The theorem below strengthens the existing first-row optimum result: every
accepted finite table is exactly the canonical finite suffix DP table.
-/

namespace AKSI.DPCertificate

/-- A supplied next row, when equal to the canonical finite row, yields the
canonical current row under one Bellman transition. -/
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
    have hcurrent : (finiteRow capacity row).getD i 0 = row i := by
      simp [finiteRow, List.getD, List.getElem?_range, hi]
    simp [expectedRecurrenceRow, finiteRow, List.getD,
      List.getElem?_range, hi, hcurrent]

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
              apply List.ext_get
              · simp [finiteSuffixTable, suffixRows, finiteRow]
              · intro i hleft hright
                have hi : i < capacity + 1 := by
                  simpa [finiteRow] using hright
                simp [finiteSuffixTable, suffixRows, finiteRow, hi]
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
              have hnext :
                  next = finiteRow capacity
                    ((suffixRows rest).headD (fun _ => 0)) := by
                have hhead := congrArg
                  (fun table : List (List Nat) => table.headD [])
                  htailEq
                change next = (finiteSuffixTable rest capacity).headD [] at hhead
                rw [finiteSuffixTable_head] at hhead
                exact hhead
              have hrow :
                  current = finiteRow capacity
                    (fun c =>
                      max ((suffixRows rest).headD (fun _ => 0) c)
                        (if item.weight ≤ c then
                          item.value +
                            (suffixRows rest).headD (fun _ => 0)
                              (c - item.weight)
                        else 0)) := by
                rw [hcurrent, hnext]
                simpa [List.headD] using
                  (expectedRecurrenceRow_eq_finiteRow
                    item capacity ((suffixRows rest).headD (fun _ => 0)))
              subst current
              rw [htailEq]
              simp [finiteSuffixTable, suffixRows_cons]

/-- Boolean acceptance therefore certifies full-table equality. -/
theorem acceptsRecurrenceTable_eq_finiteSuffixTable
    (items : List Item) (capacity : Nat) (candidate : List (List Nat))
    (haccepted : acceptsRecurrenceTable items capacity candidate = true) :
    candidate = finiteSuffixTable items capacity :=
  recurrenceTableValid_eq_finiteSuffixTable items capacity candidate
    (acceptsRecurrenceTable_sound items capacity candidate haccepted)

end AKSI.DPCertificate
