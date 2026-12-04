import AKSI.DPCertificate.RecurrenceChecker

/-!
Executable regression examples for the direct finite-table checker.
These examples are kernel-checked by Lean; they exercise acceptance and
malformed/tampered certificate rejection on a small 0/1-knapsack instance.
-/

namespace AKSI.DPCertificate

private def sampleItems : List Item :=
  [{ weight := 2, value := 4 }, { weight := 3, value := 5 }]

private def sampleTable : List (List Nat) :=
  [[0, 0, 4, 5, 5, 9],
   [0, 0, 0, 5, 5, 5],
   [0, 0, 0, 0, 0, 0]]

example : acceptsRecurrenceTable sampleItems 5 sampleTable = true := by
  decide

example : acceptsRecurrenceTable sampleItems 5
    [[0, 0, 4, 5, 5, 9], [0, 0, 0, 5, 5, 5]] = false := by
  decide

example : acceptsRecurrenceTable sampleItems 5
    (sampleTable ++ [[0, 0, 0, 0, 0, 0]]) = false := by
  decide

example : acceptsRecurrenceTable sampleItems 5
    [[0, 0, 4, 5, 9], [0, 0, 0, 5, 5, 5], [0, 0, 0, 0, 0, 0]] = false := by
  decide

example : acceptsRecurrenceTable sampleItems 5
    [[0, 0, 4, 5, 5, 9], [0, 0, 0, 5, 5, 5], [0, 0, 0, 0, 0, 1]] = false := by
  decide

example : acceptsRecurrenceTable sampleItems 5
    [[0, 0, 4, 5, 4, 9], [0, 0, 0, 5, 5, 5], [0, 0, 0, 0, 0, 0]] = false := by
  decide

end AKSI.DPCertificate
