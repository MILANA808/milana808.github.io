import json
import os
import tempfile
import unittest

from sage.all import AA, PolynomialRing

from research.run_green28_scan import target_supports
from research.green28_factorization_lab import (
    _real_irreducible_factors,
    _partition_products,
    _coefficient_nonnegative,
    _nonnegative,
    _real_factorization_data,
    analyze_support,
    polynomial_from_support,
    x_QQ,
    search_all_supports,
)


class Green28FactorizationLabTests(unittest.TestCase):
    def test_known_binary_factorization(self):
        result = analyze_support([0, 1, 2, 3])
        self.assertEqual(result["status"], "NO_COUNTEREXAMPLE")
        self.assertGreaterEqual(result["nonnegative_factor_pairs"], 2)

    def test_irreducible_quadratic_target(self):
        result = analyze_support([0, 2])
        self.assertEqual(result["status"], "NO_COUNTEREXAMPLE")
        self.assertEqual(result["real_irreducible_factor_count_with_multiplicity"], 1)

    def test_real_factorization_handles_conjugates_and_multiplicity(self):
        ring = PolynomialRing(AA, "x")
        x = ring.gen()

        conjugate_target = x**4 + 1
        conjugate_factors = _real_irreducible_factors(conjugate_target)
        self.assertEqual(len(conjugate_factors), 2)
        self.assertEqual([factor.degree() for factor in conjugate_factors], [2, 2])

        repeated_target = (x**2 + 1)**2 * (x - 1)**2
        repeated_factors = _real_irreducible_factors(repeated_target)
        self.assertEqual(len(repeated_factors), 4)
        self.assertEqual(sorted(factor.degree() for factor in repeated_factors), [1, 1, 2, 2])

        product = ring.one()
        for factor in repeated_factors:
            product *= factor
        self.assertEqual(product, repeated_target)

    def test_empty_and_full_factor_partitions_do_not_rebuild_target(self):
        ring = PolynomialRing(AA, "x")
        x = ring.gen()
        target = x**4 + 1
        factors = _real_irreducible_factors(target)
        full_mask = (1 << len(factors)) - 1

        left, right = _partition_products(target, factors, 0)
        self.assertEqual(left, ring.one())
        self.assertEqual(right, target)

        left, right = _partition_products(target, factors, full_mask)
        self.assertEqual(left, target)
        self.assertEqual(right, ring.one())

    def test_certified_interval_sign_checks(self):
        self.assertTrue(_coefficient_nonnegative(AA(0)))
        self.assertTrue(_coefficient_nonnegative(AA(2).sqrt()))
        self.assertFalse(_coefficient_nonnegative(-AA(2).sqrt()))

        ring = PolynomialRing(AA, "x")
        x = ring.gen()
        self.assertTrue(_nonnegative(x**2 + 1))
        self.assertFalse(_nonnegative(x**2 - AA(2).sqrt()))

    def test_rational_factor_groups_preserve_exact_zero_coefficients(self):
        for support, rational_factor in (
            ([0, 1, 2, 3, 5, 6], x_QQ**5 + x_QQ**2 + 1),
            ([0, 1, 3, 4, 5, 6], x_QQ**5 + x_QQ**3 + 1),
        ):
            target_q, _ = polynomial_from_support(support)
            target = target_q.change_ring(AA)
            factors, groups = _real_factorization_data(target_q)
            group_mask = next(mask for mask, factor in groups
                              if factor == rational_factor)
            left, right = _partition_products(target, factors, group_mask, groups)
            self.assertEqual(left, rational_factor.change_ring(AA))
            self.assertEqual(left[1], 0)
            self.assertEqual(left * right, target)

    def test_common_monomial_shift_is_normalized(self):
        poly, shift = polynomial_from_support([4, 5, 7])
        x = poly.parent().gen()
        self.assertEqual(shift, 4)
        self.assertEqual(poly, x**3 + x + 1)

    def test_degree_scan_writes_complete_atomic_checkpoint(self):
        with tempfile.TemporaryDirectory() as directory:
            checkpoint = os.path.join(directory, "progress.json")
            result = search_all_supports(3, checkpoint_path=checkpoint)
            with open(checkpoint, encoding="utf-8") as handle:
                saved = json.load(handle)
        self.assertTrue(result["complete"])
        self.assertEqual(result["targets_examined"], 7)
        self.assertEqual(saved["status"], result["status"])
        self.assertTrue(saved["complete"])
        self.assertEqual(saved["expected_targets"], 7)
        self.assertEqual(saved["remaining_targets"], 0)
    def test_target_support_generator_covers_exact_degree_six_scope(self):
        supports = list(target_supports(6))
        self.assertEqual(len(supports), 63)
        self.assertEqual(len(set(supports)), 63)
        self.assertEqual(supports[0], (0, 1))
        self.assertEqual(supports[-1], (0, 1, 2, 3, 4, 5, 6))


    def test_target_support_generator_covers_exact_degree_eight_scope(self):
        supports = list(target_supports(8))
        self.assertEqual(len(supports), 255)
        self.assertEqual(len(set(supports)), 255)
        self.assertEqual(sum(1 for support in supports if max(support) == 8), 128)
        self.assertTrue(all(tuple(sorted(support)) == support for support in supports))
        self.assertEqual(supports[-1], tuple(range(9)))

    def test_degree_bound_counts_all_targets(self):
        result = search_all_supports(4)
        self.assertEqual(result["targets_examined"], 1 + 2 + 4 + 8)
        self.assertIn(result["status"], {"NO_COUNTEREXAMPLE_IN_BOUND", "COUNTEREXAMPLE_FOUND"})

    def test_invalid_support_is_rejected(self):
        with self.assertRaises(ValueError):
            analyze_support([0, 1, 1])
        with self.assertRaises(ValueError):
            analyze_support([0, -1])


if __name__ == "__main__":
    unittest.main()
