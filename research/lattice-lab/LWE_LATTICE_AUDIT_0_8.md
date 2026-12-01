# AKSI Lattice Lab 0.8 — mathematical audit record

## Findings

1. The q-ary row basis used by the implementation is
   B = [q I_m | 0 ; A^T | I_n].
   For row coefficients (z,u), its lattice vector is (qz + A u, u).
2. If b = A s + e (mod q), there exists z such that (b-e,s) is in this lattice. The target t=(b,0) therefore differs from that lattice vector by (e,-s).
3. Kannan's extension adds (t,M), so the embedded lattice contains a vector with coordinates (e,-s,M), up to overall sign.
4. The earlier recovery code only inspected individual rows of the LLL-reduced basis. LLL preserves the lattice but does not guarantee that every useful lattice vector is itself a basis row. This was an extraction limitation, not an error in the Kannan construction.
5. The 0.8 recovery path searches combinations of reduced basis rows with coefficients in [-R,R], default R=1. It filters on final coordinate ±M, extracts a candidate, and validates against all public samples.
6. Exact integer inputs are now enforced in the LLL reducer, independent verifier, Kannan constructor and squared-norm helper, known-secret LWE witness constructor, bounded CVP/SVP oracles, and LWE recovery path. Previously, several functions used int(...) coercion, which could silently truncate non-integral inputs.

## Regression fixture

The original embedded basis for q=7, A=[1], b=[4], M=1 is:
- (7,0,0)
- (1,1,0)
- (4,0,1)

The unimodular row transformation
T = [[1,0,2],[0,2,3],[0,3,5]]
has determinant 1 and yields rows:
- (15,0,2)
- (14,2,3)
- (23,3,5)

No individual transformed row has final coordinate ±1. But -row_1 + row_2 = (-1,2,1), which encodes candidate secret 5 modulo 7. With public sample b=4 and error bound 1, the candidate passes public validation. This is a direct regression for the single-row extraction assumption.

## Search cost and limits

For embedded dimension d=m+n+1 and coefficient radius R, the search enumerates (2R+1)^d coefficient tuples (including zero in the budget count). The default R=1 means 3^d. A configurable hard budget rejects oversized searches before enumeration.

This is still incomplete: a useful vector may require coefficients outside the chosen box. It is not a general LWE solver. The 0.7 CI rates were measured with row-only extraction and are historical; 0.8 must rerun the sensitivity sweep and report its own results.

## What this audit does not establish

- No claim that LLL solves arbitrary CVP or SVP.
- No claim of a break of standard LWE or ML-KEM/Kyber.
- No new cryptographic algorithm or quantum advantage.
- No production cryptosystem was tested.
