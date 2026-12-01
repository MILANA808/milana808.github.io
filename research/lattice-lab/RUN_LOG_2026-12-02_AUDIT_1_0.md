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
