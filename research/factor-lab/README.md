# AKSI Factor Lab 0.1

**Status:** research prototype / baseline implementation. Not a cryptographic tool.

This directory provides a small, dependency-free Python baseline for integer
factorization using Miller–Rabin primality testing and Pollard's rho (Brent
cycle variant). It is designed to make assumptions, limits, and work counters
visible—not to claim a new factoring algorithm.

## What is and is not established

- For integers below (2^{64}), the Miller–Rabin base set used here is
  deterministic for primality testing.
- Above (2^{64}), the fixed-base Miller–Rabin result is only probable-prime
  evidence, not a primality proof.
- Pollard rho is a heuristic with no polynomial-time worst-case guarantee.
- The implementation is not constant-time, hardened, audited, or suitable
  for secrets, production cryptography, or RSA key recovery.
- Operation counters are implementation-level counters, not asymptotic
  complexity proofs or hardware-independent performance measures.
- A successful factorization is checked by exact reconstruction of the input.

## Run

From this directory:

```sh
python -m unittest -v
python - <<'PY'
from aksi_factor import factor_integer
print(factor_integer(1000036000099))
PY
```

Only the Python standard library is required.

## Reproducible experiment protocol

1. Record Python version, OS/CPU, exact input integer, source commit, and run
   command.
2. Run each input at least 5 times in fresh processes; report median and range.
3. Keep correctness (factor product and primality status) separate from timing.
4. Include primes, prime powers, balanced and unbalanced semiprimes, smooth
   composites, small inputs, and budget-exhaustion cases.
5. Never infer a polynomial-time algorithm from a finite benchmark.
6. Compare against published baselines under identical hardware and settings.
7. Preserve failed runs and timeout budgets; do not silently discard them.

## Next validation gates

- Independent code review and cross-check against a second implementation.
- Differential tests on generated composites and known factorizations.
- Explicit adversarial testing of Pollard-rho retry/budget behavior.
- Add a separately specified trial-division baseline and benchmark harness.
- For any claimed improvement: publish source, raw data, environment, proof
  of correctness, and a complexity analysis.

## Keywords

AKSI, integer factorization, computational number theory, Miller–Rabin,
Pollard rho, Brent cycle detection, reproducible computational experiment,
algorithmic complexity, RSA security, primality testing.

#AKSI #AKSIFactorLab #IntegerFactorization #ComputationalNumberTheory
#ReproducibleResearch #AlgorithmAnalysis #Cryptography
