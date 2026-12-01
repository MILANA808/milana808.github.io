"""Toy LWE secret-candidate recovery through q-ary Kannan embedding.

The recovery routine receives only public A,b,q and error-bound parameters.
It does not receive the planted secret or error vector. It extracts candidates
from reduced embedded basis rows and validates them against all public samples.
This is intentionally restricted to tiny synthetic small-secret instances.
"""
from __future__ import annotations

from kannan_embedding import build_kannan_embedding
from lll_exact import lll_reduce
from lll_verify import verify_lll_basis
from lwe_toy import Instance, candidate_matches


def build_qary_lattice_basis(matrix, modulus: int):
    matrix = tuple(tuple(map(int, row)) for row in matrix)
    if modulus < 2 or not matrix or not matrix[0]:
        raise ValueError("invalid modulus or empty matrix")
    m, n = len(matrix), len(matrix[0])
    if any(len(row) != n for row in matrix):
        raise ValueError("matrix rows must have equal dimensions")

    rows = []
    for i in range(m):
        rows.append(
            tuple(modulus * int(i == j) for j in range(m)) + (0,) * n
        )
    for j in range(n):
        rows.append(
            tuple(matrix[i][j] for i in range(m))
            + tuple(int(j == k) for k in range(n))
        )
    return tuple(rows)


def recover_small_secret_candidates(
    matrix,
    samples,
    modulus: int,
    error_bound: int,
    embedding_scale: int = 1,
):
    """Recover validated signed-secret candidates from public LWE data only."""
    matrix = tuple(tuple(map(int, row)) for row in matrix)
    samples = tuple(map(int, samples))
    if not matrix or not matrix[0]:
        raise ValueError("matrix must be non-empty")
    m, n = len(matrix), len(matrix[0])
    if len(samples) != m or any(len(row) != n for row in matrix):
        raise ValueError("sample or matrix dimension mismatch")
    if error_bound < 0:
        raise ValueError("error_bound must be non-negative")

    qary_basis = build_qary_lattice_basis(matrix, modulus)
    target = samples + (0,) * n
    embedded = build_kannan_embedding(
        qary_basis, target, scale=embedding_scale
    )
    reduced, transform, iterations = lll_reduce(embedded)
    receipt = verify_lll_basis(embedded, reduced, transform)
    if not receipt["valid"]:
        raise AssertionError(
            f"independent LLL verification failed: {receipt['failures']}"
        )

    candidates = set()
    for row in reduced:
        if abs(row[-1]) != embedding_scale:
            continue
        oriented = tuple(row if row[-1] > 0 else (-x for x in row))
        candidate = tuple((-oriented[m + j]) % modulus for j in range(n))
        # Validation uses public A,b,q and the declared error bound only.
        if _candidate_matches_public(
            candidate, matrix, samples, modulus, error_bound
        ):
            candidates.add(candidate)

    return {
        "candidates": tuple(sorted(candidates)),
        "candidate_count": len(candidates),
        "reduced_basis": reduced,
        "transformation": transform,
        "lll_iterations": iterations,
        "independent_lll_receipt": receipt,
        "embedding_scale": embedding_scale,
    }


def _candidate_matches_public(candidate, matrix, samples, modulus, error_bound):
    for row, sample in zip(matrix, samples):
        predicted = sum(a * s for a, s in zip(row, candidate)) % modulus
        residue = (sample - predicted) % modulus
        centered = residue if residue <= modulus // 2 else residue - modulus
        if abs(centered) > error_bound:
            return False
    return True


def run_demo(instance: Instance, embedding_scale: int = 1):
    """Run recovery without passing instance.secret/errors into the solver."""
    result = recover_small_secret_candidates(
        instance.matrix,
        instance.samples,
        instance.params.q,
        instance.params.error_bound,
        embedding_scale,
    )
    planted_mod_q = tuple(x % instance.params.q for x in instance.secret)
    return {
        "experiment": "toy small-secret LWE via q-ary Kannan embedding + LLL",
        "parameters": {
            "q": instance.params.q,
            "n": instance.params.n,
            "m": instance.params.m,
            "error_bound": instance.params.error_bound,
        },
        "embedding_scale": embedding_scale,
        "recovered_candidates": result["candidates"],
        "candidate_count": result["candidate_count"],
        "planted_secret_found_for_test_only":
            planted_mod_q in result["candidates"],
        "independent_lll_receipt_valid":
            result["independent_lll_receipt"]["valid"],
        "lll_iterations": result["lll_iterations"],
        "scope": "tiny synthetic small-secret LWE only; not production cryptanalysis",
    }
