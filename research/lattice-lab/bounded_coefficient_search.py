"""Exact branch-and-bound enumeration in a bounded reduced-basis box.

This enumerator is complete inside the declared coefficient box. It uses the
last-coordinate constraint of Kannan embedding (±M) to prune prefixes whose
remaining coefficient capacity cannot reach either target. It is not a global
CVP/SVP solver and does not search outside the box.
"""
from __future__ import annotations

from math import gcd


def _integer_rows(rows):
    result = []
    for row in rows:
        converted = []
        for value in row:
            if isinstance(value, bool) or not isinstance(value, int):
                raise TypeError("reduced basis entries must be integers")
            converted.append(value)
        result.append(tuple(converted))
    return tuple(result)


def _require_int(value, label, minimum=None):
    if isinstance(value, bool) or not isinstance(value, int):
        raise TypeError(f"{label} must be an integer")
    if minimum is not None and value < minimum:
        raise ValueError(f"{label} must be at least {minimum}")
    return value


def build_suffix_residue_tables(weights, coefficient_radius, moduli):
    """Build exact reachable-residue sets for every suffix and modulus.

    table[i] is exactly the set of residues of
    sum(coeff[j] * weights[j] for j >= i), with each coefficient in
    [-coefficient_radius, coefficient_radius].  The recurrence is the
    executable counterpart of suffixResiduesDP / suffix_residues_dp_eq_exhaustive
    in formal/AksiLatticeFormal.lean.
    """
    raw_weights = tuple(weights)
    if any(isinstance(w, bool) or not isinstance(w, int) for w in raw_weights):
        raise TypeError("weights must contain only integers")
    radius = _require_int(coefficient_radius, "coefficient_radius", 0)
    normalized_moduli = tuple(moduli)
    if any(isinstance(p, bool) or not isinstance(p, int)
           for p in normalized_moduli):
        raise TypeError("moduli must contain only integers")
    if any(p < 2 for p in normalized_moduli):
        raise ValueError("moduli must be >= 2")

    result = {}
    for modulus in normalized_moduli:
        table = [set() for _ in range(len(raw_weights) + 1)]
        table[len(raw_weights)] = {0}
        for index in range(len(raw_weights) - 1, -1, -1):
            table[index] = {
                (residue + coefficient * raw_weights[index]) % modulus
                for residue in table[index + 1]
                for coefficient in range(-radius, radius + 1)
            }
        result[modulus] = table
    return result



def residue_can_reach_signed_target(index, partial, embedding_scale,
                                    active_residue_checks):
    """Return whether either one consistent signed target survives all moduli.

    This is a necessary-condition filter: False proves that neither signed
    target has a completion in the bounded suffix; True is not a witness.
    """
    positive_possible = True
    negative_possible = True
    for prime, reachable in active_residue_checks[index]:
        positive_possible = positive_possible and (
            (embedding_scale - partial) % prime in reachable
        )
        negative_possible = negative_possible and (
            (-embedding_scale - partial) % prime in reachable
        )
        if not positive_possible and not negative_possible:
            return False
    return positive_possible or negative_possible


def _interval_can_reach_signed_target(partial: int, capacity: int, scale: int) -> bool:
    """Necessary interval condition for reaching either +scale or -scale."""
    low, high = partial - capacity, partial + capacity
    return (low <= scale <= high) or (low <= -scale <= high)


def _build_suffix_gcd_table(weights):
    """Return gcd(abs(weights[i:])) for every suffix, with terminal value 0.

    This is the executable right-to-left fold modeled by listWeightGcd in
    formal/AksiLatticeFormal.lean.
    """
    table = [0] * (len(weights) + 1)
    for index in range(len(weights) - 1, -1, -1):
        table[index] = gcd(table[index + 1], abs(weights[index]))
    return table


def _gcd_can_reach_signed_target(partial: int, suffix_gcd: int, scale: int) -> bool:
    """Necessary divisibility condition for either signed target."""
    # Every remaining contribution is a multiple of this gcd.
    # gcd == 0 means every remaining weight is zero, so suffix contribution
    # must be exactly zero.
    if suffix_gcd == 0:
        return partial == scale or partial == -scale
    return ((scale - partial) % suffix_gcd == 0
            or (-scale - partial) % suffix_gcd == 0)


