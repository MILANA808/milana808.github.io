from __future__ import annotations
import hashlib, json, sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from t15_finite_state_protocol import EXPECTED_COEFFICIENTS, canonical_bytes, make_training
from t15_generate_lean import generate

class T15LeanCodegenTests(unittest.TestCase):
    def setUp(self):
        self.training = make_training(bytes(range(32)), "codegen-test")
        self.training_bytes = canonical_bytes(self.training)
        self.candidate = {
            "schema": "aksi.t15-finite-state-discovery.v1",
            "feature_names": self.training["feature_names"],
            "coefficients": [str(x) for x in EXPECTED_COEFFICIENTS],
            "rank": 15, "nullity": 1,
            "training_sha256": hashlib.sha256(self.training_bytes).hexdigest()
        }
        self.candidate_bytes = json.dumps(self.candidate).encode()
    def test_generates_lean_with_recovered_coefficients_and_preservation_theorems(self):
        lean = generate(self.training_bytes, self.candidate_bytes)
        self.assertIn("def recoveredCoefficients", lean)
        self.assertIn("theorem recovered_coefficients_match", lean)
        self.assertIn("theorem polynomial_zero_iff_invariant", lean)
        self.assertIn("simp [invariant, parityData, bitNat, bitInt, discoveredPolynomial]", lean)
        self.assertNotIn("<;> decide", lean)
        self.assertIn("theorem polynomial_sequence_preserves", lean)
        self.assertIn("#print axioms polynomial_sequence_preserves", lean)
    def test_rejects_candidate_from_another_training_artifact(self):
        bad = dict(self.candidate); bad["training_sha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "not bound"):
            generate(self.training_bytes, json.dumps(bad).encode())
    def test_rejects_wrong_recovered_coefficients(self):
        bad = dict(self.candidate); bad["coefficients"] = ["1"] * 16
        with self.assertRaisesRegex(ValueError, "do not match"):
            generate(self.training_bytes, json.dumps(bad).encode())

if __name__ == "__main__": unittest.main()
