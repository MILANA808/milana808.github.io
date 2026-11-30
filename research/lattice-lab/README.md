# AKSI Lattice Lab 0.1

**Status:** educational research prototype; classical CPU; toy parameters only.

AKSI Lattice Lab is a reproducible sandbox for learning and testing the *Learning With Errors* (LWE) problem on deliberately tiny parameters. It generates public samples

\[
b_i = \langle a_i,s\rangle + e_i \pmod q
\]

and attempts to recover the secret by exhaustive enumeration. It reports the search space and whether recovery is unique.

This is a baseline experiment, not a cryptanalytic attack on a deployed scheme.

## Run

Requires Python 3.10+ and the standard library only.

```bash
python research/lattice-lab/lwe_toy.py --seed 20261201
python -m unittest discover -s research/lattice-lab/tests -v
```

The default parameters are intentionally small: q=31, n=2, m=24, and bounded error e in {-1,0,1}. The search enumerates q^n candidate secrets. These parameters are not secure and are not intended to resemble a production ML-KEM parameter set.

## What is measured

- generated public sample count;
- exhaustive candidate count q^n;
- number of candidates consistent with the declared error bound;
- whether the planted secret is among the candidates;
- whether recovery is unique.

A successful unique recovery demonstrates only that this tiny generated instance was solved by exhaustive search. It does **not** demonstrate a new algorithm, quantum advantage, or a practical break of LWE, ML-KEM, Kyber, RSA, TLS, or any deployed cryptosystem.

## Reproducibility

The seed, parameters, and output are printed by the CLI. The implementation uses Python's deterministic `random.Random(seed)` generator for reproducible toy data. This generator is not used for cryptographic purposes.

## Safety and scope

- No network access, key harvesting, production targets, or real user secrets.
- No claim to implement Anthropic's reported unpublished method.
- No claim that toy-LWE exhaustive search scales to cryptographic dimensions.
- Do not use this code to generate cryptographic keys or protect data.

## Research plan

1. Establish a transparent toy-LWE baseline (this release).
2. Add independent exact-arithmetic checks and parameter sweeps.
3. Study lattice reduction only on synthetic, bounded examples, with complexity and limitations documented.
4. If a primary paper describing a new attack becomes public, analyze it separately and compare claims against reproducible evidence.

## Keywords

AKSI, AKSI-Lattice-Lab, LWE, Learning-With-Errors, lattice-cryptography, post-quantum-cryptography, reproducible-research, educational-cryptanalysis, ML-KEM, Kyber, Q#, quantum-computing
