"""Exact q-ary lattice embedding for tiny negacyclic Module-LWE instances.

The ring is Z_q[X]/(X^n + 1). The coefficient expansion is explicit:
A_hat maps flattened secret coefficients to flattened sample coefficients.
For row vectors, the q-ary basis is
    [ q I_(m n)       0      ]
    [ A_hat^T       I_(d n)  ]
so its determinant is q^(m n).

This is a construction and an identity checker, not a Module-LWE solver.
"""
from __future__ import annotations

from kannan_embedding import build_kannan_embedding
from module_lwe_ring import _integer, _modulus, _poly, matrix_vector_mul, sample


def _matrix(matrix, q):
    rows = tuple(tuple(_poly(entry, q, "matrix entry") for entry in row)
                 for row in matrix)
    if not rows or not rows[0]:
        raise ValueError("module matrix must be non-empty")
    columns = len(rows[0])
    if any(len(row) != columns for row in rows):
        raise ValueError("module matrix rows must have equal lengths")
    degree = len(rows[0][0])
    if any(len(entry) != degree for row in rows for entry in row):
        raise ValueError("all ring elements must have equal coefficient length")
    return rows, columns, degree


def expand_module_matrix(matrix, q):
    """Expand A over the negacyclic ring into an integer matrix A_hat.

    Rows are indexed by (sample-row, output coefficient); columns by
    (secret-column, secret coefficient). Coefficients are low-degree first.
    """
    q = _modulus(q)
    matrix, secret_columns, degree = _matrix(matrix, q)
    sample_rows = len(matrix)
    expanded = [[0] * (secret_columns * degree)
                for _ in range(sample_rows * degree)]
    for i, row in enumerate(matrix):
        for j, polynomial in enumerate(row):
            for k, coefficient in enumerate(polynomial):
                for u in range(degree):
                    power = k + u
                    if power < degree:
                        output, sign = power, 1
                    else:
                        output, sign = power - degree, -1
                    expanded[i * degree + output][j * degree + u] += sign * coefficient
    return tuple(tuple(row) for row in expanded)


def build_module_qary_lattice_basis(matrix, q):
    """Build the square row basis for {(x,y): x = A_hat*y mod q}."""
    q = _modulus(q)
    matrix, secret_columns, degree = _matrix(matrix, q)
    expanded = expand_module_matrix(matrix, q)
    sample_dimension = len(matrix) * degree
    secret_dimension = secret_columns * degree
    dimension = sample_dimension + secret_dimension
    rows = []
    for i in range(sample_dimension):
        rows.append(
            tuple(q * int(i == j) for j in range(sample_dimension))
            + (0,) * secret_dimension
        )
    for j in range(secret_dimension):
        rows.append(
            tuple(expanded[i][j] for i in range(sample_dimension))
            + tuple(int(j == k) for k in range(secret_dimension))
        )
    return tuple(rows)


def _mat_vec(matrix, vector):
    return tuple(sum(a * x for a, x in zip(row, vector)) for row in matrix)


def _flatten(vector):
    return tuple(value for polynomial in vector for value in polynomial)


