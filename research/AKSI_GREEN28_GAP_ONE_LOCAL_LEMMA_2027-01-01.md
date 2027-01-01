# Green28 R4 gap-one: local support exclusion lemma
**Research checkpoint:** 2027-01-01T17:49:33Z  
**Status:** elementary consequence of the first-collision hypotheses, proved on paper; not yet Lean-formalized; not a solution of either gap-one or Green28. Important correction: the exclusion below follows directly from the earlier flat-sum and first-collision assumptions, without the gap-one energy estimate. The first derivation using the energy estimate was valid but unnecessarily complicated; it is not being claimed as a new independent result.

## Exact target being investigated

The current Left to Solve branch is:
- R4.H1 (the original Green28 assertion with a redundant inhabitation premise);
- R4.H1.R1 splits the first unequal boundary collision;
- R4.H1.R1.H2 is the strict-inequality branch;
- R4.H1.R1.H2.R1 splits the support gap `δ = |D|-|S|` into exactly one and at least two.

The two depth-3 targets remain open:
- `H1`: `D.card = S.card + 1`;
- `H2`: `S.card + 2 ≤ D.card`.

Exact public statements:
- [gap one](https://lefttosolve.com/p/Green28.green_28.R4.H1.R1.H2.R1.H1)
- [gap at least two](https://lefttosolve.com/p/Green28.green_28.R4.H1.R1.H2.R1.H2)

The parent reduction source is `reductions/Green28.green_28.R4.H1.R1.H2.R1.lean`, blob `88a78734fbf4e9f0470ec8ecad79df5e0afd4930`. It defines:
`T=A×ˢB`, `S= image (i,j ↦ i+j)`, `D=image (i,j ↦ i-j)`,
`d(k)=Σ_{i-j=k} a_i b_j`, `R={k∈D | d(k)≠1}`, and `δ=|D|-|S|`.

## Consequence: crossing barrier and no internal pair (not specific to gap one)

Assume the H1 hypotheses:
- `r` and `s` are the least elements of `A) and `B`;
- `a(r)=b(s)=1`, all support weights are positive;
- `r+s<z`, `z-s∈A), `z-r∈B);
- every pair with sum below `z` has product weight one:
  `i+j<z → a(i)b(j)=1`;
- the difference-fibre lower bound
  `1+a(z-s)b(z-r) ≤ d(r-s)`;
- the gap-one energy identity
  `Σ_{k∈R}(d(k)-1)^2=1`.

Then
[
Acapigl((B+(r-s))cap(r,z-s)igr)=arnothing.
]
Equivalently, there is no `x∈A` with
`r<x<z-s` and `x-(r-s)∈B`.

### Stronger general crossing barrier

For any difference value `w) and any `x<y` with `x,y∈A` and `x-w,y-w∈B`, the two crossed pairs
`(x,y-w)` and `(y,x-w)` have the same sum `t=x+y-w`. If `t<z`, both pair-products equal one by the first-collision hypothesis, contradicting the flat sum-fibre total of one. Hence
[
x+y-w\ge z.
]
If equality holds, the boundary condition at sum `z` forces the two crossed pairs to be exactly `(r,z-r)` and `(z-s,s)`. Therefore `x=r`, `y=z-s`, and `w=r-s`. So equality occurs only for this distinguished boundary crossing.

In particular, no point `x` can satisfy `r<x<z-s` and `x-(r-s)∈B`: pairing it with `r` in the same difference fibre would give a crossing sum `x+s<z`. This yields the offset-disjointness corollary stated below.

### Direct proof of the no-internal-pair consequence

Suppose `x∈A`, `r<x<z-s`, and `x-w∈B), where `w=r-s`. The two distinct crossed pairs `(r,x-w)` and `(x,s)` both sum to `x+s<z). Each has product weight one by the early-pair hypothesis, so their sum fibre has total weight at least two, contradicting flatness. Thus no such `x` exists.

The earlier energy-based argument remains valid: it shows `d(w)≤2` and then contradicts `d(w)≥2+γ` if an internal pair existed. It is weaker as a proof because it invokes the gap-one energy identity even though flatness alone suffices.

### Original energy-based proof (redundant check)

