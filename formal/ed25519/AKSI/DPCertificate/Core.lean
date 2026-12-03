import Lean

/-!
Shared mathematical core for the AKSI 0/1-knapsack DP certificate.
Both the theorem development and executable Lean checker import these exact
definitions, avoiding duplicated item types and Bellman recurrences.
-/

namespace AKSI.DPCertificate

structure Item where
  weight : Nat
  value : Nat
deriving DecidableEq, Repr

def totalWeight : List Item → Nat
  | [] => 0
  | item :: rest => item.weight + totalWeight rest

def totalValue : List Item → Nat
  | [] => 0
  | item :: rest => item.value + totalValue rest

/-- Bellman optimum for the 0/1 knapsack suffix and remaining capacity. -/
def dp : List Item → Nat → Nat
  | [], _ => 0
  | item :: rest, capacity =>
      max (dp rest capacity)
        (if item.weight <= capacity
         then item.value + dp rest (capacity - item.weight)
         else 0)

/-- An order-preserving selection of distinct items from the input list. -/
inductive SelectedFrom : List Item → List Item → Prop
  | nil : SelectedFrom [] []
  | skip (item : Item) (rest chosen : List Item) :
      SelectedFrom rest chosen → SelectedFrom (item :: rest) chosen
  | take (item : Item) (rest chosen : List Item) :
      SelectedFrom rest chosen →
      SelectedFrom (item :: rest) (item :: chosen)

end AKSI.DPCertificate
