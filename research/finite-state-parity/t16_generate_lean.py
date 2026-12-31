#!/usr/bin/env python3
"""Build an exact Lean left-inverse witness for the fixed T15 training matrix."""
from __future__ import annotations
import argparse, hashlib, json, math
from fractions import Fraction
from pathlib import Path
from typing import Any
from t15_finite_state_protocol import independent_nullspace, rank, strict_json
from t15_generate_lean import parse_coefficients

WIDTH, RANK = 16, 15

def invert(matrix: list[list[int]]) -> list[list[Fraction]]:
    if len(matrix) != RANK or any(len(r) != RANK for r in matrix):
        raise ValueError("pivot minor must be exactly 15x15")
    a = [[Fraction(x) for x in row] + [Fraction(int(i == j)) for j in range(RANK)]
         for i, row in enumerate(matrix)]
    for col in range(RANK):
        pivot = next((i for i in range(col, RANK) if a[i][col]), None)
        if pivot is None:
            raise ValueError("selected 15x15 pivot minor is singular")
        a[col], a[pivot] = a[pivot], a[col]
        d = a[col][col]
        a[col] = [x / d for x in a[col]]
        for i in range(RANK):
            if i != col and a[i][col]:
                f = a[i][col]
                a[i] = [x - f*y for x, y in zip(a[i], a[col])]
    return [row[RANK:] for row in a]

def build_witness(rows: list[list[int]]) -> tuple[int, list[list[int]]]:
    if len(rows) != RANK or any(len(r) != WIDTH for r in rows):
        raise ValueError("T16 requires a 15x16 training matrix")
    if rank(rows, width=WIDTH) != RANK:
        raise ValueError("T15 training matrix does not have exact rank 15")
    inv = invert([[r[j] for j in range(1, WIDTH)] for r in rows])
    scale = math.lcm(*(x.denominator for row in inv for x in row))
    return scale, [[int(x * scale) for x in row] for row in inv]

def validate_witness(rows, coefficients, scale, witness):
    if len(rows) != RANK or any(len(r) != WIDTH for r in rows):
        raise ValueError("training matrix shape mismatch")
    if len(coefficients) != WIDTH or coefficients[0] != 1:
        raise ValueError("candidate must be a 16-vector normalized with coefficient zero equal to one")
    if scale <= 0:
        raise ValueError("witness scale must be positive")
    if len(witness) != RANK or any(len(r) != RANK for r in witness):
        raise ValueError("inverse witness must be exactly 15x15")
    for i in range(RANK):
        for j in range(RANK):
            got = sum(witness[i][k] * rows[k][j+1] for k in range(RANK))
            if got != (scale if i == j else 0):
                raise ValueError(f"tampered inverse witness: left-inverse identity fails at ({i},{j})")
        first = sum(witness[i][k] * rows[k][0] for k in range(RANK))
        if first != -scale * coefficients[i+1]:
            raise ValueError(f"candidate/first-column relation fails at row {i}")

def lean_list(rows):
    return "[\n  " + ",\n  ".join("[" + ", ".join(map(str, r)) + "]" for r in rows) + "\n]"

