#!/usr/bin/env python3
"""Toy elliptic-curve relation-generation baseline; educational only.

Uses a tiny prime-order curve over F_103. It demonstrates the complete
factor-base relation pipeline on a deliberately insecure toy group:
  1. enumerate a small factor base,
  2. collect point decompositions P = Q_i + Q_j,
  3. turn decompositions into linear equations in discrete logs,
  4. solve the linear system modulo the subgroup order,
  5. recover and verify a target discrete logarithm.

This is NOT a practical ECDLP algorithm and makes no claim about Ed25519.
"""
from __future__ import annotations
import json

P_FIELD = 103
A = 0
B = 5
GROUP_ORDER = 97
GENERATOR = (2, 42)
FACTOR_BASE_X_MAX = 8
TARGET_LOG = 56


def inv(x: int) -> int:
    return pow(x % P_FIELD, -1, P_FIELD)


def point_add(p1, p2):
    if p1 is None:
        return p2
    if p2 is None:
        return p1
    x1, y1 = p1
    x2, y2 = p2
    if x1 == x2 and (y1 + y2) % P_FIELD == 0:
        return None
    if p1 == p2:
        if y1 % P_FIELD == 0:
            return None
        slope = ((3 * x1 * x1 + A) * inv(2 * y1)) % P_FIELD
    else:
        slope = ((y2 - y1) * inv(x2 - x1)) % P_FIELD
    x3 = (slope * slope - x1 - x2) % P_FIELD
    y3 = (slope * (x1 - x3) - y1) % P_FIELD
    return (x3, y3)


def scalar_mul(k: int, point):
    result = None
    addend = point
    while k:
        if k & 1:
            result = point_add(result, addend)
        addend = point_add(addend, addend)
        k >>= 1
    return result


def enumerate_curve_points():
    points = [None]
    for x in range(P_FIELD):
        for y in range(P_FIELD):
            if (y * y - (x * x * x + A * x + B)) % P_FIELD == 0:
                points.append((x, y))
    return points


def solve_unique_mod_prime(matrix, rhs, modulus):
    """Gauss-Jordan solve over a prime field; require a unique solution."""
    if not isinstance(modulus, int) or modulus < 2:
        raise ValueError("modulus must be a prime integer")
    if modulus % 2 == 0:
        if modulus != 2:
            raise ValueError("modulus must be prime")
    else:
        divisor = 3
        while divisor * divisor <= modulus:
            if modulus % divisor == 0:
                raise ValueError("modulus must be prime")
            divisor += 2
    if not matrix:
        raise ValueError("relation matrix must be nonempty")
    if len(matrix) != len(rhs):
        raise ValueError("relation matrix and right-hand side dimensions must match")
    cols = len(matrix[0])
    if cols == 0 or any(len(row) != cols for row in matrix):
        raise ValueError("relation matrix must be nonempty and rectangular")
    aug = [[v % modulus for v in row] + [b % modulus]
           for row, b in zip(matrix, rhs)]
    rows = len(aug)
    pivot_row = 0
    pivot_cols = []
    for col in range(cols):
        pivot = next((r for r in range(pivot_row, rows)
                      if aug[r][col] % modulus), None)
        if pivot is None:
            continue
        aug[pivot_row], aug[pivot] = aug[pivot], aug[pivot_row]
        scale = pow(aug[pivot_row][col], -1, modulus)
        aug[pivot_row] = [(v * scale) % modulus for v in aug[pivot_row]]
        for r in range(rows):
            if r != pivot_row and aug[r][col]:
                factor = aug[r][col]
                aug[r] = [(aug[r][c] - factor * aug[pivot_row][c]) % modulus
                          for c in range(cols + 1)]
        pivot_cols.append(col)
        pivot_row += 1
        if pivot_row == rows:
            break
    if len(pivot_cols) != cols:
        raise ValueError(f"relation matrix rank {len(pivot_cols)} != {cols}")
    for r in range(pivot_row, rows):
        if all(aug[r][c] == 0 for c in range(cols)) and aug[r][cols] != 0:
            raise ValueError("inconsistent relation system")
    solution = [0] * cols
    for r, col in enumerate(pivot_cols):
        solution[col] = aug[r][cols]
    return solution, len(pivot_cols)


