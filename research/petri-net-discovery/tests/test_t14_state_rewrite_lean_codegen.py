from __future__ import annotations

import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from t14_generate_state_rewrite_lean import generate_lean, strict_json


SPEC = {
    "schema": "aksi.t14-state-rewrite-spec.v1",
    "semantic_family": "integer-pair reversible rewrite system",
    "state_arity": 2,
    "feature_names": ["x", "y", "x^2", "x*y", "y^2"],
    "reference_invariant_coefficients": ["0", "0", "1", "0", "1"],
    "moves": [
        {"name": "flip-x", "lean_constructor": "flipX",
         "outputs": [{"source": 0, "sign": -1}, {"source": 1, "sign": 1}]},
        {"name": "flip-y", "lean_constructor": "flipY",
         "outputs": [{"source": 0, "sign": 1}, {"source": 1, "sign": -1}]},
        {"name": "swap", "lean_constructor": "swap",
         "outputs": [{"source": 1, "sign": 1}, {"source": 0, "sign": 1}]},
    ],
}


def canonical_json(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def make_certificate(spec_bytes, **updates):
    spec = json.loads(spec_bytes.decode("utf-8"))
    certificate = {
        "schema": "aksi.t14-state-rewrite-certificate.v1",
        "semantic_family": spec["semantic_family"],
        "spec_sha256": hashlib.sha256(spec_bytes).hexdigest(),
        "feature_names": spec["feature_names"],
        "coefficients": spec["reference_invariant_coefficients"],
        "training_rank": 4,
        "training_nullity": 1,
        "holdout_transition_count": 48,
        "holdout_passed": True,
        "holdout_zero_residuals": 48,
        "holdout_overlap_absent": True,
        "mutation_rejected": True,
        "linear_control_rejected": True,
        "runtime_examples": [
            {"move": move["name"], "before": state,
             "after": [output["sign"] * state[output["source"]] for output in move["outputs"]]}
            for state in [[11, 23], [13, 29], [17, 31], [19, 37], [23, 41], [29, 43], [31, 47], [37, 53],
                          [41, 59], [43, 61], [47, 67], [53, 71], [59, 73], [61, 79], [67, 83], [71, 89]]
            for move in spec["moves"]
        ],
    }
    certificate.update(updates)
    certificate["certificate_sha256"] = hashlib.sha256(canonical_json(certificate)).hexdigest()
    return certificate


class StateRewriteLeanCodegenTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.spec_path = self.root / "spec.json"
        self.certificate_path = self.root / "certificate.json"
        self.spec_bytes = json.dumps(SPEC, indent=2).encode("utf-8") + b"\n"
        self.spec_path.write_bytes(self.spec_bytes)
        self.write_certificate(make_certificate(self.spec_bytes))

    def tearDown(self):
        self.temp.cleanup()

    def write_certificate(self, certificate):
        self.certificate_path.write_text(json.dumps(certificate, indent=2), encoding="utf-8")

    def test_duplicate_json_keys_rejected_in_spec_and_certificate(self):
        for raw in (b'{"x":1,"x":2}', b'{"x":1,"\\u0078":2}', b'{"a":[{"x":1,"x":2}]}'):
            with self.assertRaisesRegex(ValueError, "duplicate JSON key"):
                strict_json(raw)
        self.spec_path.write_bytes(b'{"schema":1,"schema":2}')
        with self.assertRaisesRegex(ValueError, "duplicate JSON key"):
            generate_lean(self.certificate_path, self.spec_path)
        self.spec_path.write_bytes(self.spec_bytes)
        self.certificate_path.write_bytes(b'{"schema":1,"schema":2}')
        with self.assertRaisesRegex(ValueError, "duplicate JSON key"):
            generate_lean(self.certificate_path, self.spec_path)

    def test_valid_certificate_generates_lean_from_shared_move_spec(self):
        lean, metadata = generate_lean(self.certificate_path, self.spec_path)
        self.assertIn("| .flipX, (x, y) => ((-x), y)", lean)
        self.assertIn("| .flipY, (x, y) => (x, (-y))", lean)
        self.assertIn("| .swap, (x, y) => (y, x)", lean)
        self.assertIn("discoveredCertificate state", lean)
        self.assertIn("theorem runtime_transition_examples_match", lean)
        self.assertIn("#print axioms runtime_transition_examples_match", lean)
        self.assertEqual(metadata["runtime_example_count"], 48)
        self.assertEqual(metadata["spec_sha256"], hashlib.sha256(self.spec_bytes).hexdigest())

    def test_rejects_certificate_payload_tampering(self):
        certificate = json.loads(self.certificate_path.read_text(encoding="utf-8"))
        certificate["coefficients"][2] = "2"
        self.write_certificate(certificate)
        with self.assertRaisesRegex(ValueError, "certificate SHA-256"):
            generate_lean(self.certificate_path, self.spec_path)

    def test_rejects_rehashed_candidate_that_disagrees_with_reference(self):
        certificate = make_certificate(self.spec_bytes, coefficients=["0", "0", "2", "0", "1"])
        self.write_certificate(certificate)
        with self.assertRaisesRegex(ValueError, "do not match the spec"):
            generate_lean(self.certificate_path, self.spec_path)

    def test_rejects_spec_tampering_after_certificate_creation(self):
        changed = json.loads(self.spec_path.read_text(encoding="utf-8"))
        changed["moves"][0]["outputs"][0]["sign"] = 1
        self.spec_path.write_text(json.dumps(changed, indent=2) + "\n", encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "does not bind"):
            generate_lean(self.certificate_path, self.spec_path)

    def test_rejects_rehashed_certificate_with_wrong_feature_order(self):
        certificate = make_certificate(self.spec_bytes, feature_names=["y", "x", "x^2", "x*y", "y^2"])
        self.write_certificate(certificate)
        with self.assertRaisesRegex(ValueError, "feature names"):
            generate_lean(self.certificate_path, self.spec_path)

    def test_rejects_invalid_move_source_in_spec(self):
        changed = json.loads(self.spec_path.read_text(encoding="utf-8"))
        changed["moves"][0]["outputs"][0]["source"] = 2
        changed_bytes = json.dumps(changed, indent=2).encode("utf-8") + b"\n"
        certificate = make_certificate(self.spec_bytes)
        self.spec_path.write_bytes(changed_bytes)
        self.write_certificate(certificate)
        with self.assertRaisesRegex(ValueError, "signed coordinate indices"):
            generate_lean(self.certificate_path, self.spec_path)

    def test_rejects_failed_holdout_gate(self):
        certificate = make_certificate(self.spec_bytes, holdout_zero_residuals=47)
        self.write_certificate(certificate)
        with self.assertRaisesRegex(ValueError, "zero residual"):
            generate_lean(self.certificate_path, self.spec_path)


if __name__ == "__main__":
    unittest.main()

    def test_rejects_rehashed_certificate_with_tampered_runtime_transition(self):
        certificate = make_certificate(self.spec_bytes)
        certificate["runtime_examples"][0]["after"][0] += 1
        certificate["certificate_sha256"] = hashlib.sha256(
            canonical_json({k: v for k, v in certificate.items() if k != "certificate_sha256"})
        ).hexdigest()
        self.write_certificate(certificate)
        with self.assertRaisesRegex(ValueError, "runtime example disagrees"):
            generate_lean(self.certificate_path, self.spec_path)
