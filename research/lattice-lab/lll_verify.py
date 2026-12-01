"""Independent exact checker for an LLL reduction receipt.

This module deliberately recomputes Gram-Schmidt data independently of
lll_exact.py and verifies the basis map, unimodularity, size reduction,
and Lovasz conditions.
"""
from __future__ import annotations

from fractions import Fraction
from typing import Sequence


def _exact_delta(value) -> Fraction:
    if isinstance(value, bool) or not isinstance(value, Fraction):
        raise TypeError("delta must be fractions.Fraction for exact verification")
    if not Fraction(1, 4) < value < 1:
        raise ValueError("delta must satisfy 1/4 < delta < 1")
    return value


def _integer_rows(rows):
    result = []
    for row in rows:
        converted = []
        for value in row:
            if isinstance(value, bool) or not isinstance(value, int):
                raise TypeError("basis and transform entries must be integers")
            converted.append(value)
        result.append(tuple(converted))
    return tuple(result)


def _determinant(matrix: Sequence[Sequence[int]]) -> Fraction:
    a = [[Fraction(x) for x in row] for row in matrix]
    n = len(a)
    if n == 0 or any(len(row) != n for row in a):
        raise ValueError("transform must be a non-empty square matrix")
    sign = 1
    result = Fraction(1)
    for col in range(n):
        pivot = next((r for r in range(col, n) if a[r][col]), None)
        if pivot is None:
            return Fraction(0)
        if pivot != col:
            a[col], a[pivot] = a[pivot], a[col]
            sign *= -1
        value = a[col][col]
        result *= value
        for row in range(col + 1, n):
            factor = a[row][col] / value
            for j in range(col + 1, n):
                a[row][j] -= factor * a[col][j]
            a[row][col] = 0
    return sign * result


def _independent_gram_schmidt(rows):
    orthogonal = []
    mu = []
    squared_norms = []
    for i, row in enumerate(rows):
        vector = [Fraction(x) for x in row]
        coeffs = [Fraction(0) for _ in rows]
        for j, previous in enumerate(orthogonal):
            previous_norm = sum(x * x for x in previous)
            if previous_norm == 0:
                raise ValueError("dependent basis")
            coeffs[j] = sum(Fraction(row[k]) * previous[k]
                            for k in range(len(row))) / previous_norm
            vector = [vector[k] - coeffs[j] * previous[k]
                      for k in range(len(row))]
        norm = sum(x * x for x in vector)
        if norm == 0:
            raise ValueError("dependent basis")
        orthogonal.append(vector)
        squared_norms.append(norm)
        mu.append(coeffs)
    return mu, squared_norms


def verify_lll_basis(original, reduced, transform,
                     delta: Fraction = Fraction(3, 4)) -> dict[str, object]:
    """Return a machine-readable verification receipt; never repairs input."""
    delta = _exact_delta(delta)
    original = _integer_rows(original)
    reduced = _integer_rows(reduced)
    transform = _integer_rows(transform)
    failures = []
    count = len(original)
    if not count or len(reduced) != count or len(transform) != count:
        return {"valid": False, "failures": ["row count mismatch"]}
    width = len(original[0])
    if (any(len(row) != width for row in original + reduced)
            or any(len(row) != count for row in transform)):
        return {"valid": False, "failures": ["matrix shape mismatch"]}

    mapped = tuple(
        tuple(sum(transform[i][j] * original[j][c]
                  for j in range(count)) for c in range(width))
        for i in range(count)
    )
    if mapped != reduced:
        failures.append("transform does not map original basis to reduced basis")

    det = _determinant(transform)
    if abs(det) != 1:
        failures.append("transform is not unimodular")

    try:
        mu, norms = _independent_gram_schmidt(reduced)
    except ValueError as exc:
        return {"valid": False, "failures": failures + [str(exc)]}

    for i in range(count):
        for j in range(i):
            if abs(mu[i][j]) > Fraction(1, 2):
                failures.append(f"size-reduction condition failed at ({i},{j})")
    for i in range(1, count):
        rhs = (delta - mu[i][i - 1] ** 2) * norms[i - 1]
        if norms[i] < rhs:
            failures.append(f"Lovasz condition failed at index {i}")

    return {
        "valid": not failures,
        "failures": failures,
        "transform_determinant": str(det),
        "gram_schmidt_squared_norms": [str(x) for x in norms],
        "size_reduced": all(
            abs(mu[i][j]) <= Fraction(1, 2)
            for i in range(count) for j in range(i)
        ),
        "lovasz_satisfied": all(
            norms[i] >= (delta - mu[i][i - 1] ** 2) * norms[i - 1]
            for i in range(1, count)
        ),
    }
