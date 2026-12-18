#!/usr/bin/env python3
"""Toy-only ECDLP baseline: BSGS and Pollard rho on small prime-field curves.

Not a production cryptanalysis tool. It intentionally tests tiny public curves
and makes no extrapolation to Ed25519 or any real key.
"""
import json
import math
import random


class Curve:
    def __init__(self, p, a, b):
        self.p, self.a, self.b = p, a % p, b % p
        if p < 5 or (4 * pow(self.a, 3, p) + 27 * pow(self.b, 2, p)) % p == 0:
            raise ValueError("invalid or singular curve")
        self.ops = 0

    def add(self, P, Q):
        self.ops += 1
        p = self.p
        if P is None:
            return Q
        if Q is None:
            return P
        x1, y1 = P
        x2, y2 = Q
        if x1 == x2 and (y1 + y2) % p == 0:
            return None
        if P == Q:
            if y1 == 0:
                return None
            slope = ((3 * x1 * x1 + self.a) * pow(2 * y1, -1, p)) % p
        else:
            slope = ((y2 - y1) * pow((x2 - x1) % p, -1, p)) % p
        x3 = (slope * slope - x1 - x2) % p
        return x3, (slope * (x1 - x3) - y1) % p

    def mul(self, k, P):
        out, addend = None, P
        while k:
            if k & 1:
                out = self.add(out, addend)
            addend = self.add(addend, addend)
            k >>= 1
        return out

    def points(self):
        out = [None]
        for x in range(self.p):
            rhs = (x**3 + self.a * x + self.b) % self.p
            out.extend((x, y) for y in range(self.p) if y * y % self.p == rhs)
        return out


def prime_factors(n):
    factors, d = [], 2
    while d * d <= n:
        if n % d == 0:
            factors.append(d)
            while n % d == 0:
                n //= d
        d += 1
    if n > 1:
        factors.append(n)
    return factors


def prime_subgroup(curve):
    points = curve.points()
    group_order = len(points)
    for q in sorted(prime_factors(group_order), reverse=True):
        cofactor = group_order // q
        for R in points[1:]:
            P = curve.mul(cofactor, R)
            if P is not None and curve.mul(q, P) is None:
                curve.ops = 0
                return group_order, q, P
    raise RuntimeError("no nontrivial prime-order subgroup")


def bsgs(curve, P, Q, order):
    curve.ops = 0
    m = math.isqrt(order) + 1
    table, current = {}, None
    for j in range(m):
        table[current] = j
        current = curve.add(current, P)
    mP = curve.mul(m, P)
    minus_mP = None if mP is None else (mP[0], (-mP[1]) % curve.p)
    gamma = Q
    for i in range(m + 1):
        if gamma in table:
            candidate = (i * m + table[gamma]) % order
            if curve.mul(candidate, P) == Q:
                return candidate, curve.ops
        gamma = curve.add(gamma, minus_mP)
    raise RuntimeError("BSGS failed")


def pollard_rho(curve, P, Q, order, seed=20261204, max_restarts=100):
    rng = random.Random(seed)
    curve.ops = 0
    for attempt in range(1, max_restarts + 1):
        jumps = []
        for _ in range(16):
            da, db = rng.randrange(order), rng.randrange(order)
            jumps.append((curve.add(curve.mul(da, P), curve.mul(db, Q)), da, db))

        def step(state):
            X, a, b = state
            bucket = 0 if X is None else ((X[0] ^ (X[1] << 1)) % len(jumps))
            T, da, db = jumps[bucket]
            return curve.add(X, T), (a + da) % order, (b + db) % order

        a0, b0 = rng.randrange(order), rng.randrange(order)
        X0 = curve.add(curve.mul(a0, P), curve.mul(b0, Q))
        tortoise = (X0, a0, b0)
        hare = step(step((X0, a0, b0)))
        for _ in range(20 * order + 100):
            if tortoise[0] == hare[0]:
                break
            tortoise = step(tortoise)
            hare = step(step(hare))
        else:
            continue
        _, a1, b1 = tortoise
        _, a2, b2 = hare
        denominator = (b1 - b2) % order
        if denominator:
            candidate = ((a2 - a1) * pow(denominator, -1, order)) % order
            if curve.mul(candidate, P) == Q:
                return candidate, curve.ops, attempt
    raise RuntimeError("rho failed after all restarts")


def run():
    results = []
    for p, a, b in [(103, 1, 1), (107, 2, 5), (131, 2, 7), (137, 1, 3)]:
        curve = Curve(p, a, b)
        group_order, q, P = prime_subgroup(curve)
        secret = 37 % q or 1
        Q = curve.mul(secret, P)
        x_bsgs, ops_bsgs = bsgs(curve, P, Q, q)
        x_rho, ops_rho, restarts = pollard_rho(curve, P, Q, q)
        assert x_bsgs == x_rho == secret
        results.append({
            "p": p, "a": a, "b": b, "curve_order": group_order,
            "prime_subgroup_order": q, "secret_for_test_only": secret,
            "bsgs_recovered": x_bsgs, "bsgs_group_ops_including_setup": ops_bsgs,
            "rho_recovered": x_rho, "rho_group_ops_including_setup": ops_rho,
            "rho_restarts": restarts, "status": "PASS"
        })
    return results


if __name__ == "__main__":
    print(json.dumps(run(), indent=2))
