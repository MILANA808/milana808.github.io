"""Independent finite checker for AKSI T8 loop-boundary execution traces.

Acceptance validates one observed run. It is not a universal proof about
CPython or the Python source semantics.
"""
from __future__ import annotations

import argparse
import hashlib
import itertools
import json
from math import gcd
from pathlib import Path
from typing import Any

SCHEMA = "aksi.python-dfs-execution-trace.v1"


def canonical(value: Any) -> bytes:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode("ascii")


def fail(message: str) -> None:
    raise ValueError(message)


def expected_viable(weights: list[int], radius: int, moduli: list[int],
                    index: int, partial: int, candidates: list[int]) -> list[int]:
    """Recompute capacity, GCD, and modular pruning independently."""
    suffix = weights[index:]
    capacity = sum(radius * abs(w) for w in suffix)
    divisor = 0
    for weight in suffix:
        divisor = gcd(divisor, abs(weight))
    residue_sets: dict[int, set[int]] = {}
    for modulus in dict.fromkeys(moduli):
        residues = {0}
        for weight in reversed(suffix):
            residues = {(coefficient * weight + tail) % modulus
                        for coefficient in range(-radius, radius + 1)
                        for tail in residues}
        residue_sets[modulus] = residues
    kept = []
    for target in candidates:
        residual = target - partial
        if not -capacity <= residual <= capacity:
            continue
        if divisor == 0:
            if residual != 0:
                continue
        elif residual % divisor:
            continue
        if any(residual % p not in residues for p, residues in residue_sets.items()):
            continue
        kept.append(target)
    return kept


