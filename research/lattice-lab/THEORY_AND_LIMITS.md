# LWE and lattice geometry: definitions and limits

## Toy LWE definition

Choose modulus q, secret s in (Z/qZ)^n, public matrix A in Z^(m x n), and small integer errors e. Publish samples b = A s + e (mod q).

The learning-with-errors problem is studied under specified distributions and parameter regimes. This lab uses tiny synthetic instances and a known bounded-error acceptance interval.

## Independent exact-arithmetic check

exact_reference.py separately implements centered modular residuals and exhaustive enumeration using integer arithmetic. The CI compares its full candidate set with the original baseline. This is implementation cross-checking, not a formal proof and not an independent cryptographic implementation.

## 2D Gauss reduction

For a rank-2 integer lattice with basis vectors u,v in Z², Gauss reduction repeatedly:
1. orders the basis so ||u||² <= ||v||²;
2. subtracts the nearest integer multiple of u from v;
3. stops when |2<u,v>| <= ||u||².

The algorithm uses exact integer dot products and maintains a unimodular integer transformation (determinant ±1), so the generated lattice is unchanged. In dimension two, a Gauss-reduced first basis vector is a shortest nonzero lattice vector. The test suite checks this against bounded enumeration on small synthetic bases.

## Exact LWE-to-lattice embedding (0.3)

Let A be an m-by-n integer matrix, q >= 2, and s in Z^n. Define the (m+n)-dimensional row basis

B = [ q I_m | 0 ; A^T | I_n ].

Its integer span contains (A s + q z, s) for every z in Z^m. For toy LWE samples b = A s + e (mod q), choose the centered representative e of b - A s modulo q. Then b - e - A s is divisible by q, so (b - e, s) is in the lattice and (b,s) - (b-e,s) = (e,0). The implementation returns the exact integer coefficients witnessing membership and checks reconstruction.

This is a construction using a known planted secret in a synthetic test. It is not a method for finding an unknown secret, and the short error vector does not by itself imply that LLL will recover it.

## Exact-rational LLL (0.3)

The reference reducer uses rational Gram-Schmidt coefficients and squared norms, nearest-integer size reduction with exact half ties rounded toward zero, and the Lovasz condition with delta = 3/4. Every row operation is an integer row subtraction or swap, tracked in a square integer transformation matrix of determinant ±1. Thus the output basis spans exactly the same lattice. lll_verify.py independently recomputes the Gram-Schmidt data and checks the transformation identity, unimodularity, size-reduction bounds, and Lovasz inequalities on small full-rank bases. The verifier does not reuse the reducer's Gram-Schmidt implementation.

These implementation checks are not a formal proof of the LLL theorem, not a scalable benchmark, and not evidence of an LWE or ML-KEM break.

## Limits

- Exhaustive LWE search costs q^n candidates; even small increases can dominate runtime.
- The sweep's wall-clock timings depend on the CI machine and are not complexity estimates.
- The shortest-vector brute-force oracle is bounded by a coefficient box; tests use small bases where the comparison is intended as a validation check.
- No production parameter set, ML-KEM key, RSA key, HTTPS endpoint, or live system is tested.
- No claim is made about Anthropic's reported unpublished work or any practical cryptanalytic result.