Put `w=r-s` and `γ=a(z-s)b(z-r)>0`. The two pairs `(r,s)` and `(z-s,z-r)` both have difference `w`, so the assumed lower bound gives
[
d(w)ge 1+gamma>1.
]
Thus `w∈R`. Since every summand in the gap-one energy identity is nonnegative,
[
(d(w)-1)^2le 1.
]
Together with `d(w)>1`, this implies `d(w)≤2`.

Suppose there were `x∈A` with `r<x<z-s` and `x-w∈B`. Then `x+s<z` and `r+(x-w)=x+s<z`. Applying the early-pair hypothesis to `(x,s)` and `(r,x-w)`, and using `a(r)=b(s)=1`, gives
[
a(x)=1,qquad b(x-w)=1.
]
The three distinct pairs `(r,s)`, `(x,x-w)`, and `(z-s,z-r)` all have difference `w`, with weights `1,1,γ`. Hence
[
d(w)ge 2+gamma>2,
]
contradicting `d(w)≤2`. Therefore the internal pair cannot exist. (square)

A direct corollary, after translating `r=s=0` and writing `h=z-r-s`, is
[
(Acap[0,h))cap(Bcap[0,h))={0}.
]
In words: before the first unequal boundary collision, the two supports cannot share a positive offset from their minima. This is stronger than merely saying the two first fractional atoms occur at the same offset.

## Other exact consequences of the first-collision assumptions

For every `i∈A` with `i+s<z`, `a(i)=1`; for every `j∈B` with `r+j<z`, `b(j)=1`. This follows immediately by pairing `i` with the least label `s`, and `j` with `r`.

The only representations of sum `z` are `(r,z-r)` and `(z-s,s)`: the boundary hypothesis says one coordinate must be the least label, and both pairs exist and are distinct. Uniformity of that sum therefore gives
[
a(z-s)+b(z-r)=1.
]
Both terms are positive, so each lies strictly between zero and one; they are unequal in the strict branch. They are algebraic integers by the binary-factor normalization lemma in the parent reduction.

These facts show that the early supports are disjoint away from their least labels and that the first fractional weights are complementary algebraic integers. They do **not** by themselves contradict existence: positive algebraic integers in ((0,1)) do exist.

## Why this is not yet a proof of H1

The local lemma only excludes an internal representation in the particular difference fibre `r-s`. It does not exclude:
- additional representations of that difference above `z-s`;
- non-unit difference fibres elsewhere;
- complex embeddings with the large norm required by the parent reduction;
- configurations satisfying all later sum-fibre equations.

The gap-one energy identity also gives `d(k)≤2` for every `k∈R`, because each individual nonnegative summand is at most 1. This is a useful general bound, but not a contradiction.

## Independent finite-support exploration

A bounded combinatorial enumeration of support pairs in `{0,…,7}` with `0∈A,B` was used only to inspect the support-cardinality defect and non-arithmetic-progression difference fibres. It does not include the positive algebraic weight constraints, and therefore is not evidence for or against Green28. It showed that gap one alone does not force a unique non-AP difference fibre; the proof must use the first-collision and weight hypotheses.

An exploratory quadratic-field tuple enumeration timed out. No output from that run was used. This is recorded as a tooling limitation, not a mathematical result.

## Literature boundary

The cited twinheterodox paper proves Theorem 3, `|A-B|>|A+B|` for any unfair uniform-sum pair, and Proposition 4: if every nonempty difference fibre `A∩(B+w)` is an arithmetic progression, then `|A-B|≤|A+B|`. It does not prove that the gap-one hypotheses force those fibres to be progressions. The exact paper discussion is at [PDF lines 101–129](https://hexagonmath.org/pdf/2612.00827v1).

The current finite-array gap-one target remains open on Left to Solve; no external theorem found in this pass closes it.

## Next mathematical step

Use the unique-defect interpretation of Proposition 4 together with the local exclusion above:
1. In the gap-one case, the crossing-count identity gives exactly one excess nonconsecutive difference-pair over nonconsecutive sum-pairs.
2. The first-collision hypotheses force the difference fibre `r-s` to have no internal pair between its two boundary points.
3. Investigate whether the unique unmatched crossing must then be supported by a later pair in this same fibre, and whether its forced sum weight contradicts the unit fibre condition or the bound `d(k)≤2`.
4. Search exact small supports and algebraic weight candidates before attempting Lean formalization. Any counterexample to the proposed strengthening must be retained as a refutation, not discarded.

No claim of novelty or resolution is made. No AKSI Lean source, production code, website, deployment, or PR #549 was changed.
