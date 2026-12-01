# AKSI Q# experiment — verified small-instance order finding

This folder contains a reproducible, finite-instance Shor-style order-finding
demonstration for N=15, a=2, implemented in Microsoft Q# and executed on a
local classical simulator. It is a verified implementation of a known
construction for a toy input, not a new factoring algorithm.

## Included

- `src/ModularMultiply.qs`: reversible four-qubit permutation implementing
  multiplication by 2 modulo 15 for residues 0..14, with state 15 fixed, plus
  controlled powers U^(1), U^(2), and U^(4).
- `src/Main.qs`: basis-state, adjoint, controlled-operation, controlled-power,
  coherence, random-input QPE, and deterministic known-eigenphase checks.
- `run_probe.py`: QDK simulator execution, state-vector cross-check,
  256-shot sampling, continued-fraction denominator processing, modular-order
  verification, and classical gcd factor recovery.
- CI pins `qdk==1.34.0`.

## Reversible modular multiplication

The arithmetic work register is little-endian: `register[0]` is the
least-significant bit. The intended permutation is

```text
f(x) = 2*x mod 15,  x in {0,...,14}
f(15) = 15
```

Since gcd(2,15)=1, multiplication by 2 permutes residues modulo 15. Fixing
the unused four-bit state 15 extends this to a bijection on all 16 basis
states.

The circuit is synthesized as 38 adjacent-basis-state transpositions, each
implemented by a three-controlled X and X conjugations for negative controls.
The Q# operation declares `Adj` and `Ctl` functors.

CI checks all 16 forward basis mappings, all 16 adjoint round trips, 32
controlled-operation cases, 96 controlled-power cases for U^(1), U^(2),
U^(4), and a targeted coherent-superposition sanity check.

## Phase estimation and known eigenphase

For N=15 and a=2, U|x> = |2x mod 15>. The orbit
1 -> 2 -> 4 -> 8 -> 1 has order r=4.

The known work-register eigenstate is

```text
|psi_-> = (|1> - |2> + |4> - |8>) / 2
U|psi_-> = -|psi_->
```

Its eigenphase is exactly 1/2. With two counting qubits, QPE must return
binary 10, integer 2. Q# prepares this state with `PreparePureStateD`; its
documented big-endian convention is reconciled with the project's
little-endian arithmetic register.

The inverse QFT is implemented in the corrected reverse order for the
little-endian convention: H(q1), controlled R1(-pi/2) from q1 to q0, H(q0),
then SWAP. An earlier failed test returned 3 instead of 2; that exposed a
gate-order error, which was corrected and retained in the audit history.

The Q# entry point repeats the known-eigenphase test 16 times. All 16 shots
must return integer 2.

## State-vector cross-check

The Python runner uses QDK's `dump_operation_on_state` helper to inspect
complex amplitudes, not only measurement probabilities.

- All 16 computational-basis inputs are supplied as initial states.
- For each input x, the full output vector is checked against the exact
  expected basis state f(x), including amplitude +1 and zero amplitudes
  elsewhere.
- A coherent -1 eigenstate is then supplied; the output is checked against
  the global negative of the input vector, validating the relative signs
  across the four orbit components.

QDK documents that this helper returns the state vector in big-endian order;
the runner explicitly bit-reverses indices to compare it with the project's
little-endian arithmetic convention. This is an amplitude-level cross-check
using QDK's state-vector helper, not a second independent simulator.

## Sampled phase → order → factors

For random-input QPE, the work register starts in |1>, not an eigenstate.
It overlaps equally with the four eigenvectors of the 4-cycle, so ideal
phase labels 0,1,2,3 are equiprobable.

For each measured label y, Python forms y/4, obtains a continued-fraction
denominator bounded by N, then tries multiples of that denominator and
accepts only a candidate r satisfying 2^r mod 15 = 1. This direct modular
verification matters because a continued-fraction denominator can be a
proper divisor of the order.

Phase zero is unhelpful and skipped. For r=4:

```text
2^(r/2) mod 15 = 4
gcd(4 - 1, 15) = 3
gcd(4 + 1, 15) = 5
15 = 3 * 5
```

## Latest verified CI evidence

Latest Factor Lab run:
[46530730282](https://github.com/MILANA808/milana808.github.io/actions/runs/46530730282)
— **success**, PR head `711639c6c7720ac67aae45a7690c3a068d1da082`.

The job log records:
- **14 Python regression tests passed**.
- QDK `1.34.0` installed; Q# compiled and executed.
- **16/16** deterministic known-eigenphase shots returned phase label 2.
- QDK state-vector check passed for all **16 basis-state columns** and the
  coherent -1 eigenstate, including relative signs.
- 256 random-input QPE shots produced counts **[60, 53, 67, 76]** for phase
  labels 0,1,2,3.
- Classical post-processing recovered verified order 4 and factors 3×5 from
  **196/256** shots. The 60 phase-zero outcomes were correctly skipped.

Earlier successful end-to-end reruns also recorded 192/256 and 198/256
successful factor recoveries, illustrating the expected shot-to-shot
variation in this small stochastic sampling experiment.

## Strict evidence limits

- This is a finite toy instance executed on a classical simulator, not
  physical quantum hardware.
- It demonstrates the expected small-instance Shor-style pipeline for N=15.
  It is not a new factoring algorithm or a speedup over classical computation.
- It does not factor cryptographic-size integers, attack RSA or ML-KEM,
  demonstrate a cryptographically relevant quantum computer, or establish
  polynomial-time classical factoring.
- No conclusion about lattice cryptanalysis follows from this experiment.
- The classical Pollard-rho baseline remains heuristic and has no
  polynomial-time worst-case guarantee.

## Next validation gates

1. Generalize QPE register width and order recovery beyond the exactly
   representable r=4 example.
2. Test additional composite moduli and bases, including non-coprime and
   unhelpful outcomes.
3. Produce logical gate counts, circuit depth, and physical resource estimates.
4. Publish only a scoped reproducibility note, not a claim of breaking
   cryptography or discovering a new algorithm.

## References

- Microsoft Learn: Q# `PreparePureStateD` big-endian convention:
  https://learn.microsoft.com/en-us/qsharp/api/qsharp-lang/std.statepreparation/preparepurestated
- Microsoft Learn: QDK state-vector testing helper:
  https://learn.microsoft.com/en-us/azure/quantum/test-quantum-code
- Microsoft Learn: Q# controlled and adjoint functors:
  https://learn.microsoft.com/en-us/azure/quantum/user-guide/language/expressions/functorapplication

#AKSI #AKSIFactorLab #AKSIQuantum #QSharp #ShorsAlgorithm
#QuantumPhaseEstimation #InverseQFT #OrderFinding #ContinuedFractions
#ReproducibleResearch #PostQuantumCryptography