def main():
    points = enumerate_curve_points()
    assert len(points) == GROUP_ORDER
    assert scalar_mul(GROUP_ORDER, GENERATOR) is None
    assert GENERATOR in points

    # Choose the lower-y representative for each x-coordinate in the base.
    factor_base = []
    for x in range(FACTOR_BASE_X_MAX + 1):
        candidates = [q for q in points if q is not None and q[0] == x]
        if candidates:
            factor_base.append(min(candidates, key=lambda q: q[1]))
    assert GENERATOR in factor_base
    factor_base = list(dict.fromkeys(factor_base))
    generator_index = factor_base.index(GENERATOR)

    decompositions = {}
    for i, q1 in enumerate(factor_base):
        for j, q2 in enumerate(factor_base):
            summed = point_add(q1, q2)
            if summed is not None and summed not in decompositions:
                decompositions[summed] = (i, j)

    relation_rows, relation_rhs, relation_records = [], [], []
    for k in range(1, GROUP_ORDER):
        target = scalar_mul(k, GENERATOR)
        pair = decompositions.get(target)
        if pair is None:
            continue
        i, j = pair
        row = [0] * len(factor_base)
        row[i] += 1
        row[j] += 1
        rhs = (k - row[generator_index]) % GROUP_ORDER  # log(G) = 1
        relation_rows.append(row[:generator_index] + row[generator_index + 1:])
        relation_rhs.append(rhs)
        relation_records.append({
            "k": k, "target": target, "factor_base_indices": [i, j],
            "equation_coefficients_full": row
        })

    unknown_logs, rank = solve_unique_mod_prime(
        relation_rows, relation_rhs, GROUP_ORDER
    )
    recovered_logs, cursor = [], 0
    for i, _point in enumerate(factor_base):
        if i == generator_index:
            recovered_logs.append(1)
        else:
            recovered_logs.append(unknown_logs[cursor])
            cursor += 1

    factor_base_checks = [
        scalar_mul(log_q, GENERATOR) == q
        for q, log_q in zip(factor_base, recovered_logs)
    ]
    assert all(factor_base_checks)

    target_point = scalar_mul(TARGET_LOG, GENERATOR)
    target_pair = decompositions.get(target_point)
    assert target_pair is not None
    i, j = target_pair
    recovered_target_log = (recovered_logs[i] + recovered_logs[j]) % GROUP_ORDER
    target_verified = (
        recovered_target_log == TARGET_LOG
        and scalar_mul(recovered_target_log, GENERATOR) == target_point
    )
    assert target_verified

    all_relations_rechecked = all(
        point_add(factor_base[r["factor_base_indices"][0]],
                  factor_base[r["factor_base_indices"][1]]) == r["target"]
        for r in relation_records
    )
    assert all_relations_rechecked

    result = {
        "experiment": "toy_factor_base_relation_generation",
        "warning": "Tiny educational curve only; no implication for Ed25519 or real-world ECDLP.",
        "curve": {
            "field_prime": P_FIELD, "a": A, "b": B,
            "curve_cardinality_including_infinity": len(points),
            "prime_subgroup_order": GROUP_ORDER, "generator": GENERATOR
        },
        "factor_base": factor_base,
        "factor_base_discrete_logs_recovered": recovered_logs,
        "relations_collected": len(relation_records),
        "relation_matrix_rank": rank,
        "unknown_factor_base_logs": len(factor_base) - 1,
        "factor_base_log_checks_passed": sum(factor_base_checks),
        "factor_base_log_checks_total": len(factor_base_checks),
        "target": {
            "known_test_log": TARGET_LOG, "point": target_point,
            "decomposition_indices": [i, j],
            "recovered_log": recovered_target_log, "verified": target_verified
        },
        "all_relations_rechecked": all_relations_rechecked,
        "relations": relation_records
    }
    print(json.dumps(result, indent=2))
    return result


if __name__ == "__main__":
    main()
