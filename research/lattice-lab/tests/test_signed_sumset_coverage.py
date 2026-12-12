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

    def test_every_reachable_sum_is_divisible_and_inside_interval(self):
        # This checks the reverse inclusion independently of the no-gap
        # sufficient condition: it holds for every positive weight list.
        for size in range(1, 5):
            for weights in combinations_with_replacement(range(1, 7), size):
                common_gcd = _gcd(weights)
                for radius in range(3):
                    lower = -radius * sum(weights)
                    upper = radius * sum(weights)
                    for value in _reachable(weights, radius):
                        self.assertEqual(value % common_gcd, 0)
                        self.assertGreaterEqual(value, lower)
                        self.assertLessEqual(value, upper)

    def test_coverage_is_invariant_under_common_positive_scaling(self):
        # Scaling every weight by q scales both the GCD and every reachable
        # value by q, without changing which normalized targets are covered.
        for weights in ((1,), (1, 2), (1, 2, 4), (2, 4, 6), (3, 6, 9)):
            for radius in range(1, 4):
                if not _coverage_condition(weights, radius):
                    continue
                base = _reachable(weights, radius)
                for factor in (2, 3, 5):
                    scaled = tuple(factor * weight for weight in weights)
                    actual = _reachable(scaled, radius)
                    self.assertEqual(actual, {factor * value for value in base})
                    self.assertEqual(_gcd(scaled), factor * _gcd(weights))

    def test_no_gap_condition_is_iff_for_positive_radius(self):
        # For r >= 1, shift c_i in [-r, r] to d_i in [0, 2r].
        # The bounded signed-sum interval is complete exactly when the
        # normalized bounded-multiplicity coin sequence has no gaps.
        # This is finite exhaustive evidence, not a universal proof.
        checked_cases = 0

        for size in range(1, 6):
            for weights in combinations_with_replacement(range(1, 11), size):
                common_gcd = _gcd(weights)
                for radius in range(1, 4):
                    reachable = {0}
                    for weight in weights:
                        reachable = {
                            subtotal + coefficient * weight
                            for subtotal in reachable
                            for coefficient in range(2 * radius + 1)
                        }

                    upper = 2 * radius * sum(weights)
                    complete = all(
                        target in reachable
                        for target in range(0, upper + 1, common_gcd)
                    )
                    self.assertEqual(
                        complete,
                        _coverage_condition(weights, radius),
                        msg=(
                            f"criterion mismatch: weights={weights}, "
                            f"radius={radius}, gcd={common_gcd}"
                        ),
                    )
                    checked_cases += 1

        self.assertEqual(checked_cases, 9006)

    def test_zero_radius_degenerates_to_zero(self):
        for weights in ((1,), (1, 2, 3), (2, 4, 6)):
            self.assertEqual(_reachable(weights, 0), {0})


if __name__ == "__main__":
    unittest.main()
