import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from kannan_parameter_sweep import run_sweep


class KannanParameterSweepTests(unittest.TestCase):
    def test_sweep_is_deterministic(self):
        first = run_sweep(
            seed=12345,
            samples_per_dimension=2,
            dimensions=(2,),
            scales=(1, 2, 3),
        )
        second = run_sweep(
            seed=12345,
            samples_per_dimension=2,
            dimensions=(2,),
            scales=(1, 2, 3),
        )
        self.assertEqual(first, second)
        self.assertEqual(first["total_cases"], 2)

    def test_all_scale_runs_have_independent_valid_receipts(self):
        result = run_sweep(
            seed=20261202,
            samples_per_dimension=2,
            dimensions=(2, 3),
            scales=(1, 2),
        )
        self.assertEqual(result["total_cases"], 4)
        for dimension in result["results"]:
            for scale in dimension["scale_results"]:
                self.assertEqual(
                    scale["valid_independent_receipts"],
                    dimension["samples"],
                )
                self.assertGreaterEqual(
                    scale["candidate_found_in_lll_basis"], 0
                )
                self.assertLessEqual(
                    scale["candidate_found_in_lll_basis"],
                    dimension["samples"],
                )

    def test_invalid_sweep_parameters_rejected(self):
        with self.assertRaises(ValueError):
            run_sweep(samples_per_dimension=0)
        with self.assertRaises(ValueError):
            run_sweep(dimensions=(1,))
        with self.assertRaises(ValueError):
            run_sweep(scales=(0,))


if __name__ == "__main__":
    unittest.main()
