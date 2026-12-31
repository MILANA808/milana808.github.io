#!/usr/bin/env python3
"""Generate T14 holdouts after discovery and evaluate with independent exact arithmetic."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import random
import secrets
from fractions import Fraction
from pathlib import Path


def primitive_vector(values: list[int]) -> list[int]:
    divisor = 0
    for value in values:
        divisor = math.gcd(divisor, abs(value))
    if divisor == 0:
        raise ValueError("zero vector cannot be a conservation candidate")
    result = [value // divisor for value in values]
    first = next(value for value in result if value)
    if first < 0:
        result = [-value for value in result]
    return result


def derive_unique_nullspace(rows: list[list[int]], width: int) -> list[int]:
    """Independent Fraction-based RREF; does not import the JS discovery engine."""
    if not rows or any(len(row) != width for row in rows):
        raise ValueError("transition matrix has invalid dimensions")
    matrix = [[Fraction(value) for value in row] for row in rows]
    pivot_columns: list[int] = []
    pivot_row = 0
    for column in range(width):
        selected = next((index for index in range(pivot_row, len(matrix))
                         if matrix[index][column] != 0), None)
        if selected is None:
            continue
        matrix[pivot_row], matrix[selected] = matrix[selected], matrix[pivot_row]
        pivot = matrix[pivot_row][column]
        matrix[pivot_row] = [value / pivot for value in matrix[pivot_row]]
        for index in range(len(matrix)):
            if index == pivot_row:
                continue
            factor = matrix[index][column]
            if factor:
                matrix[index] = [
                    left - factor * right
                    for left, right in zip(matrix[index], matrix[pivot_row])
                ]
        pivot_columns.append(column)
        pivot_row += 1
        if pivot_row == len(matrix):
            break

    free_columns = [column for column in range(width) if column not in pivot_columns]
    if len(free_columns) != 1:
        raise ValueError(f"expected a one-dimensional nullspace; found {len(free_columns)} free columns")
    free = free_columns[0]
    solution = [Fraction(0) for _ in range(width)]
    solution[free] = Fraction(1)
    for row_index, column in enumerate(pivot_columns):
        solution[column] = -matrix[row_index][free]

    common_denominator = math.lcm(*(value.denominator for value in solution))
    integers = [int(value * common_denominator) for value in solution]
    return primitive_vector(integers)


def kernel_basis(weights: list[int]) -> list[list[int]]:
    basis: list[list[int]] = []
    for index, value in enumerate(weights[:-1]):
        divisor = math.gcd(value, weights[-1])
        row = [0] * len(weights)
        row[index] = weights[-1] // divisor
        row[-1] = -(value // divisor)
        basis.append(row)
    return basis


def signature(row: list[int]) -> tuple[int, ...]:
    forward = tuple(row)
    reverse = tuple(-value for value in row)
    return min(forward, reverse)


def generate_network_rows(
    rng: random.Random,
    weights: list[int],
    excluded_rows: list[list[int]],
    count: int
) -> list[list[int]]:
    basis = kernel_basis(weights)
    used = {signature(row) for row in excluded_rows}
    rows: list[list[int]] = []
    attempts = 0
    while len(rows) < count:
        attempts += 1
        if attempts > count * 200:
            raise RuntimeError("unable to generate enough fresh holdout transitions")
        coefficients = [rng.randint(-5, 5) for _ in basis]
        if not any(coefficients):
            continue
        row = [
            sum(coefficients[index] * basis[index][place] for index in range(len(basis)))
            for place in range(len(weights))
        ]
        key = signature(row)
        if key in used:
            continue
        used.add(key)
        rows.append(row)
    return rows


def dot(left: list[int], right: list[int]) -> int:
    return sum(a * b for a, b in zip(left, right))


def enabled_firing_sequence(weights: list[int], rows: list[list[int]]) -> bool:
    width = len(weights)
    marking = [
        1 + sum(max(0, -row[index]) for row in rows)
        for index in range(width)
    ]
    initial_total = dot(weights, marking)
    for delta in rows:
        required = [max(0, -value) for value in delta]
        if any(marking[index] < required[index] for index in range(width)):
            return False
        marking = [marking[index] + delta[index] for index in range(width)]
        if any(value < 0 for value in marking):
            return False
        if dot(weights, marking) != initial_total:
            return False
    return True


def evaluate(training: dict, candidate_report: dict, seed: bytes, holdout_count: int = 32) -> dict:
    if len(seed) < 32:
        raise ValueError("post-discovery holdout seed must contain at least 256 bits")
    if type(holdout_count) is not int or not 4 <= holdout_count <= 256:
        raise ValueError("holdout_count must be between 4 and 256")
    if training.get("schema") != "aksi.t14-petri-training.v1":
        raise ValueError("unexpected T14 training schema")
    if candidate_report.get("schema") != "aksi.t14-petri-discovery-report.v1":
        raise ValueError("unexpected T14 candidate report schema")

    rows = training["transition_deltas"]
    features = training["feature_names"]
    if candidate_report.get("feature_names") != features:
        raise ValueError("candidate feature coordinates do not match training")
    training_bytes = json.dumps(training, sort_keys=True, indent=2).encode("utf-8") + b"\n"
    training_hash = hashlib.sha256(training_bytes).hexdigest()
    if candidate_report.get("training_sha256") != training_hash:
        raise ValueError("candidate report does not bind to the exact training artifact")

    expected = derive_unique_nullspace(rows, len(features))
    commitment = hashlib.sha256(json.dumps(expected, separators=(",", ":")).encode("ascii")).hexdigest()
    if commitment != training.get("weight_commitment_sha256"):
        raise ValueError("independently derived nullspace does not match the training commitment")

    raw_candidate = [int(value) for value in candidate_report.get("coefficients", [])]
    candidate = primitive_vector(raw_candidate)
    if candidate != expected:
        raise ValueError("discovery candidate does not match the independently derived primitive nullspace")

    # This seed is created by the evaluator job only after the discovery job completed.
    seed_hash = hashlib.sha256(seed).hexdigest()
    seed_number = int.from_bytes(seed, "big")
    seed_a = int.from_bytes(hashlib.sha256(seed + b"network-A").digest(), "big")
    seed_b = int.from_bytes(hashlib.sha256(seed + b"network-B").digest(), "big")
    seed_perm = int.from_bytes(hashlib.sha256(seed + b"coordinate-transfer").digest(), "big")

    network_a = generate_network_rows(random.Random(seed_a), expected, rows, holdout_count)
    permutation = list(range(len(expected)))
    random.Random(seed_perm).shuffle(permutation)
    weights_b = [expected[index] for index in permutation]
    candidate_b = [candidate[index] for index in permutation]
    training_b = [[row[index] for index in permutation] for row in rows]
    network_b = generate_network_rows(random.Random(seed_b), weights_b, training_b, holdout_count)

    residuals_a = [dot(candidate, row) for row in network_a]
    residuals_b = [dot(candidate_b, row) for row in network_b]
    network_a_pass = all(value == 0 for value in residuals_a)
    network_b_pass = all(value == 0 for value in residuals_b)
    firing_a = enabled_firing_sequence(expected, network_a)
    firing_b = enabled_firing_sequence(weights_b, network_b)

    mutated = network_a[0][:]
    mutated[0] += 1
    mutation_residual = dot(candidate, mutated)
    mutation_rejected = mutation_residual != 0

    trivial = [1] * len(expected)
    trivial_residuals = [dot(trivial, row) for row in rows]
    trivial_rejected = any(value != 0 for value in trivial_residuals)

    training_signatures = {signature(row) for row in rows}
    holdout_signatures = {signature(row) for row in network_a}
    holdout_signatures_b = {signature(row) for row in network_b}
    no_training_overlap = not (training_signatures & holdout_signatures)
    no_training_overlap_b = not ( {signature(row) for row in training_b} & holdout_signatures_b )

    report = {
        "schema": "aksi.t14-petri-sealed-evaluation.v1",
        "source_revision": training.get("source_revision", "unknown"),
        "training_sha256": training_hash,
        "candidate_report_sha256": hashlib.sha256(
            json.dumps(candidate_report, sort_keys=True, separators=(",", ":")).encode("utf-8")
        ).hexdigest(),
        "independent_nullspace": {
            "rank": len(features) - 1,
            "nullity": 1,
            "primitive_weights": expected,
            "commitment_verified": True
        },
        "discovery_candidate": candidate,
        "candidate_matches_independent_nullspace": True,
        "holdout": {
            "generated_after_discovery": True,
            "seed_sha256": seed_hash,
            "raw_cases_uploaded": False,
            "network_a_transition_count": len(network_a),
            "network_b_transition_count": len(network_b),
            "network_a_passed": network_a_pass,
            "network_b_passed": network_b_pass,
            "network_a_zero_residuals": sum(value == 0 for value in residuals_a),
            "network_b_zero_residuals": sum(value == 0 for value in residuals_b),
            "network_b_coordinate_permutation": permutation,
            "training_overlap_absent_a": no_training_overlap,
            "training_overlap_absent_b": no_training_overlap_b,
            "canonical_petri_firing_sequence_enabled_a": firing_a,
            "canonical_petri_firing_sequence_enabled_b": firing_b
        },
        "negative_controls": {
            "mutated_transition_rejected": mutation_rejected,
            "mutated_transition_residual": str(mutation_residual),
            "unweighted_candidate_rejected": trivial_rejected,
            "unweighted_training_residuals": [str(value) for value in trivial_residuals]
        },
        "accepted_on_finite_holdout": all([
            candidate_matches if (candidate_matches := candidate == expected) else False,
            network_a_pass, network_b_pass, firing_a, firing_b,
            mutation_rejected, trivial_rejected,
            no_training_overlap, no_training_overlap_b
        ]),
        "scope": "post-discovery-finite-holdout-and-generated-network-transfer-only"
    }
    canonical = json.dumps(report, sort_keys=True, separators=(",", ":")).encode("utf-8")
    report["evaluation_sha256"] = hashlib.sha256(canonical).hexdigest()
    return report


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--training", required=True, type=Path)
    parser.add_argument("--candidate", required=True, type=Path)
    parser.add_argument("--evaluation", required=True, type=Path)
    parser.add_argument("--seed-output", required=True, type=Path)
    parser.add_argument("--metadata-output", required=True, type=Path)
    parser.add_argument("--count", type=int, default=32)
    args = parser.parse_args()

    training = json.loads(args.training.read_text(encoding="utf-8"))
    candidate = json.loads(args.candidate.read_text(encoding="utf-8"))
    seed = secrets.token_bytes(32)
    report = evaluate(training, candidate, seed, args.count)

    args.evaluation.parent.mkdir(parents=True, exist_ok=True)
    args.evaluation.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    args.seed_output.parent.mkdir(parents=True, exist_ok=True)
    args.seed_output.write_text(seed.hex() + "\n", encoding="ascii")
    args.seed_output.chmod(0o600)
    metadata = {
        "schema": "aksi.t14-petri-sealed-holdout-manifest.v1",
        "generator": "t14_independent_evaluator.py",
        "seed_sha256": report["holdout"]["seed_sha256"],
        "generated_after_discovery": True,
        "network_a_transition_count": report["holdout"]["network_a_transition_count"],
        "network_b_transition_count": report["holdout"]["network_b_transition_count"],
        "raw_holdout_cases_uploaded": False,
        "seed_released_only_after_evaluation": True,
        "source_revision": training.get("source_revision", "unknown")
    }
    args.metadata_output.write_text(json.dumps(metadata, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(json.dumps({
        "schema": report["schema"],
        "accepted_on_finite_holdout": report["accepted_on_finite_holdout"],
        "network_a": report["holdout"]["network_a_passed"],
        "network_b": report["holdout"]["network_b_passed"],
        "mutation_rejected": report["negative_controls"]["mutated_transition_rejected"],
        "unweighted_rejected": report["negative_controls"]["unweighted_candidate_rejected"],
        "evaluation_sha256": report["evaluation_sha256"],
        "seed_sha256": report["holdout"]["seed_sha256"]
    }, sort_keys=True))
    if not report["accepted_on_finite_holdout"]:
        raise SystemExit("T14 independent evaluator rejected the candidate or a required control")


if __name__ == "__main__":
    main()
