"""Tiny Module-LWE recovery experiment with independent exhaustive oracle.

The lattice candidate extractor is classical LLL plus a finite coefficient box.
The oracle enumerates every secret coefficient tuple in a declared signed box.
Both see only public A,b and declared bounds; planted values are used only by
the fixture generator and by the test report after recovery has completed.
"""
from __future__ import annotations

from itertools import product

from bounded_coefficient_search import extract_embedding_candidates_pruned
from kannan_embedding import build_kannan_embedding
from lll_exact import lll_reduce
from lll_verify import verify_lll_basis
from module_lwe_lattice import build_module_qary_lattice_basis, expand_module_matrix
from module_lwe_ring import matrix_vector_mul, sample


def _flatten(vector):
    return tuple(c for poly in vector for c in poly)


def _signed_values(bound):
    if isinstance(bound, bool) or not isinstance(bound, int) or bound < 0:
        raise ValueError("bound must be a non-negative integer")
    return tuple(range(-bound, bound + 1))


def validate_public_candidate(matrix, samples, candidate, q, error_bound):
    predicted = matrix_vector_mul(matrix, candidate, q)
    if len(predicted) != len(samples):
        return False
    for p, b in zip(predicted, samples):
        residual = tuple((x - y) % q for x, y in zip(b, p))
        centered = tuple(x if x <= q // 2 else x - q for x in residual)
        if any(abs(x) > error_bound for x in centered):
            return False
    return True


def exhaustive_secret_oracle(matrix, samples, q, secret_bound, error_bound):
    """Return every admissible secret in the full declared coefficient box."""
    if not matrix or not matrix[0]:
        raise ValueError("matrix must be non-empty")
    d = len(matrix[0])
    n = len(matrix[0][0])
    choices = _signed_values(secret_bound)
    candidates = []
    for coefficients in product(choices, repeat=d * n):
        secret = tuple(
            tuple(coefficients[j * n:(j + 1) * n]) for j in range(d)
        )
        if validate_public_candidate(matrix, samples, secret, q, error_bound):
            candidates.append(tuple(c % q for poly in secret for c in poly))
    return tuple(sorted(set(candidates)))


def recover_module_lwe_candidates(
    matrix, samples, q, error_bound, secret_bound=None, embedding_scale=1,
    coefficient_radius=1, max_combinations=100_000,
):
    """Recover candidates from public module samples only."""
    if not matrix or not matrix[0]:
        raise ValueError("matrix must be non-empty")
    m, d = len(matrix), len(matrix[0])
    n = len(matrix[0][0])
    if len(samples) != m or any(len(row) != n for row in samples):
        raise ValueError("sample dimensions do not match matrix")
    basis = build_module_qary_lattice_basis(matrix, q)
    target = _flatten(samples) + (0,) * (d * n)
    embedded = build_kannan_embedding(basis, target, embedding_scale)
    reduced, transform, iterations = lll_reduce(embedded)
    receipt = verify_lll_basis(embedded, reduced, transform)
    if not receipt["valid"]:
        raise AssertionError(f"independent LLL verification failed: {receipt['failures']}")
    search = extract_embedding_candidates_pruned(
        reduced,
        sample_count=m * n,
        secret_dimension=d * n,
        modulus=q,
        embedding_scale=embedding_scale,
        coefficient_radius=coefficient_radius,
        max_combinations=max_combinations,
    )
    if secret_bound is not None:
        _signed_values(secret_bound)
    candidates = []
    for flat in search["raw_candidates"]:
        secret = tuple(
            tuple(flat[j * n:(j + 1) * n]) for j in range(d)
        )
        in_secret_box = (secret_bound is None or all(
            abs(c if c <= q // 2 else c - q) <= secret_bound
            for c in flat
        ))
        if in_secret_box and validate_public_candidate(matrix, samples, secret, q, error_bound):
            candidates.append(flat)
    return {
        "candidates": tuple(sorted(set(candidates))),
        "raw_candidates": search["raw_candidates"],
        "lll_receipt": receipt,
        "lll_iterations": iterations,
        "coefficient_box_size": search["combinations_including_zero"],
        "matching_embedding_vectors": search["matching_embedding_vectors"],
        "prefixes_visited": search["coefficient_prefixes_visited"],
        "prefixes_pruned": search["coefficient_prefixes_pruned"],
        "enumeration_complete_within_box": search["enumeration_complete_within_box"],
    }


def run_fixture(seed=1, q=17, secret_bound=1, error_bound=1):
    """Generate a deterministic tiny instance and compare public-data methods."""
    import random
    rng = random.Random(seed)
    n, m, d = 2, 2, 1
    matrix = tuple(
        (tuple(rng.randrange(q) for _ in range(n)),)
        for _ in range(m)
    )
    secret = (tuple(rng.randint(-secret_bound, secret_bound) for _ in range(n)),)
    error = tuple(
        tuple(rng.randint(-error_bound, error_bound) for _ in range(n))
        for _ in range(m)
    )
    samples = sample(matrix, secret, error, q)
    recovered = recover_module_lwe_candidates(
        matrix, samples, q, error_bound, secret_bound=secret_bound,
        coefficient_radius=1, max_combinations=100_000,
    )
    oracle = exhaustive_secret_oracle(
        matrix, samples, q, secret_bound, error_bound
    )
    planted = tuple(c % q for poly in secret for c in poly)
    return {
        "seed": seed,
        "q": q,
        "ring_degree": n,
        "module_rank_secret": d,
        "module_rank_samples": m,
        "secret_coefficient_bound": secret_bound,
        "error_coefficient_bound": error_bound,
        "oracle_candidate_count": len(oracle),
        "lattice_candidate_count": len(recovered["candidates"]),
        "lattice_candidates_subset_of_oracle": set(recovered["candidates"]).issubset(set(oracle)),
        "planted_secret_in_oracle": planted in oracle,
        "planted_secret_recovered": planted in recovered["candidates"],
        "candidate_sets_equal": set(recovered["candidates"]) == set(oracle),
        "lll_receipt_valid": recovered["lll_receipt"]["valid"],
        "coefficient_box_size": recovered["coefficient_box_size"],
        "prefixes_visited": recovered["prefixes_visited"],
        "prefixes_pruned": recovered["prefixes_pruned"],
    }

def run_sweep(seed_start=1, instances=8, q=17, secret_bound=1, error_bound=1):
    """Run a deterministic batch and aggregate exact-oracle comparisons."""
    if isinstance(seed_start, bool) or not isinstance(seed_start, int):
        raise ValueError("seed_start must be an integer")
    if isinstance(instances, bool) or not isinstance(instances, int) or instances < 1:
        raise ValueError("instances must be a positive integer")
    reports = [run_fixture(seed_start + i, q, secret_bound, error_bound) for i in range(instances)]
    return {
        "experiment": "tiny negacyclic Module-LWE: LLL/Kannan vs exhaustive secret oracle",
        "seed_start": seed_start,
        "instances": instances,
        "q": q,
        "secret_coefficient_bound": secret_bound,
        "error_coefficient_bound": error_bound,
        "all_lll_receipts_valid": all(x["lll_receipt_valid"] for x in reports),
        "all_lattice_candidate_sets_within_oracle": all(
            x["lattice_candidates_subset_of_oracle"] for x in reports
        ),
        "planted_secret_in_oracle_count": sum(x["planted_secret_in_oracle"] for x in reports),
        "planted_secret_recovered_count": sum(x["planted_secret_recovered"] for x in reports),
        "exact_candidate_set_agreement_count": sum(x["candidate_sets_equal"] for x in reports),
        "total_oracle_candidates": sum(x["oracle_candidate_count"] for x in reports),
        "total_lattice_candidates": sum(x["lattice_candidate_count"] for x in reports),
        "cases": reports,
        "scope": "tiny synthetic instances only; no production cryptanalysis claim",
    }


if __name__ == "__main__":
    import argparse
    import json
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed-start", type=int, default=1)
    parser.add_argument("--instances", type=int, default=8)
    parser.add_argument("--q", type=int, default=17)
    parser.add_argument("--secret-bound", type=int, default=1)
    parser.add_argument("--error-bound", type=int, default=1)
    args = parser.parse_args()
    print(json.dumps(run_sweep(
        args.seed_start, args.instances, args.q, args.secret_bound, args.error_bound
    ), indent=2, sort_keys=True))
