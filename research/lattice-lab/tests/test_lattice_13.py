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


if __name__ == "__main__":
    unittest.main()
