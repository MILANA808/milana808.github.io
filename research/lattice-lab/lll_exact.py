"""Exact-arithmetic LLL basis reduction for small educational lattices.

Rows are basis vectors. All Gram-Schmidt arithmetic is rational (Fraction),
and the returned integer transform records the unimodular row operations.
This is a reference implementation, not a high-performance cryptographic
lattice reducer.
"""
from __future__ import annotations

from fractions import Fraction
from typing import Sequence

Vector = tuple[int, ...]
Matrix = tuple[tuple[int, ...], ...]


def _integer_rows(rows: Sequence[Sequence[int]]) -> list[list[int]]:
    result = []
    for row in rows:
        converted = []
        for value in row:
            if isinstance(value, bool) or not isinstance(value, int):
                raise TypeError("basis entries must be integers")
            converted.append(value)
        result.append(converted)
    return result


def _exact_delta(value) -> Fraction:
    if isinstance(value, bool) or not isinstance(value, Fraction):
        raise TypeError("delta must be fractions.Fraction for exact arithmetic")
    if not Fraction(1, 4) < value < 1:
        raise ValueError("delta must satisfy 1/4 < delta < 1")
    return value


def nearest_integer(value: Fraction) -> int:
    """Nearest integer; exact half ties are rounded toward zero."""
    if isinstance(value, bool) or not isinstance(value, (int, Fraction)):
        raise TypeError("nearest_integer requires an exact integer or Fraction")
    value = Fraction(value)
    sign = -1 if value < 0 else 1
    numerator, denominator = abs(value.numerator), value.denominator
    quotient, remainder = divmod(numerator, denominator)
    if 2 * remainder > denominator:
        quotient += 1
    return sign * quotient


def gram_schmidt(
    basis: Sequence[Vector],
) -> tuple[list[list[Fraction]], list[Fraction]]:
    """Return exact Gram-Schmidt coefficients and squared norms."""
    checked = _integer_rows(basis)
    if not checked or not checked[0]:
        raise ValueError("basis must be non-empty")
    width = len(checked[0])
    if any(len(row) != width for row in checked):
        raise ValueError("basis rows must have equal dimensions")
    basis = tuple(tuple(row) for row in checked)
    count = len(basis)
    mu = [[Fraction(0) for _ in range(count)] for _ in range(count)]
    orthogonal: list[list[Fraction]] = []
    norms: list[Fraction] = []
    for i, vector in enumerate(basis):
        current = [Fraction(x) for x in vector]
        for j in range(i):
            numerator = sum(Fraction(vector[k]) * orthogonal[j][k]
                            for k in range(len(vector)))
            mu[i][j] = numerator / norms[j]
            current = [current[k] - mu[i][j] * orthogonal[j][k]
                       for k in range(len(vector))]
        norm = sum(x * x for x in current)
        if norm == 0:
            raise ValueError("basis rows must be linearly independent")
        orthogonal.append(current)
        norms.append(norm)
    return mu, norms


def determinant(matrix: Sequence[Sequence[int]]) -> int:
    """Exact determinant using fraction-free Bareiss elimination."""
    a = _integer_rows(matrix)
    n = len(a)
    if n == 0 or any(len(row) != n for row in a):
        raise ValueError("determinant requires a non-empty square matrix")
    sign, previous = 1, 1
    for k in range(n - 1):
        pivot = next((r for r in range(k, n) if a[r][k] != 0), None)
        if pivot is None:
            return 0
        if pivot != k:
            a[k], a[pivot] = a[pivot], a[k]
            sign *= -1
        pivot_value = a[k][k]
        for i in range(k + 1, n):
            for j in range(k + 1, n):
                numerator = a[i][j] * pivot_value - a[i][k] * a[k][j]
                if numerator % previous:
                    raise ArithmeticError("non-exact Bareiss division")
                a[i][j] = numerator // previous
        for i in range(k + 1, n):
            a[i][k] = 0
        previous = pivot_value
    return sign * a[n - 1][n - 1]


def lll_reduce(
    rows: Sequence[Sequence[int]],
    delta: Fraction = Fraction(3, 4),
    max_iterations: int = 100_000,
) -> tuple[Matrix, Matrix, int]:
    """Return (reduced_basis, unimodular_transform, iteration_count).

    The basis is represented by independent integer row vectors. The
    transform satisfies reduced[i] = sum(transform[i][j] * rows[j]).
    """
    basis = _integer_rows(rows)
    if not basis or not basis[0]:
        raise ValueError("basis must be non-empty")
    width = len(basis[0])
    if any(len(row) != width for row in basis):
        raise ValueError("basis rows must have equal dimensions")
    delta = _exact_delta(delta)
    if isinstance(max_iterations, bool) or not isinstance(max_iterations, int) or max_iterations < 1:
        raise ValueError("max_iterations must be a positive integer")

    count = len(basis)
    transform = [[int(i == j) for j in range(count)] for i in range(count)]
    mu, norms = gram_schmidt(basis)
    k, iterations = 1, 0

    while k < count:
        iterations += 1
        if iterations > max_iterations:
            raise RuntimeError("LLL iteration limit exceeded")

        for j in range(k - 1, -1, -1):
            quotient = nearest_integer(mu[k][j])
            if quotient:
                basis[k] = [basis[k][c] - quotient * basis[j][c]
                            for c in range(width)]
                transform[k] = [
                    transform[k][c] - quotient * transform[j][c]
                    for c in range(count)
                ]
                mu, norms = gram_schmidt(basis)

        lovasz_rhs = (delta - mu[k][k - 1] ** 2) * norms[k - 1]
        if norms[k] >= lovasz_rhs:
            k += 1
        else:
            basis[k], basis[k - 1] = basis[k - 1], basis[k]
            transform[k], transform[k - 1] = transform[k - 1], transform[k]
            mu, norms = gram_schmidt(basis)
            k = max(k - 1, 1)

    if abs(determinant(transform)) != 1:
        raise AssertionError("internal error: transform is not unimodular")
    return (
        tuple(tuple(row) for row in basis),
        tuple(tuple(row) for row in transform),
        iterations,
    )
