"""Exact embedding of tiny LWE samples into an integer q-ary lattice.

For A in Z^(m x n), q, and secret s, use the row basis
  (q I_m | 0)
  (A^T   | I_n).
The lattice contains (A s + q z, s). A sample vector b therefore differs
from such a lattice vector by the centered error vector. This constructs
and checks the mathematical relation; it does not solve for an unknown s.
"""
from __future__ import annotations


def centered(value: int, modulus: int) -> int:
    residue = value % modulus
    return residue if residue <= modulus // 2 else residue - modulus


def build_lwe_embedding(matrix, samples, modulus: int, secret):
    """Return an exact lattice basis and a witness for a known toy secret.

    Result fields are immutable tuples: basis, coefficients, lattice_vector,
    error_vector. Coefficients are in the returned row-basis convention.
    """
    if modulus < 2:
        raise ValueError("modulus must be at least 2")
    matrix = tuple(tuple(map(int, row)) for row in matrix)
    samples = tuple(map(int, samples))
    secret = tuple(map(int, secret))
    if not matrix or not matrix[0]:
        raise ValueError("matrix must be non-empty")
    m, n = len(matrix), len(matrix[0])
    if any(len(row) != n for row in matrix):
        raise ValueError("matrix rows must have equal dimensions")
    if len(samples) != m or len(secret) != n:
        raise ValueError("sample or secret dimension mismatch")

    basis = []
    for i in range(m):
        basis.append(tuple(modulus * int(i == j) for j in range(m))
                     + (0,) * n)
    for j in range(n):
        basis.append(tuple(matrix[i][j] for i in range(m))
                     + tuple(int(j == k) for k in range(n)))

    errors = tuple(
        centered(samples[i] - sum(matrix[i][j] * secret[j]
                                  for j in range(n)), modulus)
        for i in range(m)
    )
    lattice_prefix = tuple(samples[i] - errors[i] for i in range(m))
    quotients = tuple(
        (lattice_prefix[i] - sum(matrix[i][j] * secret[j]
                                 for j in range(n))) // modulus
        for i in range(m)
    )
    coefficients = quotients + secret
    lattice_vector = tuple(
        sum(coefficients[r] * basis[r][c] for r in range(m + n))
        for c in range(m + n)
    )
    expected = lattice_prefix + secret
    if lattice_vector != expected:
        raise AssertionError("embedding witness does not reconstruct")
    return {
        "basis": tuple(basis),
        "coefficients": coefficients,
        "lattice_vector": lattice_vector,
        "error_vector": errors + (0,) * n,
    }
