# AKSI T14 — semantic conservation pilot on Petri nets

**Status:** exploratory finite pilot; not a sealed blind experiment, not a universal theorem, and not a novelty claim.

## Why this target

T13.3 successfully challenged candidate relations on signed-sum DFS traces, but the surviving relations were representation identities (path depth and stack-frame indexing). T14 moves to a different mathematical object: a Petri net, whose state is a marking (token count at each place) and whose transitions change those counts.

The target property is a weighted place-conservation law. For a weight vector (w), marking (m), and transition delta (Delta), the candidate is

[
  sum_i w_i Delta_i = 0,
]

which implies that a firing preserves the weighted marking total:

[
  sum_i w_i(m_i+Delta_i)=sum_i w_i m_i.
]

This is a standard Petri-net P-invariant concept. AKSI is testing its own discovery/validation pipeline on this semantic domain; it is not claiming to invent the concept.

## What the pilot does

- Reuses the existing exact-rational/BigInt linear nullspace engine; no duplicate discovery engine is introduced.
- Gives the discovery call only opaque place identifiers and transition-delta observations from Network A.
- Recovers the unique one-dimensional candidate from three independent training transitions.
- Checks the recovered candidate against a different transition set from Network B, which is withheld from candidate generation.
- Executes a concrete enabled firing sequence and checks that the weighted marking total is unchanged.
- Adds a mutation that violates conservation and requires the independent residual checker to reject it with an explicit counterexample.
- Includes a tempting unweighted token-count candidate and verifies that it is rejected.

Run:

```sh
node --test research/petri-net-discovery/*.test.cjs
```

## Evidence boundary

The test interprets each transition delta `Δ` as the canonical no-self-loop Petri transition with input marking `preᵢ = max(-Δᵢ, 0)` and output marking `postᵢ = max(Δᵢ, 0)`; it explicitly checks `marking ≥ pre` before every firing. The test is deterministic and its fixtures are visible in the repository. It is therefore a **cross-domain finite regression pilot**, not a sealed or independently authored blind benchmark. The target coefficients can be inferred from the test fixture by a reader; no secrecy is claimed.

The test establishes only that the existing candidate generator recovers the expected nullspace vector on these rows, that the candidate passes the listed second-network transitions, and that the supplied mutation is rejected. It does not prove all Petri-net executions preserve the quantity, and it does not prove that the Python/JavaScript implementation is equivalent to a formal Petri-net semantics.

## Formal target for the next gate

For a fixed weight vector (w), define

[
  W_w(m)=sum_i w_i m_i.
]

The formal theorem target is:

[
  left(sum_i w_iDelta_i=0ight)
  Longrightarrow
  W_w(m+Delta)=W_w(m).
]

The proof should be generic in the number of places, weights, marking, and transition delta. A second theorem should lift one-step preservation to a finite sequence of enabled firings. The discovered candidate must be serialized as an exact integer certificate and checked independently before it is admitted as a Lean theorem parameter.

## Acceptance gates before calling this a discovery result

1. Run the regression test above on the exact PR head.
2. Add a post-discovery CSPRNG-generated holdout whose generator, seed, and cases are absent from the discovery runtime.
3. Use an independent evaluator to check every holdout transition and publish hashes/provenance after evaluation.
4. Prove the generic one-step and finite-sequence conservation theorems in Lean; run `lake build --wfail`, LeanChecker, the full axiom audit under the repository allowlist, and the placeholder scan on the same exact SHA.
5. Transfer the recovered candidate to a second network with a different transition structure and record both successful and mutated counterexamples.
6. Compare against a constant/trivial baseline and a direct matrix-nullspace baseline; report candidate recovery, false-positive rejection, time, and exact search budget.
7. Do not claim novelty: P-invariants and nullspace-based Petri-net conservation analysis are established prior art. Any research contribution would have to be a measured, reproducible improvement in the end-to-end discovery/proof/transfer workflow.

## Explicit non-claims

- No sealed holdout has been run in this pilot.
- No Lean theorem is claimed by this PR.
- No arbitrary semantic feature extraction is claimed: place token counts are the declared domain coordinates.
- No universal Petri-net analysis or completeness of the candidate search is claimed.
- No new mathematical result or novelty is claimed.
