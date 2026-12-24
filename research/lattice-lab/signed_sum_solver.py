"""Exact bounded signed-sum search with sound suffix pruning.

This is an executable reference implementation for the mathematical model
in AksiLatticeFormal.lean. It is intentionally small and dependency-free.
The Lean theorems specify the mathematical recurrence; finite tests compare
this Python implementation against an independent brute-force oracle.
"""
from __future__ import annotations

from math import gcd
from typing import Iterable, Optional, Sequence


def _suffix_gcd(weights: Sequence[int]) -> list[int]:
    """gcd of absolute values in each suffix; terminal entry is zero."""
    table = [0] * (len(weights) + 1)
    for i in range(len(weights) - 1, -1, -1):
        table[i] = gcd(abs(weights[i]), table[i + 1])
    return table


def _suffix_capacity(weights: Sequence[int], radius: int) -> list[int]:
    """Maximum absolute contribution of each suffix."""
    table = [0] * (len(weights) + 1)
    for i in range(len(weights) - 1, -1, -1):
        table[i] = table[i + 1] + radius * abs(weights[i])
    return table


def _suffix_residues(
    weights: Sequence[int], radius: int, modulus: int
) -> list[set[int]]:
    """Exact reachable residue sets for every suffix, built right-to-left."""
    table: list[set[int]] = [set() for _ in range(len(weights) + 1)]
    table[-1] = {0}
    coefficients = range(-radius, radius + 1)
    for i in range(len(weights) - 1, -1, -1):
        weight = weights[i]
        tail = table[i + 1]
        table[i] = {
            (coefficient * weight + residue) % modulus
            for coefficient in coefficients
            for residue in tail
        }
    return table


def verify_representation(
    weights: Sequence[int], radius: int, target: int, coefficients: Sequence[int]
) -> bool:
    """Check a returned witness without trusting the search procedure."""
    return (
        type(radius) is int
        and radius >= 0
        and type(target) is int
        and all(type(w) is int for w in weights)
        and all(type(c) is int for c in coefficients)
        and len(weights) == len(coefficients)
        and all(-radius <= c <= radius for c in coefficients)
        and sum(c * w for c, w in zip(coefficients, weights)) == target
    )


def find_signed_representation(
    weights: Iterable[int],
    radius: int,
    scale: int,
    *,
    moduli: Iterable[int] = (2, 3, 5, 7, 11),
) -> Optional[tuple[int, tuple[int, ...]]]:
    """Find c_i in [-radius,radius] with sum(c_i*w_i) in {+scale,-scale}.

    Returns (achieved_target, coefficients), or None if no witness exists.
    Pruning uses a conservative remaining interval, the suffix GCD, and
    exact reachable-residue sets for each requested modulus.

    Negative, zero, repeated and unsorted weights are supported. Passing an
    empty moduli iterable disables modular pruning. Every modulus must be
    an exact built-in integer >= 2; duplicates are removed in first-seen order
    only after every original entry has been validated. Traversal uses an
    explicit stack so input length is not limited by Python recursion depth.
    """
    ws = tuple(weights)
    if type(radius) is not int or radius < 0:
        raise ValueError("radius must be a nonnegative integer")
    if type(scale) is not int:
        raise TypeError("scale must be an integer")
    if any(type(w) is not int for w in ws):
        raise TypeError("all weights must be integers")

    # Strictly validate each original input before any equality-based deduplication.
    # Otherwise values such as 2.0 or 2+0j can compare equal to 2 and
    # disappear before the strict integer-type check sees them.
    raw_moduli = tuple(moduli)
    if any(type(p) is not int or p < 2 for p in raw_moduli):
        raise ValueError("every modulus must be an integer >= 2")
    ps = tuple(dict.fromkeys(raw_moduli))

    targets = (scale,) if scale == 0 else (scale, -scale)
    capacity = _suffix_capacity(ws, radius)
    suffix_gcd = _suffix_gcd(ws)
    residue_tables = {p: _suffix_residues(ws, radius, p) for p in ps}

    def viable_targets(index: int, partial: int, candidates: tuple[int, ...]):
        remaining_capacity = capacity[index]
        divisor = suffix_gcd[index]
        viable = []
        for target in candidates:
            residual = target - partial
            if not -remaining_capacity <= residual <= remaining_capacity:
                continue
            if divisor == 0:
                if residual != 0:
                    continue
            elif residual % divisor != 0:
                continue
            if any(
                residual % p not in residue_tables[p][index]
                for p in ps
            ):
                continue
            viable.append(target)
        return tuple(viable)

    # Each frame stores the state at one DFS depth and the next coefficient
    # to visit. Advancing one coefficient at a time simulates recursive
    # backtracking without consuming the interpreter's call stack.
    viable = viable_targets(0, 0, targets)
    result = None
    if viable:
        if not ws:
            for target in viable:
                if target == 0:
                    result = (target, ())
                    break
        else:
            # Frames store search state; one mutable path holds the active
            # coefficient prefix. This avoids copying an O(depth) tuple at
            # every explored node while retaining the same DFS order.
            stack = [(0, 0, viable, -radius)]
            path: list[int] = []
            while stack:
                index, partial, candidates, next_coefficient = stack[-1]
                if next_coefficient > radius:
                    stack.pop()
                    if stack:
                        path.pop()
                    continue

                stack[-1] = (index, partial, candidates, next_coefficient + 1)
                coefficient = next_coefficient
                child_index = index + 1
                child_partial = partial + coefficient * ws[index]
                child_viable = viable_targets(
                    child_index, child_partial, candidates
                )
                if not child_viable:
                    continue

                if child_index == len(ws):
                    for target in child_viable:
                        if child_partial == target:
                            result = (target, tuple(path) + (coefficient,))
                            break
                    if result is not None:
                        break
                else:
                    path.append(coefficient)
                    stack.append((
                        child_index,
                        child_partial,
                        child_viable,
                        -radius,
                    ))

    if result is not None and not verify_representation(ws, radius, result[0], result[1]):
        raise AssertionError("internal error: returned witness failed independent verification")
    return result
