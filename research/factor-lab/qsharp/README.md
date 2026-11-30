# AKSI Q# experiment — 0.1

This folder is the first, deliberately narrow connection point between AKSI
Factor Lab and Microsoft's open-source Q# quantum programming language.

## Included

- `AKSIQuantumProbe.qs`: a minimal Hadamard-and-measurement operation.
- `run_probe.py`: initializes the Q# project through the Microsoft QDK,
  compiles the source, runs it on the local simulator, and checks that the
  measurement is a valid computational-basis result.
- CI pins `qdk==1.34.0` so the smoke test is reproducible against a known
  toolchain version.

## Verified

- GitHub Actions run [46524522505](https://github.com/MILANA808/milana808.github.io/actions/runs/46524522505) completed successfully.
- Python classical suite: 14 tests passed.
- QDK 1.34.0 installed successfully.
- Q# project compiled and ran on the local Q# simulator.
- Captured output in this run: `Q# simulator smoke test passed; measured Zero.`

The Hadamard measurement is probabilistic. One observed `Zero` is a valid
single run, not a statistical validation of the expected 50/50 distribution.

## Strict limits

- This is a Q# compiler/simulator smoke test, **not** Shor's algorithm.
- No quantum phase estimation or controlled modular exponentiation is
  implemented.
- No integer has been factored by a quantum computer in this project.
- A local simulator is a classical simulation of quantum state evolution,
  not a physical quantum processor.
- A small demonstration circuit says nothing about the feasibility of factoring
  cryptographic-size RSA moduli.
- No quantum speedup claim is made.

## Next validation gates

1. Add a Q# unit test and repeated-shot measurement sanity check.
2. Implement and independently test reversible modular multiplication for
   small moduli.
3. Build order finding using phase estimation and inverse QFT.
4. Demonstrate end-to-end factor recovery for N=15 on a simulator, with all
   classical post-processing separately labelled.
5. Keep resource estimates, simulator results, and real-hardware execution as
   separate evidence categories.

## References

- Microsoft Learn: Q# projects and Python integration:
  https://learn.microsoft.com/azure/quantum/how-to-work-with-qsharp-projects
- Microsoft Learn: QDK Q# interpreter API:
  https://learn.microsoft.com/en-us/python/qdk/qdk.qsharp
- Microsoft QDK package:
  https://pypi.org/project/qdk/

#AKSI #AKSIQuantum #QSharp #QuantumComputing #QuantumAlgorithms
#ReproducibleResearch #IntegerFactorization
