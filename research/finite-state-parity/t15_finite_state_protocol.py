#!/usr/bin/env python3
"""T15 finite-state parity protocol: blinded training split and independent evaluator."""
from __future__ import annotations
import argparse, hashlib, itertools, json, math, random, secrets
from fractions import Fraction
from pathlib import Path
from typing import Any

SCHEMA = "aksi.t15-finite-state-training.v1"
FEATURE_NAMES = [f"f{index:02d}" for index in range(16)]

def strict_json(data: bytes) -> Any:
    def pairs(items):
        result = {}
        for key, value in items:
            if key in result: raise ValueError(f"duplicate JSON key: {key}")
            result[key] = value
        return result
    return json.loads(data.decode("utf-8"), object_pairs_hook=pairs)

def canonical_bytes(value: Any) -> bytes:
    return (json.dumps(value, sort_keys=True, indent=2, ensure_ascii=False) + "\n").encode("utf-8")

def payloads():
    return list(itertools.product((0, 1), repeat=4))

def all_edges():
    edges = []
    for before in payloads():
        for move in range(4):
            after = list(before); after[move] ^= 1; after_tuple = tuple(after)
            if before < after_tuple: edges.append((before, move, after_tuple))
    if len(edges) != 32: raise AssertionError("four-bit hypercube must have 32 undirected edges")
    return edges

def feature_vector(payload, parity_override=None):
    if len(payload) != 4 or any(bit not in (0, 1) for bit in payload):
        raise ValueError("payload must contain exactly four bits")
    parity = sum(payload) % 2 if parity_override is None else parity_override
    if parity not in (0, 1): raise ValueError("parity register must be a bit")
    values = [parity]
    for degree in range(1, 5):
        for indices in itertools.combinations(range(4), degree):
            values.append(math.prod(payload[index] for index in indices))
    if len(values) != 16: raise AssertionError("unexpected square-free feature width")
    return values

def edge_delta(edge):
    before, _move, after = edge
    left, right = feature_vector(before), feature_vector(after)
    return [b - a for a, b in zip(left, right)]

def rank(rows, width=16):
    if any(len(row) != width for row in rows): raise ValueError("matrix row width mismatch")
    matrix = [[Fraction(value) for value in row] for row in rows]
    pivot_row = 0
    for column in range(width):
        selected = next((i for i in range(pivot_row, len(matrix)) if matrix[i][column]), None)
        if selected is None: continue
        matrix[pivot_row], matrix[selected] = matrix[selected], matrix[pivot_row]
        pivot = matrix[pivot_row][column]
        matrix[pivot_row] = [value / pivot for value in matrix[pivot_row]]
        for index in range(len(matrix)):
            if index == pivot_row or not matrix[index][column]: continue
            factor = matrix[index][column]
            matrix[index] = [a - factor * b for a, b in zip(matrix[index], matrix[pivot_row])]
        pivot_row += 1
        if pivot_row == len(matrix): break
    return pivot_row

