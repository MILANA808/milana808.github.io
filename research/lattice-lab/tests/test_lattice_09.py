import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from exact_reference import exact_candidate_matches, exact_exhaustive_recover
from lwe_dimension_sweep import run_dimension_sweep
from lwe_small_secret import generate_small_secret_instance
from lwe_toy import Parameters


class LatticeIndependentAudit09Tests(unittest.TestCase):
    def test_dimension_three_m7_dual_oracles_and_nonempty_null_controls(self):
        result = run_dimension_sweep(
            seed_start=310, instances=2, q=11, n=3, m=7,
            error_bound=1, scales=(1,), coefficient_radius=1,
        )
        self.assertEqual(result["parameters"]["exhaustive_secret_space"], 1331)
        self.assertEqual(result["parameters"]["embedded_dimension"], 11)
        self.assertEqual(result["parameters"]["combinations_including_zero"], 177147)
        self.assertEqual(result["dual_exhaustive_oracle_agreements"], 2)
        self.assertEqual(result["null_control_summary"]["instances"], 2)
        self.assertTrue(result["null_control_summary"]["all_non_empty"])
        self.assertEqual(result["null_control_summary"]["false_candidates_total"], 0)

    def test_toy_parameters_and_secret_bounds_reject_non_integer_types(self):
        with self.assertRaises(TypeError):
            Parameters(q=11, n=3.0, m=6, error_bound=1).validate()
        with self.assertRaises(TypeError):
            generate_small_secret_instance(
                Parameters(q=11, n=3, m=6, error_bound=1),
                seed=1, secret_bound=True,
            )

    def test_dimension_search_budget_rejects_exponential_overflow(self):
        with self.assertRaises(ValueError):
            run_dimension_sweep(
                instances=1, q=11, n=4, m=8, scales=(1,),
                coefficient_radius=1,
            )

    def test_independent_reference_rejects_float_truncation(self):
        with self.assertRaises(TypeError):
            exact_candidate_matches((1.9,), ((1,),), (1,), 7, 0)
        with self.assertRaises(TypeError):
            exact_candidate_matches((1,), ((1.9,),), (1,), 7, 0)
        with self.assertRaises(TypeError):
            exact_exhaustive_recover(((1,),), (1.0,), 7, 1, 0)

    def test_independent_reference_matches_baseline_on_generated_instance(self):
        params = Parameters(q=11, n=3, m=7, error_bound=1)
        instance = generate_small_secret_instance(params, seed=991, secret_bound=5)
        reference = set(exact_exhaustive_recover(
            instance.matrix, instance.samples, params.q, params.n, params.error_bound
        ))
        self.assertTrue(reference)
        self.assertIn(tuple(x % params.q for x in instance.secret), reference)


    def test_dimension_four_m7_budget_and_dual_oracle(self):
        result = run_dimension_sweep(
            seed_start=410, instances=1, q=11, n=4, m=7,
            error_bound=1, scales=(1,), coefficient_radius=1,
            max_combinations=600000,
        )
        self.assertEqual(result["experiment"], "AKSI dimension-4 m=7 dual-oracle and non-empty null-control audit")
        self.assertEqual(result["parameters"]["exhaustive_secret_space"], 14641)
        self.assertEqual(result["parameters"]["embedded_dimension"], 12)
        self.assertEqual(result["parameters"]["combinations_including_zero"], 531441)
        self.assertEqual(result["dual_exhaustive_oracle_agreements"], 1)
        self.assertEqual(result["planted_secret_in_exhaustive_reference"], 1)
        self.assertTrue(result["null_control_summary"]["all_non_empty"])
        self.assertEqual(result["null_control_summary"]["false_candidates_total"], 0)


if __name__ == "__main__":
    unittest.main()
