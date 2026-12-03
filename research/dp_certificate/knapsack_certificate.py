"""Reference 0/1-knapsack solver and independently callable certificate checker.

The certificate contains the complete DP value table and a selected-item witness.
This is intentionally a transparent O(nW)-size baseline, not a compact-certificate
claim. The checker validates recurrence cells without calling solve_knapsack().
"""
from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any


@dataclass(frozen=True)
class KnapsackInstance:
    weights: tuple[int, ...]
    values: tuple[int, ...]
    capacity: int

    def validate(self) -> None:
        if len(self.weights) != len(self.values):
            raise ValueError("weights and values must have equal length")
        if self.capacity < 0:
            raise ValueError("capacity must be non-negative")
        if any(not isinstance(w, int) or w <= 0 for w in self.weights):
            raise ValueError("weights must be positive integers")
        if any(not isinstance(v, int) or v < 0 for v in self.values):
            raise ValueError("values must be non-negative integers")


def solve_knapsack(instance: KnapsackInstance) -> dict[str, Any]:
    """Compute an optimum and emit a full-table certificate."""
    instance.validate()
    n, capacity = len(instance.weights), instance.capacity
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
        "claimed_value": table[n][capacity],
    }


def verify_certificate(instance: KnapsackInstance, certificate: dict[str, Any]) -> bool:
    """Check a certificate independently; never invokes the solver."""
    try:
        instance.validate()
        if certificate.get("schema") != "aksi.knapsack.dp-certificate.v0":
            return False
        table = certificate["table"]
        selected = certificate["selected_indices"]
        claimed_value = certificate["claimed_value"]
        n, capacity = len(instance.weights), instance.capacity
        if len(table) != n + 1 or any(len(row) != capacity + 1 for row in table):
            return False
        if any(not isinstance(x, int) or x < 0 for row in table for x in row):
            return False
        if any(x != 0 for x in table[0]):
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

        if not isinstance(selected, list) or any(
            not isinstance(i, int) or i < 0 or i >= n for i in selected
        ):
            return False
        if selected != sorted(set(selected)):
            return False
        total_weight = sum(instance.weights[i] for i in selected)
        total_value = sum(instance.values[i] for i in selected)
        if total_weight > capacity or total_value != claimed_value:
            return False
        return claimed_value == table[n][capacity]
    except (KeyError, TypeError, ValueError, IndexError):
        return False


def instance_to_json(instance: KnapsackInstance) -> dict[str, Any]:
    return asdict(instance)
