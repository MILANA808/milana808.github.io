"""Exact integer Kannan embedding for small closest-vector experiments.

Given a square full-rank row basis B in Z^(n x n), target t in Z^n,
and positive embedding scale M, construct rows (b_i, 0) and (t, M).
For any lattice vector v = sum(c_i b_i), the combination
sum(c_i (b_i,0)) - (t,M) equals (v-t,-M).

This is a construction, not a CVP solver. No hidden target coefficients
are needed by the constructor.
"""
from __future__ import annotations


def _integer_vector(values, label):
    result = []
    for value in values:
        if isinstance(value, bool) or not isinstance(value, int):
            raise TypeError(f"{label} entries must be integers")
        result.append(value)
    return tuple(result)


def build_kannan_embedding(basis, target, scale: int = 1):
    if isinstance(scale, bool) or not isinstance(scale, int) or scale <= 0:
        raise ValueError("embedding scale must be a positive integer")
    rows = tuple(_integer_vector(row, "basis") for row in basis)
    target = _integer_vector(target, "target")
    n = len(rows)
    if n == 0 or len(target) != n:
        raise ValueError("basis must be non-empty and target dimension must match")
    if any(len(row) != n for row in rows):
        raise ValueError("Kannan embedding currently requires a square basis")
    from fractions import Fraction
    a = [[Fraction(x) for x in row] for row in rows]
    for col in range(n):
        pivot = next((r for r in range(col, n) if a[r][col]), None)
        if pivot is None:
            raise ValueError("basis must have full rank")
        a[col], a[pivot] = a[pivot], a[col]
        divisor = a[col][col]
        for r in range(col + 1, n):
            factor = a[r][col] / divisor
            for c in range(col, n):
                a[r][c] -= factor * a[col][c]
    embedded = tuple(row + (0,) for row in rows) + (target + (scale,),)
    return embedded


def squared_norm(vector) -> int:
    values = _integer_vector(vector, "vector")
    return sum(x * x for x in values)
