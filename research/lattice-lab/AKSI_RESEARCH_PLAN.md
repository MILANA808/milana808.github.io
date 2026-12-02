# AKSI Research Plan — Proof, Reproducibility, and Post-Quantum Evidence

Status: active plan for PR #346. This plan is a research specification, not a claim that the listed goals are already achieved.

## Mission

Establish a mathematically correct, formally checked, reproducible bounded coefficient enumerator with sound interval pruning; then measure its practical value and extend the verified method only where the mathematics supports it.

## Why this matters

Search over a finite coefficient box grows exponentially. A sound pruning rule can avoid exploring branches that provably cannot reach a target. A completeness theorem guarantees that pruning does not discard any solution inside the declared box. This is useful for exact finite search, lattice experiments, solver verification, and reproducible research.

## The theorem target

Given integer weights w_0,...,w_(n-1), radius r >= 0, target magnitude M >= 1, and coefficient tuple c in [-r,r]^n, define z(c)=sum_i c_i*w_i.

At depth k, let p be the fixed prefix sum and C_k=r*sum_(i>=k)|w_i|. Every completion lies in [p-C_k,p+C_k]. If both +M and -M lie outside that closed interval, the branch contains no valid completion and may be pruned.

Target theorem: the recursive pruned enumerator returns exactly the same set of matching coefficient tuples as the unpruned Cartesian-product enumerator over the finite box. A second theorem should show that candidate projection preserves the set of distinct candidates derived from those matching tuples.

Scope restriction: completeness is only within the stated finite box and for the exact target predicate. It is not a global CVP/SVP theorem, does not prove LLL optimality, does not guarantee uniqueness, and does not imply a practical attack on LWE, Module-LWE, ML-KEM, or ML-DSA.

## Work packages and acceptance gates

### WP0 — Freeze and identify the claim

- Maintain the formal verification ledger and this plan.
- Record exact source paths, toolchain versions, CI run IDs, commit IDs, and failed attempts.
- Produce a deterministic SHA-256 manifest covering Python, tests, Lean sources, Lake configuration, workflow, and research documents.
- Acceptance: another person can identify exactly which source snapshot was checked.

### WP1 — Prove the mathematics

- Prove the suffix contribution bound using the triangle inequality.
- Prove interval-pruning soundness for both signed targets.
- Prove every valid complete assignment survives every prefix.
- Prove finite coefficient alphabet encoding/decoding covers the entire integer coefficient box.
- Acceptance: named Lean theorems compile; no informal gap in the stated assumptions.

### WP2 — Prove recursive enumerator completeness

- Define a pure recursive Lean enumerator with the same state (depth, partial sum), suffix capacities, branch order, and target predicate as Python.
- Prove soundness: every emitted tuple is in the box and meets the target.
- Prove completeness by induction on the remaining suffix: every box tuple meeting the target is emitted.
- Prove exact set equality with a simple unpruned reference enumerator.
- Prove candidate-set projection preserves exactly the distinct projected candidates.
- Acceptance: Lean theorem states equality of outputs, not merely a local pruning lemma.

### WP3 — Establish implementation correspondence

- Refactor Python around an explicit transition/state specification that mirrors the Lean model.
- Add trace mode recording each visited/pruned/leaf state.
- Compare Python traces and output sets against a small executable reference model generated from the same mathematical specification.
- Where possible, generate fixtures from Lean and consume them in Python tests.
- Document any remaining trusted boundary (Python runtime, parser, interpreter, serialization).
- Acceptance: a reviewer can map every Python transition and pruning decision to a named formal definition and test.

### WP4 — Independent verification and audit

- Run Lean build with a real default target.
- Run Lean's independent checker (leanchecker).
- Run axiom-audit and inspect the allowlist and audited root.
- Optionally retry nanoda when its exporter/parser compatibility is resolved; do not silently substitute one checker for another.
- Acceptance: logs show each check actually executed and passed; record exact job/step IDs. A skipped step is not a pass.

### WP5 — Reproducible experiments and performance

