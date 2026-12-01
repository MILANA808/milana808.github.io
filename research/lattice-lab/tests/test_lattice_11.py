import itertools
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import module_lwe_ring as ring


class NegacyclicRingTests(unittest.TestCase):
    def test_x_squared_is_minus_one(self):
        self.assertEqual(ring.mul((0, 1), (0, 1), 17), (16, 0))

    def test_integer_coefficients_are_reduced_exactly(self):
        self.assertEqual(ring.mul((-1, 18), (2, -3), 17),
                         ring.mul((16, 1), (2, 14), 17))

    def test_exhaustive_ring_laws_for_n2_q3(self):
        elements = tuple(itertools.product(range(3), repeat=2))
        for a, b, c in itertools.product(elements, repeat=3):
            self.assertEqual(
                ring.mul(ring.mul(a, b, 3), c, 3),
                ring.mul(a, ring.mul(b, c, 3), 3),
            )
            self.assertEqual(
                ring.mul(a, ring.add(b, c, 3), 3),
                ring.add(ring.mul(a, b, 3), ring.mul(a, c, 3), 3),
            )
            self.assertEqual(ring.add(a, b, 3), ring.add(b, a, 3))

    def test_exhaustive_ring_laws_for_n1_q5(self):
        elements = tuple((x,) for x in range(5))
        for a, b, c in itertools.product(elements, repeat=3):
            self.assertEqual(
                ring.mul(ring.mul(a, b, 5), c, 5),
                ring.mul(a, ring.mul(b, c, 5), 5),
            )

    def test_module_sample_equation(self):
        q = 17
        matrix = (
            ((1, 2), (3, 4)),
            ((5, 6), (7, 8)),
        )
        secret = ((2, 1), (4, 3))
        error = ((1, -1), (-2, 0))
        b = ring.sample(matrix, secret, error, q)
        product = ring.matrix_vector_mul(matrix, secret, q)
        expected = tuple(
            ring.add(row, tuple(x % q for x in err), q)
            for row, err in zip(product, error)
        )
        self.assertEqual(b, expected)

    def test_invalid_shapes_and_types_rejected(self):
        with self.assertRaises(TypeError):
            ring.mul((True, 0), (0, 1), 17)
        with self.assertRaises(ValueError):
            ring.mul((1, 2), (1,), 17)
        with self.assertRaises(ValueError):
            ring.matrix_vector_mul((((1, 0),),), ((1, 0), (0, 1)), 17)


if __name__ == "__main__":
    unittest.main()
