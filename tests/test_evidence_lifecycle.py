#!/usr/bin/env python3
import copy
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
import sys

ROOT_FOR_IMPORT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_FOR_IMPORT))
from tools.evidence_lifecycle_verify import validate_evidence_record

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = json.loads((ROOT / "schemas/aksi-evidence-lifecycle-v1.schema.json").read_text(encoding="utf-8"))
FIXTURE = json.loads((ROOT / "schemas/fixtures/aksi-evidence-lifecycle-v1.example.json").read_text(encoding="utf-8"))


class EvidenceLifecycleVerifierTests(unittest.TestCase):
    def test_fixture_passes(self):
        self.assertTrue(validate_evidence_record(FIXTURE, SCHEMA)["valid"])

    def test_missing_required_field_fails(self):
        record = copy.deepcopy(FIXTURE)
        del record["subject"]["description"]
        self.assertFalse(validate_evidence_record(record, SCHEMA)["valid"])

    def test_unresolved_source_fails(self):
        record = copy.deepcopy(FIXTURE)
        record["claims"][0]["source_ids"] = ["missing-source"]
        result = validate_evidence_record(record, SCHEMA)
        self.assertTrue(any(x["code"] == "SOURCE_REF_UNRESOLVED" for x in result["semanticIssues"]))

    def test_duplicate_ids_fail(self):
        record = copy.deepcopy(FIXTURE)
        record["sources"].append(copy.deepcopy(record["sources"][0]))
        result = validate_evidence_record(record, SCHEMA)
        self.assertTrue(any(x["code"] == "DUPLICATE_ID" for x in result["semanticIssues"]))

    def test_unresolved_alternative_fails(self):
        record = copy.deepcopy(FIXTURE)
        record["decision"]["selected_alternative_id"] = "not-an-alternative"
        result = validate_evidence_record(record, SCHEMA)
        self.assertTrue(any(x["code"] == "ALTERNATIVE_REF_UNRESOLVED" for x in result["semanticIssues"]))

    def test_verified_claim_without_source_fails(self):
        record = copy.deepcopy(FIXTURE)
        record["claims"][0]["status"] = "verified"
        record["claims"][0]["source_ids"] = []
        result = validate_evidence_record(record, SCHEMA)
        self.assertTrue(any(x["code"] == "VERIFIED_WITHOUT_SOURCE" for x in result["semanticIssues"]))

    def test_duplicate_test_ids_fail(self):
        record = copy.deepcopy(FIXTURE)
        tests = record["hypotheses"][0]["tests"]
        tests.append(copy.deepcopy(tests[0]))
        result = validate_evidence_record(record, SCHEMA)
        self.assertTrue(any(x["code"] == "DUPLICATE_ID" and ".tests[1].id" in x["path"] for x in result["semanticIssues"]))

    def test_unknown_status_fails(self):
        record = copy.deepcopy(FIXTURE)
        record["hypotheses"][0]["status"] = "probably-true"
        result = validate_evidence_record(record, SCHEMA)
        self.assertTrue(any(x["code"] == "ENUM_MISMATCH" for x in result["schemaIssues"]))

    def assert_runtime_parity(self, record):
        python_result = validate_evidence_record(record, SCHEMA)
        with tempfile.NamedTemporaryFile("w", suffix=".json", encoding="utf-8") as handle:
            json.dump(record, handle, ensure_ascii=False)
            handle.flush()
            node = subprocess.run(
                ["node", str(ROOT / "tools/evidence-lifecycle-verifier.mjs"), handle.name],
                check=False, capture_output=True, text=True,
            )
        self.assertIn(node.returncode, (0, 1), node.stderr)
        javascript_result = json.loads(node.stdout)
        self.assertEqual(python_result["valid"], javascript_result["valid"])
        python_issues = sorted((x["code"], x["path"]) for group in ("schemaIssues", "semanticIssues") for x in python_result[group])
        javascript_issues = sorted((x["code"], x["path"]) for group in ("schemaIssues", "semanticIssues") for x in javascript_result[group])
        self.assertEqual(python_issues, javascript_issues)

    def test_cross_runtime_parity_for_valid_record(self):
        self.assert_runtime_parity(copy.deepcopy(FIXTURE))

    def test_max_length_is_enforced_by_both_runtimes(self):
        record = copy.deepcopy(FIXTURE)
        record["record_id"] = "x" * 161
        result = validate_evidence_record(record, SCHEMA)
        self.assertTrue(any(x["code"] == "STRING_TOO_LONG" for x in result["schemaIssues"]))
        self.assert_runtime_parity(record)

    def test_min_items_is_enforced_by_both_runtimes(self):
        record = copy.deepcopy(FIXTURE)
        record["decision"]["alternatives"] = []
        result = validate_evidence_record(record, SCHEMA)
        self.assertTrue(any(x["code"] == "ARRAY_TOO_SHORT" for x in result["schemaIssues"]))
        self.assert_runtime_parity(record)

    def test_unique_items_is_enforced_by_both_runtimes(self):
        record = copy.deepcopy(FIXTURE)
        record["claims"][0]["source_ids"] = ["src-1", "src-1"]
        result = validate_evidence_record(record, SCHEMA)
        self.assertTrue(any(x["code"] == "ARRAY_NOT_UNIQUE" for x in result["schemaIssues"]))
        self.assert_runtime_parity(record)


if __name__ == "__main__":
    unittest.main(verbosity=2)
