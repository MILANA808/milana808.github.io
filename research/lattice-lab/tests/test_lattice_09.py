import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from lwe_dimension_sweep import run_dimension_sweep
from lwe_small_secret import generate_small_secret_instance
from lwe_toy import Parameters


class LatticeIndependentAudit09Tests(unittest.TestCase):
    def test_dimension_three_uniform_secret_and_null_controls(self):
        result = run_dimension_sweep(
            seed_start=310,
            instances=2,
            q=11,
            n=3,
            m=6,
            error_bound=1,
            scales=(1,),
            coefficient_radius=1,
        )
        self.assertEqual(result["parameters"]["exhaustive_secret_space"], 1331)
        self.assertEqual(result["parameters"]["combinations_including_zero"], 59049)
        self.assertEqual(result["null_control_summary"]["false_candidates_total"], 0)
        self.assertEqual(result["null_control_summary"]["instances"], 2)
        self.assertGreaterEqual(
            result["null_control_summary"]["exact_agreements"], 0
        )

    def test_toy_parameters_and_secret_bounds_reject_non_integer_types(self):
        with self.assertRaises(TypeError):
            Parameters(q=11, n=3.0, m=6, error_bound=1).validate()
        with self.assertRaises(TypeError):
            generate_small_secret_instance(
                Parameters(q=11, n=3, m=6, error_bound=1),
                seed=1,
                secret_bound=True,
            )

    def test_dimension_search_budget_rejects_exponential_overflow(self):
        with self.assertRaises(ValueError):
            run_dimension_sweep(
                instances=1, q=11, n=4, m=8, scales=(1,),
                coefficient_radius=1,
            )


if __name__ == "__main__":
    unittest.main()
