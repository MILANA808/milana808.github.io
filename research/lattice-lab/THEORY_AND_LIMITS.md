# LWE and 2D lattice geometry: definitions and limits

## Toy LWE definition

Choose modulus q, secret s in (Z/qZ)^n, public vectors a_i in (Z/qZ)^n, and small integer errors e_i. Publish (a_i,b_i), where

\[
b_i = \langle a_i,s\rangle + e_i \pmod q.
\]

The learning-with-errors problem is studied under specified distributions and parameter regimes. This lab uses tiny synthetic instances and a known bounded-error acceptance interval.

## Independent exact-arithmetic check

exact_reference.py separately implements centered modular residuals and exhaustive enumeration using integer arithmetic. The CI compares its full candidate set with the original baseline. This is implementation cross-checking, not a formal proof and not an independent cryptographic implementation.

## 2D Gauss reduction

For a rank-2 integer lattice with basis vectors u,v in Z², Gauss reduction repeatedly:
1. orders the basis so ||u||² ≤ ||v||²;
2. subtracts the nearest integer multiple of u from v;
3. stops when |2⟨u,v⟩| ≤ ||u||².

The algorithm uses exact integer dot products and maintains a unimodular integer transformation (determinant ±1), so the generated lattice is unchanged. In dimension two, a Gauss-reduced first basis vector is a shortest nonzero lattice vector. The test suite checks this against bounded enumeration on small synthetic bases.

This demonstration is separate from LWE secret recovery. It does not construct an embedding of the LWE samples and does not claim to solve LWE by lattice reduction.

## Limits

- Exhaustive LWE search costs q^n candidates; even small increases can dominate runtime.
- The sweep's wall-clock timings depend on the CI machine and are not complexity estimates.
- The shortest-vector brute-force oracle is bounded by a coefficient box; tests use small bases where the comparison is intended as a validation check.
- No production parameter set, ML-KEM key, RSA key, HTTPS endpoint, or live system is tested.
- No claim is made about Anthropic's reported unpublished work or any practical cryptanalytic result.
