from __future__ import annotations

import copy
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))

from python_execution_trace import capture_execution
from python_dfs_feature_extractor import FEATURE_NAMES, extract_feature_matrix

SOLVER = HERE / "signed_sum_solver.py"


class PythonDFSFeatureExtractorTests(unittest.TestCase):
    def make_trace(self, weights=(1, 2), radius=1, scale=3):
        return capture_execution(SOLVER, weights, radius, scale,
                                 source_revision="t13-feature-extractor-test")

    def test_extracts_only_verified_loop_states_with_provenance(self):
        trace = self.make_trace()
        matrix = extract_feature_matrix(trace, SOLVER)
        self.assertEqual(matrix["feature_names"], list(FEATURE_NAMES))
        self.assertEqual(len(matrix["rows"]), matrix["trace_validation"]["loop_states"])
        self.assertEqual(len(matrix["rows"]), len(matrix["provenance"]))
        self.assertTrue(matrix["rows"])
        self.assertEqual(matrix["scope"], "verified-observed-loop-states-only")
        for index, provenance in enumerate(matrix["provenance"]):
            self.assertEqual(provenance["row_index"], index)
            self.assertEqual(provenance["event_kind"], "loop_state")
            self.assertEqual(provenance["features"]["partial_sum"]["kind"], "observed")
            self.assertEqual(provenance["features"]["path_sum"]["kind"], "derived")

    def test_partial_sum_matches_provenance_derived_path_sum(self):
        trace = self.make_trace()
        matrix = extract_feature_matrix(trace, SOLVER)
        partial = matrix["feature_names"].index("partial_sum")
        path_sum = matrix["feature_names"].index("path_sum")
        self.assertTrue(all(row[partial] == row[path_sum] for row in matrix["rows"]))

    def test_root_exhaustion_is_reported_without_fabricated_state(self):
        trace = capture_execution(SOLVER, [4, 10], 1, 2, moduli=(),
                                  source_revision="t13-empty-stack-test")
        matrix = extract_feature_matrix(trace, SOLVER)
        self.assertEqual(matrix["skipped_empty_stack_event_seqs"], [8])
        self.assertEqual(matrix["trace_validation"]["transitions"]["root_exhaustion"], 1)
        self.assertEqual(len(matrix["rows"]), len(matrix["provenance"]))

    def test_tampered_trace_is_rejected_before_extraction(self):
        trace = copy.deepcopy(self.make_trace())
        trace["events"][0]["payload"]["partial"] = 123
        with self.assertRaises(ValueError):
            extract_feature_matrix(trace, SOLVER)

    def test_wrong_solver_source_is_rejected(self):
        trace = self.make_trace()
        with self.assertRaises(ValueError):
            extract_feature_matrix(trace, SOLVER.with_name("missing-solver.py"))


if __name__ == "__main__":
    unittest.main()
