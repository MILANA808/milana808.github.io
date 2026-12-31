"""Generate a fresh sealed T13.3 holdout after discovery has completed.

The evaluator job runs this script only after the discovery job has uploaded its
candidate report. A CSPRNG seed is created inside that evaluator job; the
discovery container receives neither the seed nor generated cases.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import random
import secrets
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
TRAINING_CASES = HERE / "t13_3_training_cases.json"
PUBLIC_CASES = HERE / "t13_3_public_validation_cases.json"
MODULI_CHOICES = (
    (), (2,), (3,), (5,), (2, 3), (2, 5), (3, 5, 7), (2, 3, 5, 7, 11),
)


def signature(case: dict[str, Any]) -> tuple[Any, ...]:
    return (
        tuple(case["weights"]),
        case["radius"],
        case["scale"],
        tuple(case["moduli"]),
    )


def generate_cases(seed: bytes, count: int, excluded: set[tuple[Any, ...]]) -> list[dict[str, Any]]:
    if not isinstance(seed, bytes) or len(seed) < 32:
        raise ValueError("holdout seed must contain at least 256 bits")
    if type(count) is not int or not 1 <= count <= 256:
        raise ValueError("holdout count must be between 1 and 256")
    rng = random.Random(int.from_bytes(seed, "big"))
    cases: list[dict[str, Any]] = []
    used = set(excluded)
    attempts = 0
    while len(cases) < count:
        attempts += 1
        if attempts > count * 100:
            raise RuntimeError("could not generate enough distinct holdout cases")
        width = rng.randint(4, 8)
        weights = [rng.randint(1, 41) * (-1 if rng.random() < 0.22 else 1) for _ in range(width)]
        radius = rng.randint(1, 3)
        coefficients = [rng.randint(-radius, radius) for _ in range(width)]
        target = sum(c * w for c, w in zip(coefficients, weights))
        if target == 0:
            continue
        moduli = list(rng.choice(MODULI_CHOICES))
        case = {
            "id": f"sealed-{len(cases) + 1:03d}",
            "weights": weights,
            "radius": radius,
            "scale": abs(target),
            "moduli": moduli,
        }
        key = signature(case)
        if key in used:
            continue
        used.add(key)
        cases.append(case)
    return cases


def load_excluded() -> set[tuple[Any, ...]]:
    excluded: set[tuple[Any, ...]] = set()
    for path in (TRAINING_CASES, PUBLIC_CASES):
        for case in json.loads(path.read_text(encoding="utf-8")):
            excluded.add(signature(case))
    return excluded


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cases-output", required=True, type=Path)
    parser.add_argument("--seed-output", required=True, type=Path)
    parser.add_argument("--metadata-output", required=True, type=Path)
    parser.add_argument("--count", type=int, default=32)
    parser.add_argument("--revision", default="unknown")
    args = parser.parse_args()

    seed = secrets.token_bytes(32)
    cases = generate_cases(seed, args.count, load_excluded())
    seed_hex = seed.hex()
    seed_digest = hashlib.sha256(seed).hexdigest()

    args.cases_output.write_text(
        json.dumps(cases, sort_keys=True, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    args.seed_output.write_text(seed_hex + "\n", encoding="ascii")
    args.seed_output.chmod(0o600)
    metadata = {
        "schema": "aksi.t13.3-sealed-holdout-manifest.v1",
        "generator": "t13_3_generate_holdout_cases.py",
        "seed_sha256": seed_digest,
        "case_count": len(cases),
        "excluded_public_case_sets": [
            "t13_3_training_cases.json",
            "t13_3_public_validation_cases.json",
        ],
        "source_revision": args.revision,
        "holdout_raw_cases_uploaded": False,
        "seed_released_only_after_evaluation": True,
    }
    args.metadata_output.write_text(
        json.dumps(metadata, sort_keys=True, indent=2) + "\n",
        encoding="utf-8",
    )
    print(json.dumps(metadata, sort_keys=True))


if __name__ == "__main__":
    main()
