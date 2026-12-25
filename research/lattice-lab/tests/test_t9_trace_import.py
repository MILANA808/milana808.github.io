from __future__ import annotations

import copy
import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))

from python_execution_trace import capture_execution
from python_trace_to_lean import render_lean, strict_load

SOLVER = HERE / "signed_sum_solver.py"


class T9LeanExportTests(unittest.TestCase):
    def setUp(self):
        self.trace = capture_execution(SOLVER, [1, 2], 1, 3,
                                       source_revision="t9-test-source-revision")

    def test_exports_observed_states_as_data_only(self):
        source = render_lean(self.trace, SOLVER)
        self.assertIn("def t9ImportedPythonDFSStates : List PythonDFSState", source)
        self.assertIn("not a proof", source)
        self.assertIn(self.trace["source"]["sha256"], source)
        self.assertIn(self.trace["trace_sha256"], source)

    def test_duplicate_json_keys_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "duplicate.json"
            p.write_text('{"schema":"one","schema":"two"}', encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "duplicate JSON key"):
                strict_load(p)

    def test_decimal_numbers_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "decimal.json"
            p.write_text('{"n":1.0}', encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "decimal JSON number"):
                strict_load(p)

    def test_unknown_top_level_field_rejected(self):
        trace = dict(self.trace)
        trace["surprise"] = True
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "unknown.json"
            p.write_text(json.dumps(trace), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "unknown top-level"):
                strict_load(p)

    def test_bad_trace_digest_rejected(self):
        trace = dict(self.trace)
        trace["trace_sha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "digest mismatch"):
            render_lean(trace, SOLVER)

    @staticmethod
    def reseal(trace):
        body = dict(trace)
        body.pop("trace_sha256", None)
        trace["trace_sha256"] = hashlib.sha256(
            json.dumps(body, sort_keys=True, separators=(",", ":"),
                       ensure_ascii=True).encode("ascii")
        ).hexdigest()
        return trace

    def test_boolean_event_sequence_rejected(self):
        trace = self.reseal(copy.deepcopy(self.trace))
        trace["events"][1]["seq"] = True
        self.reseal(trace)
        with self.assertRaisesRegex(ValueError, "exact contiguous integers"):
            render_lean(trace, SOLVER)

    def test_unknown_event_payload_field_rejected(self):
        trace = self.reseal(copy.deepcopy(self.trace))
        query = next(e for e in trace["events"] if e["kind"] == "viability_query")
        query["payload"]["unexpected"] = 0
        self.reseal(trace)
        with self.assertRaisesRegex(ValueError, "viability_query payload"):
            render_lean(trace, SOLVER)

    def test_source_mismatch_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            other = Path(tmp) / SOLVER.name
            other.write_text(SOLVER.read_text(encoding="utf-8") + "\n# changed\n",
                             encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "source SHA-256 mismatch"):
                render_lean(self.trace, other)


if __name__ == "__main__":
    unittest.main()
