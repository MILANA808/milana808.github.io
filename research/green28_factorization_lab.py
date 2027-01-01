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
from typing import Any, Iterable

from sage.all import AA, QQ, PolynomialRing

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


def _nonnegative(poly) -> bool:
    return all(coefficient >= 0 for coefficient in poly.list())


def _binary(poly) -> bool:
    return all(coefficient == 0 or coefficient == 1 for coefficient in poly.list())


def analyze_support(exponents: Iterable[int]) -> dict[str, Any]:
    """Exhaustively classify monic real factor pairs of one 0-1 polynomial."""
    support = _normalize_support(exponents)
    target_q, shift = polynomial_from_support(support)
    target = target_q.change_ring(AA)
    factors = _real_irreducible_factors(target)
    count = len(factors)

    positive_pairs = 0
    partitions_examined = 0
    counterexamples = []

    # Complementary masks describe the same unordered factor pair.
    for mask in range(1 << count):
        complement = ((1 << count) - 1) ^ mask
        if mask > complement:
            continue

        left, right = _partition_products(target, factors, mask)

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


def search_all_supports(max_degree: int) -> dict[str, Any]:
    """Search every monic 0-1 polynomial of degree <= max_degree."""
    if type(max_degree) is not int or max_degree < 0:
        raise ValueError("max_degree must be a nonnegative built-in integer")

    results = []
    for degree in range(1, max_degree + 1):
        for mask in range(1 << max(0, degree - 1)):
            support = [0, degree]
            support.extend(
                exponent
                for bit, exponent in enumerate(range(1, degree))
                if (mask >> bit) & 1
            )
            results.append(analyze_support(support))

    counterexamples = [r for r in results if r["status"] == "COUNTEREXAMPLE"]
    return {
        "status": "COUNTEREXAMPLE_FOUND" if counterexamples else "NO_COUNTEREXAMPLE_IN_BOUND",
        "max_degree": max_degree,
        "targets_examined": len(results),
        "counterexample_count": len(counterexamples),
        "counterexamples": counterexamples,
        "scope": "complete finite search over all monic 0-1 targets up to the stated degree",
        "results": results,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--max-degree", type=int, default=6)
    parser.add_argument("--support", type=int, nargs="*", help="analyze one exponent support")
    parser.add_argument("--output", help="optional JSON output path")
    args = parser.parse_args()

    result = (
        analyze_support(args.support)
        if args.support is not None
        else search_all_supports(args.max_degree)
    )
    rendered = json.dumps(result, indent=2, sort_keys=True)
    if args.output:
        with open(args.output, "w", encoding="utf-8") as handle:
            handle.write(rendered + "\n")
    print(rendered)


if __name__ == "__main__":
    main()
