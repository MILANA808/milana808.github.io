#!/usr/bin/env python3
"""Measure toy LWE/Kannan recovery as the signed-secret range grows."""
from __future__ import annotations

import argparse
import json

from lwe_kannan_recovery import recover_small_secret_candidates
from lwe_small_secret import generate_small_secret_instance
from lwe_toy import Parameters, exhaustive_recover


def run_sweep(
    seed_start: int = 100,
    samples: int = 20,
    q: int = 17,
    n: int = 2,
    m: int = 4,
    error_bound: int = 1,
    secret_bounds: tuple[int, ...] = (1, 2, 4, 8),
    scales: tuple[int, ...] = (1, 2, 3),
) -> dict[str, object]:
    if samples < 1:
        raise ValueError("samples must be positive")
    params = Parameters(q=q, n=n, m=m, error_bound=error_bound)
    params.validate()
    if not secret_bounds or any(b < 0 or 2 * b >= q for b in secret_bounds):
        raise ValueError("each secret bound must satisfy 0 <= 2*bound < q")
    if not scales or any(scale < 1 for scale in scales):
        raise ValueError("scales must be positive")

    results = []
    for secret_bound in secret_bounds:
        per_scale = {
            scale: {
                "planted_secret_found": 0,
                "lll_candidate_set_unique_and_correct": 0,
                "lll_candidate_set_equals_exhaustive": 0,
            }
            for scale in scales
        }
        oracle_unique = 0

        for seed in range(seed_start, seed_start + samples):
            instance = generate_small_secret_instance(
                params, seed, secret_bound=secret_bound
            )
            planted = tuple(x % q for x in instance.secret)
            oracle = exhaustive_recover(instance)
            oracle_candidates = {tuple(x) for x in oracle["matches"]}
            oracle_unique += int(
                oracle["unique"] and planted in oracle_candidates
            )

            for scale in scales:
                recovered = recover_small_secret_candidates(
                    instance.matrix,
                    instance.samples,
                    q,
                    error_bound,
                    embedding_scale=scale,
                )
                candidates = set(recovered["candidates"])
                row = per_scale[scale]
                row["planted_secret_found"] += int(planted in candidates)
                row["lll_candidate_set_unique_and_correct"] += int(
                    len(candidates) == 1 and planted in candidates
                )
                row["lll_candidate_set_equals_exhaustive"] += int(
                    candidates == oracle_candidates
                )

        results.append({
            "secret_bound": secret_bound,
            "samples": samples,
            "exhaustive_unique_correct": oracle_unique,
            "scale_results": [
                {
                    "scale": scale,
                    **per_scale[scale],
                    "planted_secret_recovery_rate":
                        per_scale[scale]["planted_secret_found"] / samples,
                    "unique_correct_rate":
                        per_scale[scale]["lll_candidate_set_unique_and_correct"]
                        / samples,
                    "exact_exhaustive_agreement_rate":
                        per_scale[scale]["lll_candidate_set_equals_exhaustive"]
                        / samples,
                }
                for scale in scales
            ],
        })

    return {
        "experiment": "AKSI toy-LWE secret-magnitude sensitivity",
        "parameters": {
            "q": q, "n": n, "m": m, "error_bound": error_bound
        },
        "seed_range": [seed_start, seed_start + samples - 1],
        "secret_bounds": secret_bounds,
        "scales": scales,
        "results": results,
        "limits": [
            "The signed interval [-8,8] for q=17 covers every residue modulo q exactly once.",
            "The LLL recovery function receives only public A,b,q,error bound and scale.",
            "Exhaustive enumeration is feasible only because q^n is tiny.",
            "Results apply only to these fixed toy parameters and seeds.",
            "No ML-KEM/Kyber or production cryptosystem is attacked."
        ],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed-start", type=int, default=100)
    parser.add_argument("--samples", type=int, default=20)
    parser.add_argument("--q", type=int, default=17)
    parser.add_argument("--n", type=int, default=2)
    parser.add_argument("--m", type=int, default=4)
    parser.add_argument("--error-bound", type=int, default=1)
    parser.add_argument("--secret-bounds", type=int, nargs="+", default=[1, 2, 4, 8])
    parser.add_argument("--scales", type=int, nargs="+", default=[1, 2, 3])
    args = parser.parse_args()
    print(json.dumps(run_sweep(
        seed_start=args.seed_start,
        samples=args.samples,
        q=args.q,
        n=args.n,
        m=args.m,
        error_bound=args.error_bound,
        secret_bounds=tuple(args.secret_bounds),
        scales=tuple(args.scales),
    ), indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
