# AKSI Factor Lab — roadmap 0.2

## Research tracks

### A. Classical baseline
- Trial division baseline for small inputs.
- Miller–Rabin primality testing with explicit deterministic/probabilistic scope.
- Pollard rho / Brent cycle detection.
- Later: ECM and general number field sieve references/benchmarks, with careful
  distinction between educational implementations and production-grade software.

### B. Quantum tooling
- Q# is an experimental quantum-programming layer, not a replacement for AKSI.
- First Q# artifact: `qsharp/AKSIQuantumProbe.qs`, a runtime smoke test only.
- Next: reproducible QDK compilation, simulator execution, and resource estimation.
- Later: small-instance order-finding experiments as a prerequisite to any
  Shor-style factoring prototype.

## Evidence labels

Every result must use exactly one of these labels:
- `IMPLEMENTED`: source code exists.
- `LOCALLY_TESTED`: executed in a recorded local environment.
- `CI_TESTED`: automated CI completed successfully.
- `SIMULATED`: run on a classical quantum simulator.
- `HARDWARE_RUN`: executed on identified quantum hardware.
- `PROVEN`: supported by a mathematical proof with stated assumptions.
- `UNVERIFIED`: not yet independently checked.

These labels are not interchangeable. In particular, CI success for Python does
not validate Q# code, and simulator output is not hardware evidence.

## Research question

Can AKSI produce a reproducible, independently checkable comparison of classical
factorization baselines and quantum order-finding resource requirements on
small, explicitly bounded inputs?

This is a research question, not a claim of a new algorithm or a practical
threat to RSA.

## Acceptance criteria

- Pinned toolchain and environment.
- Public source and exact commit hash.
- Automated tests for classical code.
- Q# compilation and simulator logs for quantum code.
- Independently reproducible outputs.
- Correctness checks separated from runtime and resource estimates.
- No asymptotic claim based solely on finite experiments.
