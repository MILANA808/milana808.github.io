#!/usr/bin/env python3
"""Differential checks against a mature JSON Schema Draft 2020-12 implementation."""
import copy
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from tools.evidence_lifecycle_verify import validate_evidence_record, validate_against_schema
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

    def assert_unique_items_runtime_parity(self, value, label):
        schema = {"type": "array", "uniqueItems": True}
        python_issues = validate_against_schema(value, schema)
        script = """
import { validateAgainstSchema } from './tools/evidence-lifecycle-verifier.mjs';
let input = '';
for await (const chunk of process.stdin) input += chunk;
const { value, schema } = JSON.parse(input);
process.stdout.write(JSON.stringify(validateAgainstSchema(value, schema)));
"""
        node = __import__("subprocess").run(
            ["node", "--input-type=module", "-e", script],
            input=json.dumps({"value": value, "schema": schema}),
            capture_output=True, text=True, check=True,
        )
        javascript_issues = json.loads(node.stdout)
        self.assertEqual(
            sorted(issue["code"] for issue in python_issues),
            sorted(issue["code"] for issue in javascript_issues),
            label,
        )
        self.assertTrue(any(issue["code"] == "ARRAY_NOT_UNIQUE" for issue in python_issues), label)

    def test_unique_items_objects_ignore_member_order(self):
        self.assert_unique_items_runtime_parity(
            [{"a": 1, "b": 2}, {"b": 2, "a": 1}],
            "object member order must not affect JSON equality",
        )

    def test_unique_items_integer_and_float_are_equal(self):
        self.assert_unique_items_runtime_parity(
            [1, 1.0],
            "JSON integer and floating-point representations of the same number are equal",
        )

    def test_unknown_schema_keyword_is_rejected_in_both_runtimes(self):
        schema = {"type": "string", "minContains": 1}
        python_issues = validate_against_schema("value", schema)
        script = """
import { validateAgainstSchema } from './tools/evidence-lifecycle-verifier.mjs';
let input = '';
for await (const chunk of process.stdin) input += chunk;
const { value, schema } = JSON.parse(input);
process.stdout.write(JSON.stringify(validateAgainstSchema(value, schema)));
"""
        node = __import__("subprocess").run(
            ["node", "--input-type=module", "-e", script],
            input=json.dumps({"value": "value", "schema": schema}),
            capture_output=True, text=True, check=True,
        )
        javascript_issues = json.loads(node.stdout)
        self.assertEqual(
            sorted(issue["code"] for issue in python_issues),
            sorted(issue["code"] for issue in javascript_issues),
        )
        self.assertTrue(any(issue["code"] == "UNSUPPORTED_SCHEMA_KEYWORD" for issue in python_issues))

    def test_active_schema_uses_only_declared_keywords(self):
        supported = {
            "$ref", "$schema", "$id", "title", "description", "$defs", "const", "enum",
            "type", "minLength", "maxLength", "pattern", "format", "minItems", "maxItems",
            "uniqueItems", "items", "required", "properties", "additionalProperties",
        }
        unknown = set()
        def visit(node):
            for key, value in node.items():
                if key not in supported:
                    unknown.add(key)
                if key in ("properties", "$defs") and isinstance(value, dict):
                    for child in value.values():
                        visit(child)
                elif key == "items" and isinstance(value, dict):
                    visit(value)
        visit(SCHEMA)
        self.assertEqual(unknown, set(), "Active schema contains keywords outside the declared validator support matrix")


if __name__ == "__main__":
    unittest.main(verbosity=2)
