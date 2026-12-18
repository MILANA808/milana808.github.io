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


def cross_2d(origin, left, right):
    return (
        (left[0] - origin[0]) * (right[1] - origin[1])
        - (left[1] - origin[1]) * (right[0] - origin[0])
    )


def convex_hull_2d(points):
    """Monotone-chain hull of a finite set of integer points."""
    ordered = sorted(set(points))
    if len(ordered) <= 1:
        return ordered
    lower = []
    for point in ordered:
        while len(lower) >= 2 and cross_2d(lower[-2], lower[-1], point) <= 0:
            lower.pop()
        lower.append(point)
    upper = []
    for point in reversed(ordered):
        while len(upper) >= 2 and cross_2d(upper[-2], upper[-1], point) <= 0:
            upper.pop()
        upper.append(point)
    return lower[:-1] + upper[:-1]


def point_in_convex_polygon_2d(point, polygon):
    """Exact boundary-inclusive test for a convex polygon."""
    signs = [
        cross_2d(polygon[i], polygon[(i + 1) % len(polygon)], point)
        for i in range(len(polygon))
    ]
    return all(value >= 0 for value in signs) or all(value <= 0 for value in signs)


def zonotope_vertices_2d(columns):
    """Construct the 2D zonotope boundary from generators, without subset enumeration."""
    from functools import cmp_to_key

    oriented = []
    start = [0, 0]
    for x, y in columns:
        if x == 0 and y == 0:
            continue
        if y < 0 or (y == 0 and x < 0):
            ux, uy = -x, -y
            start[0] += x
            start[1] += y
        else:
            ux, uy = x, y
        oriented.append((ux, uy))

    def compare(left, right):
        cross = left[0] * right[1] - left[1] * right[0]
        if cross > 0:
            return -1
        if cross < 0:
            return 1
        return 0

    oriented.sort(key=cmp_to_key(compare))
    point = tuple(start)
    boundary = [point]
    for x, y in oriented:
        point = (point[0] + x, point[1] + y)
        boundary.append(point)
    for x, y in oriented:
        point = (point[0] - x, point[1] - y)
        boundary.append(point)
    return convex_hull_2d(boundary)


def lattice_points_in_zonotope_2d(columns):
    """Enumerate points in a full-rank 2D zonotope.

    The generator-based hull takes O(n log n) comparisons. The subsequent
    bounding-box scan is pseudo-polynomial in the coordinate magnitudes.
    """
    if gcd_of_maximal_minors_2d(columns) == 0:
        raise ValueError("the column set must have rank 2")
    hull = zonotope_vertices_2d(columns)
    lower = [min(point[axis] for point in hull) for axis in range(2)]
    upper = [max(point[axis] for point in hull) for axis in range(2)]
    return {
        point
        for point in product(
            range(lower[0], upper[0] + 1),
            range(lower[1], upper[1] + 1),
        )
        if point_in_convex_polygon_2d(point, hull)
    }


def arithmetic_tutte_lattice_point_count_2d(columns):
    """Stanley/arithmetic-Tutte count for a full-rank 2D lattice zonotope.

    For rank 2 this is 1 + sum of gcds of 1-column minors
    + sum of absolute 2x2 minors over independent column pairs.
    """
    from math import gcd

    if gcd_of_maximal_minors_2d(columns) == 0:
        raise ValueError("the column set must have rank 2")

    singleton_terms = sum(gcd(abs(x), abs(y)) for x, y in columns)
    pair_terms = sum(
        abs(determinant_2d(columns[i], columns[j]))
        for i in range(len(columns))
        for j in range(i + 1, len(columns))
        if determinant_2d(columns[i], columns[j]) != 0
    )
    return 1 + singleton_terms + pair_terms


def binary_coverage_certificate_2d(columns):
    """Return exact counts; coverage holds iff the counts agree."""
    binary_sums = subset_sums_2d(columns)
    lattice_point_count = arithmetic_tutte_lattice_point_count_2d(columns)
    return {
        "distinct_binary_sums": len(binary_sums),
        "lattice_points_in_zonotope": lattice_point_count,
        "covers": len(binary_sums) == lattice_point_count,
    }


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
        certificate = binary_coverage_certificate_2d(columns)
        self.assertEqual(certificate["distinct_binary_sums"], 8)
        self.assertEqual(certificate["lattice_points_in_zonotope"], 9)
        self.assertFalse(certificate["covers"])

    def test_non_totally_unimodular_matrix_can_still_have_full_subset_sum_coverage(self):
        columns = ((2, 2), (2, 1), (1, 1))
        minors = [
            determinant_2d(columns[i], columns[j])
            for i in range(3)
            for j in range(i + 1, 3)
        ]
        self.assertIn(2, (abs(value) for value in minors))
        self.assertEqual(gcd_of_maximal_minors_2d(columns), 1)
        certificate = binary_coverage_certificate_2d(columns)
        self.assertEqual(certificate["distinct_binary_sums"], 8)
        self.assertEqual(certificate["lattice_points_in_zonotope"], 8)
        self.assertTrue(certificate["covers"])
        self.assertEqual(
            lattice_points_in_zonotope_2d(columns),
            subset_sums_2d(columns),
        )

    def test_generator_hull_matches_exhaustive_hull(self):
        cases = (
            ((1, 0), (0, 1), (1, 3)),
            ((2, 2), (2, 1), (1, 1)),
            ((-1, 2), (2, -1), (-2, -3)),
            ((1, 0), (-2, 0), (3, 0)),
            ((0, 0), (1, -2), (-3, 1), (2, 2)),
        )
        for columns in cases:
            with self.subTest(columns=columns):
                self.assertEqual(
                    zonotope_vertices_2d(columns),
                    convex_hull_2d(subset_sums_2d(columns)),
                )

    def test_all_subset_sums_are_integral(self):
        columns = ((1, 0), (0, 1), (1, 3))
        for point in subset_sums_2d(columns):
            self.assertTrue(all(isinstance(coordinate, int) for coordinate in point))

    def test_lattice_point_enumerator_rejects_rank_deficient_input(self):
        with self.assertRaises(ValueError):
            lattice_points_in_zonotope_2d(((1, 0), (2, 0), (0, 0)))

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
