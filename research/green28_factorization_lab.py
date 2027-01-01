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

    AA is real closed, so irreducibles have degree one or two. The exact
    factorization object certifies that the returned multiset multiplies to
    the input polynomial; no approximate roots are used.
    """
    factorization = poly.factor()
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



def _real_factorization_data(target_q):
    """Factor over QQ first and retain exact rational-factor groupings.

    Each irreducible factor over QQ splits over AA into real linear/quadratic
    factors. Keeping that grouping lets a complete rational group be
    represented by its original QQ polynomial, avoiding expensive exact-zero
    comparisons after multiplying its algebraic roots back together.
    """
    factors = []
    rational_groups = []
    for rational_factor, multiplicity in target_q.factor():
        real_factors = _real_irreducible_factors(rational_factor.change_ring(AA))
        if sum(f.degree() for f in real_factors) != rational_factor.degree():
            raise ArithmeticError("real factors do not cover rational factor degree")
        for _ in range(int(multiplicity)):
            first_index = len(factors)
            factors.extend(real_factors)
            group_mask = ((1 << len(real_factors)) - 1) << first_index
            rational_groups.append((group_mask, rational_factor))
    if sum(f.degree() for f in factors) != target_q.degree():
        raise ArithmeticError("real factor degrees do not sum to target degree")
    return tuple(factors), tuple(rational_groups)


def _rational_product_for_mask(mask, rational_groups, parent):
    """Return an exact QQ product when mask is a union of full QQ groups."""
    covered = 0
    product = R_QQ.one()
    for group_mask, rational_factor in rational_groups:
        selected = mask & group_mask
        if selected and selected != group_mask:
            return None
        if selected == group_mask:
            covered |= group_mask
            product *= rational_factor
    if covered != mask:
        return None
    return product.change_ring(parent.base_ring())


def _partition_products(target, factors, mask, rational_groups=()):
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

    complement = full_mask ^ mask
    left = _rational_product_for_mask(mask, rational_groups, target.parent())
    right = _rational_product_for_mask(complement, rational_groups, target.parent())
    if left is None:
        left = target.parent().one()
        for index, factor in enumerate(factors):
            if (mask >> index) & 1:
                left *= factor
    if right is None:
        right = target.parent().one()
        for index, factor in enumerate(factors):
            if not ((mask >> index) & 1):
                right *= factor
    return left, right


def _coefficient_nonnegative(coefficient, coefficient_index: int = 0) -> bool:
    """Prove coefficient sign with certified intervals, then exact fallback."""
    for precision in (128, 256, 512, 1024):
        interval = coefficient.interval_fast(RealIntervalField(precision))
        if interval.lower() >= 0:
            return True
        if interval.upper() < 0:
            return False
    return bool(coefficient >= 0)


def _nonnegative(poly) -> bool:
    return all(_coefficient_nonnegative(coefficient, index)
               for index, coefficient in enumerate(poly.list()))


def _binary(poly) -> bool:
    return all(coefficient == 0 or coefficient == 1 for coefficient in poly.list())


def analyze_support(exponents: Iterable[int]) -> dict[str, Any]:
    """Exhaustively classify monic real factor pairs of one 0-1 polynomial."""
    support = _normalize_support(exponents)
    target_q, shift = polynomial_from_support(support)
    target = target_q.change_ring(AA)
    factors, rational_groups = _real_factorization_data(target_q)
    count = len(factors)

    positive_pairs = 0
    partitions_examined = 0
    counterexamples = []

    # Complementary masks describe the same unordered factor pair.
    for mask in range(1 << count):
        complement = ((1 << count) - 1) ^ mask
        if mask > complement:
            continue

        left, right = _partition_products(target, factors, mask, rational_groups)

        partitions_examined += 1
        # This mask partitions the complete factor multiset returned by the
        # exact factorization above, so left * right equals target by
        # construction. Avoid repeating an expensive AA coefficient equality
        # test for every partition.
        if not (_nonnegative(left) and _nonnegative(right)):
            continue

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
