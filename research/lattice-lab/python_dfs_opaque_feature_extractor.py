"""Generic opaque numeric feature extraction from Python DFS trace envelopes.

This module deliberately does not import the solver, Lean sources, proof logs,
the semantic feature extractor, or an evaluator. It checks the trace envelope
and emits opaque feature IDs with structural JSON-pointer provenance.
The independent semantic trace verifier must run in the observation/evaluation
pipeline before a trace is admitted to a blind experiment.
"""
from __future__ import annotations

import hashlib
import json
from collections import defaultdict
from typing import Any, Iterable

TRACE_SCHEMA = "aksi.python-dfs-execution-trace.v1"
SCHEMA = "aksi.python-dfs-opaque-feature-groups.v1"


def _canonical(value: Any) -> bytes:
    return json.dumps(
        value, sort_keys=True, separators=(",", ":"), ensure_ascii=True
    ).encode("ascii")


def _pointer_child(pointer: str, token: str) -> str:
    escaped = str(token).replace("~", "~0").replace("/", "~1")
    return pointer + "/" + escaped


def _validate_trace_envelope(trace: dict[str, Any]) -> None:
    if not isinstance(trace, dict) or trace.get("schema") != TRACE_SCHEMA:
        raise ValueError("unsupported trace schema")

    digest = trace.get("trace_sha256")
    body = dict(trace)
    body.pop("trace_sha256", None)
    if not isinstance(digest, str) or hashlib.sha256(_canonical(body)).hexdigest() != digest:
        raise ValueError("trace digest mismatch")

    source = trace.get("source")
    if not isinstance(source, dict):
        raise ValueError("trace source metadata is missing")
    for key in ("sha256", "git_blob_sha1"):
        value = source.get(key)
        if not isinstance(value, str) or not value:
            raise ValueError("invalid trace source metadata: " + key)

    events = trace.get("events")
    if not isinstance(events, list):
        raise ValueError("trace events must be a list")
    for seq, event in enumerate(events):
        if not isinstance(event, dict) or event.get("seq") != seq:
            raise ValueError("invalid or non-contiguous event sequence")
        if not isinstance(event.get("kind"), str) or not event["kind"]:
            raise ValueError("invalid event kind")
        if not isinstance(event.get("payload"), dict):
            raise ValueError("event payload must be an object")


def _shape(node: Any) -> Any:
    if node is None:
        return ("null",)
    if type(node) is bool:
        return ("boolean",)
    if type(node) is int:
        return ("integer",)
    if isinstance(node, str):
        return ("string",)
    if isinstance(node, list):
        if not node:
            return ("array", "empty")
        shapes = tuple(_shape(item) for item in node)
        if all(shape == shapes[0] for shape in shapes):
            return ("array", "homogeneous", shapes[0])
        return ("array", "positional", shapes)
    if isinstance(node, dict):
        return ("object", tuple((str(key), _shape(node[key])) for key in sorted(node)))
    raise TypeError("unsupported trace payload value")


