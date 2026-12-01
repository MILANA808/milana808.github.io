"""Synthetic LWE generator with a deliberately small signed secret.

This is only for tiny reproducible experiments. The distribution is much
weaker and narrower than production LWE/Kyber-style parameters.
"""
from __future__ import annotations

import random

from lwe_toy import Instance, Parameters


def generate_small_secret_instance(
    params: Parameters,
    seed: int,
    secret_bound: int = 1,
) -> Instance:
    params.validate()
    if not isinstance(secret_bound, int) or secret_bound < 0:
        raise ValueError("secret_bound must be a non-negative integer")
    if 2 * secret_bound >= params.q:
        raise ValueError("secret range must be narrower than the modulus")

    rng = random.Random(seed)
    secret = tuple(
        rng.randint(-secret_bound, secret_bound) for _ in range(params.n)
    )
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
