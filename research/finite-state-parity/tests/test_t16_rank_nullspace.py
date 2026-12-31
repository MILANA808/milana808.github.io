from __future__ import annotations
import hashlib, json, sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from t15_finite_state_protocol import canonical_bytes, independent_nullspace, make_training
from t16_generate_lean import build_witness, generate, validate_witness

class T16RankNullspaceTests(unittest.TestCase):
    def setUp(self):
        self.training = make_training(bytes(range(32)), "t16-codegen-test")
        self.rows = self.training["transition_delta_rows"]
        self.training_bytes = canonical_bytes(self.training)
        self.coefficients = independent_nullspace(self.rows)
        self.candidate = {
            "schema": "aksi.t15-finite-state-discovery.v1",
            "feature_names": self.training["feature_names"],
            "coefficients": [str(x) for x in self.coefficients],
            "rank": 15, "nullity": 1,
            "training_sha256": hashlib.sha256(self.training_bytes).hexdigest()
        }
        self.candidate_bytes = json.dumps(self.candidate).encode()

    def test_scaled_inverse_is_exact_left_inverse(self):
        scale, witness = build_witness(self.rows)
        validate_witness(self.rows, self.coefficients, scale, witness)
        self.assertGreater(scale, 0)
        self.assertEqual(len(witness), 15)
        self.assertTrue(all(len(row) == 15 for row in witness))

    def test_rejects_tampered_inverse_witness(self):
        scale, witness = build_witness(self.rows)
        witness[0][0] += 1
        with self.assertRaisesRegex(ValueError, "left-inverse identity fails"):
            validate_witness(self.rows, self.coefficients, scale, witness)

    def test_rejects_wrong_candidate_first_column_relation(self):
        scale, witness = build_witness(self.rows)
        bad = list(self.coefficients)
        bad[1] += 1
        with self.assertRaisesRegex(ValueError, "first-column relation"):
            validate_witness(self.rows, bad, scale, witness)

    def test_rejects_zero_scale_and_wrong_shape(self):
        scale, witness = build_witness(self.rows)
        with self.assertRaisesRegex(ValueError, "positive"):
            validate_witness(self.rows, self.coefficients, 0, witness)
        with self.assertRaisesRegex(ValueError, "15x15"):
            validate_witness(self.rows, self.coefficients, scale, witness[:14])

    def test_generates_lean_rank_and_nullspace_theorems(self):
        lean, report = generate(self.training_bytes, self.candidate_bytes)
        self.assertIn("theorem pivot_minor_left_inverse", lean)
        self.assertIn("theorem nullspace_unique_up_to_candidate", lean)
        self.assertIn("theorem nullspace_vectors_are_scalar_multiples", lean)
        self.assertIn("theorem candidate_annihilates_training_rows", lean)
        self.assertEqual(report["identity"], "B * A[:,1..15] = inverse_scale * I")
        self.assertEqual(report["training_sha256"], self.candidate["training_sha256"])

    def test_rejects_candidate_from_another_training_artifact(self):
        bad = dict(self.candidate)
        bad["training_sha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "not bound"):
            generate(self.training_bytes, json.dumps(bad).encode())

if __name__ == "__main__":
    unittest.main()
