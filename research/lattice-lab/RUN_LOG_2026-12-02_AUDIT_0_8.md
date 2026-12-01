# AKSI Lattice Lab 0.8 audit — CI results, 2026-12-02

## Commit and CI

- Tested commit: `b53477c6642de3faeefd1be976379a4a37123421`
- [AKSI Lattice Lab run #111](https://github.com/MILANA808/milana808.github.io/actions/runs/46755424916) — passed.
- [AKSI Research Lab run #112](https://github.com/MILANA808/milana808.github.io/actions/runs/46755425125) — passed.
- Full Python suite: 40 tests passed.
- Dedicated 0.8 audit group: 6 tests passed.
- Existing 0.3–0.7 tests, demonstrations, and the updated sensitivity sweep passed.

## Fixed sensitivity experiment

- q=17, n=2, m=4
- error bound = 1
- seeds 100–119 (20 instances per secret bound)
- secret bounds B = 1, 2, 4, 8
- Kannan scales M = 1, 2, 3
- reduced-basis combination radius R=1, coefficients in {-1,0,1}
- embedded dimension d=7, so 3^7=2,187 coefficient tuples including zero are budgeted per instance/scale
- exhaustive reference space: 17²=289 candidates

## Results

Counts are out of 20. The exhaustive-reference uniqueness count is independent of Kannan scale.

| Secret bound B | Exhaustive unique & planted | Scale M | Planted secret present | LLL candidate set unique & correct | Exact agreement with exhaustive set |
|---:|---:|---:|---:|---:|---:|
| 1 | 17/20 | 1 | 20/20 | 17/20 | 19/20 |
| 1 | 17/20 | 2 | 20/20 | 17/20 | 19/20 |
| 1 | 17/20 | 3 | 20/20 | 17/20 | 20/20 |
| 2 | 15/20 | 1 | 20/20 | 17/20 | 19/20 |
| 2 | 15/20 | 2 | 20/20 | 17/20 | 19/20 |
| 2 | 15/20 | 3 | 20/20 | 17/20 | 20/20 |
| 4 | 14/20 | 1 | 20/20 | 15/20 | 20/20 |
| 4 | 14/20 | 2 | 20/20 | 15/20 | 20/20 |
| 4 | 14/20 | 3 | 20/20 | 15/20 | 20/20 |
| 8 (uniform mod 17) | 14/20 | 1 | 18/20 | 14/20 | 17/20 |
| 8 (uniform mod 17) | 14/20 | 2 | 19/20 | 15/20 | 17/20 |
| 8 (uniform mod 17) | 14/20 | 3 | 19/20 | 15/20 | 17/20 |

## Interpretation

The corrected extraction procedure substantially improves the uniform-secret toy case relative to the 0.7 row-only extractor: planted-secret presence rises from 10/20 to 18/20 at M=1 and 19/20 at M=2,3 for the same q=17,n=2,m=4, error bound, seeds, and scales.

This is evidence that the earlier extraction restriction caused some avoidable misses in this particular toy experiment. It does not show that the underlying LLL/Kannan approach solves general LWE. At B=8, the planted secret is still absent in 1–2 of 20 instances, and exact candidate-set agreement with exhaustive enumeration is 17/20.

Also distinguish two metrics:
- "Planted secret present" means the true test secret appears among validated candidates.
- "Unique and correct" means exactly one candidate is returned and it is the planted secret.

The exhaustive oracle itself finds a unique planted solution in only 14/20 uniform-secret instances with these small sample parameters. This reflects ambiguity in the deliberately tiny sample set, not solely failure of the LLL extractor.

## Audit corrections

- Added bounded combinations of reduced basis rows; no longer assumes the useful embedded vector must be a single basis row.
- Added a regression fixture with a determinant-1 row transform where no individual row has final coordinate ±M but a short combination does.
- Rejected non-integral values rather than silently truncating them in the LLL reducer, independent verifier, Kannan constructor, and recovery input path.
- Added algebraic q-ary basis and Kannan identity checks, explicit search-budget checks, and independent LLL verification.

## Limits

This is still q=17,n=2,m=4 with a 289-element exhaustive reference space, fixed seeds, and a radius-1 coefficient search. The bounded combination search is incomplete; useful vectors may require larger coefficients. These deterministic counts are not population probabilities, standard-security benchmarks, or evidence of an ML-KEM/Kyber break. No production cryptosystem was attacked.
