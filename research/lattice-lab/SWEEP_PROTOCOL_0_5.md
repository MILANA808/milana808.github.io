# Lattice Lab 0.5 sweep protocol

## Purpose

Measure how the integer Kannan embedding scale affects whether an LLL-reduced basis contains a target-derived embedded vector on small synthetic instances.

## Fixed experiment

- Seed: 20261202
- Dimensions: 2 and 3
- Samples per dimension: 8
- Kannan scales: 1, 2, 3, 4, 5
- CVP coefficient box: [-2,2]^n
- Embedded SVP coefficient box: [-2,2]^(n+1)
- Basis entries: uniform integers in [-5,5], with exact full-rank rejection
- Target generation: small planted coefficient vector in {-1,0,1}^n times the basis, plus error in {-1,0,1}^n

## Measurements

For each scale, record:
- whether any row of the LLL-reduced basis equals the CVP-derived embedded candidate up to sign;
- whether the minimum squared norm among LLL basis rows equals the bounded-SVP oracle result;
- whether the independent exact LLL verifier accepts the reduced basis.

## Interpretation

The planted coefficients are used only to create a reproducible nearby target; they are not passed to the CVP oracle or LLL. The coefficient-box oracles are not globally exhaustive. Rates are conditional on this protocol and must not be interpreted as general CVP/SVP success probabilities or security estimates.
