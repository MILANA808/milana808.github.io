#!/usr/bin/env python3
"""Independent tiny LWE stress sweep with dual exhaustive references.

Every LLL candidate set is checked against both the lab baseline enumerator
and a separately implemented exact reference. Random A,b controls are sampled
independently and conditioned on having at least one feasible secret, so
control checks are not dominated by empty-set agreement. Educational only.
"""
from __future__ import annotations

import argparse
import json
import random

from exact_reference import exact_exhaustive_recover
from lwe_kannan_recovery import recover_small_secret_candidates
from lwe_small_secret import generate_small_secret_instance
from lwe_toy import Instance, Parameters, exhaustive_recover


DEFAULT_COMBINATION_BUDGET = 600_000
MAX_NULL_CONTROL_ATTEMPTS = 2_000


def _dual_oracle_set(matrix, samples, params: Parameters) -> set[tuple[int, ...]]:
    baseline_instance = Instance(
        params=params,
        matrix=tuple(tuple(row) for row in matrix),
        samples=tuple(samples),
        secret=(0,) * params.n,
        errors=(0,) * params.m,
    )
    baseline = {tuple(x) for x in exhaustive_recover(baseline_instance)["matches"]}
    independent = set(exact_exhaustive_recover(
        matrix, samples, params.q, params.n, params.error_bound
    ))
    if baseline != independent:
        raise AssertionError(
            "independent exhaustive references disagree: "
            f"baseline_only={baseline - independent}, "
            f"independent_only={independent - baseline}"
        )
    return independent


