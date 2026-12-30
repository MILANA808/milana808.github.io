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

/-- T10.3-shaped recognizer: the Option lookup is matched with an equation
    and its proof is retained in a result indexed by the original stack. -/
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

/-- This intentionally mirrors the completeness proof's simp-based reduction.
    CI treats an unsolved goal here as successful reproduction of the blocker. -/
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
