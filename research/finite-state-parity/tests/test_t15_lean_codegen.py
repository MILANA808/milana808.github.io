from __future__ import annotations
import hashlib, json, sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from t15_finite_state_protocol import canonical_bytes, independent_nullspace, make_training
from t15_generate_lean import generate

class T15LeanCodegenTests(unittest.TestCase):
    def setUp(self):
        self.training = make_training(bytes(range(32)), "codegen-test")
        self.training_bytes = canonical_bytes(self.training)
        self.coefficients = independent_nullspace(self.training["transition_delta_rows"])
        self.candidate = {
            "schema": "aksi.t15-finite-state-discovery.v1",
            "feature_names": self.training["feature_names"],
            "coefficients": [str(x) for x in self.coefficients],
            "rank": 15, "nullity": 1,
            "training_sha256": hashlib.sha256(self.training_bytes).hexdigest()
        }
        self.candidate_bytes = json.dumps(self.candidate).encode()

    def test_generates_generic_polynomial_from_candidate_coefficients(self):
        lean = generate(self.training_bytes, self.candidate_bytes)
        self.assertIn("def recoveredCoefficients", lean)
        self.assertIn("def featureValues", lean)
        self.assertIn("List.zipWith", lean)
        self.assertIn("theorem polynomial_zero_iff_invariant", lean)
        self.assertIn("theorem polynomial_sequence_preserves", lean)
        self.assertNotIn("expectedCoefficients", lean)
        self.assertNotIn("recovered_coefficients_match", lean)
        self.assertNotIn("EXPECTED_COEFFICIENTS", lean)
        self.assertIn("theorem recovered_coefficients_width", lean)
        self.assertIn("def trainingRowsHaveWidth", lean)
        self.assertIn("theorem training_rows_shape", lean)
        self.assertIn("theorem training_rows_annihilated", lean)
        self.assertIn("trainingArtifactSha256", lean)

    def test_rejects_candidate_from_another_training_artifact(self):
        bad = dict(self.candidate)
        bad["training_sha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "not bound"):
            generate(self.training_bytes, json.dumps(bad).encode())

    def test_rejects_candidate_that_is_not_the_exact_training_nullspace(self):
        bad = dict(self.candidate)
        bad["coefficients"] = ["1"] * 16
        with self.assertRaisesRegex(ValueError, "independently recomputed exact nullspace"):
            generate(self.training_bytes, json.dumps(bad).encode())

    def test_rejects_boolean_or_noncanonical_coefficient_values(self):
        bad = dict(self.candidate)
        bad["coefficients"] = [True] + [str(x) for x in self.coefficients[1:]]
        with self.assertRaisesRegex(ValueError, "Boolean values"):
            generate(self.training_bytes, json.dumps(bad).encode())

if __name__ == "__main__":
    unittest.main()
