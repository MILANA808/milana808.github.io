# AKSI Q# experiment — 0.1

This folder is the first, deliberately narrow connection point between AKSI
Factor Lab and Microsoft's open-source Q# quantum programming language.

## Included

- `AKSIQuantumProbe.qs`: a minimal Hadamard-and-measurement operation.
- It exercises allocation, a quantum gate, measurement, and reset.
- It is a quantum-runtime smoke-test example, **not** an integer factorizer.

## Why this is useful

Q# lets us express quantum operations independently of a specific quantum
processor and combine quantum programs with classical Python workflows.
The Microsoft Quantum Development Kit supports simulation and resource
estimation; submitting jobs to actual quantum hardware requires an appropriate
provider/workspace and hardware availability.

## Strict limits

- No Shor algorithm is implemented here.
- No integer has been factored by a quantum computer in this project.
- A local simulator is a classical simulation of quantum state evolution,
  not a physical quantum processor.
- A small demonstration circuit says nothing about the feasibility of factoring
  cryptographic-size RSA moduli.
- No quantum speedup claim is made.
- The Python Factor Lab CI does not compile or execute this Q# file yet.

## Next validation gates

1. Pin a current QDK toolchain version and add a reproducible Q# build job.
2. Run the sample on the Q# simulator and retain the exact command and output.
3. Add a Q# resource-estimation experiment with explicit assumptions.
4. Only then prototype and validate small-number order finding.
5. Keep classical factorization, quantum simulation, resource estimates, and
   real-hardware execution as separate result categories.

## References

- Microsoft Learn: Q# overview:
  https://learn.microsoft.com/ru-ru/azure/quantum/qsharp-overview
- Microsoft Quantum Development Kit documentation:
  https://learn.microsoft.com/azure/quantum/

#AKSI #AKSIQuantum #QSharp #QuantumComputing #QuantumAlgorithms
#ReproducibleResearch #IntegerFactorization
