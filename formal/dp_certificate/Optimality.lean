import Lean

/-!
AKSI DP certificate: minimal optimality theorem foundation.

This file formalizes only the final upper-bound argument:
a feasible candidate that attains a proved global upper bound is optimal.
It does NOT yet formalize the Python dynamic-programming recurrence,
the certificate parser, or correspondence with the Python implementation.
-/

namespace AKSI.DPCertificate

structure Item where
  weight : Nat
  value : Nat
deriving DecidableEq, Repr

def totalWeight (xs : List Item) : Nat :=
  xs.foldl (fun acc item => acc + item.weight) 0

def totalValue (xs : List Item) : Nat :=
  xs.foldl (fun acc item => acc + item.value) 0

def Feasible (capacity : Nat) (xs : List Item) : Prop :=
  totalWeight xs <= capacity

def IsOptimal (capacity : Nat) (candidate : List Item) : Prop :=
  Feasible capacity candidate ∧
    ∀ alternative : List Item,
      Feasible capacity alternative →
      totalValue alternative <= totalValue candidate

/--
If a feasible candidate reaches a value that is an upper bound
for every feasible alternative, then it is optimal.
-/
theorem optimal_of_attaining_upper_bound
    (capacity : Nat)
    (candidate : List Item)
    (upperBound : Nat)
    (hFeasible : Feasible capacity candidate)
    (hUpper : ∀ alternative : List Item,
      Feasible capacity alternative → totalValue alternative <= upperBound)
    (hAttains : totalValue candidate = upperBound) :
    IsOptimal capacity candidate := by
  constructor
  · exact hFeasible
  · intro alternative hAlternative
    calc
      totalValue alternative <= upperBound := hUpper alternative hAlternative
      _ = totalValue candidate := hAttains.symm

end AKSI.DPCertificate
