"""Exact 2D Gauss reduction for integer lattice bases.

This is a geometry demonstration, not an LWE solver or a production
cryptographic lattice-reduction implementation.
"""
from __future__ import annotations


Vector = tuple[int, int]


def dot(a: Vector, b: Vector) -> int:
    return a[0] * b[0] + a[1] * b[1]


def determinant(a: Vector, b: Vector) -> int:
    return a[0] * b[1] - a[1] * b[0]


def nearest_integer(numerator: int, denominator: int) -> int:
    if denominator <= 0:
        raise ValueError("denominator must be positive")
    sign = -1 if numerator < 0 else 1
    quotient, remainder = divmod(abs(numerator), denominator)
    if 2 * remainder > denominator:
        quotient += 1
    return sign * quotient


def gauss_reduce(
    first: Vector, second: Vector
) -> tuple[Vector, Vector, tuple[tuple[int, int], tuple[int, int]]]:
    """Return a reduced basis and its integer unimodular transform.

    The transform columns express the returned vectors in the original basis.
    """
    if determinant(first, second) == 0:
        raise ValueError("basis vectors must be linearly independent")
    a, b = first, second
    # Column representation: a = x*first + y*second.
    ca, cb = (1, 0), (0, 1)
    while True:
        if dot(b, b) < dot(a, a):
            a, b = b, a
            ca, cb = cb, ca
        aa = dot(a, a)
        mu = nearest_integer(dot(a, b), aa)
        if mu == 0:
            # Exact half ties are rounded toward zero, so the reducedness
            # condition |2<a,b>| <= ||a||^2 holds without a two-cycle.
            break
        b = (b[0] - mu * a[0], b[1] - mu * a[1])
        cb = (cb[0] - mu * ca[0], cb[1] - mu * ca[1])
    transform = ((ca[0], cb[0]), (ca[1], cb[1]))
    if abs(transform[0][0] * transform[1][1] -
           transform[0][1] * transform[1][0]) != 1:
        raise AssertionError("internal error: transform is not unimodular")
    return a, b, transform


def brute_force_shortest_squared(
    first: Vector, second: Vector, coefficient_bound: int
) -> tuple[int, tuple[int, int]]:
    if coefficient_bound < 1:
        raise ValueError("coefficient_bound must be positive")
    best_norm = None
    best_coefficients = None
    for x in range(-coefficient_bound, coefficient_bound + 1):
        for y in range(-coefficient_bound, coefficient_bound + 1):
            if x == 0 and y == 0:
                continue
            v = (x * first[0] + y * second[0],
                 x * first[1] + y * second[1])
            norm = dot(v, v)
            if best_norm is None or norm < best_norm:
                best_norm, best_coefficients = norm, (x, y)
    return best_norm, best_coefficients
