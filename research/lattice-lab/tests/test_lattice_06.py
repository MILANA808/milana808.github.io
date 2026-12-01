import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from lwe_kannan_recovery import recover_small_secret_candidates, run_demo
from lwe_small_secret import generate_small_secret_instance
from lwe_toy import Parameters, exhaustive_recover


class ToyLWEKannanRecoveryTests(unittest.TestCase):
    def test_public_data_only_recovery_matches_planted_secret(self):
        params = Parameters(q=17, n=2, m=4, error_bound=1)
        instance = generate_small_secret_instance(params, seed=20261202)
        result = recover_small_secret_candidates(
            instance.matrix, instance.samples, params.q, params.error_bound, 1
        )
        planted = tuple(x % params.q for x in instance.secret)
        self.assertIn(planted, result["candidates"])
        self.assertTrue(result["independent_lll_receipt"]["valid"])

    def test_recovery_agrees_with_exhaustive_toy_oracle(self):
        params = Parameters(q=17, n=2, m=4, error_bound=1)
        for seed in range(101, 111):
            instance = generate_small_secret_instance(params, seed)
            result = recover_small_secret_candidates(
                instance.matrix, instance.samples, params.q,
                params.error_bound, 1
            )
            oracle = exhaustive_recover(instance)
            self.assertTrue(oracle["unique"])
            self.assertIn(
                tuple(x % params.q for x in instance.secret),
                result["candidates"],
            )
            self.assertEqual(
                set(result["candidates"]),
                {tuple(x) for x in oracle["matches"]},
            )

    def test_multiple_embedding_scales_recover_same_toy_secret(self):
        params = Parameters(q=17, n=2, m=4, error_bound=1)
        instance = generate_small_secret_instance(params, seed=123)
        expected = tuple(x % params.q for x in instance.secret)
        for scale in (1, 2, 3):
            result = recover_small_secret_candidates(
                instance.matrix, instance.samples, params.q,
                params.error_bound, scale
            )
            self.assertIn(expected, result["candidates"])

    def test_demo_does_not_require_secret_argument(self):
        params = Parameters(q=17, n=2, m=4, error_bound=1)
        instance = generate_small_secret_instance(params, seed=20261202)
        result = run_demo(instance, embedding_scale=1)
        self.assertTrue(result["planted_secret_found_for_test_only"])
        self.assertTrue(result["independent_lll_receipt_valid"])

    def test_small_secret_generator_validates_range(self):
        params = Parameters(q=17, n=2, m=4, error_bound=1)
        with self.assertRaises(ValueError):
            generate_small_secret_instance(params, seed=1, secret_bound=9)


if __name__ == "__main__":
    unittest.main()
