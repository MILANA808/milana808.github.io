"""Toy LWE secret-candidate recovery through q-ary Kannan embedding.

The recovery routine receives only public A,b,q and error-bound parameters.
It searches a declared, budgeted coefficient box in the reduced basis,
rather than assuming every useful embedded vector is itself a basis row.
This remains a tiny educational heuristic, not a general LWE solver.
"""
from __future__ import annotations

from itertools import product

from kannan_embedding import build_kannan_embedding
from lll_exact import lll_reduce
from lll_verify import verify_lll_basis
from lwe_toy import Instance
from bounded_coefficient_search import extract_embedding_candidates_pruned


def _require_int(value, label, minimum=None):
    if isinstance(value, bool) or not isinstance(value, int):
        raise TypeError(f"{label} must be an integer")
    if minimum is not None and value < minimum:
        raise ValueError(f"{label} must be at least {minimum}")
    return value


def _integer_matrix(matrix, label):
    result = []
    for row in matrix:
        converted = []
        for value in row:
            converted.append(_require_int(value, label))
        result.append(tuple(converted))
    return tuple(result)


def build_qary_lattice_basis(matrix, modulus: int):
    modulus = _require_int(modulus, "modulus", 2)
    matrix = _integer_matrix(matrix, "matrix entry")
    if not matrix or not matrix[0]:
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


def extract_candidates_from_reduced_basis(
    reduced_basis,
    sample_count: int,
    secret_dimension: int,
    modulus: int,
    error_bound: int,
    embedding_scale: int,
    coefficient_radius: int = 1,
    max_combinations: int = 100_000,
):
    """Search a bounded coefficient box in the reduced basis.

    A useful embedded vector may be a short integer combination of reduced
    rows, not necessarily one row. The explicit box and budget make this
    search cost visible and reproducible.
    """
    reduced = _integer_matrix(reduced_basis, "reduced basis entry")
    sample_count = _require_int(sample_count, "sample_count", 1)
    secret_dimension = _require_int(secret_dimension, "secret_dimension", 1)
    modulus = _require_int(modulus, "modulus", 2)
    error_bound = _require_int(error_bound, "error_bound", 0)
    embedding_scale = _require_int(embedding_scale, "embedding_scale", 1)
    coefficient_radius = _require_int(coefficient_radius, "coefficient_radius", 0)
    max_combinations = _require_int(max_combinations, "max_combinations", 1)

    dimension = sample_count + secret_dimension + 1
    if len(reduced) != dimension or any(len(row) != dimension for row in reduced):
        raise ValueError("reduced basis shape must match the embedded LWE dimension")
    total = (2 * coefficient_radius + 1) ** dimension
    if total > max_combinations:
        raise ValueError(
            f"coefficient search requires {total} combinations; "
            f"budget is {max_combinations}"
        )

    candidates = set()
    tested = 0
    for coefficients in product(
        range(-coefficient_radius, coefficient_radius + 1),
        repeat=dimension,
    ):
        if not any(coefficients):
            continue
        tested += 1
        vector = tuple(
            sum(coefficients[i] * reduced[i][j] for i in range(dimension))
            for j in range(dimension)
        )
        if abs(vector[-1]) != embedding_scale:
            continue
        oriented = vector if vector[-1] > 0 else tuple(-x for x in vector)
        candidate = tuple(
            (-oriented[sample_count + j]) % modulus
            for j in range(secret_dimension)
        )
        # The public sample check is performed by the caller below.
        candidates.add(candidate)

    return {
        "raw_candidates": tuple(sorted(candidates)),
        "combinations_tested": tested,
        "combinations_including_zero": total,
    }


def _candidate_matches_public(candidate, matrix, samples, modulus, error_bound):
    for row, sample in zip(matrix, samples):
        predicted = sum(a * s for a, s in zip(row, candidate)) % modulus
        residue = (sample - predicted) % modulus
        centered = residue if residue <= modulus // 2 else residue - modulus
        if abs(centered) > error_bound:
            return False
    return True


def recover_small_secret_candidates(
    matrix,
    samples,
    modulus: int,
    error_bound: int,
    embedding_scale: int = 1,
    coefficient_radius: int = 1,
    max_combinations: int = 100_000,
):
    """Recover validated candidates from public LWE data only."""
    matrix = _integer_matrix(matrix, "matrix entry")
    samples = tuple(_require_int(x, "sample") for x in samples)
    modulus = _require_int(modulus, "modulus", 3)
    error_bound = _require_int(error_bound, "error_bound", 0)
    if 2 * error_bound >= modulus:
        raise ValueError("error interval must be narrower than the modulus")
    if not matrix or not matrix[0]:
        raise ValueError("matrix must be non-empty")
    m, n = len(matrix), len(matrix[0])
    if len(samples) != m or any(len(row) != n for row in matrix):
        raise ValueError("sample or matrix dimension mismatch")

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

    search = extract_embedding_candidates_pruned(
        reduced,
        sample_count=m,
        secret_dimension=n,
        modulus=modulus,
        embedding_scale=embedding_scale,
        coefficient_radius=coefficient_radius,
        max_combinations=max_combinations,
    )
    candidates = tuple(
        candidate for candidate in search["raw_candidates"]
        if _candidate_matches_public(candidate, matrix, samples, modulus, error_bound)
    )
    return {
        "candidates": candidates,
        "candidate_count": len(candidates),
        "reduced_basis": reduced,
        "transformation": transform,
        "lll_iterations": iterations,
        "independent_lll_receipt": receipt,
        "embedding_scale": embedding_scale,
        "coefficient_radius": coefficient_radius,
        "combinations_tested": search["coefficient_tuples_tested"],
        "matching_embedding_vectors": search["matching_embedding_vectors"],
        "combinations_including_zero": search["combinations_including_zero"],
        "coefficient_prefixes_visited": search["coefficient_prefixes_visited"],
        "coefficient_prefixes_pruned": search["coefficient_prefixes_pruned"],
        "enumeration_complete_within_box": search["enumeration_complete_within_box"],
    }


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
        "coefficient_radius": result["coefficient_radius"],
        "combinations_tested": result["combinations_tested"],
        "scope": "tiny synthetic LWE only; not production cryptanalysis",
    }
