#!/usr/bin/env python3
"""Sealed evaluator for a finite linear-transition invariant discovery trial.

The discovery container receives only generic coordinate names and training
transition deltas. Hidden coefficients, seed, holdout rows, and evaluator code
remain in the host process until the discovery container exits.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import random
import secrets
import subprocess
import tempfile
from fractions import Fraction
from pathlib import Path
from typing import Any

IMAGE = "node:22.16.0-bookworm-slim"
FEATURES = ["x0", "x1", "x2", "x3"]
TRIALS = 5
TRAINING_EXTRA_ROWS = 12
HOLDOUT_ROWS = 100


def canonical_json(value: Any) -> str:
    return json.dumps(value, sort_keys=True, separators=(",", ":"))


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def normalize(vector: list[int]) -> list[int]:
    common = 0
    for value in vector:
        common = math.gcd(common, abs(int(value)))
    if common == 0:
        raise ValueError("zero vector is not a valid invariant")
    result = [int(value) // common for value in vector]
    first = next(value for value in result if value != 0)
    return [-value for value in result] if first < 0 else result


def dot(left: list[int], right: list[int]) -> int:
    return sum(a * b for a, b in zip(left, right, strict=True))


def exact_rank(rows: list[list[int]]) -> int:
    if not rows:
        return 0
    matrix = [[Fraction(value) for value in row] for row in rows]
    row_count = len(matrix)
    width = len(matrix[0])
    pivot_row = 0
    for column in range(width):
        pivot = next((i for i in range(pivot_row, row_count) if matrix[i][column]), None)
        if pivot is None:
            continue
        matrix[pivot_row], matrix[pivot] = matrix[pivot], matrix[pivot_row]
        scale = matrix[pivot_row][column]
        matrix[pivot_row] = [value / scale for value in matrix[pivot_row]]
        for i in range(row_count):
            if i == pivot_row or not matrix[i][column]:
                continue
            factor = matrix[i][column]
            matrix[i] = [x - factor * y for x, y in zip(matrix[i], matrix[pivot_row], strict=True)]
        pivot_row += 1
        if pivot_row == row_count:
            break
    return pivot_row


def random_invariant(rng: random.Random) -> list[int]:
    while True:
        values = [rng.choice([n for n in range(-11, 12) if n != 0]) for _ in range(3)] + [1]
        rng.shuffle(values)
        candidate = normalize(values)
        if all(candidate) and sum(candidate) != 0:
            return candidate


def kernel_basis(invariant: list[int]) -> list[list[int]]:
    unit_index = next(i for i, value in enumerate(invariant) if abs(value) == 1)
    basis = []
    for i in range(len(invariant)):
        if i == unit_index:
            continue
        row = [0] * len(invariant)
        row[i] = 1
        row[unit_index] = -(invariant[i] // invariant[unit_index])
        if dot(invariant, row) != 0:
            raise AssertionError("internal kernel-basis construction error")
        basis.append(row)
    return basis


def unimodular_rows(rng: random.Random, size: int = 3) -> list[list[int]]:
    matrix = [[int(i == j) for j in range(size)] for i in range(size)]
    for _ in range(16):
        operation = rng.randrange(3)
        if operation == 0:
            i, j = rng.sample(range(size), 2)
            matrix[i], matrix[j] = matrix[j], matrix[i]
        elif operation == 1:
            i = rng.randrange(size)
            matrix[i] = [-value for value in matrix[i]]
        else:
            source, target = rng.sample(range(size), 2)
            multiplier = rng.choice([-3, -2, -1, 1, 2, 3])
            matrix[target] = [
                x + multiplier * y
                for x, y in zip(matrix[target], matrix[source], strict=True)
            ]
    return matrix


def combine(coefficients: list[int], basis: list[list[int]]) -> list[int]:
    return [
        sum(coefficients[j] * basis[j][i] for j in range(len(basis)))
        for i in range(len(basis[0]))
    ]


def nonzero_combination(rng: random.Random, basis: list[list[int]], bound: int) -> list[int]:
    while True:
        coefficients = [rng.randint(-bound, bound) for _ in basis]
        if any(coefficients):
            return combine(coefficients, basis)


def generate_trial(rng: random.Random) -> dict[str, Any]:
    invariant = random_invariant(rng)
    basis = kernel_basis(invariant)
    training = [combine(row, basis) for row in unimodular_rows(rng)]
    training.extend(nonzero_combination(rng, basis, 5) for _ in range(TRAINING_EXTRA_ROWS))
    holdout = [nonzero_combination(rng, basis, 12) for _ in range(HOLDOUT_ROWS)]
    unit_index = next(i for i, value in enumerate(invariant) if value != 0)
    mutant = list(holdout[0])
    mutant[unit_index] += 1
    if exact_rank(training) != 3:
        raise AssertionError("generated training rows do not span the 3D transition subspace")
    if any(dot(invariant, row) != 0 for row in training + holdout):
        raise AssertionError("generated transition delta violates hidden invariant")
    if dot(invariant, mutant) == 0:
        raise AssertionError("negative control unexpectedly preserves hidden invariant")
    return {
        "expected": invariant,
        "training_rows": training,
        "holdout_rows": holdout,
        "mutant": mutant,
    }


def discovery_payload(trials: list[dict[str, Any]]) -> dict[str, Any]:
    # Deliberately omit expected coefficients, seed, holdout, and mutation.
    return {
        "schema": "aksi.blind-linear-transition-input/v1",
        "featureNames": FEATURES,
        "tasks": [{"trainingRows": trial["training_rows"]} for trial in trials],
    }


def evaluate_result(result: dict[str, Any], hidden: dict[str, Any]) -> dict[str, Any]:
    if result.get("rank") != 3 or result.get("nullity") != 1:
        raise ValueError("discovery did not recover a one-dimensional nullspace")
    candidates = result.get("candidates")
    if not isinstance(candidates, list) or len(candidates) != 1:
        raise ValueError("discovery did not return exactly one candidate")
    found = normalize([int(value) for value in candidates[0]])
    expected = normalize(hidden["expected"])
    if found != expected:
        raise ValueError("discovered coefficients do not match the hidden invariant")
    valid_count = sum(dot(found, row) == 0 for row in hidden["holdout_rows"])
    if valid_count != len(hidden["holdout_rows"]):
        raise ValueError("candidate failed hidden holdout transitions")
    if dot(found, hidden["mutant"]) == 0:
        raise ValueError("candidate failed to reject the hidden negative control")
    return {
        "discovered_coefficients": found,
        "hidden_coefficients": expected,
        "training_rows": len(hidden["training_rows"]),
        "hidden_holdout_rows": len(hidden["holdout_rows"]),
        "hidden_holdout_passed": valid_count,
        "negative_control_rejected": True,
        "rank": result["rank"],
        "nullity": result["nullity"],
    }


def run_isolated_discovery(payload: dict[str, Any], root: Path) -> tuple[dict[str, Any], str]:
    discovery = root / "research" / "structure-discovery" / "discovery.js"
    runner = Path(__file__).with_name("blind_runner.js")
    if not discovery.is_file() or not runner.is_file():
        raise FileNotFoundError("discovery.js or blind_runner.js is missing")
    subprocess.run(["docker", "pull", IMAGE], check=True, capture_output=True, text=True)
    image_id = subprocess.check_output(
        ["docker", "image", "inspect", "--format={{.Id}}", IMAGE], text=True
    ).strip()
    with tempfile.TemporaryDirectory(prefix="aksi-blind-") as directory:
        temp = Path(directory)
        os.chmod(temp, 0o755)
        input_path = temp / "training.json"
        input_bytes = (canonical_json(payload) + "\n").encode()
        input_path.write_bytes(input_bytes)
        os.chmod(input_path, 0o644)
        command = [
            "docker", "run", "--rm",
            "--network=none",
            "--cap-drop=ALL",
            "--security-opt=no-new-privileges",
            "--pids-limit=64",
            "--memory=256m",
            "--cpus=1",
            "--read-only",
            "--tmpfs", "/tmp:rw,noexec,nosuid,size=16m",
            "--user", "65534:65534",
            "--mount", f"type=bind,src={discovery.resolve()},dst=/usr/src/app/discovery.js,readonly",
            "--mount", f"type=bind,src={runner.resolve()},dst=/usr/src/app/runner.js,readonly",
            "--mount", f"type=bind,src={input_path.resolve()},dst=/usr/src/app/training.json,readonly",
            IMAGE,
            "node", "/usr/src/app/runner.js", "/usr/src/app/training.json",
        ]
        completed = subprocess.run(command, capture_output=True, text=True, timeout=90)
        if completed.returncode != 0:
            raise RuntimeError(
                "isolated discovery process failed; "
                f"exit={completed.returncode}; stderr={completed.stderr[-4000:]}"
            )
        return json.loads(completed.stdout), image_id


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--seed", help="optional hex seed for post-run reproduction")
    args = parser.parse_args()
    seed = bytes.fromhex(args.seed) if args.seed else secrets.token_bytes(32)
    if len(seed) < 16:
        parser.error("seed must contain at least 16 bytes")
    rng = random.Random(int.from_bytes(seed, "big"))
    hidden = [generate_trial(rng) for _ in range(TRIALS)]
    payload = discovery_payload(hidden)
    payload_bytes = (canonical_json(payload) + "\n").encode()
    root = Path(__file__).resolve().parents[2]
    output, image_id = run_isolated_discovery(payload, root)
    if output.get("schema") != "aksi.blind-linear-transition-output/v1":
        raise RuntimeError("unexpected discovery output schema")
    if len(output.get("results", [])) != TRIALS:
        raise RuntimeError("discovery returned the wrong number of task results")
    results = [evaluate_result(found, secret) for found, secret in zip(output["results"], hidden, strict=True)]
    hidden_commitment = {
        "seed": seed.hex(),
        "expected": [trial["expected"] for trial in hidden],
        "holdout": [trial["holdout_rows"] for trial in hidden],
        "mutants": [trial["mutant"] for trial in hidden],
    }
    report = {
        "schema": "aksi.blind-experiment-report/v1",
        "status": "PASS",
        "blindness_boundary": {
            "discovery_received": ["generic coordinate names", "training transition deltas"],
            "discovery_did_not_receive": [
                "hidden coefficients", "random seed", "holdout transitions",
                "negative controls", "generator/evaluator source",
            ],
            "container_network": "disabled",
            "mounted_inputs": "read-only",
            "scope": "blind coefficient recovery within a predeclared homogeneous-linear invariant class",
        },
        "reproducibility": {
            "seed_revealed_after_discovery": seed.hex(),
            "training_input_sha256": sha256(payload_bytes),
            "hidden_evaluation_sha256": sha256(canonical_json(hidden_commitment).encode()),
            "discovery_engine_sha256": sha256((root / "research/structure-discovery/discovery.js").read_bytes()),
            "runner_sha256": sha256(Path(__file__).with_name("blind_runner.js").read_bytes()),
            "container_image": IMAGE,
            "container_image_id": image_id,
            "node_version": output.get("nodeVersion"),
        },
        "trials": results,
        "totals": {
            "trials": TRIALS,
            "exact_recoveries": len(results),
            "holdout_transitions_checked": sum(item["hidden_holdout_rows"] for item in results),
            "negative_controls_rejected": sum(item["negative_control_rejected"] for item in results),
        },
        "limitations": [
            "This is an internal sealed evaluation, not an independently authored external benchmark.",
            "The hypothesis class is declared: homogeneous integer linear invariants over four raw coordinates.",
            "The experiment does not test source-code semantic extraction, arbitrary feature invention, polynomial discovery, Lean proof synthesis, or universal implementation refinement.",
            "The hidden evaluator is separate from the discovery container, but the benchmark generator and evaluator are authored in this repository.",
        ],
    }
    print(json.dumps(report, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
