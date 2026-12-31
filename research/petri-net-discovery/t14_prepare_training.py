#!/usr/bin/env python3
"""Prepare T14 training observations without publishing the hidden weight vector."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import secrets
from pathlib import Path


def primitive_gcd(values: list[int]) -> int:
    result = 0
    for value in values:
        result = math.gcd(result, abs(value))
    return result


def kernel_basis(weights: list[int]) -> list[list[int]]:
    """Return n-1 independent integer vectors orthogonal to weights."""
    if len(weights) < 2 or any(type(value) is not int or value <= 0 for value in weights):
        raise ValueError("weights must be positive integers over at least two places")
    basis: list[list[int]] = []
    last = weights[-1]
    for index, value in enumerate(weights[:-1]):
        divisor = math.gcd(value, last)
        delta = [0] * len(weights)
        delta[index] = last // divisor
        delta[-1] = -(value // divisor)
        basis.append(delta)
    return basis


def make_training(weights: list[int], source_revision: str, extra_count: int = 6) -> dict:
    if len(weights) != 5 or len(set(weights)) != len(weights) or primitive_gcd(weights) != 1:
        raise ValueError("training weights must be five distinct positive coprime integers")
    if type(extra_count) is not int or not 0 <= extra_count <= 32:
        raise ValueError("extra_count must be between 0 and 32")

    basis = kernel_basis(weights)
    transitions = [row[:] for row in basis]
    used = {tuple(row) for row in transitions}
    attempts = 0
    while len(transitions) < len(basis) + extra_count:
        attempts += 1
        if attempts > 1000:
            raise RuntimeError("could not create enough distinct training transitions")
        coefficients = [secrets.randbelow(7) - 3 for _ in basis]
        if not any(coefficients):
            continue
        row = [
            sum(coefficients[j] * basis[j][column] for j in range(len(basis)))
            for column in range(len(weights))
        ]
        key = tuple(row)
        if key in used or tuple(-value for value in row) in used:
            continue
        used.add(key)
        transitions.append(row)

    commitment_payload = json.dumps(weights, separators=(",", ":")).encode("ascii")
    return {
        "schema": "aksi.t14-petri-training.v1",
        "feature_names": [f"x{index}" for index in range(len(weights))],
        "transition_deltas": transitions,
        "weight_commitment_sha256": hashlib.sha256(commitment_payload).hexdigest(),
        "source_revision": source_revision,
        "training_transition_count": len(transitions),
        "place_count": len(weights),
        "claim_scope": "training-observations-only",
    }


def choose_weights() -> list[int]:
    while True:
        values = [secrets.randbelow(22) + 2 for _ in range(5)]
        if len(set(values)) == 5 and primitive_gcd(values) == 1:
            return values


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--revision", default="unknown")
    args = parser.parse_args()
    training = make_training(choose_weights(), args.revision)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(training, sort_keys=True, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "schema": training["schema"],
        "place_count": training["place_count"],
        "training_transition_count": training["training_transition_count"],
        "weight_commitment_sha256": training["weight_commitment_sha256"],
        "source_revision": training["source_revision"],
        "hidden_weights_in_artifact": False,
    }, sort_keys=True))


if __name__ == "__main__":
    main()
