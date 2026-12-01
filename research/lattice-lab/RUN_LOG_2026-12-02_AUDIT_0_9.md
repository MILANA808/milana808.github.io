# AKSI Lattice Lab 0.9 — independent audit results, 2026-12-02

## Commit and CI

- Tested commit: `cacb3f26886ac104e7d6395e4733a5bec56257a0`
- [AKSI Lattice Lab run #139](https://github.com/MILANA808/milana808.github.io/actions/runs/46758116290) — success.
- Full Python test suite: 45 tests passed.
- Dedicated 0.9 tests: 2 passed.
- Previous 0.3–0.8 tests, demos, and secret-bound sweep all passed.

## Exact-arithmetic audit finding

The LLL reducer and its independent verifier accepted a floating-point `delta` argument even though the implementation claims exact rational arithmetic. The default `Fraction(3,4)` path was exact, but a caller could pass `0.75` and silently move the Lovasz comparison onto floating-point arithmetic.

Correction:
- LLL reducer now requires `fractions.Fraction` for `delta`.
- Independent verifier applies the same exact type and range check.
- Public Gram-Schmidt now rejects non-integer basis entries.
- `nearest_integer` rejects floating-point inputs.
- Toy LWE parameters, seeds, and secret bounds now reject non-integer values and booleans.

This was an API/invariant weakness, not evidence that the earlier default-parameter CI runs used floating point. Existing runs used the exact Fraction default.

## Algebraic cross-checks

For the q-ary basis
`B = [q I_m | 0 ; A^T | I_n]`:
- Exact determinant checked as `q^m`.
- For Kannan scale `M`, the extended determinant checked as `M q^m`.
- A known toy witness was independently reconstructed from public samples and centered errors.
- The resulting Kannan vector was checked coordinate-by-coordinate as `(e, -s, M)`.

## Dimension-3 uniform-secret stress test

Parameters:
- `q=11, n=3, m=6, error_bound=1`
- Secret interval `[-5,5]`, which maps bijectively to all 11 residues.
- Seeds 300–307: 8 planted instances.
- Kannan scales `M=1,2`.
- Coefficient radius `R=1`; embedded dimension 10; 59,049 combinations including zero per scale.
- Exhaustive reference space: `11^3 = 1,331` candidate secrets.

Results at both scales:
- Planted secret appeared in the exhaustive reference: 8/8.
- Planted secret appeared in the LLL-extracted candidate set: 8/8.
- Entire LLL candidate set exactly matched exhaustive enumeration: 8/8.
- Unique-and-correct candidate result: 1/8.

Interpretation: in these eight fixed toy instances, the bounded LLL extractor reproduced the exhaustive oracle's complete feasible-secret set. It did not uniquely identify the secret in seven cases because multiple secrets satisfied the six noisy samples. That ambiguity is a property of the small data instances; it must not be presented as an algorithmic failure or success at unique recovery.

## Random null controls

Eight additional controls sampled `A` and `b` independently rather than constructing `b` from a planted LWE secret. At the tested scale:
- Exact candidate-set agreement with exhaustive enumeration: 8/8.
- False candidates: 0.
- Missed valid candidates: 0.

These are small negative controls, not a proof against all false-positive scenarios or adversarial inputs.

## Limits

The dimension-3 experiment has only 1,331 possible secrets and uses a bounded coefficient box. It does not establish scaling to cryptographic dimensions, a general LWE solver, or a break of ML-KEM/Kyber. The eight seeds are deterministic test cases, not statistical security evidence. No production cryptosystem was attacked.
