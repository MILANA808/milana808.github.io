"""Exact finite-degree factorization laboratory for the Green28 polynomial problem.

Run with SageMath:
    sage -python research/green28_factorization_lab.py --max-degree 8
    sage -python -m unittest discover -s research/tests -p test_green28_factorization_lab.py

For a fixed monic 0-1 polynomial, the search is exhaustive over all monic
real factor pairs. Roots and coefficient comparisons are exact algebraic
operations in Sage's QQbar/AA fields; no floating-point tolerance is used.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
from typing import Any, Iterable

from sage.all import AA, QQ, PolynomialRing, RealIntervalField

R_QQ = PolynomialRing(QQ, "x")
R_AA = PolynomialRing(AA, "x")
x_QQ = R_QQ.gen()
x_AA = R_AA.gen()


def _normalize_support(exponents: Iterable[int]) -> tuple[int, ...]:
    raw = tuple(exponents)
    if not raw:
        raise ValueError("support must be nonempty")
    if any(type(e) is not int or e < 0 for e in raw):
        raise ValueError("exponents must be nonnegative built-in integers")
    if len(set(raw)) != len(raw):
        raise ValueError("duplicate exponents would create coefficients > 1")
    return tuple(sorted(raw))


def polynomial_from_support(exponents: Iterable[int]):
    """Build the 0-1 polynomial represented by a finite exponent support."""
    support = _normalize_support(exponents)
    shift = support[0]
    normalized = tuple(e - shift for e in support)
    return sum((x_QQ**e for e in normalized), R_QQ.zero()), shift


def _real_irreducible_factors(poly):
    """Return all monic real-irreducible factors over AA, with multiplicity.

    AA is a real-closed field. Consequently its univariate irreducibles have
    degree one or two: real roots give linear factors and conjugate non-real
    roots give irreducible quadratics. Sage performs this exact factorization
    directly over AA, avoiding explicit composita of separately represented
    QQbar roots.
    """
    print("[Green28] stage=AA_factor begin", file=sys.stderr, flush=True)
    factorization = poly.factor()
    print("[Green28] stage=AA_factor end", file=sys.stderr, flush=True)
    factors = []

    for factor, multiplicity in factorization:
        if factor.degree() not in (1, 2):
            raise ArithmeticError(
                "factor over the real algebraic field has unexpected degree "
                f"{factor.degree()}"
            )
        if factor.leading_coefficient() != 1:
            raise ArithmeticError("real irreducible factor is not monic")
        factors.extend([factor] * int(multiplicity))

    # Sage exact factor() returns a Factorization object representing poly.
    # Multiplying AA factors back and comparing can force PARI to construct a
    # huge compositum of independently represented algebraic coefficients.
    # That redundant equality check caused the observed 1 GiB PARI overflow.
    # Check the degree sum here; exact product identity is inherited from the
    # exact factorization object and each later mask partitions that full list.
    if sum(f.degree() for f in factors) != poly.degree():
        raise ArithmeticError("real factor degrees do not sum to target degree")
    return tuple(factors)


def _partition_products(target, factors, mask):
    """Build one partition without reconstructing the full target from factors.

    The empty/full subset products are known exactly and should be represented
    directly by 1 and target. Multiplying every algebraic factor back together
    is redundant and was the source of the observed PARI compositum blow-up.
    """
    full_mask = (1 << len(factors)) - 1
    if mask == 0:
        return target.parent().one(), target
    if mask == full_mask:
        return target, target.parent().one()

    left = target.parent().one()
    right = target.parent().one()
    for index, factor in enumerate(factors):
        if (mask >> index) & 1:
            left *= factor
        else:
            right *= factor
    return left, right


def _coefficient_nonnegative(coefficient, coefficient_index: int = 0) -> bool:
    """Prove coefficient sign with certified intervals, then exact fallback."""
    for precision in (128, 256, 512, 1024):
        print(
            f"[Green28] sign coefficient={coefficient_index} interval_precision={precision} begin",
            file=sys.stderr, flush=True,
        )
        interval = coefficient.interval_fast(RealIntervalField(precision))
        print(
            f"[Green28] sign coefficient={coefficient_index} interval={interval}",
            file=sys.stderr, flush=True,
        )
        if interval.lower() >= 0:
            return True
        if interval.upper() < 0:
            return False
    print(
        f"[Green28] sign coefficient={coefficient_index} exact_fallback begin",
        file=sys.stderr, flush=True,
    )
    result = bool(coefficient >= 0)
    print(
        f"[Green28] sign coefficient={coefficient_index} exact_fallback end result={result}",
        file=sys.stderr, flush=True,
    )
    return result


def _nonnegative(poly) -> bool:
    for index, coefficient in enumerate(poly.list()):
        print(
            f"[Green28] sign polynomial_degree={poly.degree()} coefficient={index} begin",
            file=sys.stderr, flush=True,
        )
        if not _coefficient_nonnegative(coefficient, index):
            return False
    return True


def _binary(poly) -> bool:
    return all(coefficient == 0 or coefficient == 1 for coefficient in poly.list())


def analyze_support(exponents: Iterable[int]) -> dict[str, Any]:
    """Exhaustively classify monic real factor pairs of one 0-1 polynomial."""
    support = _normalize_support(exponents)
    target_q, shift = polynomial_from_support(support)
    target = target_q.change_ring(AA)
    print("[Green28] stage=factorization begin", file=sys.stderr, flush=True)
    factors = _real_irreducible_factors(target)
    print("[Green28] stage=partition_search begin", file=sys.stderr, flush=True)
    count = len(factors)

    positive_pairs = 0
    partitions_examined = 0
    counterexamples = []

    # Complementary masks describe the same unordered factor pair.
    for mask in range(1 << count):
        complement = ((1 << count) - 1) ^ mask
        if mask > complement:
            continue

        print(f"[Green28] stage=partition mask={mask} products", file=sys.stderr, flush=True)
        left, right = _partition_products(target, factors, mask)
        print(f"[Green28] stage=partition mask={mask} signs", file=sys.stderr, flush=True)

        partitions_examined += 1
        # This mask partitions the complete factor multiset returned by the
        # exact factorization above, so left * right equals target by
        # construction. Avoid repeating an expensive AA coefficient equality
        # test for every partition.
        if not (_nonnegative(left) and _nonnegative(right)):
            continue

        print(f"[Green28] stage=partition mask={mask} binary", file=sys.stderr, flush=True)
        positive_pairs += 1
        if not (_binary(left) and _binary(right)):
            counterexamples.append({
                "left_coefficients_low_to_high": [str(c) for c in left.list()],
                "right_coefficients_low_to_high": [str(c) for c in right.list()],
                "left_polynomial": str(left),
                "right_polynomial": str(right),
            })

    status = "COUNTEREXAMPLE" if counterexamples else "NO_COUNTEREXAMPLE"
    return {
        "status": status,
        "input_support": list(support),
        "normalized_support": [e - shift for e in support],
        "common_shift": shift,
        "target_polynomial": str(target_q),
        "degree": int(target_q.degree()),
        "real_irreducible_factor_count_with_multiplicity": count,
        "unordered_factor_partitions_examined": partitions_examined,
        "nonnegative_factor_pairs": positive_pairs,
        "counterexamples": counterexamples,
        "scope": "exact and exhaustive for this fixed target polynomial",
    }


def _write_json_atomic(path: str, payload: dict[str, Any]) -> None:
    temporary = path + ".tmp"
    with open(temporary, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, indent=2, sort_keys=True)
        handle.write("\n")
        handle.flush()
        os.fsync(handle.fileno())
    os.replace(temporary, path)


def search_all_supports(max_degree: int, checkpoint_path: str | None = None) -> dict[str, Any]:
    """Search every monic 0-1 target, atomically checkpointing each result."""
    if type(max_degree) is not int or max_degree < 0:
        raise ValueError("max_degree must be a nonnegative built-in integer")

    expected_targets = sum(1 << (degree - 1) for degree in range(1, max_degree + 1))
    results = []
    started = time.perf_counter()

    def snapshot(complete: bool) -> dict[str, Any]:
        counterexamples = [r for r in results if r["status"] == "COUNTEREXAMPLE"]
        return {
            "status": ("COUNTEREXAMPLE_FOUND" if counterexamples else
                       "NO_COUNTEREXAMPLE_IN_BOUND" if complete else "IN_PROGRESS"),
            "complete": complete,
            "max_degree": max_degree,
            "targets_examined": len(results),
            "expected_targets": expected_targets,
            "remaining_targets": expected_targets - len(results),
            "elapsed_seconds": time.perf_counter() - started,
            "counterexample_count": len(counterexamples),
            "counterexamples": counterexamples,
            "scope": ("complete finite search over all monic 0-1 targets up to the stated degree"
                      if complete else "partial checkpoint; not a complete search and not evidence of absence"),
            "results": results,
        }

    for degree in range(1, max_degree + 1):
        for mask in range(1 << max(0, degree - 1)):
            target_started = time.perf_counter()
            support = [0, degree]
            support.extend(exponent for bit, exponent in enumerate(range(1, degree)) if (mask >> bit) & 1)
            result = analyze_support(support)
            result["elapsed_seconds"] = time.perf_counter() - target_started
            results.append(result)
            complete = len(results) == expected_targets
            progress = snapshot(complete)
            if checkpoint_path:
                _write_json_atomic(checkpoint_path, progress)
            print(
                f"[Green28] {len(results)}/{expected_targets} targets; degree={degree}; support={support}; "
                f"target_seconds={result['elapsed_seconds']:.3f}; elapsed_seconds={progress['elapsed_seconds']:.3f}",
                file=sys.stderr, flush=True,
            )
    return snapshot(True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--max-degree", type=int, default=6)
    parser.add_argument("--support", type=int, nargs="*", help="analyze one exponent support")
    parser.add_argument("--output", help="optional JSON output path")
    parser.add_argument("--checkpoint", help="atomically write progress after every target")
    args = parser.parse_args()

    result = (
        analyze_support(args.support)
        if args.support is not None
        else search_all_supports(args.max_degree, checkpoint_path=args.checkpoint)
    )
    rendered = json.dumps(result, indent=2, sort_keys=True)
    if args.output:
        with open(args.output, "w", encoding="utf-8") as handle:
            handle.write(rendered + "\n")
    print(rendered)


if __name__ == "__main__":
    main()
