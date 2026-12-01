"""Exact arithmetic for tiny Module-LWE instances over Z_q[X]/(X^n + 1).

This is an AKSI reference implementation, not Anthropic code and not a
cryptographic attack. Coefficients are represented low-degree first and
canonicalized into [0, q). All arithmetic is integer-only.
"""
from __future__ import annotations


def _integer(value, label):
    if isinstance(value, bool) or not isinstance(value, int):
        raise TypeError(f"{label} must be an integer")
    return value


def _modulus(q):
    q = _integer(q, "modulus")
    if q < 2:
        raise ValueError("modulus must be at least 2")
    return q


def _poly(poly, q, label="polynomial"):
    q = _modulus(q)
    values = tuple(_integer(x, f"{label} coefficient") for x in poly)
    if not values:
        raise ValueError(f"{label} must contain at least one coefficient")
    return tuple(x % q for x in values)


def _same_degree(a, b):
    if len(a) != len(b):
        raise ValueError("polynomial degree/length mismatch")
    return len(a)


def add(a, b, q):
    """Add two elements of Z_q[X]/(X^n + 1)."""
    q = _modulus(q)
    a, b = _poly(a, q), _poly(b, q)
    _same_degree(a, b)
    return tuple((x + y) % q for x, y in zip(a, b))


def neg(a, q):
    """Additive inverse in Z_q[X]/(X^n + 1)."""
    q = _modulus(q)
    a = _poly(a, q)
    return tuple((-x) % q for x in a)


def sub(a, b, q):
    """Subtract two elements of Z_q[X]/(X^n + 1)."""
    return add(a, neg(b, q), q)


def mul(a, b, q):
    """Negacyclic product; uses X^n = -1 exactly."""
    q = _modulus(q)
    a, b = _poly(a, q), _poly(b, q)
    n = _same_degree(a, b)
    out = [0] * n
    for i, x in enumerate(a):
        for j, y in enumerate(b):
            degree = i + j
            if degree < n:
                out[degree] += x * y
            else:
                out[degree - n] -= x * y
    return tuple(value % q for value in out)


def matrix_vector_mul(matrix, vector, q):
    """Multiply a rectangular matrix over the negacyclic ring by a vector."""
    q = _modulus(q)
    rows = tuple(tuple(_poly(entry, q, "matrix entry") for entry in row)
                 for row in matrix)
    vector = tuple(_poly(entry, q, "vector entry") for entry in vector)
    if not rows or not rows[0] or not vector:
        raise ValueError("matrix and vector must be non-empty")
    columns = len(rows[0])
    if any(len(row) != columns for row in rows):
        raise ValueError("matrix rows must have equal lengths")
    if columns != len(vector):
        raise ValueError("matrix/vector dimension mismatch")
    degree = len(vector[0])
    if any(len(entry) != degree for row in rows for entry in row):
        raise ValueError("all ring elements must have equal coefficient length")
    if any(len(entry) != degree for entry in vector):
        raise ValueError("all vector elements must have equal coefficient length")

    result = []
    for row in rows:
        acc = (0,) * degree
        for a_ij, s_j in zip(row, vector):
            acc = add(acc, mul(a_ij, s_j, q), q)
        result.append(acc)
    return tuple(result)


def sample(matrix, secret, error, q):
    """Construct b = A*s + e in the negacyclic module ring.

    Error entries may contain signed integer coefficients; outputs are
    reduced canonically modulo q. The secret and error are inputs only to
    this instance generator and must not be passed to a recovery algorithm.
    """
    q = _modulus(q)
    product = matrix_vector_mul(matrix, secret, q)
    error = tuple(_poly(entry, q, "error entry") for entry in error)
    if len(error) != len(product):
        raise ValueError("error vector dimension mismatch")
    return tuple(add(row, err, q) for row, err in zip(product, error))
