import unittest

from aksi_factor import factor_integer, is_probable_prime


class FactorLabTests(unittest.TestCase):
    def test_small_values(self):
        self.assertEqual(factor_integer(1)[0], {})
        self.assertEqual(factor_integer(2)[0], {2: 1})
        self.assertEqual(factor_integer(360)[0], {2: 3, 3: 2, 5: 1})

    def test_prime_and_semiprime(self):
        self.assertEqual(factor_integer(1_000_003)[0], {1_000_003: 1})
        p, q = 1_000_003, 1_000_033
        self.assertEqual(factor_integer(p * q)[0], {p: 1, q: 1})

    def test_repeated_factor(self):
        self.assertEqual(factor_integer(999_983 ** 2)[0], {999_983: 2})

    def test_large_known_prime(self):
        # 2**61 - 1 is prime and lies inside the deterministic 64-bit range.
        self.assertTrue(is_probable_prime(2**61 - 1))

    def test_invalid_inputs(self):
        for value in (0, -1, 2.5, True):
            with self.subTest(value=value), self.assertRaises(ValueError):
                factor_integer(value)

    def test_budget_validation(self):
        with self.assertRaises(ValueError):
            factor_integer(15, iteration_limit=0)

    def test_counters_and_reconstruction(self):
        factors, stats = factor_integer(8051)
        self.assertEqual(factors, {83: 1, 97: 1})
        self.assertGreaterEqual(stats["splits"], 1)
        self.assertGreaterEqual(stats["gcd_calls"], 0)


if __name__ == "__main__":
    unittest.main()
