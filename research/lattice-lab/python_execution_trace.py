"""Capture loop-boundary observations from the real signed_sum_solver DFS.

A trace is evidence about one run, not a proof of CPython semantics.
"""
from __future__ import annotations

import argparse
import ast
import hashlib
import importlib.util
import json
import platform
import sys
from pathlib import Path
from typing import Any, Iterable

SCHEMA = "aksi.python-dfs-execution-trace.v1"


def canonical(value: Any) -> bytes:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode("ascii")


def snapshot(value: Any) -> Any:
    if value is None or type(value) in (bool, int, str):
        return value
    if isinstance(value, (tuple, list)):
        return [snapshot(x) for x in value]
    raise TypeError(f"unsupported trace value: {type(value).__name__}")


def capture_execution(source_path: str | Path, weights: Iterable[int], radius: int,
                      scale: int, *, moduli: Iterable[int] = (2, 3, 5, 7, 11),
                      source_revision: str | None = None) -> dict[str, Any]:
    path = Path(source_path).resolve()
    raw = path.read_bytes()
    source = raw.decode("utf-8")
    module_spec = importlib.util.spec_from_file_location("aksi_t8_solver", path)
    if module_spec is None or module_spec.loader is None:
        raise ImportError(f"cannot load solver: {path}")
    module = importlib.util.module_from_spec(module_spec)
    module_spec.loader.exec_module(module)
    target = module.find_signed_representation
    tree = ast.parse(source, filename=str(path))
    fn = next(n for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)
              and n.name == "find_signed_representation")
    loops = [n for n in ast.walk(fn) if isinstance(n, ast.While)
             and isinstance(n.test, ast.Name) and n.test.id == "stack"]
    if len(loops) != 1:
        raise ValueError("expected exactly one while-stack loop")
    loop_line = loops[0].lineno
    ws, ps = list(weights), list(moduli)
    events: list[dict[str, Any]] = []

    def add(kind: str, payload: dict[str, Any]) -> None:
        events.append({"seq": len(events), "kind": kind, "payload": payload})

    if sys.gettrace() is not None:
        raise RuntimeError("refusing to replace an already-installed trace function")
    target_code = target.__code__

    def trace(frame, event, arg):
        if frame.f_code is target_code:
            if event == "line" and frame.f_lineno == loop_line and "stack" in frame.f_locals:
                local = frame.f_locals
                add("loop_state", {"stack": snapshot(local["stack"]),
                                   "path": snapshot(local.get("path", [])),
                                   "line": frame.f_lineno})
            elif event == "return":
                add("function_return", {"result": snapshot(arg)})
        elif event == "return" and frame.f_code.co_name == "viable_targets" and frame.f_code.co_filename == str(path):
            local = frame.f_locals
            add("viability_query", {"index": local["index"], "partial": local["partial"],
                                    "candidates": snapshot(local["candidates"]),
                                    "viable": snapshot(arg)})
        return trace

    previous = sys.gettrace()
    try:
        sys.settrace(trace)
        result = target(ws, radius, scale, moduli=ps)
    finally:
        sys.settrace(previous)

    envelope = {
        "schema": SCHEMA,
        "source": {
            "path": path.name,
            "sha256": hashlib.sha256(raw).hexdigest(),
            "git_blob_sha1": hashlib.sha1(b"blob " + str(len(raw)).encode("ascii") + b"\0" + raw).hexdigest(),
            "revision": source_revision,
        },
        "runtime": {"implementation": platform.python_implementation(),
                    "version": platform.python_version()},
        "input": {"weights": ws, "radius": radius, "scale": scale, "moduli": ps},
        "events": events,
        "observed_return": snapshot(result),
    }
    envelope["trace_sha256"] = hashlib.sha256(canonical(envelope)).hexdigest()
    return envelope


def write_trace(trace: dict[str, Any], destination: str | Path) -> None:
    Path(destination).write_bytes(canonical(trace) + b"\n")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--solver", required=True)
    parser.add_argument("--weights", required=True, help="comma-separated integers; empty string means []")
    parser.add_argument("--radius", required=True, type=int)
    parser.add_argument("--scale", required=True, type=int)
    parser.add_argument("--moduli", default="2,3,5,7,11")
    parser.add_argument("--revision")
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    ws = [] if args.weights == "" else [int(x) for x in args.weights.split(",")]
    ps = [] if args.moduli == "" else [int(x) for x in args.moduli.split(",")]
    write_trace(capture_execution(args.solver, ws, args.radius, args.scale,
                                  moduli=ps, source_revision=args.revision), args.output)


if __name__ == "__main__":
    main()
