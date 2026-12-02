"""Direct soundness checks for the production signed-residue pruning predicate.

For every tested prefix, a rejected node must have no exact bounded suffix
completion to either signed target. Passing the filter is only a necessary
condition and is not required to imply existence of an integer completion.
"""
import itertools
import random
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from bounded_coefficient_search import (
    build_suffix_residue_tables,
    residue_can_reach_signed_target,
)


MODULI = (2, 3, 5, 7, 11)


def make_active_checks(tables, moduli, dimension):
    return {
        index: tuple(
            (modulus, tables[modulus][index])
            for modulus in moduli
            if len(tables[modulus][index]) < modulus
        )
        for index in range(dimension + 1)
    }


def exact_signed_completion_exists(prefix_sum, suffix_weights, radius, scale):
    for suffix_coefficients in itertools.product(
        range(-radius, radius + 1), repeat=len(suffix_weights)
    ):
        final_sum = prefix_sum + sum(
            coefficient * weight
            for coefficient, weight in zip(suffix_coefficients, suffix_weights)
        )
        if final_sum == scale or final_sum == -scale:
            return True
    return False


class SignedResiduePruningSoundnessTests(unittest.TestCase):
    def assert_rejections_are_sound(self, weights, radius, scales):
        tables = build_suffix_residue_tables(weights, radius, MODULI)
        active = make_active_checks(tables, MODULI, len(weights))
        for depth in range(len(weights) + 1):
            prefix_weights = weights[:depth]
            suffix_weights = weights[depth:]
            for prefix_coefficients in itertools.product(
                range(-radius, radius + 1), repeat=depth
            ):
                partial = sum(
                    coefficient * weight
                    for coefficient, weight in zip(prefix_coefficients, prefix_weights)
                )
                for scale in scales:
                    survives = residue_can_reach_signed_target(
                        depth, partial, scale, active
                    )
                    if not survives:
                        self.assertFalse(
                            exact_signed_completion_exists(
                                partial, suffix_weights, radius, scale
                            ),
                            msg=(weights, radius, depth, prefix_coefficients, scale),
                        )

    def test_signed_sign_coherence_counterexample(self):
        weights = (19, 1, 35)
        radius = 1
        tables = build_suffix_residue_tables(weights, radius, MODULI)
        active = make_active_checks(tables, MODULI, len(weights))
        # Prefix coefficient -1 gives partial=-19. The positive and negative
        # targets fail at different moduli; neither has a real suffix witness.
        self.assertFalse(residue_can_reach_signed_target(1, -19, 3, active))
        self.assertFalse(exact_signed_completion_exists(-19, weights[1:], 1, 3))

    def test_all_prefixes_against_exhaustive_suffixes(self):
        rng = random.Random(2026120203)
        for case in range(120):
            dimension = rng.randint(0, 5)
            weights = tuple(rng.randint(-12, 12) for _ in range(dimension))
            radius = rng.randint(0, 2)
            scales = (1, rng.randint(2, 9), rng.randint(10, 20))
            with self.subTest(case=case, weights=weights, radius=radius):
                self.assert_rejections_are_sound(weights, radius, scales)

    def test_exhaustive_small_weight_spaces(self):
        # Exhaust every weight vector in [-3, 3]^d for d <= 3,
        # every radius in {0, 1, 2}, every prefix, and targets 1..4.
        for dimension in range(4):
            for weights in itertools.product(range(-3, 4), repeat=dimension):
                for radius in range(3):
                    tables = build_suffix_residue_tables(weights, radius, MODULI)
                    active = make_active_checks(tables, MODULI, dimension)
                    for depth in range(dimension + 1):
                        suffix_weights = weights[depth:]
                        prefix_weights = weights[:depth]
                        for prefix_coefficients in itertools.product(
                            range(-radius, radius + 1), repeat=depth
                        ):
                            partial = sum(
                                coefficient * weight
                                for coefficient, weight in zip(
                                    prefix_coefficients, prefix_weights
                                )
                            )
                            for scale in range(1, 5):
                                survives = residue_can_reach_signed_target(
                                    depth, partial, scale, active
                                )
                                if not survives:
                                    self.assertFalse(
                                        exact_signed_completion_exists(
                                            partial, suffix_weights, radius, scale
                                        ),
                                        msg=(
                                            weights, radius, depth,
                                            prefix_coefficients, scale
                                        ),
                                    )


if __name__ == "__main__":
    unittest.main()
