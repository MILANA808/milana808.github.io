#!/usr/bin/env python3
"""Deterministic small-instance sweep for Kannan embedding scale sensitivity."""
from __future__ import annotations

import argparse
import json
import random

from bounded_lattice_oracles import bounded_cvp, bounded_svp
from kannan_embedding import build_kannan_embedding, squared_norm
from lll_exact import lll_reduce
from lll_verify import verify_lll_basis


def _random_full_rank_basis(rng: random.Random, dimension: int):
    while True:
        basis = tuple(
            tuple(rng.randint(-5, 5) for _ in range(dimension))
            for _ in range(dimension)
        )
        try:
            # The embedding constructor performs an exact rank check.
            build_kannan_embedding(basis, (0,) * dimension, 1)
            return basis
        except ValueError:
            continue


def run_sweep(
    seed: int = 20261202,
    samples_per_dimension: int = 8,
    dimensions: tuple[int, ...] = (2, 3),
    scales: tuple[int, ...] = (1, 2, 3, 4, 5),
) -> dict[str, object]:
    if samples_per_dimension < 1:
        raise ValueError("samples_per_dimension must be positive")
    if not dimensions or any(d < 2 for d in dimensions):
        raise ValueError("dimensions must contain integers >= 2")
    if not scales or any(m < 1 for m in scales):
        raise ValueError("scales must contain positive integers")

    rng = random.Random(seed)
    summaries = []
    total_cases = 0

    for dimension in dimensions:
        scale_rows = {
            scale: {
                "candidate_found_in_lll_basis": 0,
                "lll_min_row_norm_matches_bounded_svp": 0,
                "valid_independent_receipts": 0,
            }
            for scale in scales
        }

        for case_index in range(samples_per_dimension):
            basis = _random_full_rank_basis(rng, dimension)
            planted_coefficients = tuple(
                rng.randint(-1, 1) for _ in range(dimension)
            )
            planted_vector = tuple(
                sum(planted_coefficients[i] * basis[i][j]
                    for i in range(dimension))
                for j in range(dimension)
            )
            error = tuple(rng.randint(-1, 1) for _ in range(dimension))
            target = tuple(planted_vector[j] + error[j]
                           for j in range(dimension))
            cvp = bounded_cvp(
                basis, target, coefficient_bound=2, max_candidates=10_000
            )
            # This target is deliberately generated from a small coefficient
            # vector, but the reported nearest point is only box-optimal.
            residual = cvp["residual"]

            for scale in scales:
                embedded = build_kannan_embedding(basis, target, scale)
                reduced, transform, _ = lll_reduce(embedded)
                receipt = verify_lll_basis(embedded, reduced, transform)
                svp = bounded_svp(
                    embedded, coefficient_bound=2, max_candidates=10_000
                )
                target_vector = tuple(-x for x in residual) + (-scale,)
                target_vector_neg = tuple(-x for x in target_vector)
                contains_candidate = any(
                    tuple(row) == target_vector or tuple(row) == target_vector_neg
                    for row in reduced
                )
                min_row_norm = min(squared_norm(row) for row in reduced)
                row = scale_rows[scale]
                row["candidate_found_in_lll_basis"] += int(contains_candidate)
                row["lll_min_row_norm_matches_bounded_svp"] += int(
                    min_row_norm == svp["squared_norm"]
                )
                row["valid_independent_receipts"] += int(receipt["valid"])
                if not receipt["valid"]:
                    raise AssertionError(
                        f"independent LLL verification failed: {receipt['failures']}"
                    )

            total_cases += 1

        summaries.append({
            "dimension": dimension,
            "samples": samples_per_dimension,
            "scale_results": [
                {
                    "scale": scale,
                    **scale_rows[scale],
                    "candidate_found_rate": (
                        scale_rows[scale]["candidate_found_in_lll_basis"]
                        / samples_per_dimension
                    ),
                    "lll_bounded_svp_norm_match_rate": (
                        scale_rows[scale]["lll_min_row_norm_matches_bounded_svp"]
                        / samples_per_dimension
                    ),
                }
                for scale in scales
            ],
        })

    return {
        "experiment": "AKSI deterministic Kannan embedding scale sweep",
        "seed": seed,
        "dimensions": dimensions,
        "samples_per_dimension": samples_per_dimension,
        "total_cases": total_cases,
        "coefficient_box": "[-2,2] per basis coordinate",
        "target_generation": "small planted lattice coefficient vector plus error in {-1,0,1}^n",
        "results": summaries,
        "limits": [
            "CVP and SVP reference results are optimal only inside the stated coefficient boxes.",
            "The planted vector is used to generate synthetic targets, not supplied to the CVP or LLL algorithms.",
            "The sweep is a small classical experiment, not a proof of global CVP/SVP optimality.",
            "Observed rates depend on this seed, dimensions, basis distribution, error distribution, and scale range.",
            "No LWE secret recovery or production cryptanalysis is performed."
        ],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=20261202)
    parser.add_argument("--samples-per-dimension", type=int, default=8)
    parser.add_argument("--max-dimension", type=int, default=3)
    args = parser.parse_args()
    if args.max_dimension < 2:
        parser.error("--max-dimension must be at least 2")
    dimensions = tuple(range(2, args.max_dimension + 1))
    print(json.dumps(
        run_sweep(args.seed, args.samples_per_dimension, dimensions),
        indent=2,
        sort_keys=True,
    ))


if __name__ == "__main__":
    main()