def generate(training_bytes: bytes, candidate_bytes: bytes) -> tuple[str, dict[str, Any]]:
    training, candidate = strict_json(training_bytes), strict_json(candidate_bytes)
    if training.get("schema") != "aksi.t15-finite-state-training.v1":
        raise ValueError("unexpected T15 training schema")
    if training.get("feature_names") != [f"f{i:02d}" for i in range(WIDTH)]:
        raise ValueError("T15 feature coordinate order mismatch")
    rows = training.get("transition_delta_rows")
    if not isinstance(rows, list) or len(rows) != RANK or any(
        not isinstance(r, list) or len(r) != WIDTH or
        any(isinstance(x, bool) or not isinstance(x, int) for x in r) for r in rows
    ):
        raise ValueError("training rows must be exactly 15 rows of 16 exact integers")
    digest = hashlib.sha256(training_bytes).hexdigest()
    if candidate.get("schema") != "aksi.t15-finite-state-discovery.v1":
        raise ValueError("unexpected T15 discovery report schema")
    if candidate.get("training_sha256") != digest:
        raise ValueError("candidate is not bound to the exact training bytes")
    if candidate.get("rank") != RANK or candidate.get("nullity") != 1:
        raise ValueError("candidate report must claim rank 15 and nullity 1")
    coeffs = parse_coefficients(candidate)
    if coeffs != independent_nullspace(rows, width=WIDTH):
        raise ValueError("candidate differs from independently recomputed exact nullspace")
    if coeffs[0] != 1:
        raise ValueError("T16 requires the normalized first coefficient to equal one")
    scale, witness = build_witness(rows)
    validate_witness(rows, coeffs, scale, witness)
    lean = f'''import Mathlib

-- The generated finite certificate expands concrete 15x15 integer identities.
-- Disable the default heartbeat ceiling for these checked, data-specific reductions.
set_option maxHeartbeats 0

namespace AksiT16RankNullspace

def trainingRows : List (List Int) := {lean_list(rows)}
def candidateCoefficients : List Int := [{", ".join(map(str, coeffs))}]
def inverseWitnessRows : List (List Int) := {lean_list(witness)}
def inverseScale : Int := {scale}

def trainingRow (i : Fin 15) (j : Fin 16) : Int :=
  (trainingRows.getD i.val []).getD j.val 0
def candidateCoeff (j : Fin 16) : Int := candidateCoefficients.getD j.val 0
def inverseWitness (i k : Fin 15) : Int :=
  (inverseWitnessRows.getD i.val []).getD k.val 0
def rowDot (i : Fin 15) (v : Fin 16 → Int) : Int :=
  ∑ j : Fin 16, trainingRow i j * v j

theorem inverse_scale_ne_zero : inverseScale ≠ 0 := by
  norm_num [inverseScale]

/-- B times the 15x15 minor (columns 1..15) equals d times identity. -/
theorem pivot_minor_left_inverse (i j : Fin 15) :
    (∑ k : Fin 15, inverseWitness i k * trainingRow k j.succ) =
      (if i = j then inverseScale else 0) := by
  fin_cases i <;> fin_cases j <;>
    norm_num [inverseWitness, inverseWitnessRows, trainingRow, trainingRows,
      inverseScale, Fin.sum_univ_succ] <;> try ring

theorem candidate_first_coordinate_eq_one : candidateCoeff 0 = 1 := by
  norm_num [candidateCoeff, candidateCoefficients]

theorem candidate_annihilates_training_rows :
    ∀ i : Fin 15, rowDot i candidateCoeff = 0 := by
  intro i
  fin_cases i <;>
    norm_num [rowDot, trainingRow, trainingRows, candidateCoeff,
      candidateCoefficients, Fin.sum_univ_succ] <;> try ring

theorem row_combination_identity (i : Fin 15) (v : Fin 16 → Int) :
    (∑ k : Fin 15, inverseWitness i k * rowDot k v) =
      inverseScale * (v i.succ - candidateCoeff i.succ * v 0) := by
  fin_cases i <;>
    norm_num [rowDot, trainingRow, trainingRows, inverseWitness,
      inverseWitnessRows, candidateCoeff, candidateCoefficients,
      inverseScale, Fin.sum_univ_succ] <;> try ring

theorem nullspace_unique_up_to_candidate (v : Fin 16 → Int)
    (h : ∀ i : Fin 15, rowDot i v = 0) :
    ∀ i : Fin 15, v i.succ = v 0 * candidateCoeff i.succ := by
  intro i
  have hzero : (∑ k : Fin 15, inverseWitness i k * rowDot k v) = 0 := by
    simp [h]
  have hid := row_combination_identity i v
  rw [hzero] at hid
  have hmul : inverseScale * (v i.succ - candidateCoeff i.succ * v 0) = 0 := hid.symm
  have hdiff : v i.succ - candidateCoeff i.succ * v 0 = 0 :=
    (mul_eq_zero.mp hmul).resolve_left inverse_scale_ne_zero
  simpa [mul_comm] using sub_eq_zero.mp hdiff

theorem nullspace_vectors_are_scalar_multiples (v : Fin 16 → Int)
    (h : ∀ i : Fin 15, rowDot i v = 0) :
    ∃ scalar : Int, ∀ j : Fin 16, v j = scalar * candidateCoeff j := by
  refine ⟨v 0, ?_⟩
  intro j
  cases j using Fin.cases with
  | zero => simp [candidate_first_coordinate_eq_one]
  | succ i => exact nullspace_unique_up_to_candidate v h i

#print axioms inverse_scale_ne_zero
#print axioms pivot_minor_left_inverse
#print axioms candidate_first_coordinate_eq_one
#print axioms candidate_annihilates_training_rows
#print axioms row_combination_identity
#print axioms nullspace_unique_up_to_candidate
#print axioms nullspace_vectors_are_scalar_multiples

end AksiT16RankNullspace
'''
    report = {
        "schema": "aksi.t16-scaled-left-inverse.v1",
        "training_sha256": digest,
        "pivot_columns_zero_based": list(range(1, WIDTH)),
        "inverse_scale": scale,
        "inverse_witness": witness,
        "candidate_coefficients": coeffs,
        "identity": "B * A[:,1..15] = inverse_scale * I",
        "claim_scope": "fixed T15 finite-four-bit-parity training matrix only",
    }
    return lean, report

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--training", required=True, type=Path)
    p.add_argument("--candidate", required=True, type=Path)
    p.add_argument("--output", required=True, type=Path)
    p.add_argument("--witness-output", type=Path)
    a = p.parse_args()
    lean, report = generate(a.training.read_bytes(), a.candidate.read_bytes())
    a.output.parent.mkdir(parents=True, exist_ok=True)
    a.output.write_text(lean, encoding="utf-8")
    if a.witness_output:
        a.witness_output.parent.mkdir(parents=True, exist_ok=True)
        a.witness_output.write_text(json.dumps(report, sort_keys=True, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(a.output), "training_sha256": report["training_sha256"],
      "inverse_scale": report["inverse_scale"], "pivot_columns": report["pivot_columns_zero_based"],
      "lean_declarations": ["pivot_minor_left_inverse", "candidate_annihilates_training_rows",
      "nullspace_unique_up_to_candidate", "nullspace_vectors_are_scalar_multiples"],
      "oracle_free": True, "scope": report["claim_scope"]}, sort_keys=True))

if __name__ == "__main__":
    main()
