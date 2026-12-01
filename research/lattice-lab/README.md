# AKSI Lattice Lab 0.4

**Status:** educational research prototype; classical CPU; synthetic toy parameters only.

AKSI Lattice Lab studies small, reproducible examples related to Learning With Errors (LWE) and lattice geometry. It is not a cryptographic attack.

## Components

- research/lattice-lab/lwe_toy.py: generates tiny LWE samples and performs exhaustive secret enumeration.
- research/lattice-lab/exact_reference.py: a separately written integer-arithmetic verifier and exhaustive reference enumerator.
- research/lattice-lab/parameter_sweep.py: deterministic small-parameter sweep; compares both enumerators and records search-space size and elapsed time.
- research/lattice-lab/gauss_reduce_2d.py: exact 2D Gauss basis reduction with an integer unimodular transform; includes bounded brute-force comparison for synthetic bases.
- research/lattice-lab/lll_exact.py: exact-rational LLL reduction for small full-row-rank integer bases, with a unimodular transformation receipt.
- research/lattice-lab/lll_verify.py: separate exact-arithmetic verifier for the basis map, determinant, size-reduction and Lovasz conditions.
- research/lattice-lab/lwe_embedding.py: exact q-ary lattice embedding for a known toy LWE witness; constructs the lattice relation and exposes the centered error vector.
- research/lattice-lab/lwe_embedding_demo.py: reproducible JSON report combining a toy LWE embedding with exact LLL basis reduction.
- research/lattice-lab/kannan_embedding.py: exact integer Kannan embedding that maps a CVP target to an extended lattice.
- research/lattice-lab/bounded_lattice_oracles.py: coefficient-box exhaustive CVP and SVP reference oracles with explicit candidate budgets.
- research/lattice-lab/kannan_embedding_demo.py: reproducible comparison of bounded CVP, Kannan embedding, LLL, and bounded embedded-SVP.
- research/lattice-lab/kannan_parameter_sweep.py: deterministic 2D/3D scale sweep comparing whether LLL basis rows contain the CVP-derived embedded candidate, with bounded CVP/SVP reference checks.
- research/lattice-lab/RUN_LOG_2026-12-02.md: recorded 16-case CI experiment, per-scale outcomes, workflow links, and limitations.
- research/lattice-lab/lwe_small_secret.py: synthetic LWE generator with a deliberately small signed-secret distribution.
- research/lattice-lab/module_lwe_lattice.py: expands negacyclic module multiplication to an integer matrix, constructs the q-ary module lattice and Kannan witness identity, and includes an exact Bareiss determinant verifier.
- research/lattice-lab/tests/test_lattice_12.py: checks expanded-matrix equivalence, q-ary basis shape, exact lattice/Kannan witness identities, and invalid inputs.
- research/lattice-lab/module_lwe_experiment.py: runs classical LLL/Kannan candidate extraction against a full exhaustive oracle over a declared tiny signed-secret box; reports candidate-set agreement, planted-secret recovery, and search diagnostics.\n- research/lattice-lab/tests/test_lattice_14.py: tests an independent exact Bareiss determinant implementation against known matrices and the module q-ary/Kannan determinant formulas.\n- research/lattice-lab/tests/test_lattice_13.py: tests public-data validation, exhaustive oracle coverage, and candidate soundness against the oracle.\n- research/lattice-lab/module_lwe_ring.py: exact integer arithmetic for the negacyclic module ring Z_q[X]/(X^n + 1), module matrix-vector products, and sample generation.
- research/lattice-lab/tests/test_lattice_11.py: exhaustive tiny ring-law tests, module sample identity checks, and invalid-input tests.
- research/lattice-lab/lwe_kannan_recovery.py: builds the q-ary LWE lattice, applies Kannan embedding and LLL, searches a bounded coefficient box in the reduced basis, then validates secret candidates using public samples.
- research/lattice-lab/tests/test_lattice_08.py: algebraic invariant tests, non-integer input rejection, and a fixture where the embedded candidate is a combination of reduced basis rows rather than a single row.
- research/lattice-lab/LWE_LATTICE_AUDIT_0_8.md: derivation, identified extraction limitation, regression fixture, and explicit search-cost limits.
- research/lattice-lab/RUN_LOG_2026-12-02_AUDIT_0_8.md: 40-test CI result and corrected 0.8 sensitivity-sweep outcomes.
- research/lattice-lab/lwe_kannan_demo.py: end-to-end toy recovery compared with exhaustive enumeration.
- research/lattice-lab/lwe_secret_bound_sweep.py: measures how toy recovery changes as the signed-secret range grows, including the full residue range for q=17.
- research/lattice-lab/lwe_dimension_sweep.py: dimension-3 uniform-secret stress test, cross-checked against exhaustive enumeration, plus independently sampled null controls.
- research/lattice-lab/tests/test_lattice_09.py: higher-dimensional exact-reference and null-control regression tests.
- research/lattice-lab/RUN_LOG_2026-12-02_AUDIT_0_9.md: CI run, exact-arithmetic finding, dimension-3 results, and null-control outcomes.

