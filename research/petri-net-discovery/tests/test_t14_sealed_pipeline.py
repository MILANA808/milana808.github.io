from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from t14_prepare_training import make_training
from t14_independent_evaluator import derive_unique_nullspace, evaluate, signature


class T14SealedPipelineTests(unittest.TestCase):
    def setUp(self):
        self.weights = [2, 3, 5, 7, 11]
        self.training = make_training(self.weights, "test-revision")
        self.candidate = derive_unique_nullspace(
            self.training["transition_deltas"], len(self.training["feature_names"])
        )
        self.seed = bytes(range(32))

    def test_training_artifact_does_not_disclose_weights(self):
        self.assertNotIn("weights", self.training)
        self.assertEqual(self.training["weight_commitment_sha256"] != "", True)
        self.assertEqual(self.candidate, self.weights)

    def test_independent_evaluator_accepts_candidate_on_post_discovery_holdout(self):
        candidate_report = {
            "schema": "aksi.t14-petri-discovery-report.v1",
            "feature_names": self.training["feature_names"],
            "coefficients": [str(value) for value in self.candidate],
            "training_sha256": __import__("hashlib").sha256(
                (__import__("json").dumps(self.training, sort_keys=True, indent=2) + "\n").encode()
            ).hexdigest()
        }
        report = evaluate(self.training, candidate_report, self.seed, holdout_count=16)
        self.assertTrue(report["accepted_on_finite_holdout"])
        self.assertEqual(report["holdout"]["network_a_transition_count"], 16)
        self.assertEqual(report["holdout"]["network_b_transition_count"], 16)
        self.assertTrue(report["holdout"]["generated_after_discovery"])
        self.assertTrue(report["holdout"]["network_a_passed"])
        self.assertTrue(report["holdout"]["network_b_passed"])
        self.assertTrue(report["holdout"]["canonical_petri_firing_sequence_enabled_a"])
        self.assertTrue(report["holdout"]["canonical_petri_firing_sequence_enabled_b"])

    def test_mutated_and_trivial_candidates_are_rejected(self):
        candidate_report = {
            "schema": "aksi.t14-petri-discovery-report.v1",
            "feature_names": self.training["feature_names"],
            "coefficients": [str(value) for value in self.candidate],
            "training_sha256": __import__("hashlib").sha256(
                (__import__("json").dumps(self.training, sort_keys=True, indent=2) + "\n").encode()
            ).hexdigest()
        }
        report = evaluate(self.training, candidate_report, self.seed, holdout_count=8)
        self.assertTrue(report["negative_controls"]["mutated_transition_rejected"])
        self.assertNotEqual(report["negative_controls"]["mutated_transition_residual"], "0")
        self.assertTrue(report["negative_controls"]["unweighted_candidate_rejected"])

    def test_wrong_candidate_is_rejected_before_holdout(self):
        candidate_report = {
            "schema": "aksi.t14-petri-discovery-report.v1",
            "feature_names": self.training["feature_names"],
            "coefficients": ["1"] * len(self.weights),
            "training_sha256": __import__("hashlib").sha256(
                (__import__("json").dumps(self.training, sort_keys=True, indent=2) + "\n").encode()
            ).hexdigest()
        }
        with self.assertRaisesRegex(ValueError, "does not match"):
            evaluate(self.training, candidate_report, self.seed, holdout_count=8)

    def test_training_commitment_detects_tampering(self):
        altered = dict(self.training)
        altered["weight_commitment_sha256"] = "0" * 64
        candidate_report = {
            "schema": "aksi.t14-petri-discovery-report.v1",
            "feature_names": altered["feature_names"],
            "coefficients": [str(value) for value in self.candidate],
            "training_sha256": __import__("hashlib").sha256(
                (__import__("json").dumps(altered, sort_keys=True, indent=2) + "\n").encode()
            ).hexdigest()
        }
        with self.assertRaisesRegex(ValueError, "commitment"):
            evaluate(altered, candidate_report, self.seed, holdout_count=8)


if __name__ == "__main__":
    unittest.main()
