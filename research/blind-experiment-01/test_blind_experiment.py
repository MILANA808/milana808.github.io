import random
import unittest

from blind_experiment import (
    discovery_payload,
    dot,
    evaluate_result,
    exact_rank,
    generate_trial,
    kernel_basis,
    normalize,
)


class BlindExperimentTests(unittest.TestCase):
    def test_kernel_basis_is_exact(self):
        invariant = [3, -5, 7, 1]
        basis = kernel_basis(invariant)
        self.assertEqual(len(basis), 3)
        self.assertEqual(exact_rank(basis), 3)
        self.assertTrue(all(dot(invariant, row) == 0 for row in basis))

    def test_generated_task_has_full_rank_training_and_hidden_holdout(self):
        trial = generate_trial(random.Random(20261225))
        self.assertEqual(exact_rank(trial["training_rows"]), 3)
        self.assertTrue(all(dot(trial["expected"], row) == 0 for row in trial["training_rows"]))
        self.assertTrue(all(dot(trial["expected"], row) == 0 for row in trial["holdout_rows"]))
        self.assertNotEqual(dot(trial["expected"], trial["mutant"]), 0)

    def test_discovery_payload_contains_training_only(self):
        trial = generate_trial(random.Random(17))
        payload = discovery_payload([trial] * 5)
        encoded = str(payload)
        self.assertNotIn("expected", encoded)
        self.assertNotIn("holdout_rows", encoded)
        self.assertNotIn("mutant", encoded)
        self.assertNotIn("seed", encoded)

    def test_evaluator_accepts_exact_candidate_and_hidden_holdout(self):
        trial = generate_trial(random.Random(1234))
        result = {
            "rank": 3,
            "nullity": 1,
            "candidates": [[str(value) for value in trial["expected"]]],
        }
        checked = evaluate_result(result, trial)
        self.assertEqual(checked["discovered_coefficients"], normalize(trial["expected"]))
        self.assertEqual(checked["hidden_holdout_passed"], 100)
        self.assertTrue(checked["negative_control_rejected"])

    def test_evaluator_rejects_wrong_candidate(self):
        trial = generate_trial(random.Random(1234))
        result = {"rank": 3, "nullity": 1, "candidates": [["1", "1", "1", "1"]]}
        with self.assertRaises(ValueError):
            evaluate_result(result, trial)


if __name__ == "__main__":
    unittest.main()
