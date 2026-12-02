"""Independent exhaustive checks for bounded coefficient branch-and-bound."""

import sys
from itertools import product
import random
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from bounded_coefficient_search import extract_embedding_candidates_pruned


def flat_reference(rows, sample_count, secret_dimension, modulus, scale, radius):
    """Deliberately simple full-box oracle; does not use prefix pruning."""
    dimension = len(rows)
    candidates = set()
    matching_vectors = 0
    for coefficients in product(range(-radius, radius + 1), repeat=dimension):
        last = sum(coefficients[i] * rows[i][-1] for i in range(dimension))
        if abs(last) != scale or not any(coefficients):
            continue
        matching_vectors += 1
        vector = tuple(
            sum(coefficients[i] * rows[i][j] for i in range(dimension))
            for j in range(dimension)
        )
        oriented = vector if vector[-1] > 0 else tuple(-x for x in vector)
        candidates.add(tuple(
            (-oriented[sample_count + j]) % modulus
            for j in range(secret_dimension)
        ))
    return tuple(sorted(candidates)), matching_vectors


class TestBoundedPrunedEnumeration(unittest.TestCase):
    def assert_matches_flat_oracle(self, rows, sample_count, secret_dimension,
                                   modulus, scale, radius):
        expected_candidates, expected_matches = flat_reference(
            rows, sample_count, secret_dimension, modulus, scale, radius
        )
        actual = extract_embedding_candidates_pruned(
            rows,
            sample_count=sample_count,
            secret_dimension=secret_dimension,
            modulus=modulus,
            embedding_scale=scale,
            coefficient_radius=radius,
            max_combinations=(2 * radius + 1) ** len(rows),
        )
        self.assertEqual(actual["raw_candidates"], expected_candidates)
        self.assertEqual(actual["matching_embedding_vectors"], expected_matches)
        self.assertTrue(actual["enumeration_complete_within_box"])

    def test_negative_zero_and_positive_last_column_weights(self):
        rows = (
            (1, 2, -3),
            (0, -1, 0),
            (2, 4, 5),
        )
        for radius in (0, 1, 2):
            for scale in (1, 2, 3, 5, 8):
                with self.subTest(radius=radius, scale=scale):
                    self.assert_matches_flat_oracle(rows, 1, 1, 11, scale, radius)

    def test_zero_weights_and_boundary_targets(self):
        rows = (
            (1, 3, 0),
            (2, 5, 0),
            (-1, 4, 2),
        )
        for radius in (0, 1, 2):
            for scale in (1, 2, 4):
                with self.subTest(radius=radius, scale=scale):
                    self.assert_matches_flat_oracle(rows, 1, 1, 17, scale, radius)

    def test_deterministic_randomized_boxes_match_flat_oracle(self):
        rng = random.Random(20261202)
        for case in range(40):
            dimension = 3 + (case % 2)
            rows = tuple(
                tuple(rng.randint(-5, 5) for _ in range(dimension))
                for _ in range(dimension)
            )
            radius = case % 3
            scale = 1 + (case % 7)
            with self.subTest(case=case, radius=radius, scale=scale):
                self.assert_matches_flat_oracle(
                    rows, 1, dimension - 2, 19, scale, radius
                )

    def test_distinct_vectors_may_project_to_one_secret_candidate(self):
        rows = (
            (0, 0, 1),
            (0, 11, 0),
            (1, 0, 0),
        )
        self.assert_matches_flat_oracle(rows, 1, 1, 11, 1, 1)
        result = extract_embedding_candidates_pruned(
            rows, sample_count=1, secret_dimension=1, modulus=11,
            embedding_scale=1, coefficient_radius=1, max_combinations=27,
        )
        self.assertGreater(result["matching_embedding_vectors"], 1)
        self.assertEqual(len(result["raw_candidates"]), 1)

    def test_gcd_pruning_rejects_unreachable_residue_inside_interval(self):
        # The root interval contains +/-5, but every suffix contribution
        # is a multiple of gcd(6, 12, 18) = 6.
        rows = (
            (1, 0, 6),
            (0, 1, 12),
            (1, 1, 18),
        )
        self.assert_matches_flat_oracle(rows, 1, 1, 11, 5, 1)
        result = extract_embedding_candidates_pruned(
            rows, sample_count=1, secret_dimension=1, modulus=11,
            embedding_scale=5, coefficient_radius=1, max_combinations=27,
        )
        self.assertGreater(result["coefficient_prefixes_pruned_by_gcd"], 0)
        self.assertEqual(result["coefficient_prefixes_visited"], 1)

    def test_modular_residue_pruning_adds_information_beyond_gcd(self):
        # The interval contains +/-2 and the suffix gcd is 1, but modulo 5
        # the reachable suffix residues are only {0, 1, 4}.
        rows = (
            (1, 0, 10),
            (0, 1, 1),
            (1, 1, 0),
        )
        self.assert_matches_flat_oracle(rows, 1, 1, 11, 2, 1)
        result = extract_embedding_candidates_pruned(
            rows, sample_count=1, secret_dimension=1, modulus=11,
            embedding_scale=2, coefficient_radius=1, max_combinations=27,
        )
        self.assertGreater(result["coefficient_prefixes_pruned_by_residue"], 0)
        self.assertEqual(result["coefficient_prefixes_visited"], 1)

    def test_modular_filters_keep_signed_target_coherent_across_moduli(self):
        # At the prefix partial=-19, the +3 target is reachable modulo 7
        # and 11 but not 5; the -3 target is reachable modulo 5 but not
        # 7 or 11. A per-modulus OR mixes signs and misses this prune.
        # No bounded suffix combination actually reaches either target.
        rows = (
            (1, 0, 19),
            (0, 1, 1),
            (1, 1, 35),
        )
        self.assert_matches_flat_oracle(rows, 1, 1, 11, 3, 1)
        result = extract_embedding_candidates_pruned(
            rows, sample_count=1, secret_dimension=1, modulus=11,
            embedding_scale=3, coefficient_radius=1, max_combinations=27,
        )
        self.assertEqual(result["matching_embedding_vectors"], 0)
        self.assertEqual(result["coefficient_prefixes_visited"], 4)
        self.assertEqual(result["coefficient_prefixes_pruned_by_residue"], 3)

    def test_budget_is_checked_against_full_box_before_pruning(self):
        rows = ((1, 0, 1), (0, 1, -1), (1, 1, 2))
        with self.assertRaisesRegex(ValueError, "requires 27 combinations"):
            extract_embedding_candidates_pruned(
                rows, sample_count=1, secret_dimension=1, modulus=11,
                embedding_scale=1, coefficient_radius=1, max_combinations=26
            )


    def test_extended_deterministic_randomized_boxes_match_flat_oracle(self):
        # Broader deterministic differential check for the interval + GCD +
        # modular-residue filters, including the coherent-sign condition.
        rng = random.Random(2026120201)
        for case in range(1000):
            dimension = 3 + (case % 3)
            rows = tuple(
                tuple(rng.randint(-15, 15) for _ in range(dimension))
                for _ in range(dimension)
            )
            radius = case % 3
            scale = 1 + (case % 25)
            with self.subTest(case=case, dimension=dimension,
                              radius=radius, scale=scale):
                self.assert_matches_flat_oracle(
                    rows, 1, dimension - 2, 23, scale, radius
                )


if __name__ == "__main__":
    unittest.main()
