"""Deterministic sharded bounded enumeration for the AKSI virtual-cluster model.

This is a CPU reference simulation of logical lanes, not a physical GPU runtime.
The proof obligation is partition invariance: changing the lane count or
assignment of first-coordinate shards must not change the exact result set.
"""
from __future__ import annotations

from collections import Counter
from typing import Iterable


def _integer(value: object, name: str, minimum: int | None = None) -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        raise TypeError(f"{name} must be an integer")
    if minimum is not None and value < minimum:
        raise ValueError(f"{name} must be at least {minimum}")
    return value


def enumerate_sharded_signed_targets(
    weights: Iterable[int],
    coefficient_radius: int,
    target_magnitude: int,
    *,
    node_count: int = 12,
    lanes_per_node: int = 4,
    max_combinations: int = 1_000_000,
) -> dict:
    """Enumerate every c in [-r,r]^n with |sum(c_i*w_i)| == M.

    The first coefficient partitions the Cartesian box into disjoint shards.
    Each shard is assigned deterministically to one logical lane. Lanes are
    executed sequentially on the host CPU; no GPU device is accessed.

    The returned tuple set is independent of the number of logical lanes.
    """
    raw_weights = tuple(weights)
    if any(isinstance(w, bool) or not isinstance(w, int) for w in raw_weights):
        raise TypeError("weights must contain only integers")
    radius = _integer(coefficient_radius, "coefficient_radius", 0)
    target = _integer(target_magnitude, "target_magnitude", 1)
    nodes = _integer(node_count, "node_count", 1)
    lanes_per = _integer(lanes_per_node, "lanes_per_node", 1)
    budget = _integer(max_combinations, "max_combinations", 1)

    n = len(raw_weights)
    total = (2 * radius + 1) ** n
    if total > budget:
        raise ValueError(
            f"coefficient search requires {total} combinations; budget is {budget}"
        )

    lane_count = nodes * lanes_per
    suffix_capacity = [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        suffix_capacity[i] = suffix_capacity[i + 1] + radius * abs(raw_weights[i])

    lane_results: list[list[tuple[int, ...]]] = [[] for _ in range(lane_count)]
    lane_visits = [0] * lane_count
    lane_pruned = [0] * lane_count
    shard_lane = []

    def can_reach(partial: int, capacity: int) -> bool:
        low, high = partial - capacity, partial + capacity
        return low <= target <= high or low <= -target <= high

    def visit(lane: int, index: int, partial: int, prefix: tuple[int, ...]) -> None:
        lane_visits[lane] += 1
        if not can_reach(partial, suffix_capacity[index]):
            lane_pruned[lane] += 1
            return
        if index == n:
            if abs(partial) == target:
                lane_results[lane].append(prefix)
            return
        weight = raw_weights[index]
        for coefficient in range(-radius, radius + 1):
            visit(
                lane,
                index + 1,
                partial + coefficient * weight,
                prefix + (coefficient,),
            )

    if n:
        # The first-coordinate fibers are disjoint and cover the full box.
        for shard_index, first_coefficient in enumerate(range(-radius, radius + 1)):
            lane = shard_index % lane_count
            shard_lane.append((first_coefficient, lane))
            visit(
                lane,
                1,
                first_coefficient * raw_weights[0],
                (first_coefficient,),
            )

    all_tuples = tuple(sorted(item for lane in lane_results for item in lane))
    counts = Counter(lane for _, lane in shard_lane)
    return {
        "coefficient_tuples": all_tuples,
        "combinations_including_all": total,
        "logical_nodes": nodes,
        "logical_lanes_per_node": lanes_per,
        "logical_lane_count": lane_count,
        "shards": tuple(shard_lane),
        "shards_per_lane": tuple(counts.get(i, 0) for i in range(lane_count)),
        "visited_prefixes_per_lane": tuple(lane_visits),
        "pruned_prefixes_per_lane": tuple(lane_pruned),
        "visited_prefixes": sum(lane_visits),
        "pruned_prefixes": sum(lane_pruned),
        "enumeration_complete_within_box": True,
        "execution_mode": "sequential host-CPU simulation of logical lanes; no physical GPU",
    }
