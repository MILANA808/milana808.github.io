import sys
import unittest
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from bounded_lattice_oracles import bounded_cvp, bounded_svp
from kannan_embedding import build_kannan_embedding, squared_norm
from lwe_embedding import build_lwe_embedding
from lll_exact import determinant, gram_schmidt, lll_reduce
from lll_verify import verify_lll_basis
from lwe_kannan_recovery import (
    build_qary_lattice_basis,
    extract_candidates_from_reduced_basis,
    recover_small_secret_candidates,
)


class LatticeAudit08Tests(unittest.TestCase):
    def test_qary_basis_has_expected_block_structure_and_determinant(self):
        matrix = ((2, 3), (4, 1), (6, 5))
        q = 7
        basis = build_qary_lattice_basis(matrix, q)
        self.assertEqual(len(basis), 5)
        self.assertEqual(len(basis[0]), 5)
        for i in range(3):
            self.assertEqual(basis[i][:3], tuple(q * int(i == j) for j in range(3)))
            self.assertEqual(basis[i][3:], (0, 0))
        for j in range(2):
            self.assertEqual(basis[3 + j][:3], tuple(matrix[i][j] for i in range(3)))
            self.assertEqual(basis[3 + j][3:], tuple(int(j == k) for k in range(2)))

    def test_kannan_embedding_identity_for_arbitrary_integer_combination(self):
        basis = ((4, 1), (1, 3))
        target = (5, 5)
        scale = 3
        embedded = build_kannan_embedding(basis, target, scale)
        coefficients = (2, -1, -1)
        vector = tuple(
            sum(coefficients[i] * embedded[i][j] for i in range(3))
            for j in range(3)
        )
        lattice_vector = tuple(
            2 * basis[0][j] - basis[1][j] for j in range(2)
        )
        self.assertEqual(vector[:2], tuple(lattice_vector[j] - target[j] for j in range(2)))
        self.assertEqual(vector[2], -scale)

    def test_candidate_can_be_combination_not_individual_reduced_row(self):
        # Original Kannan basis for q=7, A=[1], b=[4], M=1:
        # (7,0,0), (1,1,0), (4,0,1).
        # The following unimodular row transform has determinant 1.
        # Its last coordinates are 2,3,5, so no row itself has |last|=1.
        reduced = (
            (15, 0, 2),
            (14, 2, 3),
            (23, 3, 5),
        )
        transform = ((1, 0, 2), (0, 2, 3), (0, 3, 5))
        original = ((7, 0, 0), (1, 1, 0), (4, 0, 1))
        mapped = tuple(
            tuple(sum(transform[i][j] * original[j][k] for j in range(3))
                  for k in range(3))
            for i in range(3)
        )
        self.assertEqual(mapped, reduced)
        self.assertEqual(determinant(transform), 1)
        self.assertTrue(all(abs(row[-1]) != 1 for row in reduced))

        search = extract_candidates_from_reduced_basis(
            reduced,
            sample_count=1,
            secret_dimension=1,
            modulus=7,
            error_bound=1,
            embedding_scale=1,
            coefficient_radius=1,
        )
        self.assertIn((5,), search["raw_candidates"])
        self.assertGreater(search["combinations_tested"], 0)

        result = recover_small_secret_candidates(
            ((1,),), (4,), 7, 1, embedding_scale=1,
            coefficient_radius=1,
        )
        self.assertIn((5,), result["candidates"])

    def test_coefficient_search_budget_is_enforced_before_enumeration(self):
        reduced = ((1, 0, 0), (0, 1, 0), (0, 0, 1))
        with self.assertRaises(ValueError):
            extract_candidates_from_reduced_basis(
                reduced, 1, 1, 7, 1, 1,
                coefficient_radius=2,
                max_combinations=100,
            )

    def test_non_integer_values_are_rejected_not_truncated(self):
        with self.assertRaises(TypeError):
            build_qary_lattice_basis(((1.5,),), 7)
        with self.assertRaises(TypeError):
            build_kannan_embedding(((1, 0), (0, 1)), (1.25, 2), 1)
        with self.assertRaises(TypeError):
            lll_reduce(((1, 0), (0, 1.5)))
        with self.assertRaises(TypeError):
            recover_small_secret_candidates(((1.5,),), (4,), 7, 1)
        with self.assertRaises(TypeError):
            build_lwe_embedding(((1.5,),), (4,), 7, (1,))
        with self.assertRaises(TypeError):
            bounded_cvp(((1, 0), (0, 1)), (1.5, 2))
        with self.assertRaises(TypeError):
            bounded_svp(((1, 0), (0, 1.5)))
        with self.assertRaises(TypeError):
            squared_norm((1, 2.5))

    def test_qary_and_kannan_determinants_and_lwe_witness_identity(self):
        matrix = ((2, 1), (3, 4), (1, 5))
        secret = (-1, 2)
        samples = (1, 4, 9)  # A*s + (1,-1,0) modulo 11
        q = 11
        qary = build_qary_lattice_basis(matrix, q)
        witness = build_lwe_embedding(matrix, samples, q, secret)
        self.assertEqual(abs(determinant(qary)), q ** len(matrix))

        scale = 3
        embedded = build_kannan_embedding(qary, samples + (0,) * len(secret), scale)
        self.assertEqual(abs(determinant(embedded)), scale * q ** len(matrix))
        coefficients = tuple(-x for x in witness["coefficients"]) + (1,)
        vector = tuple(
            sum(coefficients[i] * embedded[i][j] for i in range(len(embedded)))
            for j in range(len(embedded[0]))
        )
        expected = (1, -1, 0, 1, -2, scale)
        self.assertEqual(vector, expected)

    def test_lll_rejects_float_delta_and_public_gram_schmidt_rejects_float_rows(self):
        basis = ((4, 1), (1, 3))
        with self.assertRaises(TypeError):
            lll_reduce(basis, delta=0.75)
        with self.assertRaises(TypeError):
            verify_lll_basis(basis, basis, ((1, 0), (0, 1)), delta=0.75)
        with self.assertRaises(TypeError):
            gram_schmidt(((1, 0), (0.5, 1)))
        reduced, transform, _ = lll_reduce(basis, delta=Fraction(3, 4))
        self.assertTrue(verify_lll_basis(basis, reduced, transform)["valid"])

    def test_lll_output_still_passes_independent_exact_verifier(self):
        original = ((7, 0, 0), (1, 1, 0), (4, 0, 1))
        reduced, transform, _ = lll_reduce(original)
        receipt = verify_lll_basis(original, reduced, transform)
        self.assertTrue(receipt["valid"], receipt["failures"])


if __name__ == "__main__":
    unittest.main()
