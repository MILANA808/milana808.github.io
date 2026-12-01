"""AKSI Factor Lab 0.1 — transparent educational factorization baselines.

No cryptographic security claims. Miller–Rabin is deterministic only for n < 2**64
with the documented base set; above that range this module reports probable-prime
status based on fixed bases. Pollard rho is a heuristic, not a polynomial-time
algorithm and has no worst-case runtime guarantee.
"""
from __future__ import annotations

from dataclasses import dataclass, asdict
from math import gcd, isqrt
from typing import Dict, List

_U64_LIMIT = 1 << 64
_U64_BASES = (2, 325, 9375, 28178, 450775, 9780504, 1795265022)
_PROBABLE_BASES = (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37)


@dataclass
class FactorStats:
    primality_rounds: int = 0
    modular_exponentiations: int = 0
    rho_iterations: int = 0
    gcd_calls: int = 0
    splits: int = 0


def is_probable_prime(n: int, stats: FactorStats | None = None) -> bool:
    """Miller–Rabin; exact for unsigned 64-bit integers, probable above."""
    if n < 2:
        return False
    small = (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37)
    for p in small:
        if n == p:
            return True
        if n % p == 0:
            return False
    d, s = n - 1, 0
    while d % 2 == 0:
        d //= 2
        s += 1
    bases = _U64_BASES if n < _U64_LIMIT else _PROBABLE_BASES
    for a in bases:
        a %= n
        if a in (0, 1):
            continue
        if stats:
            stats.primality_rounds += 1
            stats.modular_exponentiations += 1
        x = pow(a, d, n)
        if x in (1, n - 1):
            continue
        for _ in range(s - 1):
            x = (x * x) % n
            if x == n - 1:
                break
        else:
            return False
    return True


def _rho_brent(n: int, stats: FactorStats, seed: int, iteration_limit: int) -> int | None:
    if n % 2 == 0:
        return 2
    # Deterministic sequence of parameters makes runs reproducible.
    y = (seed * seed + 1) % (n - 1) + 1
    c = (2 * seed + 1) % (n - 1) + 1
    m, g, r, q = 128, 1, 1, 1
    while g == 1 and stats.rho_iterations < iteration_limit:
        x = y
        for _ in range(r):
            y = (y * y + c) % n
            stats.rho_iterations += 1
            if stats.rho_iterations >= iteration_limit:
                return None
        k = 0
        while k < r and g == 1:
            ys = y
            for _ in range(min(m, r - k)):
                y = (y * y + c) % n
                stats.rho_iterations += 1
                q = (q * abs(x - y)) % n
                if stats.rho_iterations >= iteration_limit:
                    return None
            stats.gcd_calls += 1
            g = gcd(q, n)
            k += m
        r *= 2
    if g == n:
        while stats.rho_iterations < iteration_limit:
            ys = (ys * ys + c) % n
            stats.rho_iterations += 1
            stats.gcd_calls += 1
            g = gcd(abs(x - ys), n)
            if g > 1:
                break
    return g if 1 < g < n else None


def factor_integer(n: int, *, iteration_limit: int = 2_000_000) -> tuple[Dict[int, int], dict]:
    """Return prime/probable-prime multiplicities and transparent work counters.

    Accepts positive integers >= 1. For n > 2**64, primality is probable, not
    proven. A failed rho search raises RuntimeError rather than fabricating factors.
    """
    if not isinstance(n, int) or isinstance(n, bool) or n < 1:
        raise ValueError("n must be a positive integer")
    if iteration_limit < 1:
        raise ValueError("iteration_limit must be positive")
    stats = FactorStats()
    original = n
    factors: List[int] = []
    stack = [n] if n > 1 else []
    seed = 1
    while stack:
        value = stack.pop()
        if is_probable_prime(value, stats):
            factors.append(value)
            continue
        divisor = None
        for p in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
            if value % p == 0:
                divisor = p
                break
        while divisor is None:
            divisor = _rho_brent(value, stats, seed, iteration_limit)
            seed += 1
            if divisor is None:
                if seed > 32:
                    raise RuntimeError(f"Pollard rho did not find a factor within budget for {value}")
        stats.splits += 1
        stack.extend((divisor, value // divisor))
    result: Dict[int, int] = {}
    for p in factors:
        result[p] = result.get(p, 0) + 1
    reconstructed = 1
    for p, exponent in result.items():
        reconstructed *= p ** exponent
    if reconstructed != original:
        raise AssertionError("factor reconstruction invariant failed")
    return dict(sorted(result.items())), asdict(stats)
