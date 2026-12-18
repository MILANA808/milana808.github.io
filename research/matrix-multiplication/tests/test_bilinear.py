from __future__ import annotations

import sys
import unittest
from fractions import Fraction
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from aksi_bilinear import (  # noqa: E402
    BilinearScheme,
    BilinearTerm,
    matrix_product,
    strassen_2x2,
    verify_scheme,
)


class BilinearVerifierTests(unittest.TestCase):
    def test_strassen_rank_seven_tensor_identity(self):
        result = verify_scheme(strassen_2x2())
        self.assertTrue(result.verified)
        self.assertEqual(result.rank, 7)
        self.assertEqual(result.identities_checked, 64)
        self.assertIsNone(result.counterexample)

    def test_corrupted_scheme_is_rejected_with_counterexample(self):
        scheme = strassen_2x2()
        first = scheme.terms[0]
        corrupted = BilinearTerm(first.left, first.right, (0, *first.output[1:]))
        broken = BilinearScheme(2, 2, 2, (corrupted, *scheme.terms[1:]))
        result = verify_scheme(broken)
        self.assertFalse(result.verified)
        self.assertIsNotNone(result.counterexample)

    def test_exact_matrix_product(self):
        result = matrix_product(
            [[1, 2], [3, 4]],
            [[5, 6], [7, 8]],
        )
        self.assertEqual(result, [
            [Fraction(19), Fraction(22)],
            [Fraction(43), Fraction(50)],
        ])

    def test_rational_coefficients_are_exact(self):
        # A rank-1 scheme for 1x1 multiplication with rational coefficients.
        scheme = BilinearScheme(
            1, 1, 1,
            (BilinearTerm((Fraction(1, 2),), (2,), (1,)),),
        )
        self.assertTrue(verify_scheme(scheme).verified)

    def test_float_coefficients_are_rejected(self):
        scheme = BilinearScheme(1, 1, 1, (BilinearTerm((1.0,), (1,), (1,)),))
        with self.assertRaises(TypeError):
            verify_scheme(scheme)

    def test_boolean_coefficients_are_rejected(self):
        scheme = BilinearScheme(1, 1, 1, (BilinearTerm((True,), (1,), (1,)),))
        with self.assertRaises(TypeError):
            verify_scheme(scheme)

    def test_wrong_dimensions_are_rejected(self):
        scheme = BilinearScheme(2, 2, 2, (BilinearTerm((1,), (1,), (1,)),))
        with self.assertRaises(ValueError):
            verify_scheme(scheme)


if __name__ == "__main__":
    unittest.main()
