# AKSI Lattice Lab 1.0 — dual-oracle and m=7 audit

Date: 2026-12-02

## Scope

This revision follows the 0.9 dimension-3 audit. It does not claim a general LWE solution or a cryptographic break.

## Corrected reference-oracle weakness

The earlier `exact_reference.py` converted arithmetic inputs with `int()`. That could silently truncate fractional values, which is incompatible with an exact-integer reference checker. The module now rejects booleans and non-integer values explicitly. Its centered-residue convention is documented consistently with the baseline checker.

## Independent cross-check design

For every planted instance and random control, the experiment now runs:
1. the baseline exhaustive enumerator in `lwe_toy.py`;
2. the separately implemented enumerator in `exact_reference.py`.

The two full feasible-secret sets must agree exactly or the experiment fails. This is independent implementation cross-checking, not formal verification of either program.

## m=7 experiment design

- q=11, n=3, m=7, error bound 1.
- Secret interval [-5,5], mapping bijectively to all residues modulo 11.
- Embedded dimension 11.
- Coefficient radius 1: 3^11 = 177,147 coefficient tuples including zero per scale.
- Explicit search budget: 250,000.
- Kannan scales: 1 and 2.
- Exhaustive secret space: 11^3 = 1,331.
- Eight deterministic planted instances in the CI sweep.

## Non-empty independent controls

A,b are sampled independently. A control is retained only if its exhaustive feasible-secret set is non-empty. This avoids treating an empty LLL set matching an empty oracle set as meaningful positive evidence. Because controls are conditioned on non-empty feasibility, they are not an unconditional false-positive-rate estimate. False candidates are hard failures; missed feasible candidates are reported separately.

## Validation status

Pending GitHub Actions for the commit containing this log. No numerical outcome is claimed until the workflow completes. The CI run and commit SHA will be appended after verification.

## Interpretation limits

- Agreement on finite q^n=1,331 spaces is only a finite-instance correctness check.
- The bounded coefficient search remains incomplete outside radius 1.
- The experiment does not establish scaling to cryptographic dimensions or a general LWE solver.
- No production cryptosystem, ML-KEM/Kyber key, RSA key, TLS endpoint, or live system is attacked.


## Results — GitHub Actions

- Tested commit: `dcfc75e8a1b0a7dfe4a8d5db4f03c86b25e698e8`.
- [AKSI Lattice Lab run #153](https://github.com/MILANA808/milana808.github.io/actions/runs/46759702974) — success; full workflow completed.
- [AKSI Research Lab run #124](https://github.com/MILANA808/milana808.github.io/actions/runs/46759716944) — status to be checked independently before claiming a pass.
- Reproducible JSON outputs are attached to the workflow as artifact `aksi-lattice-lab-1.0-results` (artifact ID `15547870944`).

### m=6 baseline rerun (seeds 300–307)

At both Kannan scales M=1 and M=2:
- Dual exhaustive references agreed on all 8/8 instances.
- LLL candidate sets exactly matched both exhaustive references on 8/8 instances.
- Planted secret appeared in 8/8; unique-and-correct recovery occurred in 1/8.
- No valid candidates were missed; total candidate count across instances was 16 per scale.

Eight non-empty independently sampled A,b controls also matched the exhaustive set 8/8, with zero false candidates and zero missed feasible candidates. The controls contained 1–3 feasible secrets each (mean sampling attempts 2.5).

### m=7 stress test (seeds 400–407)

Parameters: q=11, n=3, m=7, error bound 1; embedded dimension 11; radius 1; 177,147 coefficient combinations including zero per scale; exhaustive secret space 1,331.

At both M=1 and M=2:
- Dual exhaustive references agreed on all 8/8 instances.
- LLL candidate sets exactly matched both exhaustive references on 8/8 instances.
- Planted secret appeared in 8/8; unique-and-correct recovery occurred in 6/8 (75%).
- No valid candidates were missed; total candidate count across instances was 10 per scale.

Eight non-empty independently sampled A,b controls matched the exhaustive set 8/8, with zero false candidates and zero missed feasible candidates. Each control had exactly one feasible secret; mean sampling attempts 5.875.

### Interpretation

Increasing m from 6 to 7 reduced ambiguity in this fixed toy setup: unique-and-correct exhaustive recovery rose from 1/8 to 6/8. This is an observed outcome for these deterministic seeds and parameters, not a universal monotonicity theorem or a security estimate. The bounded LLL extractor matched the full feasible-secret set on these 16 planted cases and 16 conditioned non-empty controls, but the result does not prove completeness outside coefficient radius 1, scalability, or a general LWE solver.
