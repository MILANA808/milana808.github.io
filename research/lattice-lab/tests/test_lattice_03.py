import random
import sys
import unittest
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from lll_exact import determinant, gram_schmidt, lll_reduce, nearest_integer
from lwe_embedding import build_lwe_embedding
from lwe_toy import Parameters, generate_instance


class ExactLLLTests(unittest.TestCase):
    def test_transform_is_exact_and_unimodular(self):
        original = ((1, 1, 1), (-1, 0, 2), (3, 5, 6))
        reduced, transform, iterations = lll_reduce(original)
        mapped = tuple(
            tuple(sum(transform[i][j] * original[j][c]
                      for j in range(len(original)))
                  for c in range(len(original[0])))
            for i in range(len(original))
        )
        self.assertEqual(reduced, mapped)
        self.assertEqual(abs(determinant(transform)), 1)
        self.assertGreaterEqual(iterations, 1)

    def test_exact_size_reduction_and_lovasz_conditions(self):
        rng = random.Random(20261202)
        checked = 0
        for _ in range(30):
            rows = tuple(tuple(rng.randint(-15, 15) for _ in range(4))
                         for _ in range(3))
            try:
                reduced, transform, _ = lll_reduce(rows)
            except ValueError:
                continue
            mu, norms = gram_schmidt(reduced)
            for i in range(len(reduced)):
                for j in range(i):
                    self.assertLessEqual(abs(mu[i][j]), Fraction(1, 2))
            for i in range(1, len(reduced)):
                self.assertGreaterEqual(
                    norms[i],
                    (Fraction(3, 4) - mu[i][i - 1] ** 2) * norms[i - 1],
                )
            self.assertEqual(abs(determinant(transform)), 1)
            checked += 1
        self.assertGreaterEqual(checked, 20)

    def test_rank_deficient_basis_rejected(self):
        with self.assertRaises(ValueError):
            lll_reduce(((1, 2, 3), (2, 4, 6)))

    def test_nearest_integer_ties_toward_zero(self):
        self.assertEqual(nearest_integer(Fraction(3, 2)), 1)
        self.assertEqual(nearest_integer(Fraction(-3, 2)), -1)


class LWEEmbeddingTests(unittest.TestCase):
    def test_toy_lwe_sample_has_exact_short_error_embedding(self):
        instance = generate_instance(
            Parameters(q=11, n=2, m=6, error_bound=1), 20261202
        )
        embedded = build_lwe_embedding(
            instance.matrix, instance.samples, 11, instance.secret
        )
        basis = embedded["basis"]
        coeffs = embedded["coefficients"]
        vector = tuple(
            sum(coeffs[r] * basis[r][c] for r in range(len(basis)))
            for c in range(len(basis[0]))
        )
        self.assertEqual(vector, embedded["lattice_vector"])
        self.assertEqual(
            tuple(instance.samples[i] - vector[i] for i in range(6)),
            embedded["error_vector"][:6],
        )
        self.assertEqual(embedded["error_vector"][6:], (0, 0))
        self.assertTrue(all(abs(e) <= 1 for e in embedded["error_vector"]))

    def test_embedding_basis_can_be_lll_reduced_without_changing_lattice(self):
        instance = generate_instance(
            Parameters(q=7, n=2, m=5, error_bound=1), 99
        )
        embedded = build_lwe_embedding(
            instance.matrix, instance.samples, 7, instance.secret
        )
        reduced, transform, _ = lll_reduce(embedded["basis"])
        mapped = tuple(
            tuple(sum(transform[i][j] * embedded["basis"][j][c]
                      for j in range(len(transform)))
                  for c in range(len(embedded["basis"][0])))
            for i in range(len(transform))
        )
        self.assertEqual(reduced, mapped)
        self.assertEqual(abs(determinant(transform)), 1)


if __name__ == "__main__":
    unittest.main()
