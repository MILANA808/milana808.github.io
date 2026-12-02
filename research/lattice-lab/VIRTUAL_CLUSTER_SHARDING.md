# Virtual-cluster sharding bridge for AKSI Lattice Lab

Status: implementation prototype; mathematical partition law added to Lean; end-to-end CI for the latest branch head is pending.

## Historical implementation inspected

The AKSI repository contains an earlier browser simulator:
- `aksi-super.js`, introduced by commit https://github.com/MILANA808/milana808.github.io/commit/a405496d829177ed12083b818c9e1520bef84b97
- Fabric v3.0 with 12 simulated nodes × 4 virtual GPUs, commit https://github.com/MILANA808/milana808.github.io/commit/f6880b060686fc5ee826ca6147bbe0e9495feffd
- Virtual Cluster Lab, commit https://github.com/MILANA808/milana808.github.io/commit/93ba7d40c8cd4d0f409a27b76b7084e4a066c0d6
- Math & Quantum Lab, commit https://github.com/MILANA808/milana808.github.io/commit/f0b55b6cb833af27a7a15f061c89a1d87aa5a675

The cluster UI and simulator represent virtual scheduling resources. The Virtual Cluster Lab explicitly describes its local execution as JavaScript CPU simulation and states that virtual workers are not physical GPUs. No physical GPU cluster or GPU speedup is established by these artifacts.

The older `aksi-super.js` uses Web Crypto SHA-256 if available, but its fallback `hashStr` is a short 32-bit FNV-style hash. That fallback is not SHA-256 and is not suitable for cryptographic integrity.

## New deterministic shard model

Source: `research/lattice-lab/sharded_bounded_search.py`.

- The finite coefficient box is partitioned by fixing the first coefficient.
- Each first-coordinate value defines one disjoint shard; the shards cover all first-coordinate possibilities exactly once.
- Shards are assigned round-robin to logical lanes. The default 12 × 4 configuration gives 48 logical lanes, matching the old simulator's displayed topology.
- Each shard uses the same suffix-capacity interval test and exact signed target predicate.
- The prototype executes lanes sequentially on the host CPU. It does not access physical GPU devices and does not claim parallel speedup.
- The output is the sorted set of coefficient tuples, so the mathematical result is independent of lane assignment.

Tests: `research/lattice-lab/tests/test_lattice_12.py`.
They compare against a deliberately unpruned Cartesian-product oracle, exercise negative/zero/positive weights, check that lane count does not change results over deterministic randomized boxes, verify first-coordinate shard coverage, and test input/budget rejection.

## Formal bridge

The Lean module now contains:
- `target_filter_distributes_over_shards`: filtering distributes over the union of two finite shards.
- `partitioned_target_filter_recombines`: if two shards cover a domain, merging their independently filtered outputs equals filtering the whole domain.

These are kernel-checkable set identities intended as the base case for the multi-lane map/reduce proof. They do not yet prove the actual Python function refines a Lean recursive enumerator, nor do they prove the scheduler's generated shard list is a partition for arbitrary dimensions. Those are the next formal obligations.

## Next proof obligations

1. Formalize the first-coordinate fiber family in Lean and prove pairwise disjointness and complete coverage of the coefficient box.
2. Generalize the two-shard recombination lemma to a finite family of shards.
3. Define the recursive pruned enumerator in Lean and prove exact output-set equality with exhaustive enumeration.
4. Prove that the shard-union result equals the recursive enumerator's result.
5. Add trace-based Python/Lean correspondence fixtures; until then Python is tested against an exhaustive oracle, not formally verified bytecode.
6. Only after correctness is established, benchmark CPU execution and (if hardware is available) a separate real GPU implementation. Keep simulated-lane counts separate from physical device counts.
