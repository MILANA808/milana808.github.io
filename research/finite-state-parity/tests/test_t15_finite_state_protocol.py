from __future__ import annotations
import hashlib, sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from t15_finite_state_protocol import (
    EXPECTED_COEFFICIENTS, all_edges, canonical_bytes, evaluate,
    independent_nullspace, make_training, rank, seeded_split, strict_json
)

class T15FiniteStateParityTests(unittest.TestCase):
    def setUp(self):
        self.seed = bytes(range(32))
        self.training = make_training(self.seed, "test-revision")
        self.rows = self.training["transition_delta_rows"]
        self.training_hash = hashlib.sha256(canonical_bytes(self.training)).hexdigest()
        self.candidate = {
            "schema": "aksi.t15-finite-state-discovery.v1",
            "feature_names": self.training["feature_names"],
            "coefficients": [str(x) for x in EXPECTED_COEFFICIENTS],
            "rank": 15, "nullity": 1, "training_sha256": self.training_hash
        }
    def test_training_has_unique_full_rank_candidate_and_no_holdout(self):
        self.assertEqual(len(self.rows), 15); self.assertEqual(rank(self.rows), 15)
        self.assertEqual(len(self.training["feature_names"]), 16)
        self.assertNotIn("holdout", self.training); self.assertNotIn("seed", self.training)
        self.assertEqual(independent_nullspace(self.rows), EXPECTED_COEFFICIENTS)
    def test_all_32_protocol_edges_split_into_15_training_and_17_holdout(self):
        training_edges, holdout_edges = seeded_split(self.seed)
        self.assertEqual(len(all_edges()), 32); self.assertEqual(len(training_edges), 15)
        self.assertEqual(len(holdout_edges), 17)
        self.assertFalse(set(training_edges) & set(holdout_edges))
        self.assertEqual(set(training_edges) | set(holdout_edges), set(all_edges()))
    def test_independent_evaluator_accepts_candidate_and_rejects_controls(self):
        report = evaluate(self.training, self.candidate, self.seed)
        self.assertTrue(report["accepted_on_finite_holdout"])
        self.assertEqual(report["holdout"]["holdout_transition_count"], 17)
        self.assertEqual(report["holdout"]["holdout_zero_residuals"], 17)
        self.assertTrue(report["negative_controls"]["mutated_parity_control_rejected"])
        self.assertTrue(report["negative_controls"]["all_ones_candidate_rejected"])
    def test_evaluator_rejects_tampered_candidate(self):
        bad = dict(self.candidate); bad["coefficients"] = ["1"] * 16
        with self.assertRaisesRegex(ValueError, "differs from the independent"):
            evaluate(self.training, bad, self.seed)
    def test_evaluator_rejects_wrong_training_binding(self):
        bad = dict(self.candidate); bad["training_sha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "not bound"):
            evaluate(self.training, bad, self.seed)
    def test_duplicate_json_keys_rejected(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON key"):
            strict_json(b'{"x":1,"x":2}')

if __name__ == "__main__": unittest.main()
