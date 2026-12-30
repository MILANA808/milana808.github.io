import DependentLookupRepro

/-!
Negative control: this is the original equation-bound dependent lookup
completeness reduction. It is expected to leave an unsolved goal.
-/

/-- The original completeness reduction is intentionally retained as a
    negative control. The scoped CI expects this one example to remain failing. -/
example (weights : List Int) (rest : List ReproFrame)
    (frame : ReproFrame) (weight : Int)
    (hweight : weights[frame.index]? = some weight) :
    ∃ witness : DependentLookupWitness weights (rest ++ [frame]),
      dependentLookupRecognizer weights (rest ++ [frame]) = some witness := by
  have hsource : reproLastFrame (rest ++ [frame]) = some frame :=
    reproLastFrame_append rest frame
  refine ⟨{
    frame := frame
    weight := weight
    sourceFrame := hsource
    weightAt := hweight
  }, ?_⟩
  simp [dependentLookupRecognizer, hsource, hweight]

/-- The explicit-equality candidate must prove the same completeness goal. -/
example (weights : List Int) (rest : List ReproFrame)
    (frame : ReproFrame) (weight : Int)
    (hweight : weights[frame.index]? = some weight) :
    ∃ witness : DependentLookupWitness weights (rest ++ [frame]),
      dependentLookupRecognizerFixed weights (rest ++ [frame]) = some witness := by
  have hsource : reproLastFrame (rest ++ [frame]) = some frame :=
    reproLastFrame_append rest frame
  refine ⟨{
    frame := frame
    weight := weight
    sourceFrame := hsource
    weightAt := hweight
  }, ?_⟩
  simp [dependentLookupRecognizerFixed, hsource, hweight]
