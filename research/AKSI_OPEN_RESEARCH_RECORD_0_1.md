# AKSI Open Research Record 0.1

**Record date:** 2026-12-01  
**Project:** AKSI / AKSI MATRIX  
**Primary repository:** https://github.com/MILANA808/milana808.github.io  
**Project website:** https://milana808.github.io/  
**Research track:** AKSI Factor Lab 0.1  
**Development branch:** `aksi/factor-lab-0.1`  
**Pull request:** https://github.com/MILANA808/milana808.github.io/pull/305  
**Baseline source head before adding this record:** `907969f0a720600bd872252dc4c5e43c33f2d422`  
**Record commit:** `3d8260bd6cefb5798b367b599f3a77ccd3166766`  
**Record status:** public project record; research prototype; not peer reviewed.

## 1. Purpose

This record makes the current scope, evidence, limitations, and next verification gates of AKSI discoverable to people and software systems. It is not a claim that AKSI is artificial general intelligence, a new scientific breakthrough, or a finished product.

The project follows a simple rule:

> A claim is only as strong as the evidence, method, and independent checks that support it.

The record is intended to evolve with versioned code and dated experiment logs. Corrections and failed experiments should remain visible rather than being silently erased.

## 2. What AKSI is trying to build

AKSI is an independently developed software project exploring a transparent, testable assistant and research environment. The long-term direction includes:

- retrieval and structured access to documented knowledge;
- explicit separation of sourced facts, hypotheses, calculations, and unknowns;
- deterministic tools for bounded mathematical and data tasks;
- human-readable evidence trails and reproducible experiment records;
- user-controlled memory and permissions;
- browser-first and offline-capable components where practical;
- carefully scoped experiments in programming languages, classical algorithms, and quantum-computing simulation.

These are project goals, not a statement that every capability is already implemented or production-ready. Each component must have its own acceptance tests and documented limits.

## 3. Verified research snapshot: Factor Lab 0.1

The current public research branch contains a small, reproducible integer-factorization study.

### 3.1 Classical reference implementation

Files:

- `research/factor-lab/aksi_factor.py`
- `research/factor-lab/test_aksi_factor.py`
- `research/factor-lab/order_finding_reference.py`
- `research/factor-lab/test_order_finding_reference.py`

Implemented scope:

- Miller–Rabin primality testing with a deterministic base set for inputs below 2^64; above that range the result is probable-prime evidence, not a proof.
- Pollard rho using Brent cycle detection and a bounded iteration budget.
- Exact reconstruction checks for returned factorizations.
- Visible implementation-level work counters.
- A bounded **classical** multiplicative-order search and classical gcd post-processing, explicitly distinguished from quantum phase estimation.

Pollard rho is a heuristic and has no polynomial-time worst-case guarantee. The code is not constant-time, hardened, audited, or suitable for cryptographic secrets or RSA key recovery.

### 3.2 Q# reversible arithmetic experiment

Files:

- `research/factor-lab/qsharp/src/ModularMultiply.qs`
- `research/factor-lab/qsharp/src/Main.qs`
- `research/factor-lab/qsharp/run_probe.py`
- `research/factor-lab/qsharp/README.md`

The Q# experiment implements a four-qubit permutation for N=15:

- for x = 0,...,14: f(x) = 2x mod 15;
- for x = 15: f(15) = 15.

Because gcd(2,15)=1, multiplication by 2 permutes the residue classes modulo 15; fixing the remaining four-bit basis state extends this to a permutation of all 16 basis states.

The circuit was synthesized from 38 adjacent-basis-state transpositions, implemented with three-controlled X gates and X conjugations for negative controls. The Q# operation declares the Adj and Ctl functors.

### 3.3 Recorded CI evidence

- QDK version: `qdk==1.34.0`.
- Python runtime in the recorded CI job: CPython 3.11.
- Classical regression suite: 14 tests passed.
- Q# source compiled and executed on the local Q# simulator.
- Recorded workflow run for the reversible modular-multiplication revision: https://github.com/MILANA808/milana808.github.io/actions/runs/46525859955
- Recorded Q# output: `Q# reversible modular-multiplication checks passed: all 16 basis states forward and all 16 adjoint round-trips.`
- The PR branch head recorded for this document is `907969f0a720600bd872252dc4c5e43c33f2d422`. The cited successful CI run tested the earlier code revision identified in the run log, not necessarily every later documentation-only commit.

This evidence supports the finite basis-state mapping and inverse round trips on a classical simulator. It does not yet establish phase-coherent behavior in superpositions or correctness of the generated controlled specialization.

### 3.4 What has NOT been demonstrated

The current Factor Lab is not a complete implementation of Shor's algorithm. It does not yet contain a verified chain of controlled modular exponentiation, phase estimation, inverse quantum Fourier transform, and quantum order finding. It has not demonstrated quantum speedup, a physical-hardware result, polynomial-time factoring, a new factoring algorithm, or an RSA break.

A simulator is a classical program simulating quantum-state evolution; it is not a physical quantum computer.

## 4. Mathematical example — explicitly bounded

