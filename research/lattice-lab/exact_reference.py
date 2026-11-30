"""Independent, deliberately simple exact-arithmetic LWE verifier."""
from __future__ import annotations

from itertools import product


def centered_residual(sample: int, prediction: int, modulus: int) -> int:
    if modulus < 2:
        raise ValueError("modulus must be at least 2")
    residue = (sample - prediction) % modulus
    # Choose the representative in the symmetric interval; for even q,
    # the negative endpoint is used consistently.
    if 2 * residue >= modulus:
        residue -= modulus
    return residue


def exact_candidate_matches(
    candidate: tuple[int, ...],
    matrix: tuple[tuple[int, ...], ...],
    samples: tuple[int, ...],
    modulus: int,
    error_bound: int,
) -> bool:
    if modulus < 3 or error_bound < 0 or 2 * error_bound >= modulus:
        raise ValueError("invalid modulus or error bound")
    if len(candidate) == 0 or len(matrix) != len(samples):
        return False
    if any(len(row) != len(candidate) for row in matrix):
        return False
    for row, sample in zip(matrix, samples):
        prediction = sum(int(a) * int(s) for a, s in zip(row, candidate))
        if abs(centered_residual(sample, prediction, modulus)) > error_bound:
            return False
    return True


def exact_exhaustive_recover(matrix, samples, modulus, dimension, error_bound):
    """Reference enumerator; intentionally independent of lwe_toy helpers."""
    if dimension < 1:
        raise ValueError("dimension must be positive")
    found = []
    for secret in product(range(modulus), repeat=dimension):
        if exact_candidate_matches(
            secret, tuple(tuple(row) for row in matrix), tuple(samples),
            modulus, error_bound
        ):
            found.append(secret)
    return tuple(found)
