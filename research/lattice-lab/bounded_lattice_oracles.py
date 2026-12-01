"""Small exact coefficient-box oracles for CVP and SVP.

These are deliberately exhaustive reference tools, not scalable algorithms.
The caller must interpret the coefficient bound as a search restriction;
the result is not claimed to be globally optimal outside that box.
"""
from __future__ import annotations

from itertools import product
from fractions import Fraction


def _validate_basis(basis):
    rows = tuple(tuple(map(int, row)) for row in basis)
    if not rows or not rows[0]:
        raise ValueError("basis must be non-empty")
    width = len(rows[0])
    if any(len(row) != width for row in rows):
        raise ValueError("basis rows must have equal dimensions")
    if len(rows) > width:
        raise ValueError("basis rows must be linearly independent")
    matrix = [[Fraction(x) for x in row] for row in rows]
    rank = 0
    for col in range(width):
        pivot = next((r for r in range(rank, len(matrix))
                      if matrix[r][col] != 0), None)
        if pivot is None:
            continue
        matrix[rank], matrix[pivot] = matrix[pivot], matrix[rank]
        divisor = matrix[rank][col]
        for r in range(rank + 1, len(matrix)):
            factor = matrix[r][col] / divisor
            for j in range(col, width):
                matrix[r][j] -= factor * matrix[rank][j]
        rank += 1
        if rank == len(rows):
            break
    if rank != len(rows):
        raise ValueError("basis rows must be linearly independent")
    return rows


def _vector(coefficients, basis):
    return tuple(
        sum(coefficients[i] * basis[i][j] for i in range(len(basis)))
        for j in range(len(basis[0]))
    )


def bounded_cvp(basis, target, coefficient_bound=4, max_candidates=1_000_000):
    """Return the closest lattice vector found in [-bound,bound]^rank."""
    rows = _validate_basis(basis)
    target = tuple(map(int, target))
    if len(target) != len(rows[0]):
        raise ValueError("target dimension mismatch")
    if not isinstance(coefficient_bound, int) or coefficient_bound < 0:
        raise ValueError("coefficient_bound must be a non-negative integer")
    count = (2 * coefficient_bound + 1) ** len(rows)
    if count > max_candidates:
        raise ValueError("candidate budget exceeded")
    best = None
    checked = 0
    for coefficients in product(range(-coefficient_bound, coefficient_bound + 1),
                                 repeat=len(rows)):
        vector = _vector(coefficients, rows)
        residual = tuple(target[j] - vector[j] for j in range(len(target)))
        distance = sum(x * x for x in residual)
        candidate = (distance, tuple(coefficients), vector, residual)
        if best is None or candidate[:2] < best[:2]:
            best = candidate
        checked += 1
    return {
        "squared_distance": best[0],
        "coefficients": best[1],
        "lattice_vector": best[2],
        "residual": best[3],
        "candidates_checked": checked,
        "coefficient_bound": coefficient_bound,
        "globally_optimal": False,
    }


def bounded_svp(basis, coefficient_bound=3, max_candidates=1_000_000):
    """Return shortest nonzero vector found in a bounded coefficient box."""
    rows = _validate_basis(basis)
    if not isinstance(coefficient_bound, int) or coefficient_bound < 1:
        raise ValueError("coefficient_bound must be a positive integer")
    count = (2 * coefficient_bound + 1) ** len(rows) - 1
    if count > max_candidates:
        raise ValueError("candidate budget exceeded")
    best = None
    checked = 0
    for coefficients in product(range(-coefficient_bound, coefficient_bound + 1),
                                 repeat=len(rows)):
        if not any(coefficients):
            continue
        vector = _vector(coefficients, rows)
        norm = sum(x * x for x in vector)
        candidate = (norm, tuple(coefficients), vector)
        if best is None or candidate[:2] < best[:2]:
            best = candidate
        checked += 1
    return {
        "squared_norm": best[0],
        "coefficients": best[1],
        "vector": best[2],
        "candidates_checked": checked,
        "coefficient_bound": coefficient_bound,
        "globally_optimal": False,
    }
