"""Independent degree-six Green28 verifier using exact complex-root isolation.

This verifier deliberately avoids the laboratory's AA polynomial factor()
routine. It isolates roots with Sage's complex_roots algorithm, pairs conjugates
into real quadratics, enumerates factor partitions independently, and compares
the classifications with the laboratory JSON report.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from sage.all import AA, QQ, PolynomialRing, RealIntervalField
from sage.rings.polynomial.complex_roots import complex_roots

R = PolynomialRing(QQ, "x")
RA = PolynomialRing(AA, "x")
x = R.gen()
xa = RA.gen()


def supports_through_degree(max_degree: int):
    for degree in range(1, max_degree + 1):
        for mask in range(1 << (degree - 1)):
            yield tuple([0] + [e for e in range(1, degree)
                               if (mask >> (e - 1)) & 1] + [degree])


def target_from_support(support):
    return sum((x**e for e in support), R.zero())


def real_factors_from_complex_roots(poly):
    """Recover exact real linear/quadratic factors by conjugate pairing."""
    roots = complex_roots(poly, retval="algebraic")
    factors = []
    used = set()
    for i, (root, multiplicity) in enumerate(roots):
        if i in used:
            continue
        if root.imag() == 0:
            factors.extend([xa - AA(root.real())] * int(multiplicity))
            used.add(i)
            continue
        conjugate = root.conjugate()
        partner = next(
            (j for j, (candidate, _) in enumerate(roots)
             if j not in used and candidate == conjugate),
            None,
        )
        if partner is None:
            raise ArithmeticError("non-real root has no exact conjugate partner")
        partner_root, partner_multiplicity = roots[partner]
        if int(partner_multiplicity) != int(multiplicity):
            raise ArithmeticError("conjugate roots have different multiplicities")
        if root.imag() < 0:
            root = partner_root
        real_part = AA(root.real())
        imag_part = AA(root.imag())
        quadratic = xa**2 - 2 * real_part * xa + real_part**2 + imag_part**2
        factors.extend([quadratic] * int(multiplicity))
        used.add(i)
        used.add(partner)
    if sum(f.degree() for f in factors) != poly.degree():
        raise ArithmeticError("isolated roots do not cover rational factor degree")
    return tuple(factors)


def factorization_data(poly):
    factors = []
    groups = []
    for rational_factor, multiplicity in poly.factor():
        real_factors = real_factors_from_complex_roots(rational_factor)
        for _ in range(int(multiplicity)):
            start = len(factors)
            factors.extend(real_factors)
            groups.append((((1 << len(real_factors)) - 1) << start, rational_factor))
    if sum(f.degree() for f in factors) != poly.degree():
        raise ArithmeticError("real factor degree sum mismatch")
    return tuple(factors), tuple(groups)


def rational_group_product(mask, groups):
    covered = 0
    product = R.one()
    for group_mask, rational_factor in groups:
        chosen = mask & group_mask
        if chosen and chosen != group_mask:
            return None
        if chosen == group_mask:
            covered |= group_mask
            product *= rational_factor
    return product.change_ring(AA) if covered == mask else None


def partition_products(target, factors, mask, groups):
    full = (1 << len(factors)) - 1
    if mask == 0:
        return RA.one(), target
    if mask == full:
        return target, RA.one()
    left = rational_group_product(mask, groups)
    right = rational_group_product(full ^ mask, groups)
    if left is None:
        left = RA.one()
        for i, factor in enumerate(factors):
            if mask & (1 << i):
                left *= factor
    if right is None:
        right = RA.one()
        for i, factor in enumerate(factors):
            if not (mask & (1 << i)):
                right *= factor
    return left, right


def nonnegative(poly):
    for coefficient in poly.list():
        for precision in (128, 256, 512, 1024):
            interval = coefficient.interval_fast(RealIntervalField(precision))
            if interval.lower() >= 0:
                break
            if interval.upper() < 0:
                return False
        else:
            if coefficient < 0:
                return False
    return True


def binary(poly):
    return all(coefficient == 0 or coefficient == 1 for coefficient in poly.list())


def classify_support(support):
    target_q = target_from_support(support)
    target = target_q.change_ring(AA)
    factors, groups = factorization_data(target_q)
    full = (1 << len(factors)) - 1
    examined = 0
    nonnegative_pairs = 0
    counterexamples = []
    for mask in range(full + 1):
        if mask > (full ^ mask):
            continue
        left, right = partition_products(target, factors, mask, groups)
        examined += 1
        if not (nonnegative(left) and nonnegative(right)):
            continue
        nonnegative_pairs += 1
        if not (binary(left) and binary(right)):
            counterexamples.append((str(left), str(right)))
    return {
        "factor_count": len(factors),
        "partitions": examined,
        "nonnegative_pairs": nonnegative_pairs,
        "counterexamples": counterexamples,
        "status": "COUNTEREXAMPLE" if counterexamples else "NO_COUNTEREXAMPLE",
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--max-degree", type=int, default=6)
    args = parser.parse_args()
    report = json.loads(args.input.read_text(encoding="utf-8"))
    expected_count = (1 << args.max_degree) - 1
    if report.get("complete") is not True or report.get("targets_completed") != expected_count:
        raise SystemExit(f"engine report is not a complete {expected_count}-target result")
    engine_results = {tuple(item["input_support"]): item for item in report["results"]}
    supports = list(supports_through_degree(args.max_degree))
    if len(engine_results) != expected_count or set(engine_results) != set(supports):
        raise SystemExit(f"engine report does not contain the exact {expected_count}-target support set")

    verified = []
    mismatches = []
    for index, support in enumerate(supports, 1):
        result = classify_support(support)
        engine = engine_results[support]
        checks = {
            "factor_count": result["factor_count"] == engine["real_irreducible_factor_count_with_multiplicity"],
            "partitions": result["partitions"] == engine["unordered_factor_partitions_examined"],
            "nonnegative_pairs": result["nonnegative_pairs"] == engine["nonnegative_factor_pairs"],
            "status": result["status"] == engine["status"],
            "no_counterexample": result["status"] == "NO_COUNTEREXAMPLE",
        }
        verified.append({"support": list(support), "checks": checks})
        if not all(checks.values()):
            mismatches.append({"support": list(support), "independent": result, "engine": engine})
        print(f"[Green28 verifier] {index}/{expected_count} support={list(support)} "
              f"status={result['status']} partitions={result['partitions']}", flush=True)

    output = {
        "status": "PASS" if not mismatches else "FAIL",
        "independent_method": "Sage complex_roots exact root isolation and conjugate pairing",
        "targets_verified": len(verified),
        "all_supports_covered": True,
        "mismatch_count": len(mismatches),
        "mismatches": mismatches,
        "verified": verified,
    }
    args.output.write_text(json.dumps(output, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(json.dumps({k: output[k] for k in
                      ("status", "targets_verified", "all_supports_covered", "mismatch_count")},
                     sort_keys=True))
    if mismatches:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
