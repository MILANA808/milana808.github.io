"""Reference 0/1-knapsack solver and independently callable certificate checker.

The certificate contains the complete DP value table and a selected-item witness.
This is intentionally a transparent O(nW)-size baseline, not a compact-certificate
claim. The checker validates recurrence cells without calling solve_knapsack().
"""
from __future__ import annotations

from dataclasses import asdict, dataclass
import json
from typing import Any

MAX_PAYLOAD_BYTES = 8 * 1024 * 1024
MAX_ITEMS = 128
MAX_CAPACITY = 4096
MAX_TABLE_CELLS = 500_000


@dataclass(frozen=True)
class KnapsackInstance:
    weights: tuple[int, ...]
    values: tuple[int, ...]
    capacity: int

    def validate(self) -> None:
        if len(self.weights) != len(self.values):
            raise ValueError("weights and values must have equal length")
        if type(self.capacity) is not int or self.capacity < 0:
            raise ValueError("capacity must be a non-negative integer")
        if any(type(w) is not int or w <= 0 for w in self.weights):
            raise ValueError("weights must be positive integers")
        if any(type(v) is not int or v < 0 for v in self.values):
            raise ValueError("values must be non-negative integers")


def solve_knapsack(instance: KnapsackInstance) -> dict[str, Any]:
    """Compute an optimum and emit a full-table certificate."""
    instance.validate()
    n, capacity = len(instance.weights), instance.capacity
    if n > MAX_ITEMS or capacity > MAX_CAPACITY or (n + 1) * (capacity + 1) > MAX_TABLE_CELLS:
        raise ValueError("instance exceeds certificate resource limits")
    table = [[0] * (capacity + 1) for _ in range(n + 1)]
    # Suffix-oriented rows: table[i][cap] is the optimum for items[i:].
    # This matches the head-recursive Lean definition dp (item :: rest) cap.
    for i in range(n - 1, -1, -1):
        weight, value = instance.weights[i], instance.values[i]
        for cap in range(capacity + 1):
            skip = table[i + 1][cap]
            take = table[i + 1][cap - weight] + value if weight <= cap else 0
            table[i][cap] = max(skip, take)

    selected: list[int] = []
    cap = capacity
    for i in range(n):
        if table[i][cap] != table[i + 1][cap]:
            selected.append(i)
            cap -= instance.weights[i]
    return {
        "schema": "aksi.knapsack.dp-certificate.v0",
        "table": table,
        "selected_indices": selected,
        "claimed_value": table[0][capacity],
    }


def verify_certificate(instance: KnapsackInstance, certificate: dict[str, Any]) -> bool:
    """Check a certificate independently; never invokes the solver."""
    try:
        instance.validate()
        n, capacity = len(instance.weights), instance.capacity
        if n > MAX_ITEMS or capacity > MAX_CAPACITY or (n + 1) * (capacity + 1) > MAX_TABLE_CELLS:
            return False
        if not isinstance(certificate, dict):
            return False
        if certificate.get("schema") != "aksi.knapsack.dp-certificate.v0":
            return False
        table = certificate["table"]
        selected = certificate["selected_indices"]
        claimed_value = certificate["claimed_value"]
        if type(claimed_value) is not int or claimed_value < 0:
            return False
        n, capacity = len(instance.weights), instance.capacity
        if len(table) != n + 1 or any(len(row) != capacity + 1 for row in table):
            return False
        if any(type(x) is not int or x < 0 for row in table for x in row):
            return False
        if any(x != 0 for x in table[n]):
            return False

        # Verify every suffix Bellman cell from the next row.
        # This recurrence is structurally identical to Lean's dp definition.
        for i in range(n - 1, -1, -1):
            weight, value = instance.weights[i], instance.values[i]
            for cap in range(capacity + 1):
                expected = table[i + 1][cap]
                if weight <= cap:
                    expected = max(expected, value + table[i + 1][cap - weight])
                if table[i][cap] != expected:
                    return False

        if not isinstance(selected, list) or len(selected) > n or any(
            type(i) is not int or i < 0 or i >= n for i in selected
        ):
            return False
        if selected != sorted(set(selected)):
            return False
        total_weight = sum(instance.weights[i] for i in selected)
        total_value = sum(instance.values[i] for i in selected)
        if total_weight > capacity or total_value != claimed_value:
            return False
        return claimed_value == table[0][capacity]
    except (KeyError, TypeError, ValueError, IndexError):
        return False


def instance_to_json(instance: KnapsackInstance) -> dict[str, Any]:
    return asdict(instance)


def _canonical_json_value(value: Any) -> Any:
    """Order every object key descending to match Lean Json.compress v4.19.0."""
    if isinstance(value, dict):
        return {
            key: _canonical_json_value(value[key])
            for key in sorted(value, reverse=True)
        }
    if isinstance(value, list):
        return [_canonical_json_value(element) for element in value]
    return value


def serialize_certificate(instance: KnapsackInstance, certificate: dict[str, Any]) -> str:
    """Serialize the canonical v0 envelope accepted by the Lean decoder."""
    instance.validate()
    if not verify_certificate(instance, certificate):
        raise ValueError("refusing to serialize an invalid certificate")
    document = {
        "schema": "aksi.knapsack.dp-certificate.v0",
        "instance": instance_to_json(instance),
        "table": certificate["table"],
        "selected_indices": certificate["selected_indices"],
        "claimed_value": certificate["claimed_value"],
    }
    return json.dumps(
        _canonical_json_value(document),
        ensure_ascii=False,
        separators=(",", ":"),
    )


def _reject_duplicate_object_keys(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    """Reject ambiguous JSON objects instead of silently accepting the last key."""
    result: dict[str, Any] = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON object key: {key}")
        result[key] = value
    return result


def verify_serialized_certificate(payload: str) -> bool:
    """Parse and verify the complete canonical v0 JSON envelope without solving.

    Duplicate keys are rejected at every nesting level. Exact re-serialization
    enforces the same canonical byte representation used by the Lean decoder.
    """
    try:
        if not isinstance(payload, str) or len(payload.encode("utf-8")) > MAX_PAYLOAD_BYTES:
            return False
        document = json.loads(payload, object_pairs_hook=_reject_duplicate_object_keys)
        if not isinstance(document, dict) or set(document) != {
            "schema", "instance", "table", "selected_indices", "claimed_value"
        }:
            return False
        if document["schema"] != "aksi.knapsack.dp-certificate.v0":
            return False
        raw_instance = document["instance"]
        if not isinstance(raw_instance, dict) or set(raw_instance) != {
            "weights", "values", "capacity"
        }:
            return False
        weights, values, capacity = (
            raw_instance["weights"], raw_instance["values"], raw_instance["capacity"]
        )
        if (not isinstance(weights, list) or not isinstance(values, list)
                or type(capacity) is not int
                or any(type(x) is not int for x in weights)
                or any(type(x) is not int for x in values)):
            return False
        if len(weights) > MAX_ITEMS or capacity > MAX_CAPACITY:
            return False
        if (len(weights) + 1) * (capacity + 1) > MAX_TABLE_CELLS:
            return False
        instance = KnapsackInstance(tuple(weights), tuple(values), capacity)
        certificate = {
            "schema": document["schema"],
            "table": document["table"],
            "selected_indices": document["selected_indices"],
            "claimed_value": document["claimed_value"],
        }
        if not verify_certificate(instance, certificate):
            return False
        return serialize_certificate(instance, certificate) == payload
    except (json.JSONDecodeError, KeyError, TypeError, ValueError):
        return False
