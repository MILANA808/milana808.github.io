# Lattice Lab 0.7 secret-magnitude protocol

- Modulus q=17
- Secret dimension n=2
- Sample count m=4
- Error bound 1
- Secret intervals [-B,B], B in {1,2,4,8}
- B=8 covers every residue modulo 17 exactly once
- Seeds 100 through 119
- Kannan embedding scales 1,2,3
- LLL candidates validated against every public sample
- Candidate sets compared with exhaustive enumeration over 17^2=289 secrets

Metrics are reported separately: planted secret present, one correct candidate only, and exact candidate-set agreement. The small parameter space and fixed seed range limit all conclusions.
