"""Independent, deliberately simple exact-arithmetic LWE verifier."""
from __future__ import annotations

from itertools import product


def _require_int(value, label: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        raise TypeError(f"{label} must be an integer")
    return value


def centered_residual(sample: int, prediction: int, modulus: int) -> int:
    sample = _require_int(sample, "sample")
    prediction = _require_int(prediction, "prediction")
    modulus = _require_int(modulus, "modulus")
    if modulus < 2:
        raise ValueError("modulus must be at least 2")
    residue = (sample - prediction) % modulus
    # Match the lab's convention: for even q, +q/2 is retained.
    if residue > modulus // 2:
        residue -= modulus
    return residue


def exact_candidate_matches(
    candidate: tuple[int, ...],
    matrix: tuple[tuple[int, ...], ...],
    samples: tuple[int, ...],
    modulus: int,
    error_bound: int,
) -> bool:
    modulus = _require_int(modulus, "modulus")
    error_bound = _require_int(error_bound, "error_bound")
    candidate = tuple(_require_int(x, "candidate entry") for x in candidate)
    matrix = tuple(
        tuple(_require_int(a, "matrix entry") for a in row)
        for row in matrix
    )
    samples = tuple(_require_int(x, "sample") for x in samples)
    if modulus < 3 or error_bound < 0 or 2 * error_bound >= modulus:
        raise ValueError("invalid modulus or error bound")
    if len(candidate) == 0 or len(matrix) != len(samples):
        return False
    if any(len(row) != len(candidate) for row in matrix):
        return False
    for row, sample in zip(matrix, samples):
        prediction = sum(a * s for a, s in zip(row, candidate))
        if abs(centered_residual(sample, prediction, modulus)) > error_bound:
            return False
    return True


def exact_exhaustive_recover(matrix, samples, modulus, dimension, error_bound):
    """Reference enumerator; intentionally independent of lwe_toy helpers."""
    modulus = _require_int(modulus, "modulus")
    dimension = _require_int(dimension, "dimension")
    error_bound = _require_int(error_bound, "error_bound")
    matrix = tuple(tuple(row) for row in matrix)
    samples = tuple(samples)
    if dimension < 1:
        raise ValueError("dimension must be positive")
    if modulus < 3 or error_bound < 0 or 2 * error_bound >= modulus:
        raise ValueError("invalid modulus or error bound")
    found = []
    for secret in product(range(modulus), repeat=dimension):
        if exact_candidate_matches(
            secret, matrix, samples, modulus, error_bound
        ):
            found.append(secret)
    return tuple(found)
