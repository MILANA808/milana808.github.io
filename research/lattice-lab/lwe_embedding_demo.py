#!/usr/bin/env python3
"""Reproducible demonstration of the exact toy-LWE lattice embedding + LLL."""
from __future__ import annotations

import argparse
import json

from lll_exact import determinant, lll_reduce
from lwe_embedding import build_lwe_embedding
from lwe_toy import Parameters, generate_instance


def run(seed: int = 20261202) -> dict[str, object]:
    params = Parameters(q=11, n=2, m=6, error_bound=1)
    instance = generate_instance(params, seed)
    embedded = build_lwe_embedding(
        instance.matrix, instance.samples, params.q, instance.secret
    )
    original = embedded["basis"]
    reduced, transform, iterations = lll_reduce(original)
    error = embedded["error_vector"]
    return {
        "experiment": "AKSI toy-LWE q-ary embedding + exact LLL",
        "seed": seed,
        "parameters": {"q": params.q, "n": params.n, "m": params.m},
        "lattice_dimension": len(original),
        "lll_iterations": iterations,
        "transform_determinant": determinant(transform),
        "original_basis_squared_norms": [
            sum(x * x for x in row) for row in original
        ],
        "reduced_basis_squared_norms": [
            sum(x * x for x in row) for row in reduced
        ],
        "centered_error_squared_norm": sum(x * x for x in error),
        "centered_error_max_abs": max(abs(x) for x in error),
        "known_secret_used_only_as_test_witness": True,
        "unknown_secret_recovery_claimed": False,
        "scope": "small synthetic classical demonstration; not a cryptographic attack",
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=20261202)
    args = parser.parse_args()
    print(json.dumps(run(args.seed), indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
