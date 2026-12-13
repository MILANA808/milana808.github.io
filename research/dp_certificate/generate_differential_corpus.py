"""Reproduce the checked-in Python/Lean JSON differential corpus.

Run from the repository root:
    python research/dp_certificate/generate_differential_corpus.py
"""
from __future__ import annotations

import json
from pathlib import Path

from knapsack_certificate import (
    KnapsackInstance,
    solve_knapsack,
    serialize_certificate,
    _canonical_json_value,
)

FIXTURES = (
    Path(__file__).resolve().parents[2]
    / "formal/ed25519/AKSI/DPCertificate/fixtures"
)
SEED = 20261213
CASES = 40


def canonical(document: dict) -> str:
    return json.dumps(
        _canonical_json_value(document),
        ensure_ascii=False,
        separators=(",", ":"),
    )


def generate_payloads() -> tuple[list[str], list[str]]:
    state = SEED

    def draw(limit: int) -> int:
        nonlocal state
        state = (state * 1664525 + 1013904223) & 0xFFFFFFFF
        return state % limit

    accepted: list[str] = []
    rejected: list[str] = []
    for index in range(CASES):
        count = draw(7)
        weights = tuple(1 + draw(7) for _ in range(count))
        values = tuple(draw(13) for _ in range(count))
        capacity = draw(16)
        instance = KnapsackInstance(weights, values, capacity)
        payload = serialize_certificate(instance, solve_knapsack(instance))
        accepted.append(payload)

        document = json.loads(payload)
        mutation = index % 5
        if mutation == 0:
            document["extra_field"] = "reject"
            rejected.append(canonical(document))
        elif mutation == 1:
            document["instance"]["capacity"] = True
            rejected.append(canonical(document))
        elif mutation == 2:
            document["claimed_value"] += 1
            rejected.append(canonical(document))
        elif mutation == 3:
            document["table"][0][0] += 1
            rejected.append(canonical(document))
        else:
            rejected.append(
                payload.replace(
                    '"schema":"aksi.knapsack.dp-certificate.v0",',
                    '"schema":"aksi.knapsack.dp-certificate.v0",'
                    '"schema":"aksi.knapsack.dp-certificate.v0",',
                    1,
                )
            )
    oversized_capacity = {
        "schema": "aksi.knapsack.dp-certificate.v0",
        "instance": {"weights": [], "values": [], "capacity": 4097},
        "table": [],
        "selected_indices": [],
        "claimed_value": 0,
    }
    rejected.append(canonical(oversized_capacity))
    oversized_items = {
        "schema": "aksi.knapsack.dp-certificate.v0",
        "instance": {"weights": [1] * 129, "values": [0] * 129, "capacity": 0},
        "table": [],
        "selected_indices": [],
        "claimed_value": 0,
    }
    rejected.append(canonical(oversized_items))
    oversized_table = {
        "schema": "aksi.knapsack.dp-certificate.v0",
        "instance": {"weights": [1] * 128, "values": [0] * 128, "capacity": 4096},
        "table": [],
        "selected_indices": [],
        "claimed_value": 0,
    }
    rejected.append(canonical(oversized_table))
    return accepted, rejected


def main() -> None:
    accepted, rejected = generate_payloads()
    FIXTURES.mkdir(parents=True, exist_ok=True)
    (FIXTURES / "differential-accepted.jsonl").write_text(
        "\n".join(accepted) + "\n", encoding="utf-8"
    )
    (FIXTURES / "differential-rejected.jsonl").write_text(
        "\n".join(rejected) + "\n", encoding="utf-8"
    )
    print(f"Wrote {len(accepted)} accepted and {len(rejected)} rejected cases.")


if __name__ == "__main__":
    main()
