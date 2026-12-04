"""Executable correspondence tests for the suffix-residue DP recurrence.

The oracle below deliberately enumerates every bounded coefficient suffix
without dynamic programming.  It checks every suffix table entry returned
by the production helper, not only the final root residue set.
"""
import itertools
import random
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from bounded_coefficient_search import build_suffix_residue_tables


def exhaustive_suffix_residues(weights, radius, modulus, start):
    suffix = weights[start:]
    return {
        sum(c * w for c, w in zip(coefficients, suffix)) % modulus
        for coefficients in itertools.product(
            range(-radius, radius + 1), repeat=len(suffix)
        )
    }


class SuffixResidueCorrespondenceTests(unittest.TestCase):
    def assert_all_suffixes_match(self, weights, radius, moduli):
        actual = build_suffix_residue_tables(weights, radius, moduli)
        for modulus in moduli:
            self.assertEqual(len(actual[modulus]), len(weights) + 1)
            for start in range(len(weights) + 1):
                with self.subTest(weights=weights, radius=radius,
                                  modulus=modulus, start=start):
                    self.assertEqual(
                        actual[modulus][start],
                        exhaustive_suffix_residues(
                            weights, radius, modulus, start
                        ),
                    )

    def test_empty_zero_negative_and_boundary_cases(self):
        cases = [
            ((), 0),
            ((0, 0, 0), 2),
            ((-7, 0, 3), 1),
            ((2, -3, 5, -11), 2),
        ]
        for weights, radius in cases:
            self.assert_all_suffixes_match(weights, radius, (2, 3, 5, 7))

    def test_deterministic_randomized_all_suffixes(self):
        rng = random.Random(2026120202)
        for case in range(250):
            weights = tuple(rng.randint(-12, 12)
                            for _ in range(rng.randint(0, 6)))
            radius = rng.randint(0, 2)
            moduli = (2, 3, 5, 7, 11)
            with self.subTest(case=case):
                self.assert_all_suffixes_match(weights, radius, moduli)

    def test_recurrence_base_case_and_one_step(self):
        tables = build_suffix_residue_tables((6,), 1, (5,))
        self.assertEqual(tables[5][1], {0})
        self.assertEqual(tables[5][0], {0, 1, 4})

    def test_invalid_inputs_rejected(self):
        with self.assertRaises(TypeError):
            build_suffix_residue_tables((1, True), 1, (5,))
        with self.assertRaises(ValueError):
            build_suffix_residue_tables((1,), 1, (1,))
        with self.assertRaises(ValueError):
            build_suffix_residue_tables((1,), -1, (5,))



    def test_input_validation_distinguishes_type_and_value_errors(self):
        for invalid_modulus in (True, 2.5, "7", None):
            with self.subTest(invalid_modulus=invalid_modulus):
                with self.assertRaises(TypeError):
                    build_suffix_residue_tables((1,), 1, (invalid_modulus,))

        for invalid_modulus in (0, 1, -3):
            with self.subTest(invalid_modulus=invalid_modulus):
                with self.assertRaises(ValueError):
                    build_suffix_residue_tables((1,), 1, (invalid_modulus,))

        for invalid_radius in (True, 1.5, "2"):
            with self.subTest(invalid_radius=invalid_radius):
                with self.assertRaises(TypeError):
                    build_suffix_residue_tables((1,), invalid_radius, (5,))

        with self.assertRaises(ValueError):
            build_suffix_residue_tables((1,), -1, (5,))

    def test_empty_modulus_collection_and_generator_weights(self):
        self.assertEqual(build_suffix_residue_tables((x for x in (2, -3)), 1, ()), {})
        self.assertEqual(
            build_suffix_residue_tables((x for x in (2, -3)), 1, (5,))[5],
            build_suffix_residue_tables((2, -3), 1, (5,))[5],
        )

    def test_exhaustive_small_spaces_with_composite_moduli(self):
        # Exercise the concrete Python recurrence for prime and composite
        # moduli. The independent oracle enumerates every coefficient tuple
        # for every suffix; no primality assumption is used by Python's %.
        moduli = (2, 3, 4, 5, 6, 8, 9, 10, 12, 25)
        for dimension in range(4):
            for weights in itertools.product(range(-2, 3), repeat=dimension):
                for radius in range(3):
                    with self.subTest(weights=weights, radius=radius):
                        self.assert_all_suffixes_match(weights, radius, moduli)

    def test_each_concrete_reverse_update_and_canonical_range(self):
        cases = [
            ((), 0, (2, 4, 9)),
            ((0, 0, 0), 2, (2, 4, 9)),
            ((-17, 0, 23, -31), 1, (3, 6, 10, 25)),
            ((6, -6, 12), 2, (4, 8, 12)),
        ]
        for weights, radius, moduli in cases:
            tables = build_suffix_residue_tables(weights, radius, moduli)
            for modulus in moduli:
                table = tables[modulus]
                self.assertEqual(len(table), len(weights) + 1)
                self.assertEqual(table[len(weights)], {0})
                for index in range(len(weights) - 1, -1, -1):
                    expected = {
                        (residue + coefficient * weights[index]) % modulus
                        for residue in table[index + 1]
                        for coefficient in range(-radius, radius + 1)
                    }
                    with self.subTest(weights=weights, radius=radius,
                                      modulus=modulus, index=index):
                        self.assertEqual(table[index], expected)
                        self.assertTrue(all(0 <= value < modulus
                                            for value in table[index]))


if __name__ == "__main__":
    unittest.main()
