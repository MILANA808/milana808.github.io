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


## Same-sign consistency across moduli

The first implementation used a safe but weaker condition: for every modulus, at least one of the two signed target residues had to be reachable. That can mix signs between moduli. For example, modulo 5 only the negative target may survive, while modulo 7 only the positive target survives. The branch then passes every per-modulus OR even though neither single signed target survives all filters.

The implementation now tracks the two possibilities separately:
[
P_i=igwedge_{pinmathcal P}ig((M-s)mod pin R_{i,p}ig),
qquad
N_i=igwedge_{pinmathcal P}ig((-M-s)mod pin R_{i,p}ig).
]
The branch is retained exactly when (P_ilor N_i). A real (+M) completion must satisfy every positive residue test; a real (-M) completion must satisfy every negative residue test. Therefore rejecting when both conjunctions fail is sound, and it is strictly stronger than allowing the sign to vary with the modulus.

A deterministic regression case uses suffix weights ([1,35]), radius (1), prefix sum (-19), and target magnitude (3). The interval capacity is (36), the suffix gcd is (1), and both target values remain inside the interval. Yet:
- modulo 5, only the negative target residue is reachable;
- modulo 7 and 11, only the positive target residue is reachable;
- neither integer suffix sum (22) nor (16) is attainable.

The coherent-sign filter rejects this prefix. The local exact model visits 4 nodes total (root plus three first-coordinate branches), prunes all 3 child branches by residue, and finds zero matching vectors; exhaustive Cartesian enumeration also finds zero.

## Lean reference theorem

The formal Lean file now defines boundedSuffixResidues as the exact finite-box set of suffix residues and adds:
- bounded_suffix_sum_residue_mem
- modular_residue_pruning_is_sound

The second theorem proves that if both signed target differences are absent from the exact finite residue set, no coefficient assignment in the declared finite box can complete the prefix to either signed target. This is a formal soundness contract for modular pruning. It is not yet a proof that the Python dynamic-programming tables equal this Lean reference set; that implementation-refinement theorem remains open.

## Verification status

- Tests compare modularly-pruned enumeration with the independent Cartesian-product oracle, including a case where interval and GCD checks pass but a residue filter rejects, and a cross-modulus sign-coherence regression case.
- A local reconstructed copy of the current enumerator and test_lattice_11.py passed all 8 tests. An additional 1,000 deterministic randomized bounded instances (dimensions 3–5, radii 0–2) matched an independent exhaustive Cartesian-product oracle with zero mismatches. These are local checks, not a substitute for repository CI.
- A local microbenchmark on deterministic random weight vectors (40 cases each at dimensions 8, 10, and 12; radius 1; five small moduli) showed about 18% fewer visited nodes at the median in this sample. Wall-clock differences were small and mixed; this is not evidence of a universal speedup or a cryptographic attack.
- GitHub Actions run 46920563716 succeeded for parent commit b8aa8e8, but the latest implementation commits are newer. No CI run has yet been observed for the current branch head; the latest algorithm and Lean theorem must not be described as CI-verified.
- The Lean finite-residue reference-set soundness theorem has been added; its CI compilation on the newest commit and the DP-to-reference refinement proof remain outstanding.

## Literature caution

Classical lattice enumeration uses exact branch bounds, while “extreme pruning” in BKZ-style enumeration deliberately trades solution completeness for a chosen success probability. AKSI's current bounded enumerator claims exact completeness only inside its declared finite coefficient box, so probabilistic extreme pruning must not be silently substituted for this exact predicate.
