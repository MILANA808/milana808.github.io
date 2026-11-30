import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from lwe_toy import (
    Parameters,
    candidate_matches,
    centered,
    exhaustive_recover,
    generate_instance,
)


class ToyLWETests(unittest.TestCase):
    def test_centered_representative(self):
        self.assertEqual(centered(30, 31), -1)
        self.assertEqual(centered(16, 31), -15)
        self.assertEqual(centered(15, 31), 15)

    def test_generation_is_reproducible(self):
        p = Parameters(q=31, n=2, m=24, error_bound=1)
        a = generate_instance(p, seed=7)
        b = generate_instance(p, seed=7)
        self.assertEqual(a, b)

    def test_planted_secret_satisfies_samples(self):
        instance = generate_instance(
            Parameters(q=31, n=2, m=24, error_bound=1), seed=20261201
        )
        self.assertTrue(candidate_matches(instance.secret, instance))

    def test_exhaustive_search_contains_planted_secret(self):
        instance = generate_instance(
            Parameters(q=11, n=2, m=18, error_bound=1), seed=42
        )
        result = exhaustive_recover(instance)
        self.assertTrue(result["planted_secret_found"])
        self.assertLessEqual(result["match_count"], result["candidate_space"])

    def test_invalid_parameters_rejected(self):
        with self.assertRaises(ValueError):
            Parameters(q=2).validate()
        with self.assertRaises(ValueError):
            Parameters(q=31, n=0).validate()
        with self.assertRaises(ValueError):
            Parameters(q=7, error_bound=4).validate()


if __name__ == "__main__":
    unittest.main()