def run_dimension_sweep(
    seed_start: int = 400,
    instances: int = 8,
    q: int = 11,
    n: int = 3,
    m: int = 7,
    error_bound: int = 1,
    scales: tuple[int, ...] = (1, 2),
    coefficient_radius: int = 1,
    max_combinations: int = DEFAULT_COMBINATION_BUDGET,
) -> dict[str, object]:
    for name, value in (("seed_start", seed_start), ("instances", instances),
                        ("coefficient_radius", coefficient_radius),
                        ("max_combinations", max_combinations)):
        if isinstance(value, bool) or not isinstance(value, int):
            raise TypeError(f"{name} must be an integer")
    if instances < 1:
        raise ValueError("instances must be positive")
    if coefficient_radius < 0:
        raise ValueError("coefficient_radius must be non-negative")
    if max_combinations < 1:
        raise ValueError("max_combinations must be positive")

    params = Parameters(q=q, n=n, m=m, error_bound=error_bound)
    params.validate()
    if q ** n > 20_000:
        raise ValueError("exhaustive reference space exceeds the configured safe limit")
    if not scales or any(isinstance(x, bool) or not isinstance(x, int) or x < 1 for x in scales):
        raise ValueError("scales must be positive integers")

    embedded_dimension = m + n + 1
    combinations = (2 * coefficient_radius + 1) ** embedded_dimension
    if combinations > max_combinations:
        raise ValueError(
            f"coefficient search requires {combinations} combinations; "
            f"budget is {max_combinations}"
        )

    per_scale = {
        scale: {
            "planted_secret_present": 0,
            "unique_and_correct": 0,
            "exact_candidate_set_agreement": 0,
            "candidate_count_total": 0,
            "missed_valid_candidates_total": 0,
        }
        for scale in scales
    }
    oracle_unique = 0
    planted_secrets = 0
    dual_oracle_agreements = 0

    for seed in range(seed_start, seed_start + instances):
        instance = generate_small_secret_instance(params, seed, secret_bound=q // 2)
        planted = tuple(x % q for x in instance.secret)
        oracle_set = _dual_oracle_set(instance.matrix, instance.samples, params)
        dual_oracle_agreements += 1
        oracle_unique += int(len(oracle_set) == 1 and planted in oracle_set)
        planted_secrets += int(planted in oracle_set)

        for scale in scales:
            recovered = recover_small_secret_candidates(
                instance.matrix, instance.samples, q, error_bound,
                embedding_scale=scale,
                coefficient_radius=coefficient_radius,
                max_combinations=max_combinations,
            )
            candidates = set(recovered["candidates"])
            if not candidates.issubset(oracle_set):
                raise AssertionError(
                    f"LLL returned a candidate absent from exhaustive oracle: seed={seed}, scale={scale}"
                )
            row = per_scale[scale]
            row["planted_secret_present"] += int(planted in candidates)
            row["unique_and_correct"] += int(len(candidates) == 1 and planted in candidates)
            row["exact_candidate_set_agreement"] += int(candidates == oracle_set)
            row["candidate_count_total"] += len(candidates)
            row["missed_valid_candidates_total"] += len(oracle_set - candidates)

    null_controls = []
    for offset in range(instances):
        seed = seed_start + 100_000 + offset
        rng = random.Random(seed)
        control = None
        oracle_set = set()
        attempts = 0
        while attempts < MAX_NULL_CONTROL_ATTEMPTS:
            attempts += 1
            matrix = tuple(
                tuple(rng.randrange(q) for _ in range(n)) for _ in range(m)
            )
            samples = tuple(rng.randrange(q) for _ in range(m))
            oracle_set = _dual_oracle_set(matrix, samples, params)
            if oracle_set:
                control = (matrix, samples)
                break
        if control is None:
            raise RuntimeError(
                f"could not sample a non-empty independent null control after "
                f"{MAX_NULL_CONTROL_ATTEMPTS} attempts (seed={seed})"
            )

        matrix, samples = control
        recovered = recover_small_secret_candidates(
            matrix, samples, q, error_bound,
            embedding_scale=scales[0],
            coefficient_radius=coefficient_radius,
            max_combinations=max_combinations,
        )
        candidates = set(recovered["candidates"])
        if not candidates.issubset(oracle_set):
            raise AssertionError(
                f"false candidate on null control seed={seed}: {candidates - oracle_set}"
            )
        null_controls.append({
            "seed": seed,
            "sampling_attempts": attempts,
            "exhaustive_candidate_count": len(oracle_set),
            "lll_candidate_count": len(candidates),
            "exact_set_agreement": candidates == oracle_set,
            "false_candidates": len(candidates - oracle_set),
            "missed_valid_candidates": len(oracle_set - candidates),
        })

    return {
        "experiment": f"AKSI dimension-{n} m={m} dual-oracle and non-empty null-control audit",
        "parameters": {
            "q": q, "n": n, "m": m, "error_bound": error_bound,
            "secret_distribution": f"uniform residues via signed interval [-{q // 2},{q // 2}]",
            "coefficient_radius": coefficient_radius,
            "embedded_dimension": embedded_dimension,
            "combinations_including_zero": combinations,
            "combination_budget": max_combinations,
            "exhaustive_secret_space": q ** n,
            "scales": scales,
        },
        "seed_range": [seed_start, seed_start + instances - 1],
        "dual_exhaustive_oracle_agreements": dual_oracle_agreements,
        "planted_secret_in_exhaustive_reference": planted_secrets,
        "exhaustive_unique_and_correct": oracle_unique,
        "per_scale": [
            {
                "scale": scale, **values,
                "planted_secret_recovery_rate": values["planted_secret_present"] / instances,
                "unique_correct_rate": values["unique_and_correct"] / instances,
                "exact_candidate_set_agreement_rate": values["exact_candidate_set_agreement"] / instances,
            }
            for scale, values in per_scale.items()
        ],
        "null_controls": null_controls,
        "null_control_summary": {
            "instances": len(null_controls),
            "all_non_empty": all(x["exhaustive_candidate_count"] > 0 for x in null_controls),
            "exact_agreements": sum(x["exact_set_agreement"] for x in null_controls),
            "false_candidates_total": sum(x["false_candidates"] for x in null_controls),
            "missed_valid_candidates_total": sum(x["missed_valid_candidates"] for x in null_controls),
            "mean_sampling_attempts": (
                sum(x["sampling_attempts"] for x in null_controls) / len(null_controls)
            ),
        },
        "interpretation_limits": [
            "The two exhaustive references are independent implementations, not formal proof assistants.",
            "The exhaustive oracle checks only this tiny q**n candidate space.",
            "The coefficient-box extraction remains incomplete outside the declared radius.",
            "The non-empty null controls are random A,b samples conditioned on feasibility; they are not an unconditional false-positive rate.",
            "No standard LWE parameter set or production cryptosystem is attacked.",
        ],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed-start", type=int, default=400)
    parser.add_argument("--instances", type=int, default=8)
    parser.add_argument("--q", type=int, default=11)
    parser.add_argument("--n", type=int, default=3)
    parser.add_argument("--m", type=int, default=7)
    parser.add_argument("--error-bound", type=int, default=1)
    parser.add_argument("--scales", type=int, nargs="+", default=[1, 2])
    parser.add_argument("--coefficient-radius", type=int, default=1)
    parser.add_argument("--max-combinations", type=int, default=DEFAULT_COMBINATION_BUDGET)
    args = parser.parse_args()
    print(json.dumps(run_dimension_sweep(
        seed_start=args.seed_start, instances=args.instances,
        q=args.q, n=args.n, m=args.m, error_bound=args.error_bound,
        scales=tuple(args.scales), coefficient_radius=args.coefficient_radius,
        max_combinations=args.max_combinations,
    ), indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
