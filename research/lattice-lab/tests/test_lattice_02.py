import random
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from exact_reference import exact_candidate_matches, exact_exhaustive_recover
from gauss_reduce_2d import (
    brute_force_shortest_squared, determinant, dot, gauss_reduce,
)
from lwe_toy import Parameters, exhaustive_recover, generate_instance
from parameter_sweep import run_sweep


class ExactReferenceTests(unittest.TestCase):
    def test_reference_agrees_with_original_checker(self):
        for seed in range(12):
            instance = generate_instance(
                Parameters(q=11, n=2, m=9, error_bound=1), seed
            )
            for candidate in ((0, 0), instance.secret, (10, 4), (3, 8)):
                self.assertEqual(
                    exact_candidate_matches(
                        candidate, instance.matrix, instance.samples, 11, 1
                    ),
                    __import__("lwe_toy").candidate_matches(candidate, instance),
                )

    def test_independent_full_enumeration_agrees(self):
        instance = generate_instance(
            Parameters(q=7, n=2, m=12, error_bound=1), 123
        )
        primary = {tuple(x) for x in exhaustive_recover(instance)["matches"]}
        reference = set(exact_exhaustive_recover(
            instance.matrix, instance.samples, 7, 2, 1
        ))
        self.assertEqual(primary, reference)


class GaussReductionTests(unittest.TestCase):
    def test_reduction_preserves_lattice_and_unimodularity(self):
        a, b, transform = gauss_reduce((101, 37), (29, 11))
        original_a, original_b = (101, 37), (29, 11)
        mapped_a = (
            transform[0][0] * original_a[0] + transform[1][0] * original_b[0],
            transform[0][0] * original_a[1] + transform[1][0] * original_b[1],
        )
        mapped_b = (
            transform[0][1] * original_a[0] + transform[1][1] * original_b[0],
            transform[0][1] * original_a[1] + transform[1][1] * original_b[1],
        )
        self.assertEqual((a, b), (mapped_a, mapped_b))
        self.assertEqual(abs(determinant(a, b)), abs(determinant(original_a, original_b)))
        self.assertEqual(abs(transform[0][0] * transform[1][1] -
                             transform[0][1] * transform[1][0]), 1)

    def test_reduced_first_vector_is_shortest_on_small_basis(self):
        rng = random.Random(20261201)
        checked = 0
        for _ in range(100):
            first = (rng.randint(-20, 20), rng.randint(-20, 20))
            second = (rng.randint(-20, 20), rng.randint(-20, 20))
            if determinant(first, second) == 0:
                continue
            a, b, _ = gauss_reduce(first, second)
            shortest, _ = brute_force_shortest_squared(first, second, 30)
            self.assertEqual(dot(a, a), shortest)
            self.assertLessEqual(dot(a, a), dot(b, b))
            self.assertLessEqual(2 * abs(dot(a, b)), dot(a, a))
            checked += 1
        self.assertGreaterEqual(checked, 90)

    def test_dependent_basis_rejected(self):
        with self.assertRaises(ValueError):
            gauss_reduce((2, 4), (1, 2))


class SweepTests(unittest.TestCase):
    def test_sweep_is_deterministic_and_reference_agrees(self):
        first = run_sweep(20261201)
        second = run_sweep(20261201)
        self.assertEqual(
            [{k: v for k, v in r.items() if k != "elapsed_seconds"} for r in first],
            [{k: v for k, v in r.items() if k != "elapsed_seconds"} for r in second],
        )
        self.assertTrue(all(row["implementations_agree"] for row in first))


if __name__ == "__main__":
    unittest.main()
