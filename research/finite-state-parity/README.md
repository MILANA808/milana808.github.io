# T15 — finite Boolean parity protocol

## Research question

Can the existing exact invariant engine recover a non-linear polynomial relation from opaque transition-delta features for a finite-state protocol, then survive a post-discovery independent evaluation and a Lean proof of the protocol semantics?

This is a bounded experiment, not a novelty claim or evidence of general autonomous mathematical discovery.

## Semantic family

The protocol has four Boolean payload registers and one Boolean parity-control register. A transition toggles exactly one payload bit and toggles the parity-control bit. The legal state space contains 16 states; its undirected transition graph has 32 edges.

The feature extractor emits 16 exact integer features: the parity-control bit followed by every non-empty square-free monomial of the four payload bits. The discovery process receives only opaque feature names f00 through f15 and 15 training transition-delta rows. It does not receive semantic feature labels, the seed, the split generator, the evaluator, or holdout rows.

## Frozen acceptance protocol

1. Preparation generates a 256-bit CSPRNG seed and deterministically shuffles the 32 protocol edges.
2. It greedily selects 15 rank-increasing transitions (rank 15 in width 16). Only their opaque delta rows are written to training.json; the seed is stored separately.
3. Discovery runs in a network-disabled, read-only Node container with only the discovery CLI, the existing exact discovery.js, a runner, and training.json mounted.
4. After discovery, the evaluator receives the separate seed, regenerates the split, and evaluates the remaining 17 edges using independent Python Fraction RREF.
5. Negative controls mutate the parity-control update and test the all-ones candidate.
6. A Lean certificate interprets the discovered coefficient vector generically through the frozen feature semantics and proves the polynomial relation for all Boolean states plus one-step and finite-sequence preservation for all protocol moves. The generator does not compare against a preloaded expected coefficient vector.

The Lean semantic feature map remains protocol-specific and is part of the trusted specification; this is not a generic parser for arbitrary feature languages. The seed is not cryptographically hidden from repository administrators or the CI host. The isolation claim applies only to the discovery process's visible files and network boundary.

## Mathematical claim boundary

The recovered polynomial expresses the familiar XOR/parity function over four Boolean variables. The evaluator accepts only the exact nullspace independently recomputed from the training rows; it does not compare against a hard-coded coefficient oracle. The Lean generator independently recomputes that nullspace, binds the candidate to the exact training SHA, and emits a polynomial by zipping the recovered coefficients with the frozen semantic feature list. The Lean proof then checks that this candidate polynomial's zero set is exactly the protocol invariant. The experiment checks whether AKSI can recover its polynomial representation from a finite transition sample and whether that representation matches a separately formalized finite-state transition system. Boolean parity is established mathematics. No novelty, general solver completeness, external replication, or arbitrary-runtime refinement is claimed.

## Required evidence

- 15 training rows, width 16, exact rank 15 and nullity 1.
- 17 holdout edges disjoint from training; together they cover all 32 undirected edges of the finite protocol graph.
- Independent Fraction RREF agrees exactly with the discovery coefficient vector.
- All 17 holdout residuals are zero.
- Every deliberately mutated parity-control transition is rejected.
- The all-ones negative control is rejected.
- Generated Lean theorems compile with --wfail, report only allowlisted axioms, and contain no sorry, admit, or sorryAx.

## Explicit limitations

This protocol is finite and fully enumerable. The holdout is a withheld complement of a small finite graph, not a large random generalization set. A green run establishes a successful finite recovery/verification pipeline for this specified Boolean protocol only.
