"""Finite audit of heterogeneous bounded signed-sum coverage.

This tests a sufficient interval criterion for coefficients c_i in [-r_i, r_i].
It is regression evidence only, not a proof of the universal statement or novelty.
"""
from itertools import combinations_with_replacement, product
from math import gcd
import unittest


def _common_gcd(values):
    result = 0
    for value in values:
        result = gcd(result, abs(value))
    return result


def _weighted_coverage_condition(weights, radii):
    """Sufficient criterion; weights must be positive and nondecreasing.

    Zero-radius coordinates are irrelevant and are removed. For active
    coordinates, the first weight must equal the active gcd. Each later
    weight a must be at most 2 * previous_capacity + gcd.
    """
    if len(weights) != len(radii):
        raise ValueError("weights and radii must have equal lengths")
    if any(a <= 0 for a in weights):
        raise ValueError("weights must be positive")
    if any(r < 0 for r in radii):
        raise ValueError("radii must be nonnegative")
    if tuple(weights) != tuple(sorted(weights)):
        raise ValueError("weights must be nondecreasing")

    active = [(a, r) for a, r in zip(weights, radii) if r > 0]
    if not active:
        return True

    common_gcd = _common_gcd(a for a, _ in active)
    if active[0][0] != common_gcd:
        return False

    capacity = active[0][0] * active[0][1]
    for weight, radius in active[1:]:
        if weight > 2 * capacity + common_gcd:
            return False
        capacity += weight * radius
    return True


def _weighted_reachable(weights, radii):
    return {
        sum(coefficient * weight for coefficient, weight in zip(coefficients, weights))
        for coefficients in product(
            *(range(-radius, radius + 1) for radius in radii)
        )
    }


def _expanded_unit_radius_reachable(weights, radii):
    expanded = [
        weight
        for weight, radius in zip(weights, radii)
        for _ in range(radius)
    ]
    return {
        sum(coefficient * weight for coefficient, weight in zip(coefficients, expanded))
        for coefficients in product((-1, 0, 1), repeat=len(expanded))
    }


class WeightedSignedSumsetAudit(unittest.TestCase):
    def test_heterogeneous_radius_criterion_exhaustive(self):
        qualifying_cases = 0
        target_checks = 0

        for size in range(1, 5):
            for weights in combinations_with_replacement(range(1, 7), size):
                for radii in product(range(3), repeat=size):
                    if not any(radii):
                        continue
                    if not _weighted_coverage_condition(weights, radii):
                        continue

                    qualifying_cases += 1
                    reachable = _weighted_reachable(weights, radii)
                    capacity = sum(a * r for a, r in zip(weights, radii))
                    common_gcd = _common_gcd(
                        a for a, r in zip(weights, radii) if r > 0
                    )
                    for target in range(-capacity, capacity + 1):
                        if target % common_gcd:
                            continue
                        target_checks += 1
                        self.assertIn(
                            target,
                            reachable,
                            msg=(
                                f"weights={weights}, radii={radii}, "
                                f"gcd={common_gcd}, target={target}"
                            ),
                        )

        self.assertEqual(qualifying_cases, 7016)
        self.assertEqual(target_checks, 104506)

    def test_weighted_coefficients_equal_repeated_unit_coefficients(self):
        cases = (
            ((1, 2, 5), (1, 2, 1)),
            ((2, 4, 6), (2, 1, 2)),
            ((1, 3, 7), (0, 2, 1)),
            ((1, 100), (1, 0)),
        )
        for weights, radii in cases:
            self.assertEqual(
                _weighted_reachable(weights, radii),
                _expanded_unit_radius_reachable(weights, radii),
            )

    def test_gcd_and_capacity_are_not_sufficient(self):
        weights = (6, 10)
        radii = (1, 1)
        reachable = _weighted_reachable(weights, radii)
        self.assertEqual(_common_gcd(weights), 2)
        self.assertNotIn(2, reachable)
        self.assertFalse(_weighted_coverage_condition(weights, radii))

    def test_zero_radius_coordinates_do_not_affect_coverage(self):
        weights = (1, 100)
        radii = (1, 0)
        self.assertTrue(_weighted_coverage_condition(weights, radii))
        self.assertEqual(_weighted_reachable(weights, radii), {-1, 0, 1})

    def test_invalid_inputs_are_rejected(self):
        with self.assertRaises(ValueError):
            _weighted_coverage_condition((1, 2), (1,))
        with self.assertRaises(ValueError):
            _weighted_coverage_condition((1, 2), (1, -1))
        with self.assertRaises(ValueError):
            _weighted_coverage_condition((2, 1), (1, 1))


if __name__ == "__main__":
    unittest.main()
