from __future__ import annotations

import copy
import hashlib
import json
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))

from python_execution_trace import capture_execution
from verify_python_execution_trace import verify_trace

SOLVER = HERE / "signed_sum_solver.py"


class ExecutionTraceTests(unittest.TestCase):
    @staticmethod
    def reseal(trace):
        body = dict(trace)
        body.pop("trace_sha256")
        trace["trace_sha256"] = hashlib.sha256(
            json.dumps(body, sort_keys=True, separators=(",", ":"),
                       ensure_ascii=True).encode("ascii")
        ).hexdigest()
        return trace

    def run_case(self, weights, radius, scale):
        trace = capture_execution(SOLVER, weights, radius, scale,
                                  source_revision="6bb7878e58c0208bc69549b07a7a4ea5e5db5418")
        checked = verify_trace(trace, SOLVER)
        self.assertTrue(checked["accepted"])
        self.assertEqual(trace["source"]["revision"], "6bb7878e58c0208bc69549b07a7a4ea5e5db5418")
        self.assertEqual(trace["source"]["git_blob_sha1"], "14a00082fb858377ef1eb7b8124e526ba06fe10a")
        return trace, checked

    def test_success_and_push(self):
        trace, checked = self.run_case([1, 2], 1, 3)
        self.assertIsNotNone(trace["observed_return"])
        self.assertGreater(checked["transitions"]["push"], 0)

    def test_advance_push_pop_and_root_exhaustion(self):
        trace, checked = self.run_case([1, 4, 5], 1, 7)
        self.assertIsNone(trace["observed_return"])
        self.assertGreater(checked["transitions"]["advance"], 0)
        self.assertGreater(checked["transitions"]["push"], 0)
        self.assertGreater(checked["transitions"]["pop"], 0)
        self.assertEqual(checked["transitions"]["root_exhaustion"], 1)

    def test_no_initial_candidate(self):
        trace, checked = self.run_case([1], 1, 100)
        self.assertIsNone(trace["observed_return"])
        self.assertEqual(checked["loop_states"], 0)

    def test_empty_input_zero_target(self):
        trace, checked = self.run_case([], 1, 0)
        self.assertEqual(trace["observed_return"], [0, []])
        self.assertEqual(checked["loop_states"], 0)

    def test_empty_input_nonzero_target(self):
        trace, checked = self.run_case([], 1, 2)
        self.assertIsNone(trace["observed_return"])

    def test_mutated_event_rejected_even_with_recomputed_digest(self):
        trace, _ = self.run_case([1, 2], 1, 3)
        damaged = copy.deepcopy(trace)
        damaged["events"].pop(0)
        self.reseal(damaged)
        with self.assertRaises(ValueError):
            verify_trace(damaged, SOLVER)

    def test_state_mutation_rejected_after_resealing(self):
        trace, _ = self.run_case([1, 2], 1, 3)
        damaged = copy.deepcopy(trace)
        state_event = next(e for e in damaged["events"] if e["kind"] == "loop_state")
        state_event["payload"]["stack"][0][1] += 1
        self.reseal(damaged)
        with self.assertRaises(ValueError):
            verify_trace(damaged, SOLVER)

    def test_event_reordering_rejected_after_resealing(self):
        trace, _ = self.run_case([1, 2], 1, 3)
        damaged = copy.deepcopy(trace)
        damaged["events"][0], damaged["events"][1] = damaged["events"][1], damaged["events"][0]
        for index, event in enumerate(damaged["events"]):
            event["seq"] = index
        self.reseal(damaged)
        with self.assertRaises(ValueError):
            verify_trace(damaged, SOLVER)

    def test_return_mutation_rejected_after_resealing(self):
        trace, _ = self.run_case([1, 2], 1, 3)
        damaged = copy.deepcopy(trace)
        damaged["observed_return"] = [999, [0, 0]]
        self.reseal(damaged)
        with self.assertRaises(ValueError):
            verify_trace(damaged, SOLVER)

    def test_source_hash_mismatch_rejected(self):
        trace, _ = self.run_case([1, 2], 1, 3)
        with self.assertRaises(ValueError):
            verify_trace(trace, SOLVER.with_name("not-the-solver.py"))

    def test_source_git_blob_tampering_rejected(self):
        trace, _ = self.run_case([1, 2], 1, 3)
        damaged = copy.deepcopy(trace)
        damaged["source"]["git_blob_sha1"] = "0" * 40
        self.reseal(damaged)
        with self.assertRaises(ValueError):
            verify_trace(damaged, SOLVER)


if __name__ == "__main__":
    unittest.main()
