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
    first_norm = squared_norm(reduced[0])
    return {
        "experiment": "AKSI Kannan embedding: CVP to embedded SVP",
        "basis": basis,
        "target": target,
        "embedding_scale": scale,
        "bounded_cvp": cvp,
        "embedded_basis": embedded,
        "lll_first_vector": reduced[0],
        "lll_first_vector_squared_norm": first_norm,
        "lll_iterations": iterations,
        "independent_lll_receipt": receipt,
        "bounded_embedded_svp": svp,
        "lll_first_vector_matches_bounded_svp_norm": first_norm == svp["squared_norm"],
        "limits": [
            "The CVP and SVP oracles search only their stated coefficient boxes.",
            "A bounded optimum is not a proof of global optimality.",
            "LLL is not an exact SVP solver.",
            "This is a tiny synthetic classical example, not an LWE key-recovery or production cryptanalysis result."
        ]
    }


if __name__ == "__main__":
    print(json.dumps(run(), indent=2, sort_keys=True))