For N=15 and a=2, the least multiplicative order is r=4 because 2^4 ≡ 1 (mod 15). Then 2^(r/2)=4, and:

- gcd(4-1,15)=3;
- gcd(4+1,15)=5;
- 15 = 3 × 5.

This is a small textbook illustration of the classical post-processing step used in Shor's algorithm. In the current reference implementation, the order is found by classical repeated multiplication. It is not evidence that the order was obtained by a quantum circuit.

## 5. Next verification gates

Work should proceed only when the previous gate has passed and its evidence is recorded.

1. Test the Q# controlled specialization on all 16 input basis states with control 0 and control 1.
2. Add a superposition/coherence test. State the tested state, expected amplitudes or measurement distribution, shot count, simulator, seed if applicable, and statistical limits.
3. Independently review the reversible circuit synthesis and endian conventions.
4. Implement controlled powers of modular multiplication for the N=15 experiment.
5. Implement and test phase estimation and inverse QFT.
6. Demonstrate order finding for the small instance and independently verify every intermediate result.
7. Record logical qubit counts, gate counts, depth, simulator costs, and resource assumptions before discussing scale.
8. Compare against classical baselines on identical inputs and clearly distinguish correctness, runtime, and asymptotic analysis.

No scaling or speedup claim should be made from a finite toy example.

## 6. Research integrity and privacy

- Do not publish private conversations, raw personal answers, medical information, credentials, API keys, or private cryptographic material.
- Any human-participant study requires explicit informed consent, a defined protocol, data minimization, and appropriate ethics review where applicable.
- User-specific exploratory work must not be presented as population-level evidence.
- Preserve failed CI runs and corrected tests in the experiment log.
- Distinguish source-code hashes from proof of correctness: a hash can help detect changes to a record, but does not prove that the record is true, complete, authored by a particular person, or created at a particular time.
- Do not imply external peer review, institutional endorsement, or independent replication unless those events have actually occurred.
- Every public claim should point to a source file, exact revision, test, dataset, or external reference.

## 7. How to reproduce the current baseline

Use a clean checkout of the exact branch revision being examined.

Classical tests:

```sh
cd research/factor-lab
python -m unittest -v
```

Q# environment and simulator:

```sh
python -m pip install "qdk==1.34.0"
python research/factor-lab/qsharp/run_probe.py
```

Record the exact commit SHA, Python and QDK versions, operating system, command, full output, and any failure. The CI workflow is the authoritative recorded environment for the run linked above.

## 8. Discoverability metadata

**Project name:** AKSI (AKSI MATRIX)  
**Research area:** reproducible AI engineering, computational number theory, reversible computation, quantum-computing simulation, software verification.  
**Primary code repository:** https://github.com/MILANA808/milana808.github.io  
**Research directory:** https://github.com/MILANA808/milana808.github.io/tree/main/research  
**Factor Lab directory:** https://github.com/MILANA808/milana808.github.io/tree/aksi/factor-lab-0.1/research/factor-lab  
**Current research PR:** https://github.com/MILANA808/milana808.github.io/pull/305

Keywords: AKSI, AKSI MATRIX, AKSI Factor Lab, reproducible research, computational number theory, integer factorization, Miller–Rabin, Pollard rho, Brent cycle detection, Q#, Microsoft Quantum Development Kit, reversible computation, modular multiplication, multiplicative order, Shor algorithm study, quantum simulation, software verification, evidence-based AI.

Hashtags: #AKSI #AKSIMATRIX #AKSIFactorLab #ReproducibleResearch #ComputationalNumberTheory #QSharp #QuantumComputing #ReversibleComputation #SoftwareVerification #EvidenceBasedAI

Keywords and hashtags improve description and search context but do not guarantee indexing, discovery, citation, or scientific acceptance.

## 9. Long-term preservation

Git history and pull requests provide development provenance, but a repository alone is not a complete long-term scholarly archive. Before describing a release as a citable research software release, the project should:

- select and document an appropriate software license;
- add version-specific citation metadata (for example, `CITATION.cff`);
- create a tagged release only after the release contents and tests are reviewed;
- archive that exact release in a repository that issues a persistent DOI, such as Zenodo;
- preserve source, documentation, test instructions, and metadata together;
- link the DOI and exact version back to the repository.

No DOI or archival deposit is claimed by this record.

## 10. References and standards

- Wilkinson et al. (2016), *The FAIR Guiding Principles for scientific data management and stewardship*, Scientific Data. https://doi.org/10.1038/sdata.2016.18
- Barker et al. (2022), *Introducing the FAIR Principles for research software*, Scientific Data. https://doi.org/10.1038/s41597-022-01710-x
- Zenodo, *Principles* (including DOI assignment and FAIR metadata): https://about.zenodo.org/principles/
- Microsoft Learn, Q# documentation: https://learn.microsoft.com/azure/quantum/qsharp-overview

---

**Status statement:** This record documents a work in progress. It invites scrutiny, reproduction, criticism, and correction. The intended contribution is not a prophecy about future AI, but a traceable engineering and research process whose claims can be checked.
