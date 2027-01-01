"""Isolated, time-bounded runner for the exhaustive Green28 SageMath scan."""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import time
from pathlib import Path
from typing import Any, Iterator


def target_supports(max_degree: int) -> Iterator[tuple[int, ...]]:
    if type(max_degree) is not int or max_degree < 0:
        raise ValueError("max_degree must be a nonnegative built-in integer")
    for degree in range(1, max_degree + 1):
        for mask in range(1 << (degree - 1)):
            support = [0, degree]
            support.extend(e for bit, e in enumerate(range(1, degree)) if (mask >> bit) & 1)
            yield tuple(sorted(support))


def write_json_atomic(path: Path, payload: dict[str, Any]) -> None:
    temporary = path.with_suffix(path.suffix + ".tmp")
    with temporary.open("w", encoding="utf-8") as handle:
        json.dump(payload, handle, indent=2, sort_keys=True)
        handle.write("\n")
        handle.flush()
    temporary.replace(path)


def run_scan(max_degree: int, output: Path, checkpoint: Path, per_target_dir: Path, timeout: int) -> dict[str, Any]:
    supports = list(target_supports(max_degree))
    per_target_dir.mkdir(parents=True, exist_ok=True)
    for pattern in ("target-*.json", "target-*.failure.json"):
        for stale in per_target_dir.glob(pattern):
            stale.unlink()

    results: list[dict[str, Any]] = []
    failures: list[dict[str, Any]] = []
    started = time.perf_counter()
    analyzer = Path(__file__).with_name("green28_factorization_lab.py").resolve()

    def snapshot() -> dict[str, Any]:
        complete = len(results) + len(failures) == len(supports) and not failures
        counterexamples = [item for item in results if item["status"] == "COUNTEREXAMPLE"]
        return {
            "status": "COUNTEREXAMPLE_FOUND" if counterexamples else ("NO_COUNTEREXAMPLE_IN_BOUND" if complete else "INCOMPLETE"),
            "complete": complete,
            "max_degree": max_degree,
            "expected_targets": len(supports),
            "targets_processed": len(results) + len(failures),
            "targets_completed": len(results),
            "targets_failed_or_timed_out": len(failures),
            "remaining_targets": len(supports) - len(results) - len(failures),
            "elapsed_seconds": time.perf_counter() - started,
            "counterexample_count": len(counterexamples),
            "counterexamples": counterexamples,
            "failures": failures,
            "results": results,
            "scope": "complete finite search" if complete else "incomplete run; no conclusion about uncompleted targets",
        }

    for index, support in enumerate(supports):
        target_file = per_target_dir / f"target-{index + 1:02d}.json"
        command = [sys.executable, str(analyzer), "--support", *map(str, support), "--output", str(target_file)]
        target_started = time.perf_counter()
        failure = None
        try:
            completed = subprocess.run(command, capture_output=True, text=True, timeout=timeout, check=False)
            if completed.returncode != 0:
                failure = {"index": index + 1, "support": list(support), "reason": "process_error",
                           "returncode": completed.returncode, "stderr_tail": completed.stderr[-4000:]}
            elif not target_file.is_file():
                failure = {"index": index + 1, "support": list(support), "reason": "missing_result_file"}
            else:
                with target_file.open(encoding="utf-8") as handle:
                    result = json.load(handle)
                result["runner_elapsed_seconds"] = time.perf_counter() - target_started
                results.append(result)
        except subprocess.TimeoutExpired as exc:
            failure = {"index": index + 1, "support": list(support), "reason": "timeout",
                       "timeout_seconds": timeout, "stdout_tail": str(exc.stdout or "")[-2000:],
                       "stderr_tail": str(exc.stderr or "")[-2000:]}
        except (OSError, ValueError, json.JSONDecodeError) as exc:
            failure = {"index": index + 1, "support": list(support), "reason": "runner_error", "error": repr(exc)}

        if failure is not None:
            failures.append(failure)
            write_json_atomic(per_target_dir / f"target-{index + 1:02d}.failure.json", failure)
        state = snapshot()
        write_json_atomic(checkpoint, state)
        print(
            f"[Green28] {index + 1}/{len(supports)} support={list(support)} "
            f"elapsed={state['elapsed_seconds']:.2f}s failures={len(failures)}",
            file=sys.stderr,
            flush=True,
        )

    final = snapshot()
    write_json_atomic(output, final)
    return final


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--max-degree", type=int, default=6)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--checkpoint", type=Path, required=True)
    parser.add_argument("--per-target-dir", type=Path, required=True)
    parser.add_argument("--per-target-timeout", type=int, default=20)
    args = parser.parse_args()
    if args.per_target_timeout < 1:
        parser.error("--per-target-timeout must be positive")
    result = run_scan(args.max_degree, args.output, args.checkpoint, args.per_target_dir, args.per_target_timeout)
    print(json.dumps({key: result[key] for key in ("status", "complete", "targets_completed", "targets_failed_or_timed_out", "remaining_targets")}, indent=2, sort_keys=True))
    if not result["complete"]:
        raise SystemExit(2)


if __name__ == "__main__":
    main()