def _collect(
    node: Any,
    pointer: str,
    scalar_values: dict[str, list[int]],
    collection_lengths: dict[str, list[int]],
    empty_prefixes: list[str],
    node_types: dict[str, str],
    dict_keys: dict[str, tuple[str, ...]],
    array_modes: dict[str, Any],
) -> None:
    if node is None:
        kind = "null"
    elif type(node) is bool:
        kind = "boolean"
    elif type(node) is int:
        kind = "integer"
        scalar_values.setdefault(pointer, []).append(node)
    elif isinstance(node, str):
        kind = "string"
    elif isinstance(node, list):
        kind = "array"
        collection_lengths.setdefault(pointer, []).append(len(node))
        if not node:
            empty_prefixes.append(pointer)
        if node:
            shapes = tuple(_shape(item) for item in node)
            if all(shape == shapes[0] for shape in shapes):
                array_modes[pointer] = ("homogeneous", shapes[0])
                for item in node:
                    _collect(
                        item,
                        _pointer_child(pointer, "*"),
                        scalar_values,
                        collection_lengths,
                        empty_prefixes,
                        node_types,
                        dict_keys,
                        array_modes,
                    )
            else:
                array_modes[pointer] = ("positional", shapes)
                for index, item in enumerate(node):
                    _collect(
                        item,
                        _pointer_child(pointer, str(index)),
                        scalar_values,
                        collection_lengths,
                        empty_prefixes,
                        node_types,
                        dict_keys,
                        array_modes,
                    )
    elif isinstance(node, dict):
        kind = "object"
        collection_lengths.setdefault(pointer, []).append(len(node))
        if not node:
            empty_prefixes.append(pointer)
        keys = tuple(sorted(str(key) for key in node))
        if keys:
            previous = dict_keys.get(pointer)
            if previous is not None and previous != keys:
                raise ValueError("inconsistent object keys at " + (pointer or "/"))
            dict_keys[pointer] = keys
        for key in sorted(node):
            _collect(
                node[key],
                _pointer_child(pointer, str(key)),
                scalar_values,
                collection_lengths,
                empty_prefixes,
                node_types,
                dict_keys,
                array_modes,
            )
    else:
        raise TypeError("unsupported trace payload value at " + (pointer or "/"))

    previous_type = node_types.get(pointer)
    if previous_type is not None and previous_type != kind:
        raise ValueError("inconsistent value type at " + (pointer or "/"))
    node_types[pointer] = kind


def _is_under_empty_collection(pointer: str, empty_prefixes: list[str]) -> bool:
    return any(pointer == prefix or pointer.startswith(prefix + "/") for prefix in empty_prefixes)


def _extract_group(event_kind: str, rows: list[dict[str, Any]]) -> dict[str, Any]:
    scalar_paths: set[str] = set()
    collection_paths: set[str] = set()
    expected_types: dict[str, str] = {}
    expected_keys: dict[str, tuple[str, ...]] = {}
    expected_array_modes: dict[str, Any] = {}
    for row in rows:
        scalar_paths.update(row["scalar_values"])
        collection_paths.update(row["collection_lengths"])
        for pointer, kind in row["node_types"].items():
            previous = expected_types.get(pointer)
            if previous is not None and previous != kind:
                raise ValueError("inconsistent value type at " + (pointer or "/"))
            expected_types[pointer] = kind
        for pointer, keys in row["dict_keys"].items():
            previous = expected_keys.get(pointer)
            if previous is not None and previous != keys:
                raise ValueError("inconsistent object keys at " + (pointer or "/"))
            expected_keys[pointer] = keys
        for pointer, mode in row["array_modes"].items():
            previous = expected_array_modes.get(pointer)
            if previous is not None and previous != mode:
                raise ValueError("inconsistent array shape at " + (pointer or "/"))
            expected_array_modes[pointer] = mode

    eligible_collection_paths: list[str] = []
    excluded_collection_paths: list[dict[str, str]] = []
    for pointer in sorted(collection_paths):
        if expected_types.get(pointer) != "array":
            excluded_collection_paths.append({
                "json_pointer": pointer,
                "reason": "object-key-count-is-fixed-schema",
            })
            continue
        mode = expected_array_modes.get(pointer)
        if mode is None:
            excluded_collection_paths.append({
                "json_pointer": pointer,
                "reason": "array-has-no-nonempty-observation",
            })
            continue
        if mode[0] != "homogeneous":
            excluded_collection_paths.append({
                "json_pointer": pointer,
                "reason": "positional-array-length-is-fixed-schema",
            })
            continue
        eligible_collection_paths.append(pointer)

    specs: list[tuple[str, str]] = []
    for pointer in sorted(scalar_paths):
        specs.append((pointer, "scalar_count"))
        specs.append((pointer, "scalar_sum"))
    for pointer in eligible_collection_paths:
        specs.append((pointer, "collection_length_sum"))
        specs.append((pointer, "collection_occurrence_count"))

    feature_names = [f"f{index}" for index in range(len(specs))]
    provenance = [
        {
            "feature": feature_names[index],
            "event_kind": event_kind,
            "json_pointer": pointer,
            "reducer": reducer,
            "origin": "observed_integer" if reducer.startswith("scalar_") else "observed_collection",
        }
        for index, (pointer, reducer) in enumerate(specs)
    ]

    matrix_rows = []
    for row in rows:
        values: list[int] = []
        for pointer, reducer in specs:
            if reducer.startswith("scalar_"):
                observations = row["scalar_values"].get(pointer)
                if observations is None:
                    if not _is_under_empty_collection(pointer, row["empty_prefixes"]):
                        raise ValueError("inconsistent scalar feature shape at " + (pointer or "/"))
                    observations = []
                value = len(observations) if reducer == "scalar_count" else sum(observations)
            else:
                observations = row["collection_lengths"].get(pointer)
                if observations is None:
                    if not _is_under_empty_collection(pointer, row["empty_prefixes"]):
                        raise ValueError("inconsistent collection feature shape at " + (pointer or "/"))
                    observations = []
                value = (
                    sum(observations)
                    if reducer == "collection_length_sum"
                    else len(observations)
                )
            values.append(value)

        if len(values) != len(feature_names) or any(type(value) is not int for value in values):
            raise TypeError("opaque feature row is not a fixed-width integer vector")
        matrix_rows.append({
            "trace_sha256": row["trace_sha256"],
            "event_seq": row["event_seq"],
            "event_kind": event_kind,
            "values": values,
        })

    return {
        "event_kind": event_kind,
        "feature_names": feature_names,
        "provenance": provenance,
        "excluded_collection_paths": excluded_collection_paths,
        "rows": matrix_rows,
    }


