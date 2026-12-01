# AKSI Lattice Lab 1.1 — dimension-four audit

Date: 2026-12-02

## Design

- q=11, n=4, m=7, error bound 1.
- Secret distribution: uniform residues modulo 11, represented by signed interval [-5,5].
- Exhaustive secret space: 11^4 = 14,641.
- Embedded dimension: m+n+1 = 12.
- Coefficient radius 1: 3^12 = 531,441 combinations including zero per scale.
- Explicit search budget: 600,000.
- CI planted instances: 8 deterministic seeds (500–507), tested at embedding scales M=1 and M=2.
- CI null controls: 8 independently sampled non-empty A,b instances, checked at M=1.
- Both exhaustive references must agree exactly; any LLL false candidate fails, and missed feasible candidates are reported.

## Results from completed CI run

Commit: f5aea1029bd49e3944d56db7a113378f9943c2e8

Workflow runs:
- AKSI Lattice Lab #181: success.
- AKSI Research Lab #135: success.

For the 8 planted instances:

- Both exhaustive references agreed on all 8/8 instances.
- Planted secret was present in the exhaustive feasible set in 8/8.
- At M=1, bounded LLL candidate sets matched exhaustive feasible sets exactly in 8/8; zero missed feasible candidates.
- At M=2, bounded LLL candidate sets matched exhaustive feasible sets exactly in 8/8; zero missed feasible candidates.
- The LLL extractor returned 22 candidates in total across the 8 instances at each scale.
- Unique-and-correct recovery occurred in 2/8 instances at M=1 (25%) and 2/8 at M=2 (25%). The other six instances remained ambiguous under the stated constraints.
- The exhaustive oracle itself found a unique planted solution in 2/8 instances.

For the 8 independently sampled non-empty A,b controls (evaluated at M=1):

- Exact candidate-set agreement: 8/8.
- False candidates: 0.
- Missed feasible candidates: 0.
- Mean attempts to obtain a non-empty control: 1.25.

The uploaded workflow artifact is `aksi-lattice-lab-1.1-results`. Its GitHub-reported digest and independently recomputed archive SHA-256 are both:

`eab4fedffa6975a0acbda9fe25045ce8573e77fbdd563f9fb05424965f2517f7`

The SHA-256 research manifest and signed build-provenance attestation steps both completed successfully in the workflow. The attestation signature has not yet been independently verified with a separate verifier; workflow success alone is not represented as independent signature validation.

## Limits

This remains a small educational instance. Exhaustive agreement over 14,641 possible secrets does not establish scaling to cryptographic dimensions or a general LWE solver. The coefficient-box extractor is incomplete outside radius 1. The non-empty controls are conditioned on feasibility and do not estimate an unconditional false-positive rate. The two exhaustive references are separate implementations, not formal proof assistants. No standard LWE parameter set or production cryptosystem is attacked.
