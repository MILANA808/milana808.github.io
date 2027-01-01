# Green28 R4: first-collision crossing barrier
**Research checkpoint:** 2027-01-01T17:49:33Z  
**Status:** elementary consequence of the exact first-collision hypotheses; proved on paper, not yet Lean-formalized. This does not solve either gap case or Green28.

**Correction to the first draft:** an initial proof of the no-internal-pair statement used the gap-one energy estimate. That argument was valid but unnecessarily complicated. The statement follows directly from flatness and the first-collision hypotheses, and is not being claimed as a new independent result.

## Exact target

The current branch is:
- R4.H1: the original Green28 assertion with a redundant inhabitation premise;
- R4.H1.R1: first unequal boundary collision;
- R4.H1.R1.H2: strict-inequality branch;
- R4.H1.R1.H2.R1: split by the support gap δ = |D| - |S|.

The two depth-3 targets remain open:
- H1: D.card = S.card + 1;
- H2: S.card + 2 ≤ D.card.

Public statements:
- [gap one](https://lefttosolve.com/p/Green28.green_28.R4.H1.R1.H2.R1.H1)
- [gap at least two](https://lefttosolve.com/p/Green28.green_28.R4.H1.R1.H2.R1.H2)

Parent source: reductions/Green28.green_28.R4.H1.R1.H2.R1.lean, blob 88a78734fbf4e9f0470ec8ecad79df5e0afd4930. It defines:
- T = A × B;
- S = {i+j : i∈A, j∈B};
- D = {i-j : i∈A, j∈B};
- d(k) = sum of a(i)b(j) over pairs with i-j=k;
- R = {k∈D : d(k)≠1};
- δ = |D| - |S|.

## First-collision crossing barrier

Assume:
- r is the least element of A and s is the least element of B;
- a(r)=b(s)=1;
- every support pair with i+j<z has a(i)b(j)=1;
- z>r+s, z-s∈A, z-r∈B;
- every pair with i+j=z has i=r or j=s;
- every attainable sum fibre has total weight 1.

For any w and any x<y such that x,y∈A and x-w,y-w∈B, consider the two crossed pairs:
- (x, y-w);
- (y, x-w).

Both have the same sum t=x+y-w.

If t<z, the early-pair assumption makes each of their product weights equal to 1. They are distinct pairs in the same sum fibre, contradicting the fact that the entire fibre has total weight 1. Therefore:

**Crossing barrier:** for every pair of distinct points x<y in one difference fibre,
x+y-w ≥ z.

If equality holds, the boundary condition at sum z forces the crossed pairs to be exactly (r,z-r) and (z-s,s). Since x<y and r,s are the least support labels, this forces:
- x=r;
- y=z-s;
- w=r-s.

Thus equality at z occurs only for this distinguished boundary crossing.

## Immediate corollary: no internal pair

Take w=r-s. If there were x∈A with r<x<z-s and x-w∈B, then the pair of points r<x in the same difference fibre would have crossing sum:
r+x-w = x+s < z.

This contradicts the crossing barrier. Hence:
A ∩ (B + (r-s)) ∩ (r,z-s) = ∅.

After translating r=s=0 and putting h=z, this gives:
(A ∩ [0,h)) ∩ (B ∩ [0,h)) = {0}.

So the two supports cannot share a positive offset below the first unequal boundary collision. This follows from flatness and the first-collision hypotheses alone; it does not use δ=1.

## Other exact consequences

For every i∈A with i+s<z, a(i)=1, by applying the early-pair assumption to (i,s). Similarly, for every j∈B with r+j<z, b(j)=1.

At sum z the only representations are (r,z-r) and (z-s,s). Both exist and are distinct. Since a(r)=b(s)=1 and the sum fibre has total weight 1:
a(z-s) + b(z-r) = 1.

In the strict branch these two positive algebraic integers are unequal, and therefore each lies strictly between 0 and 1.

## Correct interpretation of the crossing-count identity

For each difference fibre of size m, the number of nonconsecutive unordered pairs is
e(m) = binomial(m,2) - (m-1).
The crossing operation is a bijection between all unordered pairs of distinct representations of a common difference and all unordered pairs of distinct representations of a common sum. Hence the total pair counts on the two sides agree.

Also, the total number of consecutive pairs across difference fibres is |A||B|-|D|, and across sum fibres is |A||B|-|S|. Subtracting gives the identity from twinheterodox Proposition 4:
|D|-|S| = Σ_w e(r_-(w)) - Σ_s e(r_+(s)).

**Important correction:** when δ=1, this is a net excess of one nonconsecutive difference-pair over nonconsecutive sum-pairs. It does NOT identify a unique exceptional pair. Under the crossing bijection, equivalently, there is a net excess of one pair of type (difference-nonconsecutive, sum-consecutive) over pairs of the reverse type (difference-consecutive, sum-nonconsecutive). There may be several crossings of each type that cancel in the count.

The distinguished boundary crossing at sum z is consecutive on both sides: its difference-fibre pair is (r,s),(z-s,z-r), and its sum-fibre pair is (r,z-r),(z-s,s). It contributes zero to the net defect. By the crossing barrier, every other pair of representations in a difference fibre crosses to a sum at strictly greater than z. Thus the net defect δ=1 is entirely accounted for by crossings at sums greater than z, but not necessarily by a single crossing.

This is a localization of where the counting imbalance can occur; it does not yet produce a contradiction or determine the individual exceptional crossings.

## What this does not prove

The barrier does not exclude:
- additional pairs in the difference fibre r-s above z-s;
- nonconsecutive difference pairs whose crossing sums exceed z;
- the unique unmatched crossing required when δ=1;
- complex embeddings with the large norm required by the parent reduction.

No proof of the gap-one target, gap-at-least-two target, or Green28 has been obtained.

## Research checks and limitations

A bounded enumeration of support pairs in {0,…,7}, with 0 in both supports, was used only to inspect the support-cardinality defect and non-arithmetic-progression difference fibres. It does not impose the algebraic weight equations and is not evidence for or against Green28.

An exploratory quadratic-field tuple enumeration timed out. No output from that run was used.

The prior-art paper is [Letac's dice conjecture holds if either die has totally real probabilities](https://hexagonmath.org/pdf/2612.00827v1), especially Theorem 3 and Proposition 4. It does not establish that the current gap-one hypotheses force all difference fibres to be arithmetic progressions.

## Next mathematical step

Use the net crossing-defect identity and the crossing barrier together. Characterize the balance between difference-consecutive/sum-nonconsecutive and difference-nonconsecutive/sum-consecutive pairs after z. Determine whether the strict first-collision weights constrain these two populations differently. Test any proposed strengthening against exact small support examples before formalizing it.

No novelty claim, theorem closure, counterexample, or AKSI Lean implementation is claimed. No production code, website, deployment, or PR #549 was changed.
