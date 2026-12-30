import Lean

/-!
Isolated model of the T10.3 lookup shape.

The positive control deliberately returns a non-dependent Option value.
The dependent recognizer carries the proof produced by the indexed lookup
inside a witness whose type depends on the source stack.
-/

structure ReproFrame where
  index : Nat
  deriving DecidableEq, Repr

def reproLastFrame (stack : List ReproFrame) : Option ReproFrame :=
  match stack.reverse with
  | [] => none
  | frame :: _ => some frame

theorem reproLastFrame_append (rest : List ReproFrame) (frame : ReproFrame) :
    reproLastFrame (rest ++ [frame]) = some frame := by
  simp [reproLastFrame, List.reverse_append]

/-- POP-style control: the lookup result is not embedded in a dependent witness. -/
def nondependentLookup (weights : List Int) (index : Nat) : Option Int :=
  match weights[index]? with
  | none => none
  | some weight => some weight

example (weights : List Int) (index : Nat) (weight : Int)
    (hweight : weights[index]? = some weight) :
    nondependentLookup weights index = some weight := by
  simp [nondependentLookup, hweight]

structure DependentLookupWitness (weights : List Int) (stack : List ReproFrame) where
  frame : ReproFrame
  weight : Int
  sourceFrame : reproLastFrame stack = some frame
  weightAt : weights[frame.index]? = some weight

/-- Original T10.3-shaped recognizer: equation-bound dependent matches. -/
def dependentLookupRecognizer (weights : List Int) (stack : List ReproFrame) :
    Option (DependentLookupWitness weights stack) :=
  match hsource : reproLastFrame stack with
  | none => none
  | some frame =>
      match hweightAt : weights[frame.index]? with
      | none => none
      | some weight =>
          some {
            frame := frame
            weight := weight
            sourceFrame := hsource
            weightAt := hweightAt
          }

/-- Candidate repair: ordinary matches produce the values; explicit decidable
    equality guards produce the proof fields without equation-bound matches. -/
def dependentLookupRecognizerFixed (weights : List Int) (stack : List ReproFrame) :
    Option (DependentLookupWitness weights stack) :=
  match reproLastFrame stack with
  | none => none
  | some frame =>
      if hsource : reproLastFrame stack = some frame then
        match weights[frame.index]? with
        | none => none
        | some weight =>
            if hweightAt : weights[frame.index]? = some weight then
              some {
                frame := frame
                weight := weight
                sourceFrame := hsource
                weightAt := hweightAt
              }
            else none
      else none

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
