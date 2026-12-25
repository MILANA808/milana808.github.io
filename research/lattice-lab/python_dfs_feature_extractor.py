"""Provenance-preserving numeric observations from verified real DFS traces.

This module extracts descriptive state coordinates only. It does not encode,
name, or test any expected invariant. Its output is discovery input, not proof.
"""
from __future__ import annotations

from pathlib import Path
from typing import Any

from verify_python_execution_trace import verify_trace

SCHEMA = "aksi.python-dfs-feature-matrix.v1"
FEATURE_NAMES = (
    "stack_depth",
    "path_length",
    "frame_index",
    "partial_sum",
    "cursor",
    "candidate_count",
    "path_sum",
)


def extract_feature_matrix(
    trace: dict[str, Any],
    source_path: str | Path,
) -> dict[str, Any]:
    """Verify source-bound trace, then extract one row per nonempty loop state."""
    checked = verify_trace(trace, source_path)
    weights = trace["input"]["weights"]
    events = trace["events"]
    rows: list[list[int]] = []
    provenance: list[dict[str, Any]] = []
    skipped_empty_stack: list[int] = []

    for event in events:
        if event["kind"] != "loop_state":
            continue
        seq = event["seq"]
        payload = event["payload"]
        stack = payload["stack"]
        path = payload["path"]
        if not stack:
            skipped_empty_stack.append(seq)
            continue

        top = stack[-1]
        depth = len(stack)
        path_sum = sum(path[i] * weights[i] for i in range(len(path)))
        row = [
            depth,
            len(path),
            top[0],
            top[1],
            top[3],
            len(top[2]),
            path_sum,
        ]
        if any(type(value) is not int for value in row):
            raise TypeError("feature extraction produced a non-integer value")
        rows.append(row)
        provenance.append({
            "row_index": len(rows) - 1,
            "event_seq": seq,
            "event_kind": "loop_state",
            "source_line": payload["line"],
            "features": {
                "stack_depth": {"kind": "observed", "path": "payload.stack.length"},
                "path_length": {"kind": "observed", "path": "payload.path.length"},
                "frame_index": {"kind": "observed", "path": "payload.stack[-1][0]"},
                "partial_sum": {"kind": "observed", "path": "payload.stack[-1][1]"},
                "cursor": {"kind": "observed", "path": "payload.stack[-1][3]"},
                "candidate_count": {"kind": "derived", "rule": "length(payload.stack[-1][2])",
                                    "inputs": ["payload.stack[-1][2]"]},
                "path_sum": {"kind": "derived", "rule": "sum(path[i] * input.weights[i])",
                             "inputs": ["payload.path", "input.weights"]},
            },
        })

    return {
        "schema": SCHEMA,
        "source": dict(trace["source"]),
        "trace_sha256": trace["trace_sha256"],
        "feature_names": list(FEATURE_NAMES),
        "rows": rows,
        "provenance": provenance,
        "skipped_empty_stack_event_seqs": skipped_empty_stack,
        "trace_validation": checked,
        "scope": "verified-observed-loop-states-only",
    }


__all__ = ["SCHEMA", "FEATURE_NAMES", "extract_feature_matrix"]
