import copy
import itertools
import random
import unittest

from knapsack_certificate import (
    KnapsackInstance,
    solve_knapsack,
    verify_certificate,
)


def exhaustive_value(instance):
    best = 0
    n = len(instance.weights)
    for mask in range(1 << n):
        weight = value = 0
        for i in range(n):
            if mask & (1 << i):
                weight += instance.weights[i]
                value += instance.values[i]
        if weight <= instance.capacity:
            best = max(best, value)
    return best


class KnapsackCertificateTests(unittest.TestCase):
    def test_fixed_instance(self):
        instance = KnapsackInstance((2, 3, 4), (4, 5, 7), 5)
        certificate = solve_knapsack(instance)
        self.assertTrue(verify_certificate(instance, certificate))
        self.assertEqual(certificate["claimed_value"], 9)

    def test_seeded_small_instances_against_exhaustive_oracle(self):
        rng = random.Random(20261204)
        for _ in range(1000):
            n = rng.randrange(0, 9)
            weights = tuple(rng.randrange(1, 8) for _ in range(n))
            values = tuple(rng.randrange(0, 12) for _ in range(n))
            capacity = rng.randrange(0, 16)
            instance = KnapsackInstance(weights, values, capacity)
            certificate = solve_knapsack(instance)
            self.assertTrue(verify_certificate(instance, certificate))
            self.assertEqual(certificate["claimed_value"], exhaustive_value(instance))

    def test_rejects_tampered_dp_cell(self):
        instance = KnapsackInstance((1, 2), (3, 4), 3)
        certificate = solve_knapsack(instance)
        broken = copy.deepcopy(certificate)
        broken["table"][2][3] += 1
        self.assertFalse(verify_certificate(instance, broken))

    def test_rejects_tampered_witness(self):
        instance = KnapsackInstance((1, 2), (3, 4), 3)
        certificate = solve_knapsack(instance)
        broken = copy.deepcopy(certificate)
        broken["selected_indices"] = [0]
        self.assertFalse(verify_certificate(instance, broken))

    def test_rejects_infeasible_witness(self):
        instance = KnapsackInstance((2, 2), (5, 6), 2)
        certificate = solve_knapsack(instance)
        broken = copy.deepcopy(certificate)
        broken["selected_indices"] = [0, 1]
        self.assertFalse(verify_certificate(instance, broken))

    def test_rejects_bad_instance(self):
        with self.assertRaises(ValueError):
            KnapsackInstance((0,), (3,), 2).validate()


if __name__ == "__main__":
    unittest.main()
