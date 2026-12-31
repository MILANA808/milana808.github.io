#!/usr/bin/env python3
"""Compile a hash-bound state-rewrite certificate against the shared move manifest."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from typing import Any

FEATURE_EXPRESSIONS = {
    "x": "state.1",
    "y": "state.2",
    "x^2": "state.1 ^ 2",
    "x*y": "(state.1 * state.2)",
    "y^2": "state.2 ^ 2",
}
FEATURE_EVALUATORS = {
    "x": lambda x, y: x,
    "y": lambda x, y: y,
    "x^2": lambda x, y: x * x,
    "x*y": lambda x, y: x * y,
    "y^2": lambda x, y: y * y,
}
INTEGER = re.compile(r"(?:0|-[1-9][0-9]*|[1-9][0-9]*)")
HEX_SHA256 = re.compile(r"[0-9a-f]{64}")


def canonical_json(value: Any) -> bytes:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def strict_json(raw: bytes) -> Any:
    def unique(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError(f"duplicate JSON key: {key}")
            result[key] = value
        return result

    def reject_constant(value):
        raise ValueError(f"invalid JSON constant: {value}")

    return json.loads(raw.decode("utf-8"), object_pairs_hook=unique, parse_constant=reject_constant)


def read_spec(path: Path) -> tuple[dict[str, Any], str]:
    raw = path.read_bytes()
    spec = strict_json(raw)
    if not isinstance(spec, dict) or spec.get("schema") != "aksi.t14-state-rewrite-spec.v1":
        raise ValueError("unexpected state-rewrite spec schema")
    if spec.get("state_arity") != 2:
        raise ValueError("only pair-state rewrite specs are supported")
    names = spec.get("feature_names")
    if names != ["x", "y", "x^2", "x*y", "y^2"]:
        raise ValueError("unsupported or reordered state-rewrite feature basis")
    reference = spec.get("reference_invariant_coefficients")
    if not isinstance(reference, list) or len(reference) != len(names) or any(
        not isinstance(value, str) or not INTEGER.fullmatch(value) for value in reference
    ):
        raise ValueError("invalid reference invariant coefficients")
    moves = spec.get("moves")
    if not isinstance(moves, list) or not moves:
        raise ValueError("state-rewrite spec must contain at least one move")
    seen_names: set[str] = set()
    seen_constructors: set[str] = set()
    for move in moves:
        if not isinstance(move, dict):
            raise ValueError("move entry must be an object")
        name = move.get("name")
        constructor = move.get("lean_constructor")
        outputs = move.get("outputs")
        if not isinstance(name, str) or not re.fullmatch(r"[a-z][a-z0-9-]*", name) or name in seen_names:
            raise ValueError("invalid or duplicate move name")
        seen_names.add(name)
        if not isinstance(constructor, str) or not re.fullmatch(r"[a-z][A-Za-z0-9]*", constructor) or constructor in seen_constructors:
            raise ValueError("invalid or duplicate Lean constructor")
        seen_constructors.add(constructor)
        if not isinstance(outputs, list) or len(outputs) != 2:
            raise ValueError("each move must output exactly two coordinates")
        sources = []
        for output in outputs:
            if not isinstance(output, dict):
                raise ValueError("move output must be an object")
            source, sign = output.get("source"), output.get("sign")
            if type(source) is not int or source not in (0, 1) or type(sign) is not int or sign not in (-1, 1):
                raise ValueError("moves must use signed coordinate indices")
            sources.append(source)
        if sorted(sources) != [0, 1]:
            raise ValueError("each move must be a coordinate permutation")
    family = spec.get("semantic_family")
    if not isinstance(family, str) or not family.strip():
        raise ValueError("semantic_family must be a non-empty string")
    return spec, hashlib.sha256(raw).hexdigest()


def render_polynomial(coefficients: list[str], feature_names: list[str]) -> str:
    terms = [f"({coefficient} : Int) * {FEATURE_EXPRESSIONS[name]}" for coefficient, name in zip(coefficients, feature_names)]
    return " +\n  ".join(terms)


def render_moves(moves: list[dict[str, Any]]) -> tuple[str, str]:
    constructors = "\n".join(f"  | {move['lean_constructor']}" for move in moves)
    equations = []
    for move in moves:
        outputs = []
        for output in move["outputs"]:
            variable = ("x", "y")[output["source"]]
            outputs.append(variable if output["sign"] == 1 else f"(-{variable})")
        equations.append(
            f"  | .{move['lean_constructor']}, (x, y) => ({outputs[0]}, {outputs[1]})"
        )
    return constructors, "\n".join(equations)


def lean_int(value: int) -> str:
    return f"({value} : Int)" if value >= 0 else f"(-{abs(value)} : Int)"


def lean_pair(state: list[int]) -> str:
    return f"({lean_int(state[0])}, {lean_int(state[1])})"


def render_runtime_examples(examples: list[dict[str, Any]], moves: list[dict[str, Any]]) -> str:
    constructors = {move["name"]: move["lean_constructor"] for move in moves}
    predicates = [
        f"(applyMove .{constructors[example['move']]} {lean_pair(example['before'])} = {lean_pair(example['after'])})"
        for example in examples
    ]
    return " ∧\n    ".join(predicates)


def generate_lean(certificate_path: Path, spec_path: Path) -> tuple[str, dict[str, Any]]:
    certificate = strict_json(certificate_path.read_bytes())
    spec, spec_sha256 = read_spec(spec_path)
    if not isinstance(certificate, dict) or certificate.get("schema") != "aksi.t14-state-rewrite-certificate.v1":
        raise ValueError("unexpected state-rewrite certificate schema")
    recorded_hash = certificate.get("certificate_sha256")
    hash_payload = {key: value for key, value in certificate.items() if key != "certificate_sha256"}
    if not isinstance(recorded_hash, str) or not HEX_SHA256.fullmatch(recorded_hash) or hashlib.sha256(canonical_json(hash_payload)).hexdigest() != recorded_hash:
        raise ValueError("certificate SHA-256 does not match its canonical payload")
    if certificate.get("spec_sha256") != spec_sha256:
        raise ValueError("certificate does not bind the supplied state-rewrite spec")
    if certificate.get("semantic_family") != spec["semantic_family"]:
        raise ValueError("certificate semantic family does not match the spec")
    if certificate.get("feature_names") != spec["feature_names"]:
        raise ValueError("certificate feature names do not match the spec")
    coefficients = certificate.get("coefficients")
    reference = spec["reference_invariant_coefficients"]
    if not isinstance(coefficients, list) or len(coefficients) != len(reference) or any(
        not isinstance(value, str) or not INTEGER.fullmatch(value) or abs(int(value)).bit_length() > 4096
        for value in coefficients
    ):
        raise ValueError("certificate coefficients must be bounded canonical decimal integers")
    if coefficients != reference:
        raise ValueError("discovered coefficients do not match the spec's reference invariant")
    if certificate.get("training_nullity") != 1 or certificate.get("training_rank") != len(reference) - 1:
        raise ValueError("certificate does not establish a unique one-dimensional training kernel")
    holdout_count = certificate.get("holdout_transition_count")
    if type(holdout_count) is not int or holdout_count < 1:
        raise ValueError("certificate has an invalid holdout transition count")
    if certificate.get("holdout_passed") is not True or certificate.get("holdout_zero_residuals") != holdout_count:
        raise ValueError("certificate does not report zero residual on every holdout transition")
    for flag in ("holdout_overlap_absent", "mutation_rejected", "linear_control_rejected"):
        if certificate.get(flag) is not True:
            raise ValueError(f"certificate negative/overlap gate failed: {flag}")
    runtime_examples = certificate.get("runtime_examples")
    if not isinstance(runtime_examples, list) or len(runtime_examples) != holdout_count:
        raise ValueError("runtime example count does not match holdout transition count")
    move_by_name = {move["name"]: move for move in spec["moves"]}
    seen_examples: set[tuple[str, tuple[int, int]]] = set()
    move_counts = {name: 0 for name in move_by_name}
    candidate_values = [int(value) for value in coefficients]
    for example in runtime_examples:
        if not isinstance(example, dict) or example.get("move") not in move_by_name:
            raise ValueError("runtime example references an unknown manifest move")
        before, after = example.get("before"), example.get("after")
        if not isinstance(before, list) or not isinstance(after, list) or len(before) != 2 or len(after) != 2:
            raise ValueError("runtime example states must be integer pairs")
        if any(type(value) is not int for value in before + after):
            raise ValueError("runtime example coordinates must be integers")
        move = move_by_name[example["move"]]
        expected_after = [output["sign"] * before[output["source"]] for output in move["outputs"]]
        if after != expected_after:
            raise ValueError("runtime example disagrees with the manifest move relation")
        key = (example["move"], tuple(before))
        if key in seen_examples:
            raise ValueError("duplicate runtime transition example")
        seen_examples.add(key)
        move_counts[example["move"]] += 1
        before_features = [FEATURE_EVALUATORS[name](*before) for name in spec["feature_names"]]
        after_features = [FEATURE_EVALUATORS[name](*after) for name in spec["feature_names"]]
        delta = [right - left for left, right in zip(before_features, after_features, strict=True)]
        if sum(weight * value for weight, value in zip(candidate_values, delta, strict=True)) != 0:
            raise ValueError("runtime example has a nonzero discovered-certificate residual")
    expected_per_move = holdout_count // len(move_by_name)
    if holdout_count % len(move_by_name) or any(count != expected_per_move for count in move_counts.values()):
        raise ValueError("runtime examples do not cover each manifest move evenly")

    constructors, move_equations = render_moves(spec["moves"])
    discovered = render_polynomial(coefficients, spec["feature_names"])
    reference_energy = render_polynomial(reference, spec["feature_names"])
    runtime_examples_proposition = render_runtime_examples(runtime_examples, spec["moves"])
    lean = f"""import Mathlib

