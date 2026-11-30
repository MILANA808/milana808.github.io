#!/usr/bin/env python3
"""Run small deterministic LWE brute-force parameter sweeps."""
from __future__ import annotations

import argparse
import csv
import json
import time
from pathlib import Path

from lwe_toy import Parameters, generate_instance, exhaustive_recover
from exact_reference import exact_exhaustive_recover


CASES = (
    (7, 2, 12, 1),
    (11, 2, 16, 1),
    (17, 2, 20, 1),
    (31, 2, 24, 1),
    (7, 3, 14, 1),
)


def run_sweep(seed: int = 20261201) -> list[dict[str, object]]:
    rows = []
    for index, (q, n, m, error_bound) in enumerate(CASES):
        params = Parameters(q=q, n=n, m=m, error_bound=error_bound)
        instance = generate_instance(params, seed + index)
        started = time.perf_counter()
        primary = exhaustive_recover(instance)
        elapsed = time.perf_counter() - started
        reference = exact_exhaustive_recover(
            instance.matrix, instance.samples, q, n, error_bound
        )
        primary_set = {tuple(x) for x in primary["matches"]}
        rows.append({
            "seed": seed + index, "q": q, "n": n, "m": m,
            "error_bound": error_bound, "candidate_space": q ** n,
            "match_count": len(primary_set),
            "reference_match_count": len(reference),
            "implementations_agree": primary_set == set(reference),
            "planted_secret_found": instance.secret in primary_set,
            "unique_recovery": len(primary_set) == 1,
            "elapsed_seconds": round(elapsed, 6),
        })
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=20261201)
    parser.add_argument("--csv", type=Path)
    args = parser.parse_args()
    rows = run_sweep(args.seed)
    if args.csv:
        with args.csv.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
            writer.writeheader()
            writer.writerows(rows)
    print(json.dumps(rows, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
