import itertools
import random
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from sharded_bounded_search import enumerate_sharded_signed_targets


def exhaustive(weights, radius, target):
    return tuple(sorted(
        coeffs
        for coeffs in itertools.product(range(-radius, radius + 1), repeat=len(weights))
        if abs(sum(c * w for c, w in zip(coeffs, weights))) == target
    ))


class ShardedEnumeratorTests(unittest.TestCase):
    def test_signed_negative_zero_positive_weights(self):
        cases = [
            ((-7, 0, 3), 1, 4),
            ((0, 0, 0), 2, 1),
            ((-2, 5, -9, 1), 2, 7),
            ((11,), 1, 11),
            ((11,), 1, 10),
        ]
        for weights, radius, target in cases:
            with self.subTest(weights=weights, radius=radius, target=target):
                result = enumerate_sharded_signed_targets(
                    weights, radius, target, node_count=3, lanes_per_node=2
                )
                self.assertEqual(
                    result["coefficient_tuples"],
                    exhaustive(weights, radius, target),
                )
                self.assertTrue(result["enumeration_complete_within_box"])
                self.assertEqual(result["execution_mode"],
                    "sequential host-CPU simulation of logical lanes; no physical GPU")

    def test_lane_count_does_not_change_results(self):
        rng = random.Random(20261202)
        for case in range(80):
            dimension = rng.randint(1, 5)
            radius = rng.randint(0, 2)
            weights = tuple(rng.randint(-12, 12) for _ in range(dimension))
            target = rng.randint(1, 20)
            expected = exhaustive(weights, radius, target)
            for nodes, lanes in ((1, 1), (2, 2), (3, 4), (12, 4), (16, 4)):
                with self.subTest(case=case, nodes=nodes, lanes=lanes):
                    result = enumerate_sharded_signed_targets(
                        weights, radius, target,
                        node_count=nodes, lanes_per_node=lanes,
                    )
                    self.assertEqual(result["coefficient_tuples"], expected)

    def test_shards_partition_first_coordinate_exactly(self):
        for radius in range(4):
            result = enumerate_sharded_signed_targets(
                (0, 3, -5), radius, 2, node_count=2, lanes_per_node=2
            )
            shard_coefficients = [c for c, _ in result["shards"]]
            self.assertEqual(shard_coefficients, list(range(-radius, radius + 1)))
            self.assertEqual(len(shard_coefficients), len(set(shard_coefficients)))
            self.assertEqual(sum(result["shards_per_lane"]), 2 * radius + 1)

    def test_empty_dimension_has_no_nonzero_signed_target(self):
        result = enumerate_sharded_signed_targets((), 2, 1)
        self.assertEqual(result["coefficient_tuples"], ())
        self.assertEqual(result["combinations_including_all"], 1)

    def test_budget_preflight_uses_full_cartesian_box(self):
        with self.assertRaisesRegex(ValueError, "requires 125 combinations"):
            enumerate_sharded_signed_targets((1, 2, 3), 2, 1, max_combinations=124)

    def test_invalid_integer_inputs_are_rejected(self):
        with self.assertRaises(TypeError):
            enumerate_sharded_signed_targets((1, True), 1, 1)
        with self.assertRaises(TypeError):
            enumerate_sharded_signed_targets((1,), True, 1)
        with self.assertRaises(ValueError):
            enumerate_sharded_signed_targets((1,), 1, 0)
        with self.assertRaises(ValueError):
            enumerate_sharded_signed_targets((1,), 1, 1, node_count=0)


if __name__ == "__main__":
    unittest.main()