namespace AksiStateRewriteTransfer

abbrev State := Int × Int

inductive Move
{constructors}
  deriving DecidableEq, Repr

def applyMove : Move → State → State
{move_equations}

def energy (state : State) : Int :=
  {reference_energy.replace("state.", "state.")}

def applySequence (state : State) : List Move → State
  | [] => state
  | move :: rest => applySequence (applyMove move state) rest

def discoveredCertificate (state : State) : Int :=
  {discovered.replace("state.", "state.")}

theorem discovered_certificate_eq_energy (state : State) :
    discoveredCertificate state = energy state := by
  cases state with
  | mk x y => simp [discoveredCertificate, energy]

theorem runtime_transition_examples_match :
    {runtime_examples_proposition} := by
  simp [applyMove]

theorem step_preserves_energy (move : Move) (state : State) :
    energy (applyMove move state) = energy state := by
  cases move <;> cases state <;> simp [applyMove, energy]; ring

theorem sequence_preserves_energy (state : State) (moves : List Move) :
    energy (applySequence state moves) = energy state := by
  induction moves generalizing state with
  | nil => rfl
  | cons move rest ih =>
      calc
        energy (applySequence state (move :: rest)) =
            energy (applySequence (applyMove move state) rest) := rfl
        _ = energy (applyMove move state) := ih _
        _ = energy state := step_preserves_energy move state

