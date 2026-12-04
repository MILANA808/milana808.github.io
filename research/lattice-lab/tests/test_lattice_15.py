"""Direct exhaustive soundness checks for interval and GCD pruning.

The predicates are necessary conditions only. Every rejected prefix is
checked against a separate Cartesian-product suffix oracle.
"""
import itertools
import math
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from bounded_coefficient_search import (
    _build_suffix_gcd_table,
    _gcd_can_reach_signed_target,
    _interval_can_reach_signed_target,
)


def exact_signed_completion_exists(partial, suffix, radius, scale):
    for coefficients in itertools.product(
        range(-radius, radius + 1), repeat=len(suffix)
    ):
        total = partial + sum(c * w for c, w in zip(coefficients, suffix))
        if total in (scale, -scale):
            return True
    return False


class IntervalAndGCDPruningSoundnessTests(unittest.TestCase):
    def assert_each_rejection_is_sound(self, weights, radius, depth, partial, scale):
        suffix = weights[depth:]
        capacity = radius * sum(abs(weight) for weight in suffix)
        suffix_gcd = math.gcd(*(abs(weight) for weight in suffix)) if suffix else 0
        exact = exact_signed_completion_exists(partial, suffix, radius, scale)

        interval_survives = _interval_can_reach_signed_target(
            partial, capacity, scale
        )
        gcd_survives = _gcd_can_reach_signed_target(
            partial, suffix_gcd, scale
        )

        if not interval_survives:
            self.assertFalse(
                exact,
                msg=("interval false-prune", weights, radius, depth, partial, scale),
            )
        if not gcd_survives:
            self.assertFalse(
                exact,
                msg=("gcd false-prune", weights, radius, depth, partial, scale),
            )
        if exact:
            self.assertTrue(interval_survives)
            self.assertTrue(gcd_survives)

    def test_exhaustive_small_weight_spaces_and_all_prefixes(self):
        # 156 weight vectors, three radii, all prefix assignments, and targets 1..5.
        for dimension in range(4):
            for weights in itertools.product(range(-2, 3), repeat=dimension):
                for radius in range(3):
                    for depth in range(dimension + 1):
                        for prefix_coefficients in itertools.product(
                            range(-radius, radius + 1), repeat=depth
                        ):
                            partial = sum(
                                c * w for c, w in zip(
                                    prefix_coefficients, weights[:depth]
                                )
                            )
                            for scale in range(1, 6):
                                with self.subTest(
                                    weights=weights, radius=radius, depth=depth,
                                    partial=partial, scale=scale,
                                ):
                                    self.assert_each_rejection_is_sound(
                                        weights, radius, depth, partial, scale
                                    )

    def test_production_suffix_gcd_table_matches_independent_oracle(self):
        # Exhaustively compare every suffix state, including empty and
        # all-zero suffixes, against math.gcd over an independent slice.
        for dimension in range(5):
            for weights in itertools.product(range(-3, 4), repeat=dimension):
                table = _build_suffix_gcd_table(weights)
                self.assertEqual(len(table), dimension + 1)
                for index in range(dimension + 1):
                    suffix = weights[index:]
                    expected = math.gcd(*(abs(weight) for weight in suffix)) if suffix else 0
                    self.assertEqual(
                        table[index], expected,
                        msg=("suffix gcd mismatch", weights, index, table, expected),
                    )
                    self.assertTrue(
                        all(table[index] == 0 and weight == 0
                            or table[index] != 0 and abs(weight) % table[index] == 0
                            for weight in suffix),
                        msg=("gcd does not divide suffix", weights, index, table[index]),
                    )

    def test_zero_gcd_requires_exact_signed_partial_sum(self):
        for partial in (-7, -1, 0, 1, 7):
            for scale in (1, 3, 7):
                self.assertEqual(
                    _gcd_can_reach_signed_target(partial, 0, scale),
                    partial in (scale, -scale),
                )

    def test_python_gcd_predicate_matches_divisibility_spec(self):
        # Independent specification: for g > 0, a signed target remains
        # arithmetically possible exactly when g divides one target difference.
        # For g == 0, the only possible suffix contribution is zero.
        for partial in range(-8, 9):
            for suffix_gcd in range(0, 9):
                for scale in range(1, 9):
                    if suffix_gcd == 0:
                        expected = partial == scale or partial == -scale
                    else:
                        positive_difference = scale - partial
                        negative_difference = -scale - partial
                        expected = (
                            positive_difference // suffix_gcd * suffix_gcd
                            == positive_difference
                            or negative_difference // suffix_gcd * suffix_gcd
                            == negative_difference
                        )
                    self.assertEqual(
                        _gcd_can_reach_signed_target(partial, suffix_gcd, scale),
                        expected,
                        msg=(partial, suffix_gcd, scale),
                    )

    def test_gcd_condition_is_independent_of_interval_condition(self):
        # Interval includes +/-5, but all suffix sums are multiples of 6.
        partial, capacity, suffix_gcd, scale = 0, 36, 6, 5
        self.assertTrue(_interval_can_reach_signed_target(partial, capacity, scale))
        self.assertFalse(_gcd_can_reach_signed_target(partial, suffix_gcd, scale))


if __name__ == "__main__":
    unittest.main()
