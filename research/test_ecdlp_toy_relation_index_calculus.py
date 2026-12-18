"""Regression tests for the toy-only ECDLP relation pipeline.

Run from repository root:
    python3 -m unittest research.test_ecdlp_toy_relation_index_calculus
"""
import contextlib
import io
import unittest

from research import ecdlp_toy_relation_index_calculus as lab


class RelationPipelineTests(unittest.TestCase):
    def test_curve_cardinality_and_generator_order(self):
        points = lab.enumerate_curve_points()
        self.assertEqual(len(points), 97)
        self.assertIsNone(lab.scalar_mul(97, lab.GENERATOR))
        self.assertIsNotNone(lab.scalar_mul(1, lab.GENERATOR))

    def test_end_to_end_target_recovery(self):
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            result = lab.main()
        self.assertEqual(result["relation_matrix_rank"], 3)
        self.assertEqual(result["unknown_factor_base_logs"], 3)
        self.assertEqual(result["factor_base_log_checks_passed"], 4)
        self.assertTrue(result["all_relations_rechecked"])
        self.assertEqual(result["target"]["known_test_log"], 56)
        self.assertEqual(result["target"]["recovered_log"], 56)
        self.assertTrue(result["target"]["verified"])

    def test_unique_modular_solution(self):
        solution, rank = lab.solve_unique_mod_prime(
            [[1, 1], [1, 2]], [3, 5], 97
        )
        self.assertEqual(solution, [1, 2])
        self.assertEqual(rank, 2)

    def test_composite_modulus_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "prime"):
            lab.solve_unique_mod_prime([[1]], [1], 15)

    def test_malformed_matrix_dimensions_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "dimensions"):
            lab.solve_unique_mod_prime([[1], [1]], [1], 97)
        with self.assertRaisesRegex(ValueError, "rectangular"):
            lab.solve_unique_mod_prime([[1, 2], [3]], [1, 2], 97)
        with self.assertRaisesRegex(ValueError, "nonempty"):
            lab.solve_unique_mod_prime([], [], 97)

    def test_underdetermined_system_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "rank"):
            lab.solve_unique_mod_prime([[1, 1]], [2], 97)

    def test_inconsistent_relations_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "inconsistent"):
            lab.solve_unique_mod_prime([[1], [1]], [2, 3], 97)

    def test_consistent_duplicate_relations_are_accepted(self):
        solution, rank = lab.solve_unique_mod_prime(
            [[1], [1]], [2, 2], 97
        )
        self.assertEqual(solution, [2])
        self.assertEqual(rank, 1)


if __name__ == "__main__":
    unittest.main()