theorem discovered_certificate_preserves_sequence (state : State) (moves : List Move) :
    discoveredCertificate (applySequence state moves) = discoveredCertificate state := by
  calc
    discoveredCertificate (applySequence state moves) = energy (applySequence state moves) := discovered_certificate_eq_energy _
    _ = energy state := sequence_preserves_energy state moves
    _ = discoveredCertificate state := (discovered_certificate_eq_energy state).symm

#print axioms discovered_certificate_eq_energy
#print axioms runtime_transition_examples_match
#print axioms step_preserves_energy
#print axioms sequence_preserves_energy
#print axioms discovered_certificate_preserves_sequence

end AksiStateRewriteTransfer
"""
    metadata = {
        "schema": "aksi.t14-state-rewrite-lean-generation.v2",
        "certificate_sha256": recorded_hash,
        "spec_sha256": spec_sha256,
        "coefficients": coefficients,
        "runtime_example_count": len(runtime_examples),
    }
    return lean, metadata


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--certificate", required=True, type=Path)
    parser.add_argument("--spec", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    rendered, metadata = generate_lean(args.certificate, args.spec)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(rendered, encoding="utf-8")
    metadata["output"] = str(args.output)
    print(json.dumps(metadata, sort_keys=True))


if __name__ == "__main__":
    main()
