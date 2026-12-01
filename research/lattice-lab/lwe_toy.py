#!/usr/bin/env python3
"""Tiny, educational LWE instance generator and exhaustive secret search.

This is intentionally exponential (q**n), uses non-cryptographic randomness,
and must never be used against real systems or for cryptographic protection.
"""
from __future__ import annotations

import argparse
import itertools
import json
import random
from dataclasses import asdict, dataclass
from typing import Iterable


@dataclass(frozen=True)
class Parameters:
    q: int = 31
    n: int = 2
    m: int = 24
    error_bound: int = 1

    def validate(self) -> None:
        for name, value in (("q", self.q), ("n", self.n), ("m", self.m),
                            ("error_bound", self.error_bound)):
            if isinstance(value, bool) or not isinstance(value, int):
                raise TypeError(f"{name} must be an integer")
        if self.q < 3:
            raise ValueError("q must be at least 3")
        if self.n < 1 or self.m < 1:
            raise ValueError("n and m must be positive")
        if self.error_bound < 0:
            raise ValueError("error_bound must be non-negative")
        if 2 * self.error_bound >= self.q:
            raise ValueError("error interval must be narrower than the modulus")


@dataclass(frozen=True)
class Instance:
    params: Parameters
    matrix: tuple[tuple[int, ...], ...]
    samples: tuple[int, ...]
    secret: tuple[int, ...]  # retained only by the toy harness for validation
    errors: tuple[int, ...]


def centered(value: int, q: int) -> int:
    """Return the centered representative in (-q/2, q/2]."""
    r = value % q
    return r if r <= q // 2 else r - q


def generate_instance(params: Parameters, seed: int) -> Instance:
    params.validate()
    if isinstance(seed, bool) or not isinstance(seed, int):
        raise TypeError("seed must be an integer")
    rng = random.Random(seed)
    secret = tuple(rng.randrange(params.q) for _ in range(params.n))
    matrix = tuple(
        tuple(rng.randrange(params.q) for _ in range(params.n))
        for _ in range(params.m)
    )
    errors = tuple(
        rng.randint(-params.error_bound, params.error_bound)
        for _ in range(params.m)
    )
    samples = tuple(
        (sum(a * s for a, s in zip(row, secret)) + error) % params.q
        for row, error in zip(matrix, errors)
    )
    return Instance(params, matrix, samples, secret, errors)


def candidate_matches(
    candidate: Iterable[int], instance: Instance
) -> bool:
    p = instance.params
    candidate = tuple(candidate)
    if len(candidate) != p.n:
        return False
    for row, sample in zip(instance.matrix, instance.samples):
        predicted = sum(a * s for a, s in zip(row, candidate)) % p.q
        if abs(centered(sample - predicted, p.q)) > p.error_bound:
            return False
    return True


def exhaustive_recover(instance: Instance) -> dict[str, object]:
    """Enumerate all q**n secrets and retain those fitting every sample."""
    p = instance.params
    matches = [
        candidate
        for candidate in itertools.product(range(p.q), repeat=p.n)
        if candidate_matches(candidate, instance)
    ]
    return {
        "candidate_space": p.q ** p.n,
        "matches": matches,
        "match_count": len(matches),
        "unique": len(matches) == 1,
        "planted_secret_found": instance.secret in matches,
    }


def run(seed: int, params: Parameters) -> dict[str, object]:
    instance = generate_instance(params, seed)
    recovered = exhaustive_recover(instance)
    return {
        "experiment": "AKSI toy-LWE exhaustive baseline",
        "seed": seed,
        "parameters": asdict(params),
        "samples": params.m,
        "candidate_space": recovered["candidate_space"],
        "consistent_candidate_count": recovered["match_count"],
        "unique_recovery": recovered["unique"],
        "planted_secret_found": recovered["planted_secret_found"],
        "planted_secret_for_test_only": list(instance.secret),
        "recovered_candidates": [list(x) for x in recovered["matches"]],
        "scope": "toy educational instance; not a cryptographic attack",
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=20261201)
    parser.add_argument("--q", type=int, default=31)
    parser.add_argument("--n", type=int, default=2)
    parser.add_argument("--m", type=int, default=24)
    parser.add_argument("--error-bound", type=int, default=1)
    args = parser.parse_args()
    params = Parameters(args.q, args.n, args.m, args.error_bound)
    print(json.dumps(run(args.seed, params), indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
