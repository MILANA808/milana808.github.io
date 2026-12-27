"""Differential tests for the bounded signed-sum search implementation."""
from itertools import product
from math import gcd
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from signed_sum_solver import (
    _suffix_capacity,
    _suffix_gcd,
    _suffix_residues,
    find_signed_representation,
    verify_representation,
)


def brute_reachable(weights, radius):
    return {
        sum(c * w for c, w in zip(coefficients, weights))
        for coefficients in product(range(-radius, radius + 1), repeat=len(weights))
    }


class SignedSumSolverTests(unittest.TestCase):
    def test_differential_against_brute_force_with_pruning_variants(self):
        checked = 0
        for size in range(5):
            for weights in product(range(-2, 3), repeat=size):
                for radius in range(3):
                    # Independent lexicographic oracle: product() enumerates
                    # coefficient tuples in the same mathematical order as
                    # the DFS tree, but does not use any pruning or stack logic.
                    first_witness_by_scale = {}
                    for coefficients in product(
                        range(-radius, radius + 1), repeat=size
                    ):
                        total = sum(
                            coefficient * weight
                            for coefficient, weight in zip(coefficients, weights)
                        )
                        first_witness_by_scale.setdefault(
                            abs(total), (total, coefficients)
                        )
                    for scale in range(5):
                        expected = first_witness_by_scale.get(scale)
                        for moduli in ((), (2,), (3, 5), (2, 3, 5, 7)):
                            result = find_signed_representation(
                                weights, radius, scale, moduli=moduli
                            )
                            self.assertEqual(
                                result,
                                expected,
                                msg=(
                                    f"weights={weights}, radius={radius}, "
                                    f"scale={scale}, moduli={moduli}"
                                ),
                            )
                            if result is not None:
                                target, coefficients = result
                                self.assertIn(target, (scale, -scale))
                                self.assertTrue(
                                    verify_representation(
                                        weights, radius, target, coefficients
                                    )
                                )
                            checked += 1
        self.assertEqual(checked, 46860)

    def test_suffix_tables_against_independent_exhaustive_oracles(self):
        # Exhaustively audit all suffix positions for 156 short weight vectors,
        # three radii, and four moduli. Expected values are computed directly,
        # without calling any production table recurrence.
        checked = 0
        weight_vectors = (
            weights
            for size in range(4)
            for weights in product(range(-2, 3), repeat=size)
        )
        for weights in weight_vectors:
            for radius in range(3):
                capacity = _suffix_capacity(weights, radius)
                suffix_gcd = _suffix_gcd(weights)
                self.assertEqual(len(capacity), len(weights) + 1)
                self.assertEqual(len(suffix_gcd), len(weights) + 1)
                for start in range(len(weights) + 1):
                    suffix = weights[start:]
                    self.assertEqual(
                        capacity[start],
                        radius * sum(abs(weight) for weight in suffix),
                    )
                    expected_gcd = 0
                    for weight in suffix:
                        expected_gcd = gcd(expected_gcd, abs(weight))
                    self.assertEqual(suffix_gcd[start], expected_gcd)

                for modulus in (2, 3, 5, 7):
                    table = _suffix_residues(weights, radius, modulus)
                    self.assertEqual(len(table), len(weights) + 1)
                    for start in range(len(weights) + 1):
                        suffix = weights[start:]
                        expected = {
                            sum(c * w for c, w in zip(coefficients, suffix))
                            % modulus
                            for coefficients in product(
                                range(-radius, radius + 1),
                                repeat=len(suffix),
                            )
                        }
                        self.assertEqual(table[start], expected)
                        checked += 1
        self.assertGreaterEqual(checked, 1800)

    def test_empty_zero_radius_and_zero_weights(self):
        self.assertEqual(find_signed_representation([], 0, 0), (0, ()))
        self.assertIsNone(find_signed_representation([], 0, 1))
        self.assertEqual(find_signed_representation([0, 0], 3, 0)[0], 0)
        self.assertIsNone(find_signed_representation([0, 0], 3, 1))
        self.assertEqual(find_signed_representation([9, -4], 0, 0), (0, (0, 0)))

    def test_empty_weights_result_matches_zero_target_for_all_moduli(self):
        for moduli in ((), (2,), (2, 3, 5, 7)):
            with self.subTest(moduli=moduli):
                self.assertEqual(
                    find_signed_representation([], 0, 0, moduli=moduli),
                    (0, ()),
                )
                self.assertIsNone(
                    find_signed_representation([], 0, 1, moduli=moduli)
                )
                self.assertIsNone(
                    find_signed_representation([], 0, -1, moduli=moduli)
                )

    def test_negative_unsorted_and_duplicate_weights(self):
        for weights in ([4, 1, 2], [-4, 1, -2], [3, 3, -3, 0]):
            reachable = brute_reachable(weights, 2)
            for scale in range(12):
                expected = scale in reachable or -scale in reachable
                result = find_signed_representation(weights, 2, scale)
                self.assertEqual(result is not None, expected)
                if result:
                    self.assertTrue(
                        verify_representation(weights, 2, result[0], result[1])
                    )

    def test_gcd_and_interval_are_not_sufficient(self):
        self.assertIsNone(find_signed_representation([6, 10], 1, 2))
        self.assertIsNotNone(find_signed_representation([6, 10], 1, 4))

    def test_search_depth_is_independent_of_python_recursion_limit(self):
        previous_limit = sys.getrecursionlimit()
        try:
            sys.setrecursionlimit(500)
            weights = [0] * 750
            result = find_signed_representation(weights, 0, 0, moduli=())
            self.assertEqual(result, (0, (0,) * len(weights)))
            self.assertTrue(
                verify_representation(weights, 0, result[0], result[1])
            )
            self.assertIsNone(
                find_signed_representation(weights, 0, 1, moduli=())
            )
        finally:
            sys.setrecursionlimit(previous_limit)

    def test_moduli_are_validated_before_deduplication(self):
        # Python int subclasses are not accepted by the exact-type contract.
        class IntSubclass(int):
            pass

        # Equality-based deduplication must not hide a non-integer value.
        invalid_moduli = (
            (2, 2.0),
            (2, 2 + 0j),
            (2.0, 2),
            (True, 2),
            (2, True),
            ([2],),
            (IntSubclass(2),),
        )
        for moduli in invalid_moduli:
            with self.subTest(moduli=moduli):
                with self.assertRaises(ValueError):
                    find_signed_representation([1], 1, 1, moduli=moduli)

        # Valid integer duplicates remain accepted and preserve first-seen order.
        self.assertEqual(
            find_signed_representation([1], 1, 1, moduli=(3, 2, 3)),
            (-1, (-1,)),
        )

    def test_moduli_generator_is_validated_before_deduplication(self):
        with self.assertRaises(ValueError):
            find_signed_representation(
                [1], 1, 1, moduli=(value for value in (2, 2.0))
            )
        self.assertEqual(
            find_signed_representation(
                [1], 1, 1, moduli=(value for value in (3, 2, 3))
            ),
            (-1, (-1,)),
        )

    def test_invalid_inputs_are_rejected(self):
        with self.assertRaises(ValueError):
            find_signed_representation([1], -1, 1)
        with self.assertRaises(ValueError):
            find_signed_representation([1], 1, 1, moduli=(1,))
        with self.assertRaises(TypeError):
            find_signed_representation([1.5], 1, 1)
        # bool subclasses int in Python, but is not accepted as an integer input.
        with self.assertRaises(ValueError):
            find_signed_representation([1], True, 1)
        with self.assertRaises(TypeError):
            find_signed_representation([1], 1, True)
        with self.assertRaises(TypeError):
            find_signed_representation([True], 1, 1)
        with self.assertRaises(ValueError):
            find_signed_representation([1], 1, 1, moduli=(True,))
        self.assertFalse(verify_representation([1], True, 1, [1]))
        self.assertFalse(verify_representation([True], 1, 1, [1]))
        self.assertFalse(verify_representation([1], 1, True, [1]))
        self.assertFalse(verify_representation([1], 1, 1, [True]))


if __name__ == "__main__":
    unittest.main()
