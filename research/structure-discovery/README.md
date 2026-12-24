# AKSI Structure Discovery — Ω prototype 0.1

**Status:** executable research prototype; not a new mathematical theorem and not yet a Lean-verified discovery pipeline.

## Research question

Can a small, deterministic system infer candidate algebraic invariants from finite observations, then actively challenge those candidates with new structures?

This prototype implements a deliberately narrow slice:

1. receive integer-valued feature vectors for generated finite structures;
2. compute the exact rational nullspace of the observation matrix using fraction-free-free (rational RREF) arithmetic backed by JavaScript `BigInt`;
3. emit primitive integer coefficient vectors (c) proposing homogeneous relations (c \cdot x = 0);
4. validate candidates on a separate, larger finite domain;
5. return a concrete counterexample and nonzero residual when a candidate fails.

The input feature map is supplied by the experiment. The prototype does **not** infer arbitrary mathematical concepts, invent feature maps, or prove universal statements.

## Reproducible experiments

Run:

```sh
node --test research/structure-discovery/discovery.test.cjs
```

| Family | Discovery observations | Independent finite validation | Candidate relation |
|---|---:|---:|---|
| Simple undirected graphs | all 8 graphs on 3 labelled vertices | all 64 graphs on 4 labelled vertices | degree-sum − 2 × edge-count = 0 |
| Loop-free directed graphs | 48 of 64 graphs on 3 labelled vertices | all 4,096 graphs on 4 labelled vertices | outdegree-sum = indegree-sum = arc-count |
| Set partitions | all 23 partitions across carrier sizes 1–4 | all 52 partitions of a 5-element carrier | sum of block sizes − carrier size = 0 |

A deliberately false graph candidate, degree-sum − edge-count = 0, is rejected. The returned counterexample has one edge, degree sum 2, edge count 1, and residual 1.

These are rediscoveries of elementary conservation identities. Their role is to test the discovery/validation mechanism across three data families, not to claim new mathematics.

## What is and is not established

- **Established by executable tests:** the implementation returns the stated nullspace basis on the included training samples; the listed candidates pass the explicitly enumerated validation domains; the false candidate is rejected with a concrete witness.
- **Not established:** universal validity for all finite sizes; completeness of the candidate language; uniqueness or mathematical importance of a candidate; proof of any conjecture; ability to infer useful feature maps autonomously.
- **Important limitation:** finite validation is evidence, not proof. A relation may hold on every tested object and fail at a larger size.
- **Arithmetic limitation:** feature inputs must be safe JavaScript integers or BigInts. The enumeration helpers are intentionally bounded by bit-mask representation and are only used at the small sizes in these tests.

## Prior art and novelty boundary

This direction is related to established theory-exploration and conjecture-generation systems:

- QuickSpec generates equational conjectures by interleaving term generation and random testing: https://arxiv.org/abs/2109.03721
- IsaCoSy synthesizes conjectures over recursively defined datatypes, filters them with counterexample checking, and passes candidates to an inductive prover: https://www.research.ed.ac.uk/en/publications/isacosy-synthesis-of-inductive-theorems/
- Hipster connects theory exploration to Isabelle/HOL theorem proving: https://research.chalmers.se/en/publication/252360
- FunSearch searches program space with an evaluator and has reported mathematical constructions in extremal combinatorics: https://www.nature.com/articles/s41586-023-06924-6

Therefore, **automatic conjecture generation plus counterexample checking is not novel in itself**. The current AKSI artifact is a small exact-arithmetic implementation of one restricted invariant language. Any novelty claim would require a substantially stronger capability, systematic comparison against prior systems, and an independently useful new result.

## Next research gates

1. Add candidate-language search beyond homogeneous linear relations (affine and low-degree polynomial relations).
2. Make feature extraction itself declarative and typed, with provenance for every observation.
3. Add counterexample-guided refinement: a failed candidate must feed a new observation back into discovery.
4. Add counterexample-guided refinement: when a candidate fails validation, add the witness to the observations and recompute the nullspace. The current bounded loop is exercised by a regression test; its convergence is only relative to the supplied finite validation set.\n5. Formalize the algebraic soundness of the nullspace certificate in Lean 4.
6. Connect finite observations to a universal proof obligation; never promote finite validation to a theorem.
7. Benchmark candidate quality, false-positive rate, search cost, and generalization against QuickSpec-style and symbolic baselines.

## Provenance

The code has no third-party runtime dependencies. The exact test command and generated finite domains are committed alongside the implementation. CI status is reported separately from this document and must be checked at the tested commit SHA.
