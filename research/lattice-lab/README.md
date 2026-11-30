# AKSI Lattice Lab 0.2

**Status:** educational research prototype; classical CPU; synthetic toy parameters only.

AKSI Lattice Lab studies small, reproducible examples related to Learning With Errors (LWE) and lattice geometry. It is not a cryptographic attack.

## Components

- research/lattice-lab/lwe_toy.py: generates tiny LWE samples and performs exhaustive secret enumeration.
- research/lattice-lab/exact_reference.py: a separately written integer-arithmetic verifier and exhaustive reference enumerator.
- research/lattice-lab/parameter_sweep.py: deterministic small-parameter sweep; compares both enumerators and records search-space size and elapsed time.
- research/lattice-lab/gauss_reduce_2d.py: exact 2D Gauss basis reduction with an integer unimodular transform; includes bounded brute-force comparison for synthetic bases.

## Run

Requires Python 3.10+ and the standard library only.

```bash
python research/lattice-lab/lwe_toy.py --seed 20261201
python research/lattice-lab/parameter_sweep.py --seed 20261201 --csv sweep.csv
python -m unittest discover -s research/lattice-lab/tests -v
```

The sweep cases are deliberately small (dimensions 2 or 3, small odd moduli). The default LWE instance q=31,n=2 contains only 961 candidate secrets. These values are not secure and do not model a production ML-KEM parameter set.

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
3. Study higher-dimensional reduction separately, with explicit algorithms, complexity, and limitations.
4. Analyze any public primary cryptanalysis paper independently; do not infer its method from press reporting.

## Keywords

AKSI, AKSI-Lattice-Lab, LWE, Learning-With-Errors, lattice-geometry, Gauss-reduction, exact-arithmetic, post-quantum-cryptography, reproducible-research, educational-cryptanalysis, ML-KEM, Kyber, Q#, quantum-computing
