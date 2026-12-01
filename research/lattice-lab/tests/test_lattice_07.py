import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from lwe_secret_bound_sweep import run_sweep


class LWESecretBoundSweepTests(unittest.TestCase):
    def test_sweep_is_deterministic(self):
        kwargs = dict(
            seed_start=101,
            samples=2,
            q=17,
            n=2,
            m=4,
            secret_bounds=(1, 8),
            scales=(1, 2),
        )
        self.assertEqual(run_sweep(**kwargs), run_sweep(**kwargs))

    def test_metrics_stay_within_sample_count(self):
        result = run_sweep(
            seed_start=101,
            samples=3,
            q=17,
            n=2,
            m=4,
            secret_bounds=(1, 8),
            scales=(1, 2),
        )
        for bound in result["results"]:
            self.assertLessEqual(bound["exhaustive_unique_correct"], 3)
            for scale in bound["scale_results"]:
                for key in (
                    "planted_secret_found",
                    "lll_candidate_set_unique_and_correct",
                    "lll_candidate_set_equals_exhaustive",
                ):
                    self.assertGreaterEqual(scale[key], 0)
                    self.assertLessEqual(scale[key], 3)

    def test_invalid_secret_bound_rejected(self):
        with self.assertRaises(ValueError):
            run_sweep(secret_bounds=(9,))


if __name__ == "__main__":
    unittest.main()
