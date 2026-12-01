# AKSI Lattice Lab run log — 2026-12-02: LWE secret bounds

## CI run

- Tested commit: `e60e985a9fbbe5922fb1fd971d213cc5207bcc41`
- [AKSI Lattice Lab run #94](https://github.com/MILANA808/milana808.github.io/actions/runs/46754092395)
- [AKSI Research Lab run #109](https://github.com/MILANA808/milana808.github.io/actions/runs/46754092415)
- Full suite: 34 tests passed.
- Dedicated 0.7 tests: 3 passed.
- Both workflows completed successfully.

## Fixed parameters

- q=17, n=2, m=4
- error bound = 1
- seeds 100–119 (20 instances per secret bound)
- secret bounds B = 1, 2, 4, 8
- Kannan scales M = 1, 2, 3
- exhaustive reference space: 17² = 289 candidates per instance

## Results

Each cell is count out of 20. The exhaustive-reference uniqueness count is independent of the Kannan scale.

| Secret bound B | Scale M | Planted secret present in LLL candidates | LLL candidate set unique and correct | Exact agreement with exhaustive candidate set | Exhaustive reference unique and correct |
|---:|---:|---:|---:|---:|---:|
| 1 | 1 | 20 | 18 | 18 | 17 |
| 1 | 2 | 20 | 18 | 19 | 17 |
| 1 | 3 | 20 | 19 | 18 | 17 |
| 2 | 1 | 20 | 18 | 16 | 15 |
| 2 | 2 | 20 | 19 | 15 | 15 |
| 2 | 3 | 19 | 19 | 15 | 15 |
| 4 | 1 | 20 | 19 | 15 | 14 |
| 4 | 2 | 19 | 19 | 15 | 14 |
| 4 | 3 | 19 | 19 | 15 | 14 |
| 8 | 1 | 10 | 10 | 9 | 14 |
| 8 | 2 | 10 | 10 | 10 | 14 |
| 8 | 3 | 10 | 10 | 10 | 14 |

For q=17, B=8 spans all 17 residues exactly once; it is a uniform secret modulo q.

## Interpretation

The LLL/Kannan pipeline recovered the planted secret in all 20 B=1 instances at all three scales, but the exhaustive oracle found a unique candidate in only 17 of those instances. As B increased, the exact agreement and planted-secret recovery degraded. For the uniform-residue case B=8, the planted secret appeared in the extracted LLL candidates in only 10/20 cases at every scale.

This is evidence of a strict limitation of the current toy method: success depends strongly on the secret magnitude. It is not evidence that LLL breaks standard LWE. The experiment has n=2, q=17, m=4, a tiny exhaustive reference space, a fixed seed range, and a deliberately narrow parameter distribution.

No production cryptosystem was attacked and no new cryptographic break is claimed.
