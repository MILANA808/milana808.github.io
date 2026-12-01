import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from bounded_lattice_oracles import bounded_cvp, bounded_svp
from kannan_embedding import build_kannan_embedding, squared_norm
from lll_exact import lll_reduce
from lll_verify import verify_lll_basis


class KannanEmbeddingTests(unittest.TestCase):
    def setUp(self):
        self.basis = ((4, 1), (1, 3))
        self.target = (5, 5)

    def test_embedding_identity_for_known_close_vector(self):
        embedded = build_kannan_embedding(self.basis, self.target, scale=1)
        # The target is close to (1,1)B = (5,4); subtract the target row.
        coefficients = (1, 1, -1)
        vector = tuple(
            sum(coefficients[i] * embedded[i][j]
                for i in range(len(embedded)))
            for j in range(3)
        )
        self.assertEqual(vector, (0, -1, -1))
        self.assertEqual(squared_norm(vector), 2)

    def test_bounded_cvp_finds_exact_small_instance(self):
        result = bounded_cvp(self.basis, self.target, coefficient_bound=2)
        self.assertEqual(result["lattice_vector"], (5, 4))
        self.assertEqual(result["residual"], (0, 1))
        self.assertEqual(result["squared_distance"], 1)
        self.assertEqual(result["candidates_checked"], 25)
        self.assertFalse(result["globally_optimal"])

    def test_bounded_svp_finds_embedded_close_vector(self):
        embedded = build_kannan_embedding(self.basis, self.target, scale=1)
        result = bounded_svp(embedded, coefficient_bound=2)
        self.assertEqual(result["squared_norm"], 2)
        self.assertEqual(squared_norm(result["vector"]), 2)
        self.assertIn(abs(result["vector"][2]), (1,))

    def test_lll_and_independent_verifier_on_kannan_basis(self):
        embedded = build_kannan_embedding(self.basis, self.target, scale=1)
        reduced, transform, _ = lll_reduce(embedded)
        receipt = verify_lll_basis(embedded, reduced, transform)
        self.assertTrue(receipt["valid"], receipt["failures"])
        # The LLL basis includes the planted short embedded vector in this
        # deliberately tiny example; this is not generalized to all inputs.
        self.assertEqual(squared_norm(reduced[0]), 2)


    def test_embedding_scale_changes_shortest_vector_tradeoff(self):
        scale_one = build_kannan_embedding(self.basis, self.target, scale=1)
        reduced_one, _, _ = lll_reduce(scale_one)
        self.assertEqual(squared_norm(reduced_one[0]), 2)
        self.assertNotEqual(reduced_one[0][-1], 0)

        scale_two = build_kannan_embedding(self.basis, self.target, scale=2)
        reduced_two, _, _ = lll_reduce(scale_two)
        self.assertEqual(squared_norm(reduced_two[0]), 5)
        self.assertNotEqual(reduced_two[0][-1], 0)

        scale_three = build_kannan_embedding(self.basis, self.target, scale=3)
        reduced_three, _, _ = lll_reduce(scale_three)
        self.assertEqual(squared_norm(reduced_three[0]), 10)
        self.assertEqual(reduced_three[0][-1], 0)

        scale_four = build_kannan_embedding(self.basis, self.target, scale=4)
        reduced_four, _, _ = lll_reduce(scale_four)
        self.assertEqual(squared_norm(reduced_four[0]), 10)
        self.assertEqual(reduced_four[0][-1], 0)

    def test_invalid_inputs_and_budget(self):
        with self.assertRaises(ValueError):
            build_kannan_embedding(((1, 2), (2, 4)), (1, 1), 1)
        with self.assertRaises(ValueError):
            build_kannan_embedding(self.basis, self.target, 0)
        with self.assertRaises(ValueError):
            bounded_cvp(self.basis, self.target, coefficient_bound=10,
                        max_candidates=10)
        with self.assertRaises(ValueError):
            bounded_svp(((1, 2), (2, 4)), coefficient_bound=2)


if __name__ == "__main__":
    unittest.main()
