# AKSI Q# experiment — 0.4 (verified small-instance order finding)

This folder is an incremental small-instance Shor research track using
Microsoft's open-source Q# and QDK. It now contains a reproducible toy
end-to-end order-finding path for N=15, a=2: reversible modular
multiplication, two-qubit quantum phase estimation, continued-fraction
denominator recovery, modular-order verification, and classical gcd
post-processing.

## Included

- `src/ModularMultiply.qs`: reversible four-qubit permutation implementing
  multiplication by 2 modulo 15 on residues 0..14, with state 15 fixed, plus
  controlled powers `U^(1)`, `U^(2)`, and `U^(4)`.
- `src/Main.qs`: exhaustive basis and controlled-operation checks, a
  known-eigenphase test, and two-qubit phase estimation.
- `run_probe.py`: QDK simulator execution, 256-shot sampling, exact
  continued-fraction denominator processing, order verification, and gcd
  factor recovery.
- CI pins `qdk==1.34.0`.

## Mathematical specification

The work register is little-endian: `register[0]` is the least-significant bit.
The intended permutation is

```text
f(x) = 2*x mod 15,  x in {0,...,14}
f(15) = 15
```

Since gcd(2, 15) = 1, multiplication by 2 permutes the residue classes modulo
15. Extending it by fixing state 15 gives a bijection on all 16 basis states.

The circuit is synthesized as a sequence of 38 adjacent-basis-state
transpositions. Each transposition is a three-controlled X gate; negative
controls are implemented by conjugating the corresponding control qubits with
X gates. The operation declares the Q# `Adj` and `Ctl` functors.

## Phase estimation and the known eigenphase

For N=15 and a=2, define U|x> = |2x mod 15>. On the four-state cycle:
1 -> 2 -> 4 -> 8 -> 1, so U has order r=4.

The known work-register eigenstate is

```text
|psi_-> = (|1> - |2> + |4> - |8>) / 2
U|psi_-> = -|psi_->
```

Its eigenphase is exactly 1/2. With two counting qubits, phase estimation
must return the two-bit integer 2. The state is prepared with Q#'s
`PreparePureStateD`; its documented big-endian state-preparation convention
is explicitly reconciled with the project's little-endian arithmetic register.

The inverse QFT is implemented in the correct reverse order for this
little-endian convention: H on counting qubit 1, controlled
R1(-pi/2) from qubit 1 to qubit 0, H on qubit 0, then SWAP. A prior CI run
caught a gate-order mistake (the known phase returned 3 instead of 2); the
circuit was corrected and the failed run retained in the audit history.

## Sampled phase → order → factors

For the order-finding run, the work register starts in |1>, not an eigenstate.
It overlaps equally with the four eigenvectors of the 4-cycle, so the ideal
phase labels 0,1,2,3 are equiprobable with two counting qubits.

For each measured label y, Python forms y/4, obtains a continued-fraction
denominator bounded by N, then tries multiples of that denominator and
accepts only a candidate r satisfying 2^r mod 15 = 1. This direct modular
verification is important because a continued-fraction denominator may be a
proper divisor of the order.

Unhelpful phase 0 is skipped. For a verified even order r=4:

```text
2^(r/2) mod 15 = 4
gcd(4 - 1, 15) = 3
gcd(4 + 1, 15) = 5
15 = 3 * 5
```

## Verified in CI

- Main Factor Lab run [46530550220](https://github.com/MILANA808/milana808.github.io/actions/runs/46530550220) completed successfully on final documented PR head
  `eb4cb16a8c05e4044ea4bd8a7b15cc3af69d99c2`. The earlier code-validation run
  [46530442357](https://github.com/MILANA808/milana808.github.io/actions/runs/46530442357)
  also passed.
- Python regression suite: **14 tests passed**.
- QDK `1.34.0` installed; Q# compiled and ran on the local classical simulator.
- 16 deterministic known-eigenphase shots all returned phase label **2**.
- The first successful 256-shot run produced counts [64, 60, 58, 74] and
  recovered 192 factorizations. A repeat on the final documented PR head
  produced counts **[58, 64, 80, 54]** and recovered **198/256** factorizations.
- Classical post-processing recovered verified order 4 and factors 3×5 from
  **198 of 256** shots in the final-head rerun. The remaining 58 phase-zero outcomes were correctly
  treated as unhelpful and skipped.
- Companion Math Quantum Lab run
  [46530451029](https://github.com/MILANA808/milana808.github.io/actions/runs/46530451029)
  completed successfully.

## Strict evidence limits

- This is a finite toy instance executed on a classical simulator, not on
  physical quantum hardware.
- The result demonstrates the expected small-instance Shor-style pipeline for
  N=15. It is not a new factoring algorithm or a speedup over classical
  computation.
- It does not factor cryptographic-size integers, attack RSA or secp256k1,
  demonstrate a cryptographically relevant quantum computer, or establish
  polynomial-time classical factoring.
- The classical Pollard-rho baseline remains heuristic and has no
  polynomial-time worst-case guarantee.
- The Q# permutation is tested exhaustively on computational basis states and
  through targeted phase/coherence tests; a second independent simulator or
  formal state-vector equivalence proof remains a useful next check.

## Next validation gates

1. Independently validate the complete Q# unitary, including relative phases,
   with a second simulator or state-vector comparison.
2. Generalize the QPE register width and order-recovery routine beyond this
   exactly representable r=4 example.
3. Add resource estimates for logical gates, physical qubits, and error
   correction before making scaling comparisons.
4. Compare the toy architecture and verification methodology with published
   full-stack estimates, including IonQ's secp256k1 study, without implying
   comparable scale or capability.

## References

- IonQ paper, *Computing 256-bit elliptic curve discrete logarithms in 26 days
  on a fault-tolerant trapped-ion quantum computer with 20,000 qubits*:
  https://arxiv.org/abs/2609.05625
- Microsoft Learn: Q# `PreparePureStateD`:
  https://learn.microsoft.com/en-us/qsharp/api/qsharp-lang/std.statepreparation/preparepurestated
- Microsoft Learn: Q# testing and simulator state-vector tools:
  https://learn.microsoft.com/en-us/azure/quantum/test-quantum-code
- Microsoft Learn: Q# controlled and adjoint functors:
  https://learn.microsoft.com/en-us/azure/quantum/user-guide/language/expressions/functorapplication

#AKSI #AKSIFactorLab #AKSIQuantum #QSharp #ShorsAlgorithm
#QuantumPhaseEstimation #InverseQFT #OrderFinding #ContinuedFractions
#ReproducibleResearch #PostQuantumCryptography