def verify_module_lwe_witness(matrix, secret, error, q):
    """Check the exact q-ary and Kannan witness identities for test fixtures."""
    q = _modulus(q)
    public_samples = sample(matrix, secret, error, q)
    expanded = expand_module_matrix(matrix, q)
    secret_flat = _flatten(tuple(tuple(_integer(c, "secret coefficient") for c in x) for x in secret))
    error_flat = tuple(_integer(c, "error coefficient") for x in error for c in x)
    sample_flat = _flatten(public_samples)
    product_flat = _mat_vec(expanded, secret_flat)
    quotient = tuple(
        (b - e - a) // q
        for b, e, a in zip(sample_flat, error_flat, product_flat)
    )
    if any(b - e - a != q * z
           for b, e, a, z in zip(sample_flat, error_flat, product_flat, quotient)):
        raise AssertionError("module sample relation is not divisible by q")

    basis = build_module_qary_lattice_basis(matrix, q)
    lattice_vector = tuple(b - e for b, e in zip(sample_flat, error_flat)) + secret_flat
    reconstructed = tuple(
        q * z + a for z, a in zip(quotient, product_flat)
    ) + secret_flat
    if reconstructed != lattice_vector:
        raise AssertionError("q-ary lattice witness identity failed")

    target = sample_flat + (0,) * len(secret_flat)
    scale = 1
    embedded = build_kannan_embedding(basis, target, scale)
    # The row combination (quotient, secret coefficients, -1) gives
    # (b-e,s,0) - (b,0,1) = (-e,s,-1).
    embedding_vector = tuple(-x for x in error_flat) + secret_flat + (-scale,)
    coefficients = quotient + secret_flat + (-1,)
    recomputed = tuple(
        sum(coefficients[i] * embedded[i][j] for i in range(len(embedded)))
        for j in range(len(embedded))
    )
    if recomputed != embedding_vector:
        raise AssertionError("Kannan embedding witness identity failed")

    return {
        "q": q,
        "sample_dimension": len(sample_flat),
        "secret_dimension": len(secret_flat),
        "qary_determinant": q ** len(sample_flat),
        "lattice_witness": lattice_vector,
        "kannan_witness": embedding_vector,
        "public_samples": public_samples,
        "identity_valid": True,
    }

def determinant_integer(matrix):
    """Compute an exact integer determinant with fraction-free Bareiss elimination."""
    rows = []
    for row in matrix:
        converted = []
        for value in row:
            if isinstance(value, bool) or not isinstance(value, int):
                raise TypeError("determinant matrix entries must be integers")
            converted.append(value)
        rows.append(converted)
    n = len(rows)
    if n == 0 or any(len(row) != n for row in rows):
        raise ValueError("determinant requires a non-empty square matrix")
    if n == 1:
        return rows[0][0]
    sign, previous_pivot = 1, 1
    for pivot_index in range(n - 1):
        pivot_row = next(
            (r for r in range(pivot_index, n) if rows[r][pivot_index] != 0),
            None,
        )
        if pivot_row is None:
            return 0
        if pivot_row != pivot_index:
            rows[pivot_index], rows[pivot_row] = rows[pivot_row], rows[pivot_index]
            sign = -sign
        pivot = rows[pivot_index][pivot_index]
        for i in range(pivot_index + 1, n):
            for j in range(pivot_index + 1, n):
                numerator = (
                    rows[i][j] * pivot
                    - rows[i][pivot_index] * rows[pivot_index][j]
                )
                if numerator % previous_pivot:
                    raise ArithmeticError("Bareiss division was not exact")
                rows[i][j] = numerator // previous_pivot
        for i in range(pivot_index + 1, n):
            rows[i][pivot_index] = 0
        previous_pivot = pivot
    return sign * rows[-1][-1]


def verify_module_lattice_determinants(matrix, q, embedding_scale=1):
    """Numerically verify the block-triangular determinant identities exactly."""
    q = _modulus(q)
    if isinstance(embedding_scale, bool) or not isinstance(embedding_scale, int) or embedding_scale < 1:
        raise ValueError("embedding_scale must be a positive integer")
    basis = build_module_qary_lattice_basis(matrix, q)
    dimension = len(basis)
    embedded = build_kannan_embedding(
        basis, (0,) * dimension, embedding_scale
    )
    qary_det = determinant_integer(basis)
    embedded_det = determinant_integer(embedded)
    expected_qary = q ** (len(matrix) * len(matrix[0][0]))
    expected_embedded = embedding_scale * expected_qary
    return {
        "qary_determinant": qary_det,
        "expected_qary_determinant": expected_qary,
        "kannan_determinant": embedded_det,
        "expected_kannan_determinant": expected_embedded,
        "identities_valid": (
            qary_det == expected_qary and embedded_det == expected_embedded
        ),
    }
