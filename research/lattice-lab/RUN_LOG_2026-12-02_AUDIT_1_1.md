# AKSI Lattice Lab 1.1 — dimension-four audit

Date: 2026-12-02

## Design

- q=11, n=4, m=7, error bound 1.
- Uniform secret residues generated through signed interval [-5,5].
- Exhaustive secret space: 11^4 = 14,641.
- Embedded dimension: m+n+1 = 12.
- Coefficient radius 1: 3^12 = 531,441 combinations including zero.
- Explicit search budget: 600,000.
- CI: four deterministic planted instances, scale M=1, and four non-empty independently sampled A,b controls.
- Both exhaustive references must agree exactly; any LLL false candidate fails, and missed feasible candidates are reported.

## Results

Verified on the latest implementation head before this log-only update; AKSI Lattice Lab and Research Lab workflows both completed successfully.

- Four planted instances (seeds 500–503): both exhaustive references agreed on all 4; planted secret was present in all 4 exhaustive feasible sets.
- Bounded LLL candidate sets matched the exhaustive feasible sets exactly in 4/4 cases.
- No valid candidates were missed and no false candidates were emitted.
- Unique-and-correct recovery occurred in 2/4 cases (50%); the other two instances remained ambiguous under the stated noisy-sample constraints.
- Four independently sampled non-empty A,b controls: exact candidate-set agreement in 4/4; zero false candidates and zero missed feasible candidates.
- Mean attempts to obtain a non-empty control: 1.25.
- The emitted experiment label correctly identifies this as dimension 4, m=7.

The CI run tested 531,441 coefficient combinations per scale (radius 1), with an exhaustive secret space of 14,641. The workflow output is reproducible for the recorded deterministic seeds and parameters.



## Limits

This remains a small educational instance. Exhaustive agreement on 14,641 possible secrets does not establish scaling to cryptographic dimensions or a general LWE solver. No production cryptosystem is attacked.