- Compare pruned search against exhaustive reference on deterministic random and boundary cases.
- Measure nodes visited, branches pruned, runtime, memory, and full-box preflight cost separately.
- Include adversarial cases where pruning does not help and where weights are zero, negative, or highly unbalanced.
- Acceptance: publish raw data and scripts; report medians and distributions, not cherry-picked speedups.

### WP6 — Extend carefully to lattice experiments

- Connect the verified finite enumerator to the existing q-ary LWE/Kannan toy experiments only through explicit, checked interfaces.
- Add Module-LWE/ring-structure work only after its algebraic embedding and candidate validation are separately reviewed.
- Compare with exhaustive oracles on small parameters.
- Acceptance: claims remain limited to the exact parameter sets and finite search domains tested.

### WP7 — Evidence and post-quantum signatures

- Hash the exact source snapshot with standard SHA-256; call this a digest/manifest, not a new hash algorithm.
- Retain GitHub build provenance attestation and add a standards-based ML-DSA-65 signature smoke test using OpenSSL 3.5+.
- The CI smoke test uses an ephemeral key only to demonstrate signing, verification, and tamper rejection. Its public key is not a persistent identity anchor.
- For durable AKSI signing identity, generate a long-term ML-DSA key offline under user control, protect the private key, publish/pin the public key and key fingerprint, and define rotation/revocation procedures. Never commit the private key or expose it in CI logs.
- Acceptance: verify signature over the exact manifest; verify a one-byte-tampered manifest is rejected; retain public key, signature, tool version, and digest as artifacts.

## What successful completion will mean

1. A theorem-backed reference algorithm whose output is proven exactly complete within the declared finite box.
2. A Python implementation with traceable correspondence to that reference model and extensive differential tests.
3. Reproducible benchmark data showing where pruning helps, where it does not, and its overhead.
4. Public, verifiable evidence of the exact source snapshot, CI execution, and cryptographic signatures.
5. A credible research artifact that can be reviewed, reused, and extended by other researchers.

It will not by itself establish a new universal algorithm, a cryptographic break, a quantum advantage, AGI, or security of production cryptosystems.

## Immediate next actions

1. Inspect and repair the CI manifest step so it hashes tracked files after checkout and never emits a misleading empty artifact.
2. Run the Lean build, leanchecker, and axiom-audit on the same commit; inspect logs for all three.
3. Complete the recursive Lean enumerator and prove exact output-set equality.
4. Add Python trace/refinement tests and adversarial performance benchmarks.
5. Run the ML-DSA-65 signing smoke test; then design a separately user-controlled persistent signing key.

## WP8 — Virtual-cluster sharding bridge

Use the earlier AKSI virtual-cluster simulator as a deterministic logical-lane model, not as evidence of physical GPU compute. The prototype in `research/lattice-lab/sharded_bounded_search.py` partitions the coefficient box by its first coordinate, assigns disjoint shards round-robin to logical lanes (default 12 × 4 = 48), and merges exact coefficient-tuple outputs. It runs sequentially on host CPU.

Formal and test obligations are recorded in `research/lattice-lab/VIRTUAL_CLUSTER_SHARDING.md`: prove first-coordinate fibers partition the box, generalize finite-shard recombination, prove recursive enumerator output-set equality, and establish trace-level Python correspondence. The current two-shard Lean filtering lemma is a base identity, not the completed multi-lane theorem.

## Governance

- Work remains on branch aksi/bounded-enumeration-completeness-theorem and PR #346.
- Do not merge to main, publish a release, or create a persistent signing identity without explicit owner approval.
- Failed checks and incomplete claims remain in the ledger.
- A green CI badge is never sufficient by itself; inspect the relevant step logs.

## Standards and tool references

- NIST FIPS 204 (ML-DSA): https://csrc.nist.gov/pubs/fips/204/final
- OpenSSL 3.5 pkeyutl ML-DSA usage: https://docs.openssl.org/3.5/man1/openssl-pkeyutl/
- OpenSSL 3.5 genpkey ML-DSA key generation: https://docs.openssl.org/3.5/man1/openssl-genpkey/
- Lean Action checker and axiom-audit configuration: https://github.com/leanprover/lean-action
- Lean Action issue on nanoda export/parser compatibility: https://github.com/leanprover/lean-action/issues/169