def verify_trace(trace: dict[str, Any], source_path: str | Path | None = None) -> dict[str, Any]:
    if not isinstance(trace, dict) or trace.get("schema") != SCHEMA:
        fail("unsupported trace schema")
    digest = trace.get("trace_sha256")
    body = dict(trace)
    body.pop("trace_sha256", None)
    if not isinstance(digest, str) or hashlib.sha256(canonical(body)).hexdigest() != digest:
        fail("trace digest mismatch")
    if source_path is not None:
        try:
            actual = hashlib.sha256(Path(source_path).read_bytes()).hexdigest()
        except OSError as exc:
            fail(f"cannot read source for SHA check: {exc}")
        source_meta = trace.get("source", {})
        if source_meta.get("sha256") != actual:
            fail("source SHA-256 mismatch")
        raw_source = Path(source_path).read_bytes()
        blob_sha = hashlib.sha1(b"blob " + str(len(raw_source)).encode("ascii") + b"\0" + raw_source).hexdigest()
        if source_meta.get("git_blob_sha1") != blob_sha:
            fail("source Git blob SHA-1 mismatch")

    inp = trace.get("input", {})
    weights, radius, scale, moduli = (inp.get("weights"), inp.get("radius"),
                                      inp.get("scale"), inp.get("moduli"))
    if not isinstance(weights, list) or any(type(w) is not int for w in weights):
        fail("invalid weights")
    if type(radius) is not int or radius < 0 or type(scale) is not int:
        fail("invalid radius or scale")
    if not isinstance(moduli, list) or any(type(p) is not int or p < 2 for p in moduli):
        fail("invalid moduli")
    events = trace.get("events")
    if not isinstance(events, list):
        fail("events must be a list")

    queries, states, returns = [], [], []
    for seq, event in enumerate(events):
        if not isinstance(event, dict) or event.get("seq") != seq:
            fail("invalid event sequence")
        kind, payload = event.get("kind"), event.get("payload")
        if kind not in {"loop_state", "viability_query", "function_return"} or not isinstance(payload, dict):
            fail("invalid event kind or payload")
        if kind == "viability_query":
            index, partial = payload.get("index"), payload.get("partial")
            candidates, viable = payload.get("candidates"), payload.get("viable")
            if type(index) is not int or not 0 <= index <= len(weights) or type(partial) is not int:
                fail("invalid viability query arguments")
            if not isinstance(candidates, list) or not isinstance(viable, list):
                fail("invalid viability query values")
            if expected_viable(weights, radius, moduli, index, partial, candidates) != viable:
                fail("viability query differs from independent arithmetic model")
            queries.append(payload)
        elif kind == "loop_state":
            stack, path = payload.get("stack"), payload.get("path")
            if not isinstance(stack, list) or not isinstance(path, list):
                fail("invalid loop state")
            for frame in stack:
                if (not isinstance(frame, list) or len(frame) != 4
                    or type(frame[0]) is not int or type(frame[1]) is not int
                    or not isinstance(frame[2], list) or type(frame[3]) is not int):
                    fail("invalid frame")
            if len(path) != max(0, len(stack) - 1):
                fail("path length does not match stack depth")
            for depth, frame in enumerate(stack):
                index, partial, candidates, cursor = frame
                if index != depth or index >= len(weights):
                    fail("frame indices do not match bottom-first stack depth")
                if partial != sum(path[j] * weights[j] for j in range(depth)):
                    fail("frame partial sum does not match active path prefix")
                if any(type(c) is not int or not -radius <= c <= radius for c in path):
                    fail("path coefficient outside radius")
                if candidates != expected_viable(weights, radius, moduli, index, partial,
                                                  [scale] if scale == 0 else [scale, -scale]):
                    fail("frame candidate set does not match independent viability model")
                if cursor < -radius or cursor > radius + 1:
                    fail("frame cursor outside reachable bounds")
            states.append((stack, path))
        else:
            returns.append(payload)
    if len(returns) != 1:
        fail("expected exactly one function return")

    # Preserve the cross-kind execution order, not merely the order within
    # the filtered query/state lists. Initial query comes first; each active
    # loop boundary is followed by one query unless its cursor is exhausted;
    # function return is always last.
    expected_kinds = ["viability_query"]
    for event in events:
        if event["kind"] == "loop_state":
            expected_kinds.append("loop_state")
            stack = event["payload"]["stack"]
            if stack and stack[-1][3] <= radius:
                expected_kinds.append("viability_query")
    expected_kinds.append("function_return")
    if [event["kind"] for event in events] != expected_kinds:
        fail("cross-event ordering mismatch")

    candidates0 = [scale] if scale == 0 else [scale, -scale]
    initial = expected_viable(weights, radius, moduli, 0, 0, candidates0)
    if not queries or queries[0] != {"index": 0, "partial": 0,
                                     "candidates": candidates0, "viable": initial}:
        fail("initial viability query mismatch")
    if states and [states[0][0], states[0][1]] != [[[0, 0, initial, -radius]], []]:
        fail("initial loop state mismatch")

    expected_queries = [{"index": 0, "partial": 0,
                         "candidates": candidates0, "viable": initial}]
    for stack, _path in states:
        if stack:
            index, partial, candidates, cursor = stack[-1]
            if cursor <= radius:
                if index >= len(weights):
                    fail("active frame index outside weights")
                child_index = index + 1
                child_partial = partial + cursor * weights[index]
                expected_queries.append({
                    "index": child_index, "partial": child_partial,
                    "candidates": candidates,
                    "viable": expected_viable(weights, radius, moduli,
                                              child_index, child_partial, candidates),
                })
    if queries != expected_queries:
        fail("viability-query stream is incomplete or out of order")

    counts = {"advance": 0, "push": 0, "pop": 0, "root_exhaustion": 0}
    for (old_stack, old_path), (new_stack, new_path) in itertools.pairwise(states):
        if len(new_stack) == len(old_stack) and new_stack:
            if not old_stack or old_stack[-1][3] > radius:
                fail("advance attempted after cursor exhaustion")
            expected = [list(frame) for frame in old_stack]
            expected[-1][3] += 1
            if new_stack != expected or new_path != old_path:
                fail("invalid advance transition")
            counts["advance"] += 1
        elif len(new_stack) == len(old_stack) + 1:
            if not old_stack or len(new_path) != len(old_path) + 1 or new_path[:-1] != old_path:
                fail("invalid push path")
            parent = old_stack[-1]
            if parent[3] > radius:
                fail("push attempted after cursor exhaustion")
            parent_after = list(parent)
            parent_after[3] += 1
            coefficient = parent[3]
            child_index = parent[0] + 1
            child_partial = parent[1] + coefficient * weights[parent[0]]
            child_viable = expected_viable(weights, radius, moduli,
                                           child_index, child_partial, parent[2])
            child = [child_index, child_partial, child_viable, -radius]
            expected_stack = [list(x) for x in old_stack[:-1]] + [parent_after, child]
            if (new_stack != expected_stack or new_path != old_path + [coefficient]
                or not child_viable or child_index >= len(weights)):
                fail("invalid push transition")
            counts["push"] += 1
        elif len(new_stack) == len(old_stack) - 1:
            if not old_stack or old_stack[-1][3] <= radius:
                fail("pop before cursor exhaustion")
            if len(old_stack) == 1:
                if new_stack or new_path != old_path:
                    fail("root exhaustion must preserve path")
                counts["root_exhaustion"] += 1
            else:
                if new_stack != old_stack[:-1] or new_path != old_path[:-1]:
                    fail("invalid non-root pop")
                counts["pop"] += 1
        else:
            fail("unrecognized transition")

    returned = returns[0].get("result")
    if returned != trace.get("observed_return"):
        fail("return payload mismatch")
    if returned is not None:
        if not isinstance(returned, list) or len(returned) != 2 or not isinstance(returned[1], list):
            fail("invalid returned witness shape")
        target, coefficients = returned
        if (len(coefficients) != len(weights)
            or any(type(c) is not int or not -radius <= c <= radius for c in coefficients)
            or sum(c * w for c, w in zip(coefficients, weights)) != target
            or target not in ({0} if scale == 0 else {scale, -scale})):
            fail("returned witness violates signed-sum contract")
        if not states:
            if weights or target != 0 or coefficients:
                fail("invalid no-loop successful return")
        else:
            stack, path = states[-1]
            if not stack:
                fail("success after root exhaustion")
            frame = stack[-1]
            if frame[0] + 1 != len(weights) or coefficients != path + [frame[3]]:
                fail("terminal result does not match final DFS state")
            if not queries or queries[-1]["index"] != len(weights) or target not in queries[-1]["viable"]:
                fail("terminal result is not supported by final viability query")
    elif states and states[-1][0]:
        fail("no-result trace did not reach empty root stack")

    return {"accepted": True, "loop_states": len(states),
            "viability_queries": len(queries), "transitions": counts,
            "return": returned}


def verify_file(trace_path: str | Path, source_path: str | Path | None = None):
    return verify_trace(json.loads(Path(trace_path).read_text(encoding="utf-8")), source_path)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("trace")
    parser.add_argument("--source")
    args = parser.parse_args()
    print(json.dumps(verify_file(args.trace, args.source), sort_keys=True))


if __name__ == "__main__":
    main()
