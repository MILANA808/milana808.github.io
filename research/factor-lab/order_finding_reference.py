"""AKSI small-instance order-finding reference.

This is a classical reference oracle for testing the arithmetic/post-processing
around Shor's algorithm. It does NOT perform quantum phase estimation and must
not be described as a quantum order-finding implementation.
"""
from __future__ import annotations

from math import gcd


def multiplicative_order(a: int, modulus: int, *, max_steps: int = 1_000_000) -> int:
    """Return the least r>0 with a**r == 1 (mod modulus), by bounded search."""
    if not isinstance(a, int) or isinstance(a, bool):
        raise ValueError("a must be an integer")
    if not isinstance(modulus, int) or isinstance(modulus, bool) or modulus < 2:
        raise ValueError("modulus must be an integer >= 2")
    if not isinstance(max_steps, int) or isinstance(max_steps, bool) or max_steps < 1:
        raise ValueError("max_steps must be a positive integer")
    a %= modulus
    if gcd(a, modulus) != 1:
        raise ValueError("a and modulus must be coprime")
    value = 1
    for r in range(1, max_steps + 1):
        value = (value * a) % modulus
        if value == 1:
            return r
    raise TimeoutError("order not found within max_steps")


def recover_factors_from_order(a: int, modulus: int, order: int) -> tuple[int, int] | None:
    """Apply the classical final step of Shor factor recovery, given a valid order."""
    if not all(isinstance(v, int) and not isinstance(v, bool) for v in (a, modulus, order)):
        raise ValueError("a, modulus and order must be integers")
    if modulus < 2 or order < 1:
        raise ValueError("modulus must be >= 2 and order must be positive")
    a %= modulus
    if gcd(a, modulus) != 1:
        raise ValueError("a and modulus must be coprime")
    if pow(a, order, modulus) != 1:
        raise ValueError("order is not valid for the supplied a and modulus")
    if order % 2:
        return None
    half_power = pow(a, order // 2, modulus)
    if half_power in (1, modulus - 1):
        return None
    p = gcd(half_power - 1, modulus)
    q = gcd(half_power + 1, modulus)
    if 1 < p < modulus and 1 < q < modulus and p * q == modulus:
        return tuple(sorted((p, q)))
    return None


def reference_factor_via_order(a: int, modulus: int, *, max_steps: int = 1_000_000):
    """Classical demonstration: compute order classically, then recover factors."""
    order = multiplicative_order(a, modulus, max_steps=max_steps)
    return {
        "a": a,
        "modulus": modulus,
        "order": order,
        "factors": recover_factors_from_order(a, modulus, order),
        "method": "classical_bounded_order_search",
        "quantum_phase_estimation_used": False,
    }
