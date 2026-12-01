#!/usr/bin/env python3
"""Differential checks against a mature JSON Schema Draft 2020-12 implementation."""
import copy
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from tools.evidence_lifecycle_verify import validate_evidence_record
from jsonschema import Draft202012Validator, FormatChecker

SCHEMA = json.loads((ROOT / "schemas/aksi-evidence-lifecycle-v1.schema.json").read_text(encoding="utf-8"))
FIXTURE = json.loads((ROOT / "schemas/fixtures/aksi-evidence-lifecycle-v1.example.json").read_text(encoding="utf-8"))


class Draft202012DifferentialTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        Draft202012Validator.check_schema(SCHEMA)
        cls.reference = Draft202012Validator(SCHEMA, format_checker=FormatChecker())

    def assert_agrees(self, record, label):
        reference_valid = self.reference.is_valid(record)
        aksi_valid = validate_evidence_record(record, SCHEMA)["valid"]
        self.assertEqual(aksi_valid, reference_valid, label)

    def test_valid_fixture(self):
        self.assert_agrees(copy.deepcopy(FIXTURE), "valid fixture")

    def test_record_id_max_length(self):
        record = copy.deepcopy(FIXTURE)
        record["record_id"] = "x" * 161
        self.assert_agrees(record, "record_id maxLength")

    def test_decision_min_items(self):
        record = copy.deepcopy(FIXTURE)
        record["decision"]["alternatives"] = []
        self.assert_agrees(record, "decision alternatives minItems")

    def test_unique_source_references(self):
        record = copy.deepcopy(FIXTURE)
        record["claims"][0]["source_ids"] = ["src-1", "src-1"]
        self.assert_agrees(record, "source_ids uniqueItems")

    def test_invalid_absolute_http_uri(self):
        record = copy.deepcopy(FIXTURE)
        record["sources"][0]["uri"] = "https://"
        self.assert_agrees(record, "absolute URI format")

    def test_datetime_requires_timezone(self):
        record = copy.deepcopy(FIXTURE)
        record["created_at"] = "2026-12-01T12:00:00"
        self.assert_agrees(record, "date-time format")


if __name__ == "__main__":
    unittest.main(verbosity=2)
