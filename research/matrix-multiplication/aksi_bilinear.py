"""Exact verifier for bilinear matrix-multiplication schemes.

The checker verifies the tensor identity on every pair of standard basis
matrices. Arithmetic is over Q via fractions.Fraction; floats and booleans
are rejected so that no tolerance or rounding can affect the result.
"""
from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
from typing import Iterable, TypeAlias

Scalar: TypeAlias = int | Fraction


def _exact(value: object) -> Fraction:
    if isinstance(value, bool) or not isinstance(value, (int, Fraction)):
        raise TypeError("scheme coefficients must be integers or Fraction values")
    return Fraction(value)


@dataclass(frozen=True)
class BilinearTerm:
    """One scalar multiplication u(A) * v(B), distributed by output weights."""

    left: tuple[Scalar, ...]
    right: tuple[Scalar, ...]
    output: tuple[Scalar, ...]


@dataclass(frozen=True)
class BilinearScheme:
    """Scheme for (rows x inner) times (inner x cols) matrix multiplication."""

    rows: int
    inner: int
    cols: int
    terms: tuple[BilinearTerm, ...]


@dataclass(frozen=True)
class VerificationResult:
    verified: bool
    rank: int
    identities_checked: int
    counterexample: tuple[int, int, int, Fraction, Fraction] | None = None


def verify_scheme(scheme: BilinearScheme) -> VerificationResult:
    """Check the complete bilinear tensor identity using exact arithmetic.

    For every basis input E_(i,t) and F_(u,j), the output must be
    delta_(t,u) * G_(i,j). Bilinearity makes these basis checks sufficient
    for all matrices over the rational field (and, with integral
    coefficients, over any commutative ring).
    """
    if not isinstance(scheme, BilinearScheme):
        raise TypeError("scheme must be a BilinearScheme")
    dims = (scheme.rows, scheme.inner, scheme.cols)
    if any(isinstance(d, bool) or not isinstance(d, int) or d <= 0 for d in dims):
        raise ValueError("matrix dimensions must be positive integers")

    m, k, n = dims
    left_size, right_size, output_size = m * k, k * n, m * n
    normalized: list[tuple[tuple[Fraction, ...], tuple[Fraction, ...], tuple[Fraction, ...]]] = []

    for term_index, term in enumerate(scheme.terms):
        if not isinstance(term, BilinearTerm):
            raise TypeError(f"term {term_index} is not a BilinearTerm")
        if len(term.left) != left_size:
            raise ValueError(f"term {term_index}: left form must have {left_size} coefficients")
        if len(term.right) != right_size:
            raise ValueError(f"term {term_index}: right form must have {right_size} coefficients")
        if len(term.output) != output_size:
            raise ValueError(f"term {term_index}: output form must have {output_size} coefficients")
        normalized.append((
            tuple(_exact(x) for x in term.left),
            tuple(_exact(x) for x in term.right),
            tuple(_exact(x) for x in term.output),
        ))

    checked = 0
    for a_index in range(left_size):
        a_row, a_col = divmod(a_index, k)
        for b_index in range(right_size):
            b_row, b_col = divmod(b_index, n)
            for out_index in range(output_size):
                out_row, out_col = divmod(out_index, n)
                actual = sum(
                    (u[a_index] * v[b_index] * w[out_index] for u, v, w in normalized),
                    Fraction(0),
                )
                expected = Fraction(
                    1 if a_row == out_row and b_col == out_col and a_col == b_row else 0
                )
                checked += 1
                if actual != expected:
                    return VerificationResult(
                        False, len(scheme.terms), checked,
                        (a_index, b_index, out_index, actual, expected),
                    )

    return VerificationResult(True, len(scheme.terms), checked)


def strassen_2x2() -> BilinearScheme:
    """Return Strassen's rank-7 2x2 matrix multiplication scheme.

    Input and output coordinates use row-major order:
    (11, 12, 21, 22).
    """
    terms = (
        BilinearTerm((1, 0, 0, 1), (1, 0, 0, 1), (1, 0, 0, 1)),
        BilinearTerm((0, 0, 1, 1), (1, 0, 0, 0), (0, 0, 1, -1)),
        BilinearTerm((1, 0, 0, 0), (0, 1, 0, -1), (0, 1, 0, 1)),
        BilinearTerm((0, 0, 0, 1), (-1, 0, 1, 0), (1, 0, 1, 0)),
        BilinearTerm((1, 1, 0, 0), (0, 0, 0, 1), (-1, 1, 0, 0)),
        BilinearTerm((-1, 0, 1, 0), (1, 1, 0, 0), (0, 0, 0, 1)),
        BilinearTerm((0, 1, 0, -1), (0, 0, 1, 1), (1, 0, 0, 0)),
    )
    return BilinearScheme(2, 2, 2, terms)


def matrix_product(left: Iterable[Iterable[Scalar]], right: Iterable[Iterable[Scalar]]) -> list[list[Fraction]]:
    """Multiply compatible matrices exactly; useful for demonstration tests."""
    a = [[_exact(x) for x in row] for row in left]
    b = [[_exact(x) for x in row] for row in right]
    if not a or not b or not a[0] or not b[0]:
        raise ValueError("matrices must be non-empty")
    if any(len(row) != len(a[0]) for row in a) or any(len(row) != len(b[0]) for row in b):
        raise ValueError("matrices must be rectangular")
    if len(a[0]) != len(b):
        raise ValueError("incompatible matrix dimensions")
    return [
        [sum((a[i][t] * b[t][j] for t in range(len(b))), Fraction(0))
         for j in range(len(b[0]))]
        for i in range(len(a))
    ]
