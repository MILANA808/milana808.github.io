import Mathlib

namespace DiscoveryExperiment01

abbrev State := Nat × Nat × Nat

def step (s : State) : State :=
  let (a, b, c) := s
  if a > 0 then (a - 1, b + 2, c)
  else if b > 0 then (a, b - 1, c + 1)
  else s

def weight (s : State) : Nat := 2 * s.1 + s.2.1 + s.2.2

theorem step_preserves (s : State) : weight (step s) = weight s := by
  rcases s with ⟨a, b, c⟩
  by_cases ha : a > 0
  · simp [step, weight, ha]
    omega
  · by_cases hb : b > 0
    · simp [step, weight, ha, hb]
      omega
    · simp [step, ha, hb]

#print axioms step_preserves

end DiscoveryExperiment01