def primitive(values):
    divisor = 0
    for value in values: divisor = math.gcd(divisor, abs(value))
    if divisor == 0: raise ValueError("zero vector is not an invariant candidate")
    result = [value // divisor for value in values]
    first = next(value for value in result if value)
    return result if first > 0 else [-value for value in result]

def independent_nullspace(rows, width=16):
    if not rows or any(len(row) != width for row in rows):
        raise ValueError("training matrix is empty or has the wrong width")
    matrix = [[Fraction(value) for value in row] for row in rows]
    pivots, pivot_row = [], 0
    for column in range(width):
        selected = next((i for i in range(pivot_row, len(matrix)) if matrix[i][column]), None)
        if selected is None: continue
        matrix[pivot_row], matrix[selected] = matrix[selected], matrix[pivot_row]
        pivot = matrix[pivot_row][column]
        matrix[pivot_row] = [value / pivot for value in matrix[pivot_row]]
        for index in range(len(matrix)):
            if index == pivot_row: continue
            factor = matrix[index][column]
            if factor:
                matrix[index] = [a - factor * b for a, b in zip(matrix[index], matrix[pivot_row])]
        pivots.append(column); pivot_row += 1
        if pivot_row == len(matrix): break
    free = [column for column in range(width) if column not in pivots]
    if len(free) != 1: raise ValueError(f"expected unique nullspace; rank={len(pivots)}, nullity={len(free)}")
    solution = [Fraction(0) for _ in range(width)]
    solution[free[0]] = Fraction(1)
    for index, pivot in enumerate(pivots): solution[pivot] = -matrix[index][free[0]]
    denominator = math.lcm(*(value.denominator for value in solution))
    return primitive([int(value * denominator) for value in solution])

def seeded_split(seed):
    if len(seed) < 32: raise ValueError("T15 split seed must contain at least 256 bits")
    ordered = all_edges()
    order_seed = int.from_bytes(hashlib.sha256(seed + b"t15-edge-order").digest(), "big")
    random.Random(order_seed).shuffle(ordered)
    training_edges, training_rows, current_rank = [], [], 0
    for edge in ordered:
        row = edge_delta(edge); next_rank = rank(training_rows + [row])
        if next_rank > current_rank:
            training_edges.append(edge); training_rows.append(row); current_rank = next_rank
        if current_rank == 15: break
    if current_rank != 15 or len(training_edges) != 15:
        raise RuntimeError("could not construct a full-rank T15 training split")
    training_keys = set(training_edges)
    holdout_edges = [edge for edge in ordered if edge not in training_keys]
    if len(holdout_edges) != 17: raise AssertionError("T15 must retain 17 disjoint holdout transitions")
    return training_edges, holdout_edges

def make_training(seed, source_revision="unknown"):
    training_edges, _holdout = seeded_split(seed)
    rows = [edge_delta(edge) for edge in training_edges]
    if rank(rows) != 15: raise AssertionError("T15 training observations must have rank 15")
    return {
        "schema": SCHEMA, "feature_names": FEATURE_NAMES,
        "transition_delta_rows": rows, "training_transition_count": len(rows),
        "feature_width": 16, "training_rank": 15,
        "seed_commitment_sha256": hashlib.sha256(seed).hexdigest(),
        "source_revision": source_revision,
        "claim_scope": "finite-four-bit-parity-protocol-training-only"
    }

def evaluate(training, candidate_report, seed):
    if training.get("schema") != SCHEMA: raise ValueError("unexpected T15 training schema")
    if training.get("feature_names") != FEATURE_NAMES: raise ValueError("T15 opaque feature coordinates do not match")
    if candidate_report.get("schema") != "aksi.t15-finite-state-discovery.v1":
        raise ValueError("unexpected T15 discovery report schema")
    training_bytes = canonical_bytes(training)
    training_hash = hashlib.sha256(training_bytes).hexdigest()
    if candidate_report.get("training_sha256") != training_hash:
        raise ValueError("candidate report is not bound to the exact training artifact")
    if candidate_report.get("feature_names") != FEATURE_NAMES: raise ValueError("candidate feature order mismatch")
    if candidate_report.get("rank") != 15 or candidate_report.get("nullity") != 1:
        raise ValueError("discovery did not recover a unique one-dimensional nullspace")
    regenerated = make_training(seed, training.get("source_revision", "unknown"))
    if regenerated != training: raise ValueError("training artifact does not match the committed split seed")
    training_edges, holdout_edges = seeded_split(seed)
    expected = independent_nullspace(training["transition_delta_rows"])
    raw_candidate = candidate_report.get("coefficients")
    if not isinstance(raw_candidate, list) or len(raw_candidate) != 16:
        raise ValueError("candidate coefficient vector has the wrong width")
    if any(isinstance(value, bool) or not isinstance(value, (int, str)) for value in raw_candidate):
        raise ValueError("candidate coefficients must be exact integers or decimal strings")
    if any(isinstance(value, str) and not value.lstrip("-").isdigit() for value in raw_candidate):
        raise ValueError("candidate coefficients must be canonical decimal integers")
    candidate = primitive([int(value) for value in raw_candidate])
    if candidate != expected:
        raise ValueError("candidate differs from the independently recomputed exact nullspace")
    holdout_rows = [edge_delta(edge) for edge in holdout_edges]
    residuals = [sum(a * b for a, b in zip(candidate, row)) for row in holdout_rows]
    if any(value != 0 for value in residuals): raise ValueError("candidate failed a held-out transition")
    mutation_residuals = []
    for before, _move, after in holdout_edges:
        left = feature_vector(before)
        wrong_right = feature_vector(after, parity_override=sum(before) % 2)
        mutated_row = [b - a for a, b in zip(left, wrong_right)]
        mutation_residuals.append(sum(a * b for a, b in zip(candidate, mutated_row)))
    if any(value == 0 for value in mutation_residuals):
        raise ValueError("mutated parity-control transition was not rejected")
    trivial_residuals = [sum(row) for row in holdout_rows]
    if any(value == 0 for value in trivial_residuals): raise ValueError("all-ones negative control unexpectedly passed")
    training_set, holdout_set = set(training_edges), set(holdout_edges)
    if training_set & holdout_set or len(training_set | holdout_set) != 32:
        raise ValueError("training/holdout split is overlapping or incomplete")
    report = {
        "schema": "aksi.t15-finite-state-evaluation.v1",
        "source_revision": training.get("source_revision", "unknown"),
        "training_sha256": training_hash,
        "candidate_sha256": hashlib.sha256(json.dumps(candidate_report, sort_keys=True, separators=(",", ":")).encode("utf-8")).hexdigest(),
        "independent_nullspace": {"rank": 15, "nullity": 1, "primitive_coefficients": expected, "candidate_matches_independent_nullspace": True},
        "holdout": {
            "generated_from_seed_after_discovery": True,
            "seed_sha256": hashlib.sha256(seed).hexdigest(),
            "training_transition_count": len(training_edges),
            "holdout_transition_count": len(holdout_edges),
            "holdout_zero_residuals": len(residuals),
            "all_holdout_transitions_passed": all(value == 0 for value in residuals),
            "training_holdout_disjoint": True,
            "full_transition_graph_covered": True
        },
        "negative_controls": {
            "mutated_parity_control_rejected": all(value != 0 for value in mutation_residuals),
            "mutated_residuals": [str(value) for value in mutation_residuals],
            "all_ones_candidate_rejected": all(value != 0 for value in trivial_residuals),
            "all_ones_residuals": [str(value) for value in trivial_residuals]
        },
        "accepted_on_finite_holdout": True,
        "claim_boundary": "finite Boolean protocol only; no general autonomous-discovery or novelty claim"
    }
    report["evaluation_sha256"] = hashlib.sha256(json.dumps(report, sort_keys=True, separators=(",", ":")).encode("utf-8")).hexdigest()
    return report

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    prepare = sub.add_parser("prepare")
    prepare.add_argument("--revision", default="unknown")
    prepare.add_argument("--training", required=True, type=Path)
    prepare.add_argument("--seed", required=True, type=Path)
    evaluator = sub.add_parser("evaluate")
    evaluator.add_argument("--training", required=True, type=Path)
    evaluator.add_argument("--candidate", required=True, type=Path)
    evaluator.add_argument("--seed", required=True, type=Path)
    evaluator.add_argument("--evaluation", required=True, type=Path)
    args = parser.parse_args()
    if args.command == "prepare":
        seed = secrets.token_bytes(32)
        training = make_training(seed, args.revision)
        args.training.parent.mkdir(parents=True, exist_ok=True)
        args.training.write_bytes(canonical_bytes(training))
        args.seed.parent.mkdir(parents=True, exist_ok=True)
        args.seed.write_text(seed.hex() + "\n", encoding="ascii"); args.seed.chmod(0o600)
        print(json.dumps({
            "schema": SCHEMA, "training_transition_count": 15, "training_rank": 15,
            "feature_width": 16, "seed_sha256": training["seed_commitment_sha256"],
            "seed_in_training_artifact": False, "holdout_rows_in_training_artifact": False
        }, sort_keys=True))
    else:
        training = strict_json(args.training.read_bytes())
        candidate = strict_json(args.candidate.read_bytes())
        seed = bytes.fromhex(args.seed.read_text(encoding="ascii").strip())
        report = evaluate(training, candidate, seed)
        args.evaluation.parent.mkdir(parents=True, exist_ok=True)
        args.evaluation.write_bytes(canonical_bytes(report))
        print(json.dumps({
            "schema": report["schema"], "accepted_on_finite_holdout": report["accepted_on_finite_holdout"],
            "training_transitions": 15, "holdout_transitions": 17,
            "mutated_control_rejected": report["negative_controls"]["mutated_parity_control_rejected"],
            "all_ones_rejected": report["negative_controls"]["all_ones_candidate_rejected"],
            "evaluation_sha256": report["evaluation_sha256"]
        }, sort_keys=True))

if __name__ == "__main__":
    main()
