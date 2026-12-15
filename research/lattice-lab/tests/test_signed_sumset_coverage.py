"""Finite exhaustive audit for the bounded signed-sum coverage lemma.

This is a regression/sanity test, NOT a proof of the universal theorem.
The theorem still requires a Lean 4 formalization and a literature review.
"""
from itertools import combinations_with_replacement, product
from math import gcd
import unittest


def _gcd(values):
    result = 0
    for value in values:
        result = gcd(result, abs(value))
    return result


def _coverage_condition(weights, radius):
    """Weights must be positive, sorted, and start at their gcd."""
    if not weights:
        return False
    common_gcd = _gcd(weights)
    if weights[0] != common_gcd:
        return False
    return all(
        weights[k] <= 2 * radius * sum(weights[:k]) + common_gcd
        for k in range(1, len(weights))
    )


def _reverse_recursive_admissible(weights, radius):
    """Finite mirror of the Lean head-versus-tail predicate on reversed weights."""
    reversed_weights = tuple(reversed(weights))
    return all(
        weight > 0
        and sum(reversed_weights[index + 1 :]) >= 0
        and weight <= 2 * radius * sum(reversed_weights[index + 1 :]) + 1
        for index, weight in enumerate(reversed_weights)
    )


def _reachable(weights, radius):
    return {
        sum(c * a for c, a in zip(coefficients, weights))
        for coefficients in product(range(-radius, radius + 1), repeat=len(weights))
    }


class SignedSumsetCoverageAudit(unittest.TestCase):
    def test_positive_sorted_weight_multisets(self):
        qualifying_cases = 0
        target_checks = 0

        for size in range(1, 6):
            for weights in combinations_with_replacement(range(1, 9), size):
                common_gcd = _gcd(weights)
                for radius in range(4):
                    if not _coverage_condition(weights, radius):
                        continue

                    qualifying_cases += 1
                    reachable = _reachable(weights, radius)
                    lower = -radius * sum(weights)
                    upper = radius * sum(weights)

                    for target in range(lower, upper + 1, common_gcd):
                        target_checks += 1
                        self.assertIn(
                            target,
                            reachable,
                            msg=(
                                f"counterexample: weights={weights}, radius={radius}, "
                                f"gcd={common_gcd}, target={target}"
                            ),
                        )

        self.assertEqual(qualifying_cases, 1694)
        self.assertEqual(target_checks, 102916)

    def test_signed_and_zero_weight_vectors(self):
        qualifying_cases = 0

        for size in range(1, 5):
            for vector in product(range(-3, 4), repeat=size):
                normalized = tuple(sorted(abs(x) for x in vector if x != 0))
                if not normalized:
                    continue

                common_gcd = _gcd(normalized)
                for radius in range(3):
                    if not _coverage_condition(normalized, radius):
                        continue

                    qualifying_cases += 1
                    reachable = _reachable(vector, radius)
                    lower = -radius * sum(abs(x) for x in vector)
                    upper = radius * sum(abs(x) for x in vector)

                    for target in range(lower, upper + 1, common_gcd):
                        self.assertIn(
                            target,
                            reachable,
                            msg=(
                                f"counterexample: vector={vector}, radius={radius}, "
                                f"gcd={common_gcd}, target={target}"
                            ),
                        )

        self.assertEqual(qualifying_cases, 4852)

    def test_gcd_and_interval_alone_are_insufficient(self):
        weights = (6, 10)
        radius = 1
        reachable = _reachable(weights, radius)
        self.assertEqual(_gcd(weights), 2)
        self.assertGreaterEqual(2, -radius * sum(weights))
        self.assertLessEqual(2, radius * sum(weights))
        self.assertNotIn(2, reachable)

    def test_prefix_condition_matches_reversed_recursive_orientation(self):
        # For primitive positive sorted lists, reversing the list turns
        # each prefix bound into the Lean head-versus-tail bound.
        checked = 0
        for size in range(1, 6):
            for weights in combinations_with_replacement(range(1, 9), size):
                if _gcd(weights) != 1:
                    continue
                for radius in range(4):
                    self.assertEqual(
                        _coverage_condition(weights, radius),
                        _reverse_recursive_admissible(weights, radius),
                        msg=f"orientation mismatch: weights={weights}, radius={radius}",
                    )
                    checked += 1
        self.assertGreater(checked, 0)

    def test_coverage_is_permutation_invariant(self):
        # The represented set is order-independent, even though a
        # recursive list predicate may be order-sensitive.
        ascending = (1, 2, 4)
        descending = tuple(reversed(ascending))
        expected = set(range(-7, 8))

        self.assertEqual(_reachable(ascending, 1), expected)
        self.assertEqual(_reachable(descending, 1), expected)
        self.assertEqual(
            _reachable(ascending, 1),
            _reachable(descending, 1),
        )

    def test_zero_radius_degenerates_to_zero(self):
        for weights in ((1,), (1, 2, 3), (2, 4, 6)):
            self.assertEqual(_reachable(weights, 0), {0})


if __name__ == "__main__":
    unittest.main()
