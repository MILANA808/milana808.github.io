"""Strict T8 JSON-to-Lean data exporter for proof-carrying T9 traces.

This exports observed states as Lean data. It deliberately does NOT assert
PythonDFSStep, PythonDFSReachable, or terminal correctness; those require
Lean proof terms in a PythonDFSListTrace/PythonDFSTraceCertificate.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from verify_python_execution_trace import verify_trace

TOP_KEYS = {"schema", "source", "runtime", "input", "events", "observed_return", "trace_sha256"}


def reject_duplicates(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key: {key}")
        result[key] = value
    return result


def reject_float(value: str):
    raise ValueError(f"decimal JSON number is forbidden: {value}")


def reject_constant(value: str):
    raise ValueError(f"non-standard JSON constant is forbidden: {value}")


def strict_load(path: str | Path) -> dict[str, Any]:
    value = json.loads(
        Path(path).read_text(encoding="utf-8"),
        object_pairs_hook=reject_duplicates,
        parse_float=reject_float,
        parse_constant=reject_constant,
    )
    if type(value) is not dict or set(value) != TOP_KEYS:
        raise ValueError("trace envelope has missing or unknown top-level fields")
    return value


def lean_int(value: int) -> str:
    if type(value) is not int:
        raise ValueError("Lean trace values must be exact JSON integers")
    return str(value)


def lean_list(values: list[int]) -> str:
    if type(values) is not list:
        raise ValueError("expected a JSON array")
    return "[" + ", ".join(lean_int(x) for x in values) + "]"


def render_lean(trace: dict[str, Any], source_path: str | Path) -> str:
    if set(trace["source"]) != {"path", "sha256", "git_blob_sha1", "revision"}:
        raise ValueError("source metadata fields do not match schema")
    if set(trace["runtime"]) != {"implementation", "version"}:
        raise ValueError("runtime metadata fields do not match schema")
    if set(trace["input"]) != {"weights", "radius", "scale", "moduli"}:
        raise ValueError("input fields do not match schema")
    source_meta = trace["source"]
    runtime = trace["runtime"]
    inp = trace["input"]
    if not all(isinstance(source_meta.get(k), str) for k in ("path", "sha256", "git_blob_sha1", "revision")):
        raise ValueError("source metadata values must be strings")
    if not all(isinstance(runtime.get(k), str) for k in ("implementation", "version")):
        raise ValueError("runtime metadata values must be strings")
    if type(inp.get("weights")) is not list or any(type(x) is not int for x in inp["weights"]):
        raise ValueError("weights must be exact integer values")
    if type(inp.get("radius")) is not int or inp["radius"] < 0:
        raise ValueError("radius must be a nonnegative exact integer")
    if type(inp.get("scale")) is not int:
        raise ValueError("scale must be an exact integer")
    if type(inp.get("moduli")) is not list or any(type(x) is not int or x < 2 for x in inp["moduli"]):
        raise ValueError("moduli must be exact integers >= 2")

    source = Path(source_path)
    if source_meta["path"] != source.name:
        raise ValueError("trace source basename does not match supplied source")
    if not source_meta["revision"]:
        raise ValueError("source revision must be a nonempty string")

    states = []
    for expected_seq, event in enumerate(trace["events"]):
        if type(event) is not dict or set(event) != {"seq", "kind", "payload"}:
            raise ValueError("event fields do not match schema")
        if type(event["seq"]) is not int or event["seq"] != expected_seq:
            raise ValueError("event sequence must use exact contiguous integers")
        if type(event["kind"]) is not str or type(event["payload"]) is not dict:
            raise ValueError("invalid event kind or payload")
        if event["kind"] == "viability_query":
            if set(event["payload"]) != {"index", "partial", "candidates", "viable"}:
                raise ValueError("viability_query payload has missing or unknown fields")
            continue
        if event["kind"] == "function_return":
            if set(event["payload"]) != {"result"}:
                raise ValueError("function_return payload has missing or unknown fields")
            continue
        if event["kind"] != "loop_state":
            raise ValueError("unknown event kind")
        payload = event["payload"]
        if set(payload) != {"stack", "path", "line"}:
            raise ValueError("loop_state payload has missing or unknown fields")
        if type(payload["line"]) is not int or payload["line"] <= 0:
            raise ValueError("source line must be a positive exact integer")
        frames = []
        for frame in payload["stack"]:
            if type(frame) is not list or len(frame) != 4:
                raise ValueError("frame must be [index, partialSum, candidates, cursor]")
            index, partial, candidates, cursor = frame
            if type(index) is not int or index < 0:
                raise ValueError("frame index must be a nonnegative exact integer")
            if type(candidates) is not list:
                raise ValueError("frame candidates must be an array")
            frames.append(
                "{ index := " + lean_int(index)
                + ", partialSum := " + lean_int(partial)
                + ", candidates := " + lean_list(candidates)
                + ", nextCoefficient := " + lean_int(cursor) + " }"
            )
        states.append(
            "{ stack := [" + ", ".join(frames) + "], path := "
            + lean_list(payload["path"]) + " }"
        )

    # Structural schema checks deliberately precede semantic verification so
    # malformed event objects are rejected by this import boundary itself.
    verify_trace(trace, source)
    if not states:
        raise ValueError("trace has no loop-boundary states; this exporter only handles nonempty DFS runs")

    source_sha = trace["source"]["sha256"]
    trace_sha = trace["trace_sha256"]
    return (
        "-- Generated by python_trace_to_lean.py; data only, not a proof.\n"
        f"-- Python source SHA-256: {source_sha}\n"
        f"-- Trace envelope SHA-256: {trace_sha}\n"
        f"-- Requested source revision: {trace['source']['revision']}\n"
        "import AksiLatticeFormal\n\n"
        "namespace AksiLatticeFormal\n\n"
        "/-- Observed loop-boundary states exported from one Python run.\n"
        "This definition does not certify transitions or execution provenance. -/\n"
        "def t9ImportedPythonDFSStates : List PythonDFSState := [\n  "
        + ",\n  ".join(states)
        + "\n]\n\nend AksiLatticeFormal\n"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("trace")
    parser.add_argument("--source", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    trace = strict_load(args.trace)
    output = render_lean(trace, args.source)
    Path(args.output).write_text(output, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