def extract_opaque_feature_groups(traces: dict[str, Any] | Iterable[dict[str, Any]]) -> dict[str, Any]:
    """Extract separate event-kind matrices from one or more trace envelopes.

    Event kinds remain categorical metadata and are never encoded as numeric
    feature values. Array positions are generalized to a wildcard path and
    repeated integer leaves are summarized by count and sum; repeated collection lengths are summarized by sum and occurrence count. Object key counts and positional-record array lengths are excluded as fixed-schema artefacts. Empty collections
    contribute an explicit zero length and zero-valued child summaries.
    """
    if isinstance(traces, dict):
        trace_list = [traces]
    else:
        trace_list = list(traces)
    if not trace_list:
        raise ValueError("at least one trace is required")

    seen_digests: set[str] = set()
    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)

    for trace in trace_list:
        _validate_trace_envelope(trace)
        digest = trace["trace_sha256"]
        if digest in seen_digests:
            raise ValueError("duplicate trace digest")
        seen_digests.add(digest)

        for event in trace["events"]:
            scalar_values: dict[str, list[int]] = {}
            collection_lengths: dict[str, list[int]] = {}
            empty_prefixes: list[str] = []
            node_types: dict[str, str] = {}
            dict_keys: dict[str, tuple[str, ...]] = {}
            array_modes: dict[str, Any] = {}
            _collect(
                event["payload"],
                "/payload",
                scalar_values,
                collection_lengths,
                empty_prefixes,
                node_types,
                dict_keys,
                array_modes,
            )
            grouped[event["kind"]].append({
                "trace_sha256": digest,
                "event_seq": event["seq"],
                "scalar_values": scalar_values,
                "collection_lengths": collection_lengths,
                "empty_prefixes": empty_prefixes,
                "node_types": node_types,
                "dict_keys": dict_keys,
                "array_modes": array_modes,
            })

    groups = [
        _extract_group(kind, grouped[kind])
        for kind in sorted(grouped)
    ]
    return {
        "schema": SCHEMA,
        "trace_schema": TRACE_SCHEMA,
        "trace_count": len(trace_list),
        "trace_refs": [
            {
                "trace_sha256": trace["trace_sha256"],
                "source_sha256": trace["source"]["sha256"],
                "source_git_blob_sha1": trace["source"]["git_blob_sha1"],
            }
            for trace in trace_list
        ],
        "groups": groups,
        "scope": "opaque-observed-trace-features-only",
    }


__all__ = ["SCHEMA", "TRACE_SCHEMA", "extract_opaque_feature_groups"]
