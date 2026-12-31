import DependentLookupRepro

/-!
Positive control: the explicit-equality candidate must prove the same
completeness goal that the original dependent match leaves unsolved.
-/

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
