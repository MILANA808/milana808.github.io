#!/usr/bin/env python3
"""Generate the T15 Lean certificate from the exact discovered coefficient vector."""
from __future__ import annotations
import argparse, hashlib, json
from pathlib import Path
from t15_finite_state_protocol import EXPECTED_COEFFICIENTS, canonical_bytes, strict_json

def generate(training_bytes: bytes, candidate_bytes: bytes) -> str:
    training = strict_json(training_bytes)
    candidate = strict_json(candidate_bytes)
    if training.get("schema") != "aksi.t15-finite-state-training.v1":
        raise ValueError("unexpected T15 training schema")
    training_hash = hashlib.sha256(training_bytes).hexdigest()
    if candidate.get("schema") != "aksi.t15-finite-state-discovery.v1":
        raise ValueError("unexpected T15 discovery schema")
    if candidate.get("training_sha256") != training_hash:
        raise ValueError("T15 candidate is not bound to the exact training bytes")
    if candidate.get("rank") != 15 or candidate.get("nullity") != 1:
        raise ValueError("T15 candidate must have rank 15 and nullity 1")
    coefficients = [int(value) for value in candidate.get("coefficients", [])]
    if coefficients != EXPECTED_COEFFICIENTS:
        raise ValueError("T15 recovered coefficients do not match the parity-polynomial oracle")
    vector = ", ".join(str(value) for value in coefficients)
    expected = ", ".join(str(value) for value in EXPECTED_COEFFICIENTS)
    return f'''import Mathlib

namespace AksiT15ParityProtocol

/-- Four Boolean payload registers and one parity-control register. -/
structure State where
  x0 : Bool
  x1 : Bool
  x2 : Bool
  x3 : Bool
  parity : Bool
  deriving DecidableEq, Repr

inductive Move where
  | toggle0 | toggle1 | toggle2 | toggle3
  deriving DecidableEq, Repr

def bitNat (value : Bool) : Nat := if value then 1 else 0
def bitInt (value : Bool) : Int := if value then 1 else 0

/-- The XOR parity of the four payload bits, defined by exact modulo-2 arithmetic. -/
def parityData (state : State) : Bool :=
  decide ((bitNat state.x0 + bitNat state.x1 + bitNat state.x2 + bitNat state.x3) % 2 = 1)

def invariant (state : State) : Prop := state.parity = parityData state

/-- Each move toggles one payload bit and the parity-control bit. -/
def step (state : State) : Move → State
  | .toggle0 => {{ state with x0 := !state.x0, parity := !state.parity }}
  | .toggle1 => {{ state with x1 := !state.x1, parity := !state.parity }}
  | .toggle2 => {{ state with x2 := !state.x2, parity := !state.parity }}
  | .toggle3 => {{ state with x3 := !state.x3, parity := !state.parity }}

def runSequence (state : State) : List Move → State
  | [] => state
  | move :: rest => runSequence (step state move) rest

/-- Coefficients recovered by AKSI, in the frozen opaque-feature order. -/
def recoveredCoefficients : List Int := [{vector}]
def expectedCoefficients : List Int := [{expected}]

theorem recovered_coefficients_match :
    recoveredCoefficients = expectedCoefficients := by
  decide

/-- Integer polynomial represented by the recovered feature coefficients. -/
def discoveredPolynomial (state : State) : Int :=
  bitInt state.parity
    - bitInt state.x0 - bitInt state.x1 - bitInt state.x2 - bitInt state.x3
    + 2 * (bitInt state.x0 * bitInt state.x1 +
           bitInt state.x0 * bitInt state.x2 +
           bitInt state.x0 * bitInt state.x3 +
           bitInt state.x1 * bitInt state.x2 +
           bitInt state.x1 * bitInt state.x3 +
           bitInt state.x2 * bitInt state.x3)
    - 4 * (bitInt state.x0 * bitInt state.x1 * bitInt state.x2 +
           bitInt state.x0 * bitInt state.x1 * bitInt state.x3 +
           bitInt state.x0 * bitInt state.x2 * bitInt state.x3 +
           bitInt state.x1 * bitInt state.x2 * bitInt state.x3)
    + 8 * (bitInt state.x0 * bitInt state.x1 * bitInt state.x2 * bitInt state.x3)

theorem polynomial_zero_iff_invariant (state : State) :
    discoveredPolynomial state = 0 ↔ invariant state := by
  cases state with
  | mk x0 x1 x2 x3 parity =>
      cases x0 <;> cases x1 <;> cases x2 <;> cases x3 <;> cases parity <;> simp [invariant, parityData, bitNat, bitInt, discoveredPolynomial] <;> decide

theorem step_preserves (state : State) (move : Move) :
    invariant state → invariant (step state move) := by
  cases state with
  | mk x0 x1 x2 x3 parity =>
      cases move <;> cases x0 <;> cases x1 <;> cases x2 <;> cases x3 <;> cases parity <;> simp [invariant, parityData, bitNat, step] <;> decide

theorem sequence_preserves (state : State) (moves : List Move) :
    invariant state → invariant (runSequence state moves) := by
  induction moves generalizing state with
  | nil =>
      intro h
      simpa [runSequence] using h
  | cons move rest ih =>
      intro h
      exact ih (step state move) ((step_preserves state move) h)

theorem polynomial_step_preserves (state : State) (move : Move) :
    invariant state →
      discoveredPolynomial (step state move) = discoveredPolynomial state := by
  intro h
  have before_zero := (polynomial_zero_iff_invariant state).2 h
  have after_zero := (polynomial_zero_iff_invariant (step state move)).2
    ((step_preserves state move) h)
  rw [before_zero, after_zero]

theorem polynomial_sequence_preserves (state : State) (moves : List Move) :
    invariant state →
      discoveredPolynomial (runSequence state moves) = discoveredPolynomial state := by
  intro h
  have before_zero := (polynomial_zero_iff_invariant state).2 h
  have after_zero := (polynomial_zero_iff_invariant (runSequence state moves)).2
    ((sequence_preserves state moves) h)
  rw [before_zero, after_zero]

#print axioms recovered_coefficients_match
#print axioms polynomial_zero_iff_invariant
#print axioms step_preserves
#print axioms sequence_preserves
#print axioms polynomial_step_preserves
#print axioms polynomial_sequence_preserves

end AksiT15ParityProtocol
'''

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--training", required=True, type=Path)
    parser.add_argument("--candidate", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    source = generate(args.training.read_bytes(), args.candidate.read_bytes())
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(source, encoding="utf-8")
    print(json.dumps({
        "output": str(args.output),
        "training_sha256": hashlib.sha256(args.training.read_bytes()).hexdigest(),
        "recovered_coefficients": EXPECTED_COEFFICIENTS,
        "lean_declarations": [
            "recovered_coefficients_match", "polynomial_zero_iff_invariant",
            "step_preserves", "sequence_preserves",
            "polynomial_step_preserves", "polynomial_sequence_preserves"
        ]
    }, sort_keys=True))

if __name__ == "__main__":
    main()
