"""Standard-library tests for the sealed T13.3 holdout generator."""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))

from signed_sum_solver import find_signed_representation
from t13_3_generate_holdout_cases import generate_cases, load_excluded, signature


class SealedHoldoutGeneratorTests(unittest.TestCase):
    def test_seeded_generation_is_reproducible_valid_and_disjoint(self) -> None:
        seed = bytes(range(32))
        excluded = load_excluded()
        first = generate_cases(seed, 32, excluded)
        second = generate_cases(seed, 32, excluded)
        self.assertEqual(first, second)
        self.assertEqual(len(first), 32)
        self.assertEqual(len({case["id"] for case in first}), 32)
        signatures = [signature(case) for case in first]
        self.assertEqual(len(set(signatures)), 32)
        self.assertTrue(set(signatures).isdisjoint(excluded))
        for case in first:
            self.assertTrue(4 <= len(case["weights"]) <= 8)
            self.assertTrue(1 <= case["radius"] <= 3)
            self.assertGreater(case["scale"], 0)
            self.assertTrue(all(type(w) is int for w in case["weights"]))
            self.assertTrue(all(type(p) is int and p >= 2 for p in case["moduli"]))
            witness = find_signed_representation(
                case["weights"], case["radius"], case["scale"], moduli=case["moduli"]
            )
            self.assertIsNotNone(witness, case["id"])

    def test_invalid_seed_and_count_are_rejected(self) -> None:
        with self.assertRaises(ValueError):
            generate_cases(b"short", 1, set())
        with self.assertRaises(ValueError):
            generate_cases(bytes(range(32)), 0, set())
        with self.assertRaises(ValueError):
            generate_cases(bytes(range(32)), 257, set())


if __name__ == "__main__":
    unittest.main()
