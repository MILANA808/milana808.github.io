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
from python_dfs_opaque_feature_extractor import (
    SCHEMA,
    extract_opaque_feature_groups,
)
from verify_python_execution_trace import verify_trace

SOLVER = HERE / "signed_sum_solver.py"


def reseal(trace):
    body = dict(trace)
    body.pop("trace_sha256", None)
    trace["trace_sha256"] = hashlib.sha256(
        json.dumps(body, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode("ascii")
    ).hexdigest()
    return trace


class OpaqueFeatureExtractorTests(unittest.TestCase):
    def make_trace(self, weights=(1, 2), radius=1, scale=3, revision="opaque-test"):
        return capture_execution(
            SOLVER, weights, radius, scale, source_revision=revision
        )

    @staticmethod
    def group(result, event_kind):
        return next(item for item in result["groups"] if item["event_kind"] == event_kind)

    def test_extracts_opaque_features_with_structural_provenance(self):
        trace = self.make_trace()
        verify_trace(trace, SOLVER)
        result = extract_opaque_feature_groups(trace)

        self.assertEqual(result["schema"], SCHEMA)
        self.assertEqual(result["trace_count"], 1)
        loop = self.group(result, "loop_state")
        self.assertTrue(loop["feature_names"])
        self.assertEqual(
            loop["feature_names"],
            [f"f{i}" for i in range(len(loop["feature_names"]))],
        )
        self.assertEqual(len(loop["feature_names"]), len(loop["provenance"]))
        self.assertTrue(all(item["json_pointer"].startswith("/payload") for item in loop["provenance"]))
        self.assertTrue(all(type(value) is int for row in loop["rows"] for value in row["values"]))
        self.assertTrue(all(row["event_kind"] == "loop_state" for row in loop["rows"]))
        self.assertTrue(all("stack_depth" not in name and "partial_sum" not in name
                            for name in loop["feature_names"]))

    def test_event_kinds_are_separate_from_numeric_feature_vectors(self):
        trace = self.make_trace()
        result = extract_opaque_feature_groups(trace)
        kinds = {group["event_kind"] for group in result["groups"]}
        self.assertEqual(kinds, {"loop_state", "viability_query", "function_return"})
        for group in result["groups"]:
            self.assertTrue(all(row["event_kind"] == group["event_kind"] for row in group["rows"]))
            self.assertTrue(all(len(row["values"]) == len(group["feature_names"])
                                for row in group["rows"]))

    def test_variable_arrays_and_empty_root_stack_are_handled_explicitly(self):
        trace = capture_execution(
            SOLVER, [4, 10], 1, 2, moduli=(), source_revision="opaque-empty-root"
        )
        verify_trace(trace, SOLVER)
        result = extract_opaque_feature_groups(trace)
        loop = self.group(result, "loop_state")
        empty_row = next(
            row for row in loop["rows"]
            if row["event_seq"] == 8
        )
        stack_length_feature = next(
            item["feature"] for item in loop["provenance"]
            if item["json_pointer"] == "/payload/stack" and item["reducer"] == "collection_length_sum"
        )
        stack_length_index = loop["feature_names"].index(stack_length_feature)
        self.assertEqual(empty_row["values"][stack_length_index], 0)


    def test_repeated_wildcard_collection_lengths_are_aggregated_not_overwritten(self):
        trace = self.make_trace(revision="opaque-repeated-collections")
        payload = {
            "path": [1, 2, 3],
            "stack": [
                {"candidates": [1, 2]},
                {"candidates": [3]},
            ],
        }
        for event in trace["events"]:
            if event["kind"] == "loop_state":
                event["payload"] = copy.deepcopy(payload)
        reseal(trace)
        result = extract_opaque_feature_groups(trace)
        loop = self.group(result, "loop_state")
        row = loop["rows"][0]
        sum_feature = next(
            item["feature"] for item in loop["provenance"]
            if item["json_pointer"] == "/payload/stack/*/candidates"
            and item["reducer"] == "collection_length_sum"
        )
        count_feature = next(
            item["feature"] for item in loop["provenance"]
            if item["json_pointer"] == "/payload/stack/*/candidates"
            and item["reducer"] == "collection_occurrence_count"
        )
        self.assertEqual(row["values"][loop["feature_names"].index(sum_feature)], 3)
        self.assertEqual(row["values"][loop["feature_names"].index(count_feature)], 2)


    def test_fixed_positional_record_lengths_are_excluded_as_schema_artifacts(self):
        trace = self.make_trace(revision="opaque-fixed-records")
        payload = {
            "path": [1, 2],
            "stack": [
                [10, 20, [1, 2], 30],
                [11, 21, [3], 31],
            ],
        }
        for event in trace["events"]:
            if event["kind"] == "loop_state":
                event["payload"] = copy.deepcopy(payload)
        reseal(trace)
        result = extract_opaque_feature_groups(trace)
        loop = self.group(result, "loop_state")
        self.assertFalse(any(
            item["json_pointer"] == "/payload/stack/*"
            and item["reducer"].startswith("collection_")
            for item in loop["provenance"]
        ))
        self.assertIn(
            {
                "json_pointer": "/payload/stack/*",
                "reason": "positional-array-length-is-fixed-schema",
            },
            loop["excluded_collection_paths"],
        )

    def test_identical_traces_produce_identical_feature_groups(self):
        trace = self.make_trace(revision="opaque-deterministic")
        first = extract_opaque_feature_groups(trace)
        second = extract_opaque_feature_groups(trace)
        self.assertEqual(first, second)

    def test_multiple_unique_traces_are_combined_deterministically(self):
        first = self.make_trace(weights=(1, 2), scale=3, revision="opaque-train-a")
        second = self.make_trace(weights=(2, 5), scale=7, revision="opaque-train-b")
        verify_trace(first, SOLVER)
        verify_trace(second, SOLVER)
        result = extract_opaque_feature_groups([first, second])
        self.assertEqual(result["trace_count"], 2)
        loop = self.group(result, "loop_state")
        self.assertEqual(
            {row["trace_sha256"] for row in loop["rows"]},
            {first["trace_sha256"], second["trace_sha256"]},
        )

    def test_duplicate_trace_is_rejected(self):
        trace = self.make_trace()
        with self.assertRaisesRegex(ValueError, "duplicate trace digest"):
            extract_opaque_feature_groups([trace, copy.deepcopy(trace)])

    def test_inconsistent_object_shape_is_rejected(self):
        trace = self.make_trace()
        loop_event = next(event for event in trace["events"] if event["kind"] == "loop_state")
        del loop_event["payload"]["line"]
        reseal(trace)
        with self.assertRaisesRegex(ValueError, "inconsistent object keys|inconsistent scalar feature shape"):
            extract_opaque_feature_groups(trace)

    def test_tampered_payload_is_rejected_by_envelope_digest(self):
        trace = self.make_trace()
        trace["events"][0]["payload"]["partial"] = 123
        with self.assertRaisesRegex(ValueError, "trace digest mismatch"):
            extract_opaque_feature_groups(trace)

    def test_missing_event_is_rejected_by_envelope_digest(self):
        trace = self.make_trace()
        trace["events"].pop(1)
        with self.assertRaisesRegex(ValueError, "trace digest mismatch"):
            extract_opaque_feature_groups(trace)

    def test_reordered_event_is_rejected_by_envelope_digest(self):
        trace = self.make_trace()
        trace["events"][0], trace["events"][1] = trace["events"][1], trace["events"][0]
        with self.assertRaisesRegex(ValueError, "trace digest mismatch"):
            extract_opaque_feature_groups(trace)

    def test_duplicate_event_is_rejected_by_envelope_digest(self):
        trace = self.make_trace()
        trace["events"].append(copy.deepcopy(trace["events"][-1]))
        with self.assertRaisesRegex(ValueError, "trace digest mismatch"):
            extract_opaque_feature_groups(trace)

    def test_independent_semantic_verifier_rejects_reindexed_event_mutation(self):
        trace = self.make_trace()
        trace["events"][0], trace["events"][1] = trace["events"][1], trace["events"][0]
        for seq, event in enumerate(trace["events"]):
            event["seq"] = seq
        reseal(trace)
        with self.assertRaises(ValueError):
            verify_trace(trace)

    def test_inconsistent_or_unsupported_scalar_type_is_rejected(self):
        trace = self.make_trace()
        event = next(event for event in trace["events"] if event["kind"] == "loop_state")
        event["payload"]["line"] = 1.5
        reseal(trace)
        with self.assertRaisesRegex(TypeError, "unsupported trace payload value"):
            extract_opaque_feature_groups(trace)

    def test_source_mismatch_is_rejected_by_independent_verifier(self):
        trace = self.make_trace()
        with self.assertRaises(ValueError):
            verify_trace(trace, SOLVER.with_name("missing-solver.py"))


if __name__ == "__main__":
    unittest.main()
