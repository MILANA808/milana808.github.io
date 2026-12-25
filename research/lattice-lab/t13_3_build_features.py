"""Build opaque feature groups from source-verified real signed-sum DFS traces.

The cases file is an input to this process. The training workflow receives only
the public training cases; the evaluator workflow receives holdout cases from
a repository secret and never uploads raw holdout traces or feature rows.
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
from typing import Any

from python_execution_trace import capture_execution, write_trace
from python_dfs_opaque_feature_extractor import extract_opaque_feature_groups
from verify_python_execution_trace import verify_trace

HERE = Path(__file__).resolve().parent
SOLVER = HERE / "signed_sum_solver.py"


def load_cases(args: argparse.Namespace) -> list[dict[str, Any]]:
    if args.cases_env:
        raw = os.environ.get(args.cases_env)
        if not raw:
            raise ValueError(f"required environment variable {args.cases_env} is missing")
        value = json.loads(raw)
    else:
        value = json.loads(Path(args.cases).read_text(encoding="utf-8"))
    if not isinstance(value, list) or not value:
        raise ValueError("cases must be a nonempty JSON array")
    seen = set()
    for case in value:
        if not isinstance(case, dict):
            raise ValueError("each case must be an object")
        case_id = case.get("id")
        if not isinstance(case_id, str) or not case_id or case_id in seen:
            raise ValueError("case IDs must be unique nonempty strings")
        seen.add(case_id)
        if (not isinstance(case.get("weights"), list) or
            any(type(weight) is not int for weight in case["weights"]) or
            type(case.get("radius")) is not int or case["radius"] < 0 or
            type(case.get("scale")) is not int or
            not isinstance(case.get("moduli"), list) or
            any(type(modulus) is not int or modulus < 2 for modulus in case["moduli"])):
            raise ValueError(f"invalid solver inputs for case {case_id}")
    return value


def build(cases: list[dict[str, Any]], revision: str) -> dict[str, Any]:
    traces = []
    for case in cases:
        trace = capture_execution(
            SOLVER,
            case["weights"],
            case["radius"],
            case["scale"],
            moduli=case["moduli"],
            source_revision=revision,
        )
        verify_trace(trace, SOLVER)
        traces.append(trace)
    features = extract_opaque_feature_groups(traces)
    features["trace_refs"] = [
        {"trace_sha256": item["trace_sha256"]} for item in features["trace_refs"]
    ]
    return features


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--cases")
    source.add_argument("--cases-env")
    parser.add_argument("--output", required=True)
    parser.add_argument("--revision", default=os.environ.get("GITHUB_SHA", "uncommitted"))
    args = parser.parse_args()
    result = build(load_cases(args), args.revision)
    Path(args.output).write_text(
        json.dumps(result, sort_keys=True, separators=(",", ":")) + "\\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