def extract_embedding_candidates_pruned(
    reduced_basis,
    sample_count: int,
    secret_dimension: int,
    modulus: int,
    embedding_scale: int,
    coefficient_radius: int = 1,
    max_combinations: int = 100_000,
):
    """Enumerate all coefficient tuples in the box that produce last coord ±M.

    Completeness is relative to [-radius,radius]^dimension. The preflight
    budget conservatively bounds the full box, even though pruning visits
    fewer leaves. Candidate interpretation matches the existing Kannan
    extractor: orient the embedding coordinate positive and negate the
    secret block modulo q.
    """
    rows = _integer_rows(reduced_basis)
    sample_count = _require_int(sample_count, "sample_count", 1)
    secret_dimension = _require_int(secret_dimension, "secret_dimension", 1)
    modulus = _require_int(modulus, "modulus", 2)
    embedding_scale = _require_int(embedding_scale, "embedding_scale", 1)
    radius = _require_int(coefficient_radius, "coefficient_radius", 0)
    budget = _require_int(max_combinations, "max_combinations", 1)

    dimension = sample_count + secret_dimension + 1
    if len(rows) != dimension or any(len(row) != dimension for row in rows):
        raise ValueError("reduced basis shape must match the embedded LWE dimension")
    total = (2 * radius + 1) ** dimension
    if total > budget:
        raise ValueError(f"coefficient search requires {total} combinations; budget is {budget}")

    weights = tuple(row[-1] for row in rows)
    suffix_capacity = [0] * (dimension + 1)
    for index in range(dimension - 1, -1, -1):
        suffix_capacity[index] = suffix_capacity[index + 1] + radius * abs(weights[index])

    suffix_gcd = _build_suffix_gcd_table(weights)

    # Exact suffix-residue dynamic programs; see the separately tested helper.
    residue_moduli = (2, 3, 5, 7, 11)
    suffix_residues = build_suffix_residue_tables(
        weights, radius, residue_moduli
    )
    # Skip a modulus at a depth once every residue is reachable: it cannot
    # prune any branch there, so checking it would only add overhead.
    active_residue_checks = {
        index: tuple(
            (prime, table[index])
            for prime, table in suffix_residues.items()
            if len(table[index]) < prime
        )
        for index in range(dimension + 1)
    }

    coefficients = [0] * dimension
    candidates = set()
    visited_nodes = 0
    pruned_prefixes = 0
    gcd_pruned_prefixes = 0
    residue_pruned_prefixes = 0
    matching_leaves = 0

    def visit(index: int, partial_last: int) -> None:
        nonlocal visited_nodes, pruned_prefixes, gcd_pruned_prefixes
        nonlocal residue_pruned_prefixes, matching_leaves
        visited_nodes += 1
        capacity = suffix_capacity[index]
        if not _interval_can_reach_signed_target(partial_last, capacity, embedding_scale):
            pruned_prefixes += 1
            return
        if not _gcd_can_reach_signed_target(partial_last, suffix_gcd[index], embedding_scale):
            pruned_prefixes += 1
            gcd_pruned_prefixes += 1
            return
        if not residue_can_reach_signed_target(
            index, partial_last, embedding_scale, active_residue_checks
        ):
            pruned_prefixes += 1
            residue_pruned_prefixes += 1
            return
        if index == dimension:
            if abs(partial_last) != embedding_scale or not any(coefficients):
                return
            matching_leaves += 1
            vector = tuple(
                sum(coefficients[i] * rows[i][j] for i in range(dimension))
                for j in range(dimension)
            )
            oriented = vector if vector[-1] > 0 else tuple(-x for x in vector)
            candidate = tuple(
                (-oriented[sample_count + j]) % modulus
                for j in range(secret_dimension)
            )
            candidates.add(candidate)
            return
        for coefficient in range(-radius, radius + 1):
            coefficients[index] = coefficient
            visit(index + 1, partial_last + coefficient * weights[index])
        coefficients[index] = 0

    visit(0, 0)
    return {
        "raw_candidates": tuple(sorted(candidates)),
        "combinations_including_zero": total,
        "matching_embedding_vectors": matching_leaves,
        "coefficient_prefixes_visited": visited_nodes,
        "coefficient_prefixes_pruned": pruned_prefixes,
        "coefficient_prefixes_pruned_by_gcd": gcd_pruned_prefixes,
        "coefficient_prefixes_pruned_by_residue": residue_pruned_prefixes,
        "residue_moduli": residue_moduli,
        "enumeration_complete_within_box": True,
    }
