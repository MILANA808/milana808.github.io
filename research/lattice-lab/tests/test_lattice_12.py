import itertools
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from module_lwe_lattice import (
    build_module_qary_lattice_basis,
    expand_module_matrix,
    verify_module_lwe_witness,
)
from module_lwe_ring import matrix_vector_mul


class ModuleLatticeTests(unittest.TestCase):
    def test_expanded_matrix_matches_negacyclic_ring_product(self):
        matrix = (((1, 2, 3), (4, 0, 2)),)
        vector = ((2, 1, 0), (1, 2, 1))
        expanded = expand_module_matrix(matrix, 17)
        flat = tuple(x for poly in vector for x in poly)
        actual = tuple(sum(a * x for a, x in zip(row, flat)) % 17 for row in expanded)
        expected = tuple(x for poly in matrix_vector_mul(matrix, vector, 17)[0] for x in poly)
        self.assertEqual(actual, expected)

    def test_qary_basis_block_shape(self):
        matrix = (((1, 2), (3, 4)), ((5, 6), (7, 8)))
        basis = build_module_qary_lattice_basis(matrix, 11)
        self.assertEqual(len(basis), 8)
        self.assertTrue(all(len(row) == 8 for row in basis))
        self.assertEqual(basis[0], (11, 0, 0, 0, 0, 0, 0, 0))
        self.assertEqual(basis[1], (0, 11, 0, 0, 0, 0, 0, 0))
        self.assertEqual(basis[4][4:], (1, 0, 0, 0))

    def test_qary_and_kannan_witness_identities(self):
        matrix = (
            ((1, 2), (3, 4)),
            ((5, 6), (7, 8)),
        )
        secret = ((-2, 1), (4, -3))
        error = ((1, -1), (-2, 0))
        result = verify_module_lwe_witness(matrix, secret, error, 17)
        self.assertTrue(result["identity_valid"])
        self.assertEqual(result["sample_dimension"], 4)
        self.assertEqual(result["secret_dimension"], 4)
        self.assertEqual(result["qary_determinant"], 17 ** 4)
        self.assertEqual(result["kannan_witness"][-1], -1)

    def test_multiple_small_instances(self):
        for q in (5, 7, 11):
            matrix = (((1, 0), (0, 1)),)
            secret = ((1, 2), (2, 1))
            error = ((0, 1),)
            self.assertTrue(verify_module_lwe_witness(matrix, secret, error, q)["identity_valid"])

    def test_rejects_bad_modulus_and_empty_matrix(self):
        with self.assertRaises(ValueError):
            expand_module_matrix((((1, 2),),), 1)
        with self.assertRaises(ValueError):
            build_module_qary_lattice_basis((), 7)


if __name__ == "__main__":
    unittest.main()
