# Toy LWE: mathematical definition and limits

## Definition used here

Choose a modulus q, secret vector s in (Z/qZ)^n, public vectors a_i in (Z/qZ)^n, and small integer errors e_i. Publish pairs (a_i,b_i), where

\[
b_i = \langle a_i,s\rangle + e_i \pmod q.
\]

The learning-with-errors problem asks an observer to recover s or distinguish these samples from uniformly random pairs under specified distributions and parameter regimes.

This lab implements only a deliberately tiny **search baseline**: enumerate every s' in (Z/qZ)^n and accept it if every centered residual has absolute value at most the configured error bound.

## Why the demonstration is not a cryptographic result

The search space is exactly q^n. For the default q=31,n=2 it contains only 961 candidates. Production post-quantum schemes use parameter sets and structured constructions chosen so that naive exhaustive search is infeasible; this toy program says nothing about their security.

The acceptance rule also assumes a known symmetric bounded-error interval. It is an experiment definition, not a universal LWE solver. Multiple candidate secrets may fit; the program reports that ambiguity rather than silently selecting one.

## Required discipline for future work

- State the precise LWE variant and distributions before comparing algorithms.
- Distinguish worst-case, average-case, and concrete instance claims.
- Report dimensions, modulus, sample count, error distribution, runtime, memory, and success criteria.
- Compare against exhaustive search on tiny dimensions.
- Use independent implementations or formal checks for nontrivial claims.
- Never extrapolate toy measurements into a practical break of ML-KEM.
