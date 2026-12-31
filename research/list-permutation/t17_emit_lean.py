#!/usr/bin/env python3
"""Strictly turn the runtime candidate artifact into Lean-checked literals."""
import json
import re
import sys
from pathlib import Path

if len(sys.argv) != 2:
    raise SystemExit("usage: t17_emit_lean.py candidate.json")
raw = Path(sys.argv[1]).read_bytes()
if raw.startswith(b"\xef\xbb\xbf"):
    raise SystemExit("UTF-8 BOM is not permitted")
text = raw.decode("utf-8", errors="strict")

def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key: {key}")
        result[key] = value
    return result

payload = json.loads(text, object_pairs_hook=unique_object)
if not isinstance(payload, dict) or payload.get("schema") != "aksi.t17-list-feasibility.v1":
    raise SystemExit("unexpected candidate artifact schema")

expected_features = ["f00", "f01", "f02", "f03", "f04", "f05"]
if payload.get("featureNames") != expected_features:
    raise SystemExit("runtime feature order does not match the Lean certificate")

expected_rows = [
    [0, 1, -1, 0, -3, 3],
    [0, 2, -2, 0, -4, 4],
    [1, -1, 0, -3, 3, 0],
    [2, -2, 0, -4, 4, 0],
]
matrix = payload.get("trainingMatrix")
if matrix != expected_rows:
    raise SystemExit("runtime training matrix does not match the Lean-certified rows")

candidates = payload.get("candidates")
if not isinstance(candidates, list) or len(candidates) != 2:
    raise SystemExit("expected exactly two runtime candidates")
parsed = []
for candidate in candidates:
    if not isinstance(candidate, list) or len(candidate) != 6:
        raise SystemExit("each runtime candidate must have six coefficients")
    if any(not isinstance(value, str) or not re.fullmatch(r"(?:0|[1-9][0-9]*|-[1-9][0-9]*)", value)
           for value in candidate):
        raise SystemExit("candidate coefficients must be canonical decimal strings")
    parsed.append(tuple(int(value) for value in candidate))
expected = {
    (1, 1, 1, 0, 0, 0): "runtimeCandidateSum",
    (0, 0, 0, 1, 1, 1): "runtimeCandidateSquareSum",
}
if len(set(parsed)) != 2 or set(parsed) != set(expected):
    raise SystemExit(f"runtime candidates do not match the certified T17 basis: {parsed!r}")

print("import Mathlib")
print("namespace AksiT17RuntimeCertificate")
lean_rows = ", ".join("[" + ", ".join(str(x) for x in row) + "]" for row in expected_rows)
print(f"def runtimeTrainingRows : List (List Int) := [{lean_rows}]")
print(f"theorem runtimeTrainingRows_matches_discovery : runtimeTrainingRows = [{lean_rows}] := by rfl")
print("def dot (row coeff : List Int) : Int := (List.zipWith (· * ·) row coeff).sum")
print("def sumCoefficients : List Int := [1,1,1,0,0,0]")
print("def squareSumCoefficients : List Int := [0,0,0,1,1,1]")
print("#print axioms runtimeTrainingRows_matches_discovery")
for vector, name in expected.items():
    values = ", ".join(str(x) for x in vector)
    print(f"def {name} : List Int := [{values}]")
    print(f"theorem {name}_matches_discovery : {name} = [{values}] := by rfl")
    print(f"#print axioms {name}_matches_discovery")
print("theorem runtimeCandidateSum_annihilates_training : runtimeTrainingRows.all (fun row => dot row runtimeCandidateSum == 0) = true := by decide")
print("theorem runtimeCandidateSquareSum_annihilates_training : runtimeTrainingRows.all (fun row => dot row runtimeCandidateSquareSum == 0) = true := by decide")
print("#print axioms runtimeCandidateSum_annihilates_training")
print("#print axioms runtimeCandidateSquareSum_annihilates_training")
print("end AksiT17RuntimeCertificate")
