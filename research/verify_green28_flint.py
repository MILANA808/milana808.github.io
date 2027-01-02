#!/usr/bin/env python3
"""Drive the independent FLINT C verifier and compare every Green28 target."""
from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path


def supports_through_degree(max_degree: int):
    for degree in range(1, max_degree + 1):
        for mask in range(1 << (degree - 1)):
            yield tuple(
                [0]
                + [e for e in range(1, degree) if (mask >> (e - 1)) & 1]
                + [degree]
            )


def load_json(path: Path):
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--per-target-dir", required=True, type=Path)
    parser.add_argument("--binary", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--max-degree", type=int, default=8)
    args = parser.parse_args()

    report = load_json(args.input)
    expected_supports = list(supports_through_degree(args.max_degree))
    expected_count = len(expected_supports)

    if report.get("complete") is not True:
        raise SystemExit("engine report is not complete")
    if report.get("max_degree") != args.max_degree:
        raise SystemExit("engine report max_degree does not match requested scope")
    if report.get("expected_targets") != expected_count:
        raise SystemExit("engine report expected_targets is inconsistent")
    if report.get("targets_completed") != expected_count:
        raise SystemExit("engine report targets_completed is incomplete")
    if report.get("targets_failed_or_timed_out") != 0:
        raise SystemExit("engine report contains failed or timed-out targets")
    if report.get("remaining_targets") != 0:
        raise SystemExit("engine report still has remaining targets")
    engine_counterexamples = report.get("counterexamples", [])
    if report.get("counterexample_count") != len(engine_counterexamples):
        raise SystemExit("engine aggregate counterexample count is inconsistent")

    engine_results = {}
    for item in report.get("results", []):
        support = tuple(item.get("input_support", []))
        if support in engine_results:
            raise SystemExit(f"duplicate support in engine report: {support}")
        engine_results[support] = item

    if set(engine_results) != set(expected_supports):
        raise SystemExit("engine report does not contain the exact expected support set")

    individual_mismatches = []
    for index, support in enumerate(expected_supports, 1):
        individual_path = args.per_target_dir / f"target-{index:02d}.json"
        individual = load_json(individual_path)
        aggregate_item = dict(engine_results[support])
        aggregate_item.pop("runner_elapsed_seconds", None)
        if individual != aggregate_item:
            individual_mismatches.append({
                "support": list(support),
                "file": str(individual_path),
                "reason": "per-target JSON differs from aggregate result",
            })
    if individual_mismatches:
        raise SystemExit(json.dumps(individual_mismatches, sort_keys=True))

    # Run each support independently. A single expensive algebraic operation
    # must not hide which target failed or block the entire batch indefinitely.
    lines = []
    for index, support in enumerate(expected_supports, 1):
        payload = str(len(support)) + " " + " ".join(map(str, support)) + "\n"
        print(f"FLINT starting {index}/{expected_count}: {support}", flush=True)
        try:
            completed = subprocess.run(
                [str(args.binary.resolve())],
                input=payload,
                text=True,
                capture_output=True,
                check=False,
                timeout=60,
            )
        except subprocess.TimeoutExpired as exc:
            partial = exc.stderr or ""
            if isinstance(partial, bytes):
                partial = partial.decode("utf-8", errors="replace")
            raise SystemExit(
                f"FLINT timeout at target {index}/{expected_count}: {support}; "
                f"completed {len(lines)} targets; verification incomplete\\n"
                f"last C diagnostics:\\n{partial[-12000:]}"
            ) from exc
        if completed.returncode != 0:
            raise SystemExit(
                f"FLINT failed at target {index}/{expected_count}: {support}: "
                + completed.stderr[-12000:]
            )
        rows = [line.split() for line in completed.stdout.splitlines() if line.strip()]
        if len(rows) != 1:
            raise SystemExit(f"FLINT emitted {len(rows)} rows for {support}; expected one")
        lines.append(rows[0])

    verified = []
    mismatches = []
    totals = {
        "real_irreducible_factors_with_multiplicity": 0,
        "unordered_factor_partitions": 0,
        "nonnegative_factor_pairs": 0,
        "counterexamples": 0,
    }

    for index, (support, fields) in enumerate(zip(expected_supports, lines), 1):
        if len(fields) != 4:
            raise SystemExit(f"malformed FLINT result row {index}: {fields}")
        flint_result = {
            "factor_count": int(fields[0]),
            "partitions": int(fields[1]),
            "nonnegative_pairs": int(fields[2]),
            "counterexamples": int(fields[3]),
        }
        engine = engine_results[support]
        checks = {
            "factor_count": (
                flint_result["factor_count"]
                == engine["real_irreducible_factor_count_with_multiplicity"]
            ),
            "partitions": (
                flint_result["partitions"]
                == engine["unordered_factor_partitions_examined"]
            ),
            "nonnegative_pairs": (
                flint_result["nonnegative_pairs"]
                == engine["nonnegative_factor_pairs"]
            ),
            "counterexample_count": (
                flint_result["counterexamples"]
                == len(engine["counterexamples"])
            ),
            "status_agreement": (
                (flint_result["counterexamples"] == 0
                 and engine["status"] == "NO_COUNTEREXAMPLE")
                or (flint_result["counterexamples"] > 0
                    and engine["status"] == "COUNTEREXAMPLE")
            ),
        }
        verified.append({
            "support": list(support),
            "checks": checks,
            "flint": flint_result,
        })
        if not all(checks.values()):
            mismatches.append({
                "support": list(support),
                "flint": flint_result,
                "engine": {
                    "factor_count": engine["real_irreducible_factor_count_with_multiplicity"],
                    "partitions": engine["unordered_factor_partitions_examined"],
                    "nonnegative_pairs": engine["nonnegative_factor_pairs"],
                    "counterexamples": len(engine["counterexamples"]),
                    "status": engine["status"],
                },
                "checks": checks,
            })

        totals["real_irreducible_factors_with_multiplicity"] += flint_result["factor_count"]
        totals["unordered_factor_partitions"] += flint_result["partitions"]
        totals["nonnegative_factor_pairs"] += flint_result["nonnegative_pairs"]
        totals["counterexamples"] += flint_result["counterexamples"]

    output = {
        "status": (
            "FAIL" if mismatches else
            "PASS_NO_COUNTEREXAMPLES" if totals["counterexamples"] == 0 else
            "COUNTEREXAMPLES_CONFIRMED"
        ),
        "independent_method": (
            "FLINT C qqbar: integer polynomial factorization, exact complex-root "
            "isolation, conjugate pairing, exact algebraic sign decisions"
        ),
        "implementation_language": "C",
        "algebraic_backend": "FLINT qqbar",
        "targets_verified": len(verified),
        "all_supports_covered": len(verified) == expected_count,
        "mismatch_count": len(mismatches),
        "individual_json_files_verified": expected_count,
        "individual_json_mismatch_count": len(individual_mismatches),
        "totals": totals,
        "verified": verified,
        "mismatches": mismatches,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(output, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
    )
    print(json.dumps({
        "status": output["status"],
        "targets_verified": output["targets_verified"],
        "all_supports_covered": output["all_supports_covered"],
        "mismatch_count": output["mismatch_count"],
        "totals": totals,
    }, sort_keys=True))
    return 0 if output["status"] == "PASS_NO_COUNTEREXAMPLES" else 1


if __name__ == "__main__":
    raise SystemExit(main())
