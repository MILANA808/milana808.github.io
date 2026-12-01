#!/usr/bin/env python3
"""Independent tiny LWE stress sweep at secret dimension 3.

Every LLL candidate set is cross-checked against exhaustive enumeration of
all q**n secrets. A second set of controls uses random, independently sampled
A and b rather than planted LWE instances. All parameters remain educational.
"""
from __future__ import annotations

import argparse
import json
import random

from lwe_kannan_recovery import recover_small_secret_candidates
from lwe_small_secret import generate_small_secret_instance
from lwe_toy import Instance, Parameters, exhaustive_recover


def run_dimension_sweep(
    seed_start: int = 300,
    instances: int = 8,
    q: int = 11,
    n: int = 3,
    m: int = 6,
    error_bound: int = 1,
    scales: tuple[int, ...] = (1, 2),
    coefficient_radius: int = 1,
) -> dict[str, object]:
    if instances < 1:
        raise ValueError("instances must be positive")
    params = Parameters(q=q, n=n, m=m, error_bound=error_bound)
    params.validate()
    if q ** n > 20_000:
        raise ValueError("exhaustive reference space exceeds the configured safe limit")
    if not scales or any(isinstance(x, bool) or not isinstance(x, int) or x < 1 for x in scales):
        raise ValueError("scales must be positive integers")
    if isinstance(coefficient_radius, bool) or not isinstance(coefficient_radius, int) or coefficient_radius < 0:
        raise ValueError("coefficient_radius must be a non-negative integer")

    embedded_dimension = m + n + 1
    combinations = (2 * coefficient_radius + 1) ** embedded_dimension
    if combinations > 100_000:
        raise ValueError(
            f"coefficient search requires {combinations} combinations; budget is 100000"
        )

    per_scale = {
        scale: {
            "planted_secret_present": 0,
            "unique_and_correct": 0,
            "exact_candidate_set_agreement": 0,
            "candidate_count_total": 0,
        }
        for scale in scales
    }
    oracle_unique = 0
    planted_secrets = 0

    for seed in range(seed_start, seed_start + instances):
        instance = generate_small_secret_instance(
            params, seed, secret_bound=q // 2
        )
        planted = tuple(x % q for x in instance.secret)
        oracle = exhaustive_recover(instance)
        oracle_set = {tuple(x) for x in oracle["matches"]}
        oracle_unique += int(oracle["unique"] and planted in oracle_set)
        planted_secrets += int(planted in oracle_set)

        for scale in scales:
            recovered = recover_small_secret_candidates(
                instance.matrix,
                instance.samples,
                q,
                error_bound,
                embedding_scale=scale,
                coefficient_radius=coefficient_radius,
                max_combinations=100_000,
            )
            candidates = set(recovered["candidates"])
            if not candidates.issubset(oracle_set):
                raise AssertionError(
                    f"LLL returned a candidate absent from exhaustive oracle: seed={seed}, scale={scale}"
                )
            row = per_scale[scale]
            row["planted_secret_present"] += int(planted in candidates)
            row["unique_and_correct"] += int(
                len(candidates) == 1 and planted in candidates
            )
            row["exact_candidate_set_agreement"] += int(candidates == oracle_set)
            row["candidate_count_total"] += len(candidates)

    null_controls = []
    for offset in range(instances):
        seed = seed_start + 100_000 + offset
        rng = random.Random(seed)
        matrix = tuple(
            tuple(rng.randrange(q) for _ in range(n)) for _ in range(m)
        )
        samples = tuple(rng.randrange(q) for _ in range(m))
        # The zero secret is merely a placeholder: A and b are sampled
        # independently, so this is not a planted LWE instance.
        control = Instance(
            params=params,
            matrix=matrix,
            samples=samples,
            secret=(0,) * n,
            errors=(0,) * m,
        )
        oracle = exhaustive_recover(control)
        oracle_set = {tuple(x) for x in oracle["matches"]}
        recovered = recover_small_secret_candidates(
            matrix,
            samples,
            q,
            error_bound,
            embedding_scale=scales[0],
            coefficient_radius=coefficient_radius,
            max_combinations=100_000,
        )
        candidates = set(recovered["candidates"])
        if not candidates.issubset(oracle_set):
            raise AssertionError(
                f"false candidate on null control seed={seed}: {candidates - oracle_set}"
            )
        null_controls.append({
            "seed": seed,
            "exhaustive_candidate_count": len(oracle_set),
            "lll_candidate_count": len(candidates),
            "exact_set_agreement": candidates == oracle_set,
            "false_candidates": len(candidates - oracle_set),
            "missed_valid_candidates": len(oracle_set - candidates),
        })

    return {
        "experiment": "AKSI dimension-3 uniform-secret and null-control audit",
        "parameters": {
            "q": q,
            "n": n,
            "m": m,
            "error_bound": error_bound,
            "secret_distribution": f"uniform residues via signed interval [-{q // 2},{q // 2}]",
            "coefficient_radius": coefficient_radius,
            "embedded_dimension": embedded_dimension,
            "combinations_including_zero": combinations,
            "exhaustive_secret_space": q ** n,
            "scales": scales,
        },
        "seed_range": [seed_start, seed_start + instances - 1],
        "planted_secret_in_exhaustive_reference": planted_secrets,
        "exhaustive_unique_and_correct": oracle_unique,
        "per_scale": [
            {
                "scale": scale,
                **values,
                "planted_secret_recovery_rate": values["planted_secret_present"] / instances,
                "unique_correct_rate": values["unique_and_correct"] / instances,
                "exact_candidate_set_agreement_rate":
                    values["exact_candidate_set_agreement"] / instances,
            }
            for scale, values in per_scale.items()
        ],
        "null_controls": null_controls,
        "null_control_summary": {
            "instances": len(null_controls),
            "exact_agreements": sum(x["exact_set_agreement"] for x in null_controls),
            "false_candidates_total": sum(x["false_candidates"] for x in null_controls),
            "missed_valid_candidates_total": sum(x["missed_valid_candidates"] for x in null_controls),
        },
        "interpretation_limits": [
            "The exhaustive oracle checks only this tiny q**n candidate space.",
            "The coefficient-box extraction remains incomplete outside the declared radius.",
            "Uniform secret distribution is tested only at q=11, n=3, m=6.",
            "Null controls sample A and b independently; they are not a formal adversarial distribution.",
            "No standard LWE parameter set or production cryptosystem is attacked.",
        ],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed-start", type=int, default=300)
    parser.add_argument("--instances", type=int, default=8)
    parser.add_argument("--q", type=int, default=11)
    parser.add_argument("--n", type=int, default=3)
    parser.add_argument("--m", type=int, default=6)
    parser.add_argument("--error-bound", type=int, default=1)
    parser.add_argument("--scales", type=int, nargs="+", default=[1, 2])
    parser.add_argument("--coefficient-radius", type=int, default=1)
    args = parser.parse_args()
    print(json.dumps(run_dimension_sweep(
        seed_start=args.seed_start,
        instances=args.instances,
        q=args.q,
        n=args.n,
        m=args.m,
        error_bound=args.error_bound,
        scales=tuple(args.scales),
        coefficient_radius=args.coefficient_radius,
    ), indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
