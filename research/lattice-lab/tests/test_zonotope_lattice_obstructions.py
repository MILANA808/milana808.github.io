"""Exact counterexample audit for lattice-point coverage in zonotopes.

The example demonstrates that gcd 1 of maximal minors (equivalently, the
columns generate the full ambient lattice in this 2D example) does not
guarantee that every lattice point of the real zonotope is a 0/1 subset sum.

This is an exploratory obstruction, not a classification theorem.
"""
from fractions import Fraction
from itertools import product
import unittest


def determinant_2d(left, right):
    return left[0] * right[1] - left[1] * right[0]


def gcd_of_maximal_minors_2d(columns):
    from math import gcd

    result = 0
    for i in range(len(columns)):
        for j in range(i + 1, len(columns)):
            result = gcd(result, abs(determinant_2d(columns[i], columns[j])))
    return result


def subset_sums_2d(columns):
    sums = set()
    for coefficients in product((0, 1), repeat=len(columns)):
        sums.add((
            sum(c * v[0] for c, v in zip(coefficients, columns)),
            sum(c * v[1] for c, v in zip(coefficients, columns)),
        ))
    return sums


def rational_zonotope_witness(columns, coefficients):
    """Return the exact point represented by rational coefficients in [0,1]."""
    if len(columns) != len(coefficients):
        raise ValueError("one coefficient is required per column")
    if any(not (0 <= c <= 1) for c in coefficients):
        raise ValueError("zonotope coefficients must lie in [0,1]")
    return (
        sum((c * v[0] for c, v in zip(coefficients, columns)), Fraction(0)),
        sum((c * v[1] for c, v in zip(coefficients, columns)), Fraction(0)),
    )


class ZonotopeLatticeObstructionTests(unittest.TestCase):
    def test_gcd_one_does_not_imply_subset_sum_coverage(self):
        columns = ((1, 0), (0, 1), (1, 3))
        target = (1, 2)

        # The 2x2 maximal minors are 1, 3, and -1, so their gcd is 1.
        self.assertEqual(gcd_of_maximal_minors_2d(columns), 1)

        # Exact real-zonotope witness: (2/3)(1,0) + (1)(0,1)
        # + (1/3)(1,3) = (1,2).
        witness = rational_zonotope_witness(
            columns,
            (Fraction(2, 3), Fraction(1, 1), Fraction(1, 3)),
        )
        self.assertEqual(witness, target)

        # No integral 0/1 coefficient vector represents this target.
        self.assertNotIn(target, subset_sums_2d(columns))

    def test_all_subset_sums_are_integral(self):
        columns = ((1, 0), (0, 1), (1, 3))
        for point in subset_sums_2d(columns):
            self.assertTrue(all(isinstance(coordinate, int) for coordinate in point))

    def test_rational_witness_rejects_coefficients_outside_unit_box(self):
        with self.assertRaises(ValueError):
            rational_zonotope_witness(
                ((1, 0),),
                (Fraction(3, 2),),
            )

    def test_rational_witness_rejects_wrong_dimension(self):
        with self.assertRaises(ValueError):
            rational_zonotope_witness(
                ((1, 0), (0, 1)),
                (Fraction(1, 2),),
            )


if __name__ == "__main__":
    unittest.main()
