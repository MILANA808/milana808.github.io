import unittest

from order_finding_reference import (
    multiplicative_order,
    recover_factors_from_order,
    reference_factor_via_order,
)


class OrderFindingReferenceTests(unittest.TestCase):
    def test_order_2_mod_15(self):
        self.assertEqual(multiplicative_order(2, 15), 4)

    def test_order_postprocessing_15(self):
        self.assertEqual(recover_factors_from_order(2, 15, 4), (3, 5))
        self.assertEqual(recover_factors_from_order(7, 15, 4), (3, 5))

    def test_reference_is_explicitly_classical(self):
        result = reference_factor_via_order(2, 15)
        self.assertEqual(result["factors"], (3, 5))
        self.assertFalse(result["quantum_phase_estimation_used"])
        self.assertEqual(result["method"], "classical_bounded_order_search")

    def test_unhelpful_orders(self):
        self.assertIsNone(recover_factors_from_order(2, 15, 2))  # odd? no; half power = -1
        self.assertIsNone(recover_factors_from_order(2, 15, 1))  # odd order

    def test_invalid_non_coprime_base(self):
        with self.assertRaises(ValueError):
            multiplicative_order(5, 15)

    def test_invalid_order(self):
        with self.assertRaises(ValueError):
            recover_factors_from_order(2, 15, 3)

    def test_step_budget(self):
        with self.assertRaises(TimeoutError):
            multiplicative_order(2, 15, max_steps=2)


if __name__ == "__main__":
    unittest.main()
