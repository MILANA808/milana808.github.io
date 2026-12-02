# Exact modular suffix pruning — research note

Date: 2026-12-02

## Purpose and scope

The bounded Kannan-embedding enumerator searches coefficient vectors in the declared finite box
\[
a_i \in \{-r,\ldots,r\}
\]
and accepts vectors whose final coordinate is exactly \(+M\) or \(-M\). This note specifies an additional **deterministic, exact** pruning predicate. It does not enlarge the coefficient box and does not solve unrestricted CVP/SVP or break LWE.

## Residue dynamic program

For a suffix beginning at index \(i\), define its reachable integer sums
\[
S_i=\left\{\sum_{j=i}^{n-1}a_jw_j : a_j\in[-r,r]\cap\mathbb Z\right\}.
\]
For a positive modulus \(p\), store only the residues
\[
R_{i,p}=\{x\bmod p:x\in S_i\}\subseteq\mathbb Z/p\mathbb Z.
\]
The exact recurrence is
\[
R_{n,p}=\{0\},\qquad
R_{i,p}=\{(x+aw_i)\bmod p:x\in R_{i+1,p},\ -r\le a\le r\}.
\]
A completion of the current prefix sum \(s\) can hit a signed target only if at least one of
\[
(M-s)\bmod p,\qquad(-M-s)\bmod p
\]
belongs to \(R_{i,p}\). If both residues are absent, the branch is impossible and may be discarded.

### Soundness argument

Every legal suffix coefficient tuple is one of the tuples used to construct \(S_i\). By induction on the suffix length, its sum modulo \(p\) belongs to \(R_{i,p}\): the empty suffix contributes zero; adding the next coefficient \(a_i\) adds exactly one of the terms \(aw_i\) in the recurrence. If a legal completion reached \(+M\), its suffix residue would therefore be \((M-s)\bmod p\in R_{i,p}\). If it reached \(-M\), then \((-M-s)\bmod p\in R_{i,p}\). Thus absence of both residues proves that no legal completion exists. The test is necessary, not sufficient: membership does not prove an integer completion exists.

Multiple moduli may be checked together. Each individual rejection is sound, so their conjunction is sound. The suffix-GCD test is a special divisibility filter; residue DP can be stronger because it retains the finite coefficient-radius restrictions even when the suffix weights have gcd 1.

## Implementation choices

The Python implementation uses small moduli 2, 3, 5, 7, and 11. For each suffix it precomputes the reachable residue set. A modulus is skipped at a depth if every residue is reachable there, because it cannot reject any branch at that depth. This avoids spending time on saturated filters. The existing interval and GCD tests remain in place and run first.

## Verification status

- A new test compares modularly-pruned enumeration with the independent Cartesian-product oracle on a constructed case where the interval test and GCD test both pass but the modulus-5 residue test rejects the root.
- A separate local model check compared the combined interval/GCD/residue predicate against exhaustive enumeration on 1,000 deterministic randomized bounded instances; no mismatch was found. This is exploratory validation of the mathematical predicate, not a substitute for the repository CI run.
- A local microbenchmark on deterministic random weight vectors (40 cases each at dimensions 8, 10, and 12; radius 1; five small moduli) showed about 18% fewer visited nodes at the median in this sample. Wall-clock differences were small and mixed; this is not evidence of a universal speedup or a cryptographic attack.
- The GitHub Actions run for the latest branch commit must complete before this implementation is described as CI-verified.
- A Lean formalization of the residue-set recurrence and its soundness theorem remains outstanding.

## Literature caution

Classical lattice enumeration uses exact branch bounds, while “extreme pruning” in BKZ-style enumeration deliberately trades solution completeness for a chosen success probability. AKSI's current bounded enumerator claims exact completeness only inside its declared finite coefficient box, so probabilistic extreme pruning must not be silently substituted for this exact predicate.
