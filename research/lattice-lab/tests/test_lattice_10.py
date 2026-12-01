import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from bounded_coefficient_search import extract_embedding_candidates_pruned
from lwe_kannan_recovery import (
    extract_candidates_from_reduced_basis,
    recover_small_secret_candidates,
)
from lwe_small_secret import generate_small_secret_instance
from lwe_toy import Parameters


class ExactPrunedCoefficientSearchTests(unittest.TestCase):
    def test_pruned_search_matches_flat_exhaustive_box(self):
        params = Parameters(q=11, n=2, m=4, error_bound=1)
        for seed in (17, 29, 43):
            instance = generate_small_secret_instance(params, seed, secret_bound=1)
            for scale in (1, 2):
                result = recover_small_secret_candidates(
                    instance.matrix,
                    instance.samples,
                    params.q,
                    params.error_bound,
                    embedding_scale=scale,
                    coefficient_radius=1,
                    max_combinations=100_000,
                )
                flat = extract_candidates_from_reduced_basis(
                    result["reduced_basis"],
                    sample_count=params.m,
                    secret_dimension=params.n,
                    modulus=params.q,
                    error_bound=params.error_bound,
                    embedding_scale=scale,
                    coefficient_radius=1,
                    max_combinations=100_000,
                )
                pruned = extract_embedding_candidates_pruned(
                    result["reduced_basis"],
                    sample_count=params.m,
                    secret_dimension=params.n,
                    modulus=params.q,
                    embedding_scale=scale,
                    coefficient_radius=1,
                    max_combinations=100_000,
                )
                self.assertEqual(set(pruned["raw_candidates"]), set(flat["raw_candidates"]))
                self.assertTrue(pruned["enumeration_complete_within_box"])
                self.assertLessEqual(
                    pruned["coefficient_tuples_tested"],
                    flat["combinations_tested"],
                )
                self.assertEqual(
                    result["combinations_tested"],
                    pruned["coefficient_tuples_tested"],
                )
                self.assertEqual(
                    result["matching_embedding_vectors"],
                    pruned["matching_embedding_vectors"],
                )
                self.assertEqual(
                    result["candidates"],
                    tuple(
                        candidate for candidate in flat["raw_candidates"]
                        if all(
                            abs(((sample - sum(a*s for a, s in zip(row, candidate))) % params.q
                                 + params.q // 2) % params.q - params.q // 2)
                            <= params.error_bound
                            for row, sample in zip(instance.matrix, instance.samples)
                        )
                    ),
                )

    def test_pruned_search_rejects_bad_types_and_budget(self):
        with self.assertRaises(TypeError):
            extract_embedding_candidates_pruned(((1, 0), (0, 1)), 1, 1, 11, True)
        with self.assertRaises(ValueError):
            extract_embedding_candidates_pruned(
                ((1, 0), (0, 1)), 1, 1, 11, 1,
                coefficient_radius=2, max_combinations=1,
            )

    def test_zero_radius_is_valid_but_cannot_find_nonzero_embedding_vector(self):
        basis = ((1, 0, 0), (0, 1, 0), (0, 0, 1))
        result = extract_embedding_candidates_pruned(
            basis, 1, 1, 11, 1, coefficient_radius=0, max_combinations=1,
        )
        self.assertEqual(result["raw_candidates"], ())
        self.assertEqual(result["combinations_including_zero"], 1)
        self.assertTrue(result["enumeration_complete_within_box"])


if __name__ == "__main__":
    unittest.main()
