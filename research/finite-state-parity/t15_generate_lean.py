#!/usr/bin/env python3
"""Generate an oracle-free Lean certificate from a candidate and frozen feature semantics."""
from __future__ import annotations
import argparse, hashlib, json, re
from pathlib import Path
from t15_finite_state_protocol import (
    independent_nullspace, primitive, rank, strict_json
)

FEATURE_NAMES = [f"f{index:02d}" for index in range(16)]

def parse_coefficients(candidate: dict) -> list[int]:
    raw = candidate.get("coefficients")
    if not isinstance(raw, list) or len(raw) != 16:
        raise ValueError("candidate coefficient vector must contain exactly 16 integers")
    values = []
    for value in raw:
        if isinstance(value, bool):
            raise ValueError("Boolean values are not valid integer coefficients")
        if isinstance(value, int):
            values.append(value)
        elif isinstance(value, str) and re.fullmatch(r"-?(0|[1-9][0-9]*)", value):
            values.append(int(value))
        else:
            raise ValueError("candidate coefficients must be canonical decimal integers")
    if not any(values):
        raise ValueError("zero vector is not an invariant candidate")
    return values

def generate(training_bytes: bytes, candidate_bytes: bytes) -> str:
    training = strict_json(training_bytes)
    candidate = strict_json(candidate_bytes)
    if training.get("schema") != "aksi.t15-finite-state-training.v1":
        raise ValueError("unexpected T15 training schema")
    if training.get("feature_names") != FEATURE_NAMES:
        raise ValueError("T15 feature coordinate order mismatch")
    rows = training.get("transition_delta_rows")
    if not isinstance(rows, list) or len(rows) != 15:
        raise ValueError("T15 training must contain exactly 15 transition rows")
    if any(not isinstance(row, list) or len(row) != 16 or
           any(isinstance(value, bool) or not isinstance(value, int) for value in row)
           for row in rows):
        raise ValueError("T15 training rows must be 16-wide exact integer vectors")
    if rank(rows, width=16) != 15:
        raise ValueError("T15 training matrix must have exact rank 15")
    training_hash = hashlib.sha256(training_bytes).hexdigest()
    if candidate.get("schema") != "aksi.t15-finite-state-discovery.v1":
        raise ValueError("unexpected T15 discovery report schema")
    if candidate.get("training_sha256") != training_hash:
        raise ValueError("T15 candidate is not bound to the exact training bytes")
    if candidate.get("feature_names") != FEATURE_NAMES:
        raise ValueError("T15 candidate feature order mismatch")
    if candidate.get("rank") != 15 or candidate.get("nullity") != 1:
        raise ValueError("T15 candidate must report rank 15 and nullity 1")
    coefficients = primitive(parse_coefficients(candidate))
    independently_recovered = independent_nullspace(rows, width=16)
    if coefficients != independently_recovered:
        raise ValueError("candidate differs from the independently recomputed exact nullspace")

    vector = ", ".join(str(value) for value in coefficients)
    training_rows = ",\n  ".join("[" + ", ".join(str(value) for value in row) + "]" for row in rows)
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

/-- XOR parity of the four payload bits, defined by exact modulo-2 arithmetic. -/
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

/-- The candidate is emitted by discovery and bound to the exact training SHA. -/
def recoveredCoefficients : List Int := [{vector}]

def trainingArtifactSha256 : String := "{training_hash}"

def trainingDeltaRows : List (List Int) := [\n  {training_rows}\n  ]

def dotProduct (left right : List Int) : Int :=
  (List.zipWith (fun a b => a * b) left right).sum

def trainingRowsAnnihilated : Bool :=
  trainingDeltaRows.all (fun row => dotProduct row recoveredCoefficients == 0)

def trainingRowsHaveWidth : Bool :=
  trainingDeltaRows.all (fun row => row.length == 16)

theorem training_rows_shape :
    trainingDeltaRows.length = 15 ∧ trainingRowsHaveWidth = true := by
  decide

theorem training_rows_annihilated : trainingRowsAnnihilated = true := by
  decide

theorem recovered_coefficients_width :
    recoveredCoefficients.length = 16 := by
  decide

/-- Frozen feature semantics: parity bit, then all non-empty square-free payload monomials. -/
def featureValues (state : State) : List Int :=
  [ bitInt state.parity,
    bitInt state.x0, bitInt state.x1, bitInt state.x2, bitInt state.x3,
    bitInt state.x0 * bitInt state.x1,
    bitInt state.x0 * bitInt state.x2,
    bitInt state.x0 * bitInt state.x3,
    bitInt state.x1 * bitInt state.x2,
    bitInt state.x1 * bitInt state.x3,
    bitInt state.x2 * bitInt state.x3,
    bitInt state.x0 * bitInt state.x1 * bitInt state.x2,
    bitInt state.x0 * bitInt state.x1 * bitInt state.x3,
    bitInt state.x0 * bitInt state.x2 * bitInt state.x3,
    bitInt state.x1 * bitInt state.x2 * bitInt state.x3,
    bitInt state.x0 * bitInt state.x1 * bitInt state.x2 * bitInt state.x3 ]

/-- The discovered polynomial is interpreted generically from the candidate vector. -/
def discoveredPolynomial (state : State) : Int :=
  (List.zipWith (fun coefficient feature => coefficient * feature)
    recoveredCoefficients (featureValues state)).sum

theorem polynomial_zero_iff_invariant (state : State) :
    discoveredPolynomial state = 0 ↔ invariant state := by
  cases state with
  | mk x0 x1 x2 x3 parity =>
      cases x0 <;> cases x1 <;> cases x2 <;> cases x3 <;> cases parity <;>
        simp [invariant, parityData, bitNat, bitInt, featureValues,
          discoveredPolynomial, recoveredCoefficients]

theorem step_preserves (state : State) (move : Move) :
    invariant state → invariant (step state move) := by
  cases state with
  | mk x0 x1 x2 x3 parity =>
      cases move <;> cases x0 <;> cases x1 <;> cases x2 <;> cases x3 <;>
        cases parity <;> simp [invariant, parityData, bitNat, step]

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

#print axioms training_rows_shape
#print axioms training_rows_annihilated
#print axioms recovered_coefficients_width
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
    training_bytes = args.training.read_bytes()
    candidate_bytes = args.candidate.read_bytes()
    source = generate(training_bytes, candidate_bytes)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(source, encoding="utf-8")
    candidate = strict_json(candidate_bytes)
    print(json.dumps({
        "output": str(args.output),
        "training_sha256": hashlib.sha256(training_bytes).hexdigest(),
        "recovered_coefficients": parse_coefficients(candidate),
        "lean_declarations": [
            "training_rows_shape", "training_rows_annihilated", "recovered_coefficients_width", "polynomial_zero_iff_invariant",
            "step_preserves", "sequence_preserves",
            "polynomial_step_preserves", "polynomial_sequence_preserves"
        ],
        "oracle_free": True
    }, sort_keys=True))

if __name__ == "__main__":
    main()
