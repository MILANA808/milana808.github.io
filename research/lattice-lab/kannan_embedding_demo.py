#!/usr/bin/env python3
"""Compare Kannan embedding + LLL with exact bounded CVP/SVP oracles."""
from __future__ import annotations

import json

from bounded_lattice_oracles import bounded_cvp, bounded_svp
from kannan_embedding import build_kannan_embedding, squared_norm
from lll_exact import lll_reduce
from lll_verify import verify_lll_basis


def run() -> dict[str, object]:
    basis = ((4, 1), (1, 3))
    target = (5, 5)
    scale = 1
    cvp = bounded_cvp(basis, target, coefficient_bound=3)
    embedded = build_kannan_embedding(basis, target, scale)
    reduced, transform, iterations = lll_reduce(embedded)
    receipt = verify_lll_basis(embedded, reduced, transform)
    svp = bounded_svp(embedded, coefficient_bound=2)

    scale_sweep = []
    for current_scale in range(1, 6):
        current_basis = build_kannan_embedding(basis, target, current_scale)
        current_reduced, current_transform, current_iterations = lll_reduce(
            current_basis
        )
        current_svp = bounded_svp(current_basis, coefficient_bound=2)
        current_receipt = verify_lll_basis(
            current_basis, current_reduced, current_transform
        )
        first = current_reduced[0]
        scale_sweep.append({
            "scale": current_scale,
            "lll_first_vector": first,
            "lll_first_squared_norm": squared_norm(first),
            "bounded_svp_squared_norm": current_svp["squared_norm"],
            "lll_first_matches_bounded_svp_norm":
                squared_norm(first) == current_svp["squared_norm"],
            "lll_first_vector_uses_embedding_coordinate":
                first[-1] != 0,
            "independent_lll_receipt_valid": current_receipt["valid"],
            "lll_iterations": current_iterations,
        })

    return {
        "experiment": "AKSI Kannan embedding: CVP to embedded SVP",
        "basis": basis,
        "target": target,
        "embedding_scale": scale,
        "bounded_cvp": cvp,
        "embedded_basis": embedded,
        "lll_first_vector": reduced[0],
        "lll_first_vector_squared_norm": squared_norm(reduced[0]),
        "lll_iterations": iterations,
        "independent_lll_receipt": receipt,
        "bounded_embedded_svp": svp,
        "lll_first_vector_matches_bounded_svp_norm":
            squared_norm(reduced[0]) == svp["squared_norm"],
        "embedding_scale_sweep": scale_sweep,
        "limits": [
            "The CVP and SVP oracles search only their stated coefficient boxes.",
            "A bounded optimum is not a proof of global optimality.",
            "LLL is not an exact SVP solver.",
            "Embedding scale changes which vector is shortest; this sweep is one tiny example, not a universal tuning rule.",
            "This is a tiny synthetic classical example, not an LWE key-recovery or production cryptanalysis result."
        ]
    }


if __name__ == "__main__":
    print(json.dumps(run(), indent=2, sort_keys=True))
