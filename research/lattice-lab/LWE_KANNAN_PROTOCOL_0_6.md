# Lattice Lab 0.6 toy LWE recovery protocol

## Purpose

Check whether LLL on a Kannan embedding of the q-ary LWE lattice exposes a secret candidate for deliberately tiny small-secret instances.

## Public input to recovery

- Matrix A
- Sample vector b
- Modulus q
- Declared error bound
- Kannan embedding scale

The recovery function does not receive the planted secret or the error vector.

## Synthetic distribution

- Secret coordinates are sampled uniformly from {-1,0,1}.
- Matrix entries are sampled uniformly modulo q.
- Error coordinates are sampled uniformly from [-1,1].
- Initial test case: q=17, n=2, m=4.

## Lattice construction

Use the row basis [q I_m | 0 ; A^T | I_n], target (b,0), and Kannan extension scale M. A short embedded vector can encode the error and signed secret coordinates. Candidate secrets are extracted from reduced basis rows and checked against every public sample.

## Reference check

For tiny q^n, compare candidate set with exhaustive enumeration. Tests should include only cases where exhaustive search confirms a unique candidate when exact equality is asserted.

## Interpretation

This is deliberately weak small-secret toy LWE. It is not representative of standard LWE distributions or ML-KEM parameters and is not a production attack.
