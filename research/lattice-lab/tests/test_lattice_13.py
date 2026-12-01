import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from module_lwe_experiment import (
    exhaustive_secret_oracle,
    recover_module_lwe_candidates,
    run_fixture,
    validate_public_candidate,
)
from module_lwe_ring import sample


class ModuleLWEExperimentTests(unittest.TestCase):
    def test_public_candidate_validation(self):
        matrix = (((1, 0),), ((0, 1),))
        secret = ((2, -1),)
        error = ((1, 0), (0, -1))
        samples = sample(matrix, secret, error, 17)
        self.assertTrue(validate_public_candidate(matrix, samples, ((2, 16),), 17, 1))
        self.assertFalse(validate_public_candidate(matrix, samples, ((3, 16),), 17, 1))

    def test_exhaustive_oracle_finds_planted_fixture(self):
        matrix = (((1, 2),), ((3, 4),))
        secret = ((1, -1),)
        error = ((0, 1), (-1, 0))
        samples = sample(matrix, secret, error, 17)
        candidates = exhaustive_secret_oracle(matrix, samples, 17, 1, 1)
        self.assertIn((1, 16), candidates)

    def test_lattice_candidates_are_valid_public_candidates(self):
        matrix = (((1, 2),), ((3, 4),))
        secret = ((1, -1),)
        error = ((0, 1), (-1, 0))
        samples = sample(matrix, secret, error, 17)
        result = recover_module_lwe_candidates(
            matrix, samples, 17, 1, secret_bound=1, coefficient_radius=1,
            max_combinations=100_000,
        )
        oracle = exhaustive_secret_oracle(matrix, samples, 17, 1, 1)
        self.assertTrue(result["lll_receipt"]["valid"])
        self.assertTrue(set(result["candidates"]).issubset(set(oracle)))
        self.assertTrue(result["enumeration_complete_within_box"])

    def test_deterministic_fixture_report(self):
        first = run_fixture(seed=17)
        second = run_fixture(seed=17)
        self.assertEqual(first, second)
        self.assertTrue(first["lll_receipt_valid"])
        self.assertTrue(first["lattice_candidates_subset_of_oracle"])

    def test_parameterized_modulus_and_secret_bound(self):
        report = run_fixture(seed=29, q=11, secret_bound=2, error_bound=1)
        self.assertTrue(report["lll_receipt_valid"])
        self.assertTrue(report["planted_secret_in_oracle"])
        self.assertTrue(report["lattice_candidates_subset_of_oracle"])

    def test_rejects_empty_or_bad_secret_bound(self):
        with self.assertRaises(ValueError):
            exhaustive_secret_oracle((), (), 17, 1, 1)
        with self.assertRaises(ValueError):
            run_fixture(secret_bound=-1)


if __name__ == "__main__":
    unittest.main()
