import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from module_lwe_lattice import (
    determinant_integer,
    verify_module_lattice_determinants,
)


class ModuleLatticeDeterminantTests(unittest.TestCase):
    def test_bareiss_known_determinants(self):
        self.assertEqual(determinant_integer(((2, 1), (3, 4))), 5)
        self.assertEqual(determinant_integer(((0, 1), (1, 0))), -1)
        self.assertEqual(determinant_integer(((1, 2, 3), (0, 4, 5), (1, 0, 6))), 22)

    def test_module_qary_and_kannan_determinants(self):
        cases = (
            (5, (((1, 2),),), 1),
            (7, (((1, 2),), ((3, 4),)), 3),
            (11, (((1, 0), (0, 1)), ((2, 3), (4, 5))), 2),
        )
        for q, matrix, scale in cases:
            with self.subTest(q=q, scale=scale):
                result = verify_module_lattice_determinants(matrix, q, scale)
                self.assertTrue(result["identities_valid"])
                self.assertEqual(
                    result["qary_determinant"],
                    q ** (len(matrix) * len(matrix[0][0])),
                )
                self.assertEqual(
                    result["kannan_determinant"],
                    scale * result["qary_determinant"],
                )

    def test_rejects_non_square_and_non_integer_matrices(self):
        with self.assertRaises(ValueError):
            determinant_integer(((1, 2),))
        with self.assertRaises(TypeError):
            determinant_integer(((1, True), (0, 1)))


if __name__ == "__main__":
    unittest.main()
