# AKSI Shor Small-Instance Research Protocol 0.1

**Status:** protocol and classical reference implementation. No quantum order
finding has yet been implemented or executed.

## Objective

Build a sequence of independently testable components for understanding
small-instance Shor factoring, while keeping quantum computation, classical
post-processing, and resource estimates distinct.

## Mathematical pipeline

For an odd composite integer (N):

1. Select (a) with (1 < a < N).
2. Compute (g = gcd(a,N)). If (g>1), this already gives a nontrivial factor.
3. Otherwise find the multiplicative order (r), the least positive integer
   satisfying (a^r equiv 1 pmod N).
4. If (r) is odd, or (a^{r/2} equiv -1 pmod N), this order does not yield
   factors; choose another base or repeat.
5. Otherwise compute (gcd(a^{r/2}-1,N)) and (gcd(a^{r/2}+1,N)).
   A nontrivial result gives factors.

The quantum advantage in Shor's algorithm is in obtaining useful information
about the order through quantum phase estimation / quantum Fourier transform
and reversible modular exponentiation. The final gcd operations are classical.

## Current artifacts

- `order_finding_reference.py`: deliberately classical, bounded order search.
- `test_order_finding_reference.py`: arithmetic and failure-path tests.
- `qsharp/src/Main.qs`: Q# runtime smoke test only (Hadamard, measurement,
  reset). It does not implement the order-finding pipeline.
- `qsharp/qsharp.json`: Q# project manifest.
- `qsharp/AKSIQuantumProbe.qs`: earlier standalone smoke-test source.

## Hand-checkable example

For (N=15), choose (a=2):

- (gcd(2,15)=1).
- (2^1,2^2,2^3,2^4 pmod{15}) are (2,4,8,1), so (r=4).
- (2^{r/2}=2^2=4), which is neither (1) nor (-1 pmod{15}).
- (gcd(4-1,15)=3), (gcd(4+1,15)=5).

Therefore (15=3\times5).

**Important:** in this protocol's current code, the order (r) is found by
classical repeated multiplication. This example is not evidence that a
quantum computer or Q# has factored 15.

## Implementation stages and acceptance gates

### Stage 1 — classical reference (current)
- Bounded order search and classical factor recovery.
- Validate known examples and reject invalid inputs/orders.
- Label output as classical; never call it quantum output.

### Stage 2 — Q# compilation and simulator smoke test
- Pin a QDK version and record environment.
- Compile the Q# project using the current Microsoft QDK workflow.
- Execute the Hadamard probe on the simulator; verify output domain and reset.
- Keep simulator evidence separate from hardware evidence.

### Stage 3 — quantum order-finding circuit
- Specify register widths and little-endian conventions.
- Implement controlled modular multiplication as a reversible permutation.
- Verify each controlled power against a classical truth table for every basis
  input in the selected small modulus.
- Implement phase estimation / inverse QFT and record measured bit strings.
- Decode phase samples with continued fractions; report failures and repetitions.

### Stage 4 — small-instance end-to-end validation
- Demonstrate N=15 with suitable bases and multiple simulator shots.
- Verify that measured samples yield candidate orders, then validate each
  candidate by exact modular arithmetic.
- Report success probability, shot count, qubit count, gate counts, and simulator
  limitations. Never cherry-pick only successful shots.

### Stage 5 — resource estimation
- Estimate logical resources for explicitly stated circuit assumptions.
- Distinguish logical qubits/gates from physical qubits and hardware runtime.
- Do not extrapolate a toy circuit to RSA-size factoring without a defensible
  error-correction and architecture model.

## Falsification and failure handling

- A candidate order is rejected unless (a^r equiv 1 pmod N).
- An order is not useful if it is odd or the half-power is (pm1pmod N).
- Every reported factor must be nontrivial and multiply exactly to (N).
- A failed shot remains in the denominator of success-rate calculations.
- If the circuit disagrees with the basis-state modular multiplication truth
  table, stop; do not interpret later measurement results.
- Any unsupported Q# syntax, missing compiler result, or unrepeatable run is
  marked unverified.

## Evidence labels

- `IMPLEMENTED_CLASSICAL_REFERENCE`
- `UNIT_TESTED_CLASSICAL_REFERENCE`
- `QSHARP_SOURCE_ADDED_NOT_COMPILED`
- `QSHARP_COMPILED`
- `SIMULATOR_EXECUTED`
- `HARDWARE_EXECUTED`
- `INDEPENDENTLY_REPRODUCED`

Only claim the strongest label actually supported by a recorded artifact.

## References

- Microsoft Q# overview: https://learn.microsoft.com/ru-ru/azure/quantum/qsharp-overview
- Q# project structure: https://learn.microsoft.com/azure/quantum/how-to-work-with-qsharp-projects
- Q# quickstart: https://learn.microsoft.com/azure/quantum/qsharp-quickstart
- Shor, P. W. (1994), *Algorithms for quantum computation: discrete logarithms
  and factoring*. Proceedings 35th Annual Symposium on Foundations of Computer
  Science, 124–134. DOI: 10.1109/SFCS.1994.365700

## Discovery metadata

Keywords: AKSI, Shor algorithm, order finding, quantum phase estimation,
modular exponentiation, Q#, QDK, classical post-processing, reproducible
quantum computing, integer factorization.

#AKSI #AKSIQuantum #QSharp #ShorsAlgorithm #OrderFinding
#QuantumPhaseEstimation #IntegerFactorization #ReproducibleResearch
