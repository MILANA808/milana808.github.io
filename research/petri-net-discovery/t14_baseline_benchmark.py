#!/usr/bin/env python3
"""Fixed-budget parity benchmark: AKSI BigInt RREF vs independent Fraction RREF.

Both solvers implement exact nullspace/RREF. This measures cross-implementation
agreement and engineering cost, not algorithmic novelty or superiority.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import random
import statistics
import subprocess
import time
from pathlib import Path

from t14_independent_evaluator import derive_unique_nullspace

NODE_RUNNER = r"""
'use strict';
const fs = require('node:fs');
const { performance } = require('node:perf_hooks');
const { discoverLinearInvariants } = require(process.env.AKSI_DISCOVERY_ENGINE);
const payload = JSON.parse(fs.readFileSync(0, 'utf8'));
const results = payload.cases.map(item => {
  let result;
  const start = performance.now();
  for (let i = 0; i < payload.repeats; i++) {
    result = discoverLinearInvariants(item.rows, item.feature_names);
  }
  return {
    id: item.id, rank: result.rank, nullity: result.nullity,
    candidate_count: result.candidates.length,
    coefficients: result.candidates.length === 1 ? result.candidates[0].coefficients : null,
    mean_ms: (performance.now() - start) / payload.repeats
  };
});
process.stdout.write(JSON.stringify(results));
"""


def make_cases(seed: int, instances_per_width: int) -> list[dict]:
    rng = random.Random(seed)
    cases = []
    for width in (5, 8, 12, 16, 20):
        for instance in range(instances_per_width):
            for _ in range(500):
                independent = [
                    [rng.randint(-20, 20) for _ in range(width)]
                    for _ in range(width - 1)
                ]
                try:
                    expected = derive_unique_nullspace(independent, width)
                except ValueError:
                    continue
                rows = [row[:] for row in independent]
                while len(rows) < 2 * (width - 1):
                    coefficients = [rng.randint(-3, 3) for _ in independent]
                    if not any(coefficients):
                        continue
                    row = [
                        sum(coefficients[k] * independent[k][column]
                            for k in range(len(independent)))
                        for column in range(width)
                    ]
                    if row not in rows and [-value for value in row] not in rows:
                        rows.append(row)
                if expected == [1] * width or all(sum(row) == 0 for row in rows):
                    continue
                names = [f"x{i}" for i in range(width)]
                digest = hashlib.sha256(json.dumps(
                    {"feature_names": names, "rows": rows},
                    sort_keys=True, separators=(",", ":")
                ).encode()).hexdigest()
                cases.append({
                    "id": f"n{width}-case{instance + 1}",
                    "feature_names": names, "rows": rows,
                    "expected": [str(value) for value in expected],
                    "input_sha256": digest,
                })
                break
            else:
                raise RuntimeError(f"could not generate full-rank case for width={width}")
    return cases


def run_javascript(engine: Path, cases: list[dict], repeats: int) -> list[dict]:
    payload = {
        "repeats": repeats,
        "cases": [
            {"id": c["id"], "feature_names": c["feature_names"], "rows": c["rows"]}
            for c in cases
        ],
    }
    env = dict(os.environ)
    env["AKSI_DISCOVERY_ENGINE"] = str(engine.resolve())
    result = subprocess.run(
        ["node", "-e", NODE_RUNNER], input=json.dumps(payload), text=True,
        capture_output=True, check=True, env=env, timeout=120,
    )
    return json.loads(result.stdout)


def run_python(cases: list[dict], repeats: int) -> list[dict]:
    results = []
    for case in cases:
        elapsed = 0.0
        candidate = None
        for _ in range(repeats):
            start = time.perf_counter()
            candidate = derive_unique_nullspace(case["rows"], len(case["feature_names"]))
            elapsed += (time.perf_counter() - start) * 1000
        results.append({
            "id": case["id"], "coefficients": [str(v) for v in candidate],
            "mean_ms": elapsed / repeats,
        })
    return results


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=20261231)
    parser.add_argument("--instances-per-width", type=int, default=5)
    parser.add_argument("--repeats", type=int, default=3)
    parser.add_argument("--engine", type=Path, default=Path("research/structure-discovery/discovery.js"))
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if not 1 <= args.instances_per_width <= 20 or not 1 <= args.repeats <= 20:
        raise ValueError("instances-per-width and repeats must be between 1 and 20")
    if not args.engine.is_file():
        raise FileNotFoundError(args.engine)

    cases = make_cases(args.seed, args.instances_per_width)
    js = run_javascript(args.engine, cases, args.repeats)
    py = run_python(cases, args.repeats)
    js_by_id = {item["id"]: item for item in js}
    py_by_id = {item["id"]: item for item in py}
    mismatches = []
    trivial_acceptances = []
    for case in cases:
        j, p = js_by_id[case["id"]], py_by_id[case["id"]]
        expected = case["expected"]
        if (j["rank"] != len(case["feature_names"]) - 1 or j["nullity"] != 1
                or j["candidate_count"] != 1):
            mismatches.append({"id": case["id"], "reason": "unexpected rank/nullity/candidate count"})
        if j["coefficients"] != expected or p["coefficients"] != expected:
            mismatches.append({"id": case["id"], "reason": "candidate differs from exact oracle"})
        if all(sum(row) == 0 for row in case["rows"]):
            trivial_acceptances.append(case["id"])

    report = {
        "schema": "aksi.t14-cross-implementation-benchmark.v1",
        "claim_scope": "fixed-budget exact-solver parity and engineering timing only; no novelty or superiority claim",
        "seed": args.seed,
        "instances_per_width": args.instances_per_width,
        "repeats_per_instance": args.repeats,
        "widths": [5, 8, 12, 16, 20],
        "instance_count": len(cases),
        "total_input_rows": sum(len(c["rows"]) for c in cases),
        "fixed_budget": "one exact nullspace solve per implementation per instance per repeat; identical matrices and feature order",
        "input_manifest": [
            {"id": c["id"], "width": len(c["feature_names"]), "rows": len(c["rows"]), "sha256": c["input_sha256"]}
            for c in cases
        ],
        "javascript_bigint_rref_mean_ms": round(statistics.mean(x["mean_ms"] for x in js), 6),
        "python_fraction_rref_mean_ms": round(statistics.mean(x["mean_ms"] for x in py), 6),
        "javascript_timing_includes_process_startup": False,
        "exact_candidate_matches": len(cases) - len(mismatches),
        "mismatches": mismatches,
        "trivial_all_ones_false_acceptances": trivial_acceptances,
        "limitations": [
            "Both implementations solve the same exact RREF/nullspace problem; this is parity, not an independent algorithmic competitor.",
            "Runtime figures are environment-specific and language runtimes differ; no general speed ranking is claimed.",
            "Matrices are deterministic synthetic full-rank fixtures, not real-world traces or a sealed holdout.",
        ],
    }
    canonical = json.dumps(report, sort_keys=True, separators=(",", ":")).encode()
    report["report_sha256"] = hashlib.sha256(canonical).hexdigest()
    rendered = json.dumps(report, indent=2, sort_keys=True) + "\n"
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(rendered, encoding="utf-8")
    print(rendered, end="")
    if mismatches or trivial_acceptances:
        raise SystemExit("T14 parity benchmark failed an exact-match or negative-control check")


if __name__ == "__main__":
    main()