## Run

Requires Python 3.10+ and the standard library only.

```bash
python research/lattice-lab/lwe_toy.py --seed 20261201
python research/lattice-lab/parameter_sweep.py --seed 20261201 --csv sweep.csv
python research/lattice-lab/lwe_embedding_demo.py --seed 20261202
python research/lattice-lab/kannan_embedding_demo.py
python research/lattice-lab/kannan_parameter_sweep.py --seed 20261202 --samples-per-dimension 8 --max-dimension 3
python research/lattice-lab/lwe_kannan_demo.py --seed 20261202
python research/lattice-lab/lwe_secret_bound_sweep.py --seed-start 100 --samples 20
python research/lattice-lab/lwe_dimension_sweep.py --seed-start 300 --instances 8 --q 11 --n 3 --m 6 --scales 1 2
python -m unittest discover -s research/lattice-lab/tests -v
```

The sweep cases are deliberately small (dimensions 2 or 3, small odd moduli). The default LWE instance q=31,n=2 contains only 961 candidate secrets. These values are not secure and do not model a production ML-KEM parameter set.



The determinant test independently evaluates the constructed integer matrices with fraction-free Bareiss elimination. It checks `det(B)=q^(m*n)` and `det(B_K)=M*q^(m*n)` on several tiny shapes. This is a finite implementation check; the general determinant identity follows from the block-triangular form of the basis, not from extrapolating these tests.
\n## First Module-LWE recovery experiment

