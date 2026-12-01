[object Object]
## Exact LWE-to-lattice embedding (0.3)

Let A be an m-by-n integer matrix, q >= 2, and s in Z^n. Define the (m+n)-dimensional row basis

B = [ q I_m | 0 ; A^T | I_n ].

Its integer span contains (A s + q z, s) for every z in Z^m. For toy LWE samples b = A s + e (mod q), choose the centered representative e of b - A s modulo q. Then b - e - A s is divisible by q, so (b - e, s) is in the lattice and (b,s) - (b-e,s) = (e,0). The implementation returns the exact integer coefficients witnessing membership and checks reconstruction.

This is a construction using a known planted secret in a synthetic test. It is not a method for finding an unknown secret, and the short error vector does not by itself imply that LLL will recover it.

## Exact-rational LLL (0.3)

The reference reducer uses rational Gram-Schmidt coefficients and squared norms, nearest-integer size reduction with exact half ties rounded toward zero, and the Lovasz condition with delta = 3/4. Every row operation is an integer row subtraction or swap, tracked in a square integer transformation matrix of determinant ±1. Thus the output basis spans exactly the same lattice. CI checks the transformation identity, unimodularity, size-reduction bounds, and Lovasz inequalities on small full-rank bases.

These implementation checks are not a formal proof of the LLL theorem, not a scalable benchmark, and not evidence of an LWE or ML-KEM break.