- Uses tiny negacyclic ring instances over `Z_17[X]/(X^2+1)), with module secret rank 1 and sample rank 2.
- The lattice path receives only public `A,b,q` and declared secret/error bounds. It constructs the q-ary module lattice, Kannan embedding, exact-rational LLL reduction, independently verifies the LLL receipt, then searches a finite coefficient box in the reduced basis.
- An exhaustive oracle independently enumerates every secret coefficient tuple in the declared signed box and checks the public residual error coefficientwise.
- Both candidate sets are compared. The experiment reports soundness relative to the declared oracle domain, exact set agreement, and planted-secret recovery separately.
- The lattice coefficient box and secret search box are different finite domains; the secret-bound filter is applied explicitly before candidate-set comparison.
- CI runs eight initial deterministic instances starting at seed 700, a 100-instance sensitivity sweep starting at seed 800, and three 20-instance parameter batches at q=11,17,31 with secret coefficient bound 2 and error coefficient bound 1.

This is a first tiny classical experiment, not an implementation of Anthropic's quantum algorithm, not a proof of their asymptotic theorem, and not a production Module-LWE attack. A failure to recover the planted secret is an experimental negative result, not evidence that Module-LWE is insecure or secure.
\n## What 0.9 audit adds

- Requires LLL's Lovasz parameter and the independent verifier's parameter to be an exact `Fraction`; floating-point delta values are rejected.
- Makes the public Gram-Schmidt entry point reject non-integer basis entries instead of silently constructing rational approximations from floats.
- Adds exact determinant identities: the q-ary basis determinant is q^m and the Kannan-extended determinant is M q^m.
- Adds a witness-level identity check linking the public LWE samples, centered error, q-ary lattice vector, and Kannan embedding.
- Adds a dimension-3 uniform-residue experiment (q=11, n=3, m=6) with 1,331-secret exhaustive reference and an explicit budget of 59,049 reduced-basis combinations per scale.
- Adds independent random A,b null controls and checks that every LLL candidate is present in the exhaustive reference set. The extractor may miss valid candidates; it must not invent invalid ones.
- Tightens integer validation for toy LWE parameters, seeds, and secret bounds.

The 0.9 sweep is still a small educational experiment. It does not model production parameters or prove a general LWE attack.

## What 0.8 audit adds

- Fixes a methodological limitation: candidate extraction no longer assumes the useful embedded vector must appear as an individual LLL basis row. It searches an explicit coefficient box of combinations of reduced basis rows.
- The default coefficient radius is 1, so each coefficient is in {-1,0,1}; the total search size is reported and capped by a configurable budget.
- Adds a regression fixture where no individual basis row has embedding coordinate ±M, but a short combination does.
- Rejects non-integer values instead of silently truncating them in the LLL reducer, independent verifier, Kannan embedding, known-secret LWE witness, bounded CVP/SVP oracles, and LWE recovery input path.
- Adds tests for the q-ary basis block structure, Kannan identity, unimodular transforms, candidate-search budget, and input validation.

The bounded combination search is a heuristic with an explicit finite radius. It does not guarantee discovery of every short vector; increasing the radius increases cost exponentially with the embedded dimension.

The 0.7 CI sweep predates this extraction correction. Its numerical rates are historical row-only results and must not be compared directly with 0.8. The 0.8 CI run re-executes the sweep using the corrected extraction method.

## What 0.7 adds

- Sweeps signed-secret bounds 1, 2, 4, and 8 for q=17, with 20 deterministic instances per bound.
- Compares LLL/Kannan candidates with exhaustive enumeration and reports planted-secret recovery, unique-candidate rate, and exact candidate-set agreement.
- Tests embedding scales 1, 2, and 3.
- Bound 8 spans all residues modulo 17 exactly once, providing a toy uniform-secret stress case.

This is a deliberately small parameter study, not a standard security benchmark. Rates are conditional on the fixed q,n,m,error distribution and seed range.

## What 0.6 adds

- Connects the q-ary LWE lattice from 0.3 to Kannan embedding and LLL.
- Uses a deliberately small signed-secret distribution in a tiny synthetic LWE generator.
- Extracts candidate secrets from bounded integer combinations of reduced basis rows without passing the planted secret or error vector to the recovery routine.
- Validates candidates against all public samples and compares them with exhaustive enumeration on tiny instances.

This demonstrates recovery only for weak, tiny, small-secret toy instances. It is not representative of standard LWE distributions or ML-KEM parameters and is not a production attack.

## What 0.5 adds

- A deterministic multi-instance experiment over dimensions 2 and 3.
- For each synthetic target, a bounded CVP oracle finds a nearest lattice point inside an explicit coefficient box; the planted coefficients are used only to generate the target and are not passed to CVP or LLL.
- Across Kannan scales, the experiment checks whether the LLL-reduced basis contains the CVP-derived embedded candidate and compares the shortest LLL basis-row norm with a bounded SVP oracle.
- Every reduced basis is checked by the independent exact LLL verifier; CI also checks deterministic replay.

The reported rates are specific to the seed, sampled basis/error distribution, dimensions, and coefficient bounds. They are not general success probabilities or complexity claims.

## What 0.4 adds

- Exact Kannan embedding: for row basis B, target t and positive integer M, the extended basis contains (v-t,-M) for every lattice vector v in the original lattice.
- Exact bounded CVP and SVP coefficient-box oracles, with explicit search budgets and no claim of global optimality outside the box.
- A deterministic example where bounded CVP finds a nearest lattice point and LLL on the embedded basis returns a shortest vector also found by the bounded embedded-SVP oracle.
- Independent LLL receipt verification for the reduced embedded basis.

This is one deliberately small synthetic instance. In the fixed example, scales 1 and 2 produce an LLL first vector with a nonzero embedding coordinate; at scale 3 the reduced first vector is instead an original-lattice vector with squared norm 10. This illustrates scale sensitivity, not a universal threshold. LLL is not guaranteed to solve arbitrary CVP/SVP instances; the example is not evidence of a general algorithmic improvement.

## What 0.3 adds

- Exact-rational Gram-Schmidt arithmetic and LLL size-reduction/Lovasz checks.
- An integer unimodular transform mapping the original basis to the reduced basis.
- An exact LWE-to-q-ary-lattice embedding: for a known synthetic secret, the sample vector differs from a lattice vector by the centered error vector.
- CI tests for the embedding identity, error bound, LLL conditions, and lattice preservation.

This connects the LWE equation to lattice geometry, but does not recover an unknown secret. LLL is a basis-reduction algorithm, not a universal SVP solver; its practical output and runtime depend on dimension and input basis.

## What 0.2 verifies

- The independent exact-arithmetic enumerator agrees with the original checker on tested toy instances.
- The 2D Gauss reducer preserves the lattice through a determinant ±1 integer basis transformation.
- On the tested bounded synthetic bases, the first reduced vector matches bounded brute-force shortest-vector enumeration.
- Fixed-seed sweeps are reproducible apart from elapsed-time measurements.

Elapsed time is an observation from one CI runner, not a complexity proof or a hardware-independent benchmark. The bounded shortest-vector check is a test oracle for small inputs, not a scalable algorithm.

## Safety and scope

No network access, production targets, real secrets, or deployed cryptosystems are involved. The project does not reproduce any unpublished Anthropic method and does not attack ML-KEM/Kyber, RSA, TLS, or any production system. No new algorithm or quantum advantage is claimed. Python random.Random is non-cryptographic.

## Research plan

1. Keep the toy baseline and independent arithmetic cross-check.
2. Expand parameter sweeps only while exhaustive reference costs remain transparent.
3. Extend exact-rational LLL and validate basis transformations and reducedness on small instances.
4. Study the LWE embedding separately from secret recovery; compare LLL output with exact bounded oracles only where the search domain is exhaustive.
5. Analyze any public primary cryptanalysis paper independently; do not infer its algorithm from press reporting.

## Keywords

AKSI, AKSI-Lattice-Lab, LWE, Learning-With-Errors, lattice-geometry, Gauss-reduction, exact-arithmetic, post-quantum-cryptography, reproducible-research, educational-cryptanalysis, ML-KEM, Kyber, Q#, quantum-computing



## What 1.0 adds

- Hardens the independent exhaustive reference: rejects booleans and fractional values instead of silently coercing them with int().
- Compares the baseline exhaustive enumerator and a separately implemented exact reference on every planted and random-control instance; disagreement fails CI.
- Adds an m=7, n=3, q=11 stress case: embedded dimension 11 and 177,147 bounded coefficient combinations at radius 1.
- Raises the explicit coefficient-search budget to 250,000 and keeps the budget check before enumeration.
- Uses independently sampled A,b controls with non-empty exhaustive feasible sets; reports false candidates and missed feasible candidates separately.

The non-empty controls are conditioned random samples, not an unconditional false-positive-rate estimate. All experiments remain tiny educational instances; agreement with exhaustive enumeration on finite cases is not a general LWE-solving result.


## What 1.1 adds

- Extends the exhaustive-reference audit to secret dimension n=4 with q=11, m=7, and error bound 1.
- Exhaustive secret space: 11^4 = 14,641; embedded dimension 12; coefficient radius 1 searches 3^12 = 531,441 combinations including zero.
- Raises the explicit search budget to 600,000 and retains preflight rejection above budget.
- Runs four deterministic planted instances and non-empty independently sampled controls in CI, with exact dual-oracle agreement required.

This is still a small toy instance. The increased dimension and search count do not establish cryptographic scaling or a general LWE solver.
