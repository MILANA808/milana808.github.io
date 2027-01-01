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
- the exact arrangement of crossings producing the net defect δ=1;
- complex embeddings with the large norm required by the parent reduction.

No proof of the gap-one target, gap-at-least-two target, or Green28 has been obtained.

## Research checks and limitations

A bounded enumeration of support pairs in {0,…,7}, with 0 in both supports, was used only to inspect the support-cardinality defect and non-arithmetic-progression difference fibres. It does not impose the algebraic weight equations and is not evidence for or against Green28.

An exploratory quadratic-field tuple enumeration timed out. No output from that run was used.

The prior-art paper is [Letac's dice conjecture holds if either die has totally real probabilities](https://hexagonmath.org/pdf/2612.00827v1), especially Theorem 3 and Proposition 4. It does not establish that the current gap-one hypotheses force all difference fibres to be arithmetic progressions.

## Next mathematical step

Use the net crossing-defect identity and the crossing barrier together. Characterize the balance between difference-consecutive/sum-nonconsecutive and difference-nonconsecutive/sum-consecutive pairs after z. Determine whether the strict first-collision weights constrain these two populations differently. Test any proposed strengthening against exact small support examples before formalizing it.

No novelty claim, theorem closure, counterexample, or AKSI Lean implementation is claimed. No production code, website, deployment, or PR #549 was changed.


## Gap-one signed-deviation lemma

Assume the exact H1 hypotheses, including the flat sum-fibre identity, the mass identity, the energy identity, and \( |D|=|S|+1 \). For each \(k\in R\), put \(e_k=d(k)-1\). Then:

1. Since \(d(k)=1\) off \(R\), and \(\sum_{k\in D}d(k)=|S|\),
   \[
   \sum_{k\in R}e_k=|S|-|D|=-1.
   \]
2. The gap-one energy hypothesis gives \(\sum_{k\in R}e_k^2=1\).
3. Every \(d(k)>0\) on \(D\), so \(e_k>-1\); and by the distinguished boundary-difference lower bound, \(d(r-s)>1\), so at least one \(e_k\) is positive.
4. There must be at least two negative \(e_k\). If there were exactly one, its value would be \(-1\) minus the sum of the positive terms, hence strictly less than \(-1\), contradicting \(d(k)>0\). There cannot be zero negative terms because the total sum is \(-1\).

Consequently \(|R|\ge 3\), with at least one difference fibre satisfying \(d(k)>1\) and at least two satisfying \(0<d(k)<1\). Since at least three nonzero squares sum to one, each \(|e_k|<1\); therefore every exceptional difference weight satisfies \(0<d(k)<2\). This is an exact consequence of the stated H1 hypotheses and does not use the complex-embedding bounds.

This lemma is a small bookkeeping constraint, not a contradiction: it does not rule out the required positive/negative deviation pattern, and it does not solve H1.

## Negative control: support geometry alone does not force AP fibres

The support pair \(A=B=\{0,2,3\}\), with first boundary \(z=2\), has exactly two representations at sum 2, no common positive support point below 2, and \(|D|=7=|S|+1\). Its zero-difference fibre is \(\{0,2,3\}\), which is not an arithmetic progression. Thus the support-only conditions and gap-one cardinality do not imply the AP-fibre criterion of Proposition 4.

This is **not** a weighted counterexample: flatness at sum 2 would require \(a_2+b_2=1\), while the unique representation at sum 4 would require \(a_2b_2=1\), impossible for positive real weights because \(a_2b_2\le (a_2+b_2)^2/4=1/4\). It is a negative control showing why support-only enumeration cannot settle the weighted H1 target.


## Identity-embedding product bound in the gap-one case

Under the same exact H1 hypotheses, enumerate the exceptional deviations as e_1,...,e_n, where e_i=d(k_i)-1. We already have
\[
\sum_i e_i=-1,\qquad \sum_i e_i^2=1,\qquad -1<e_i<1,
\]
and n≥3. The strict bounds follow because every d(k_i)>0, and at least three nonzero squares sum to one.

Then the product in the original (distinguished real) embedding satisfies
\[
\boxed{\left|\prod_{i=1}^n d(k_i)(d(k_i)-1)\right|
=\prod_{i=1}^n |e_i|(1+e_i)<1.}
\]
Proof by cases:

- If n=3, the two moment identities imply \(\sum_{i<j}e_ie_j=0\). Expanding \(\prod_i(1+e_i)\), and using \(1+\sum e_i=0\), gives \(\prod_i(1+e_i)=e_1e_2e_3\). Since every \(1+e_i>0\), this product is positive, and hence \(\prod_i |e_i|(1+e_i)=(e_1e_2e_3)^2<1\).
- If n≥4, AM-GM gives \(\prod_i|e_i|\le n^{-n/2}\), while \(0<1+e_i<2\) gives \(\prod_i(1+e_i)<2^n\). Thus the product is strictly less than \((2/\sqrt n)^n\le1\).

The quantity here is exactly \(\prod_{k\in R}d(k)(d(k)-1)\), the algebraic integer used in the external Lean reduction's large_embedding theorem. Its nonzero algebraic norm has absolute value at least one, so the distinguished real embedding cannot be the large embedding selected there. In particular, the norm argument must use a genuinely different conjugate; the source's imaginary-energy estimate then forces nonzero imaginary parts among the conjugated exceptional weights.

**What this adds / what it does not add:** it explicitly excludes the identity embedding as a norm witness and gives a strict upper bound there. It does not contradict the existence of another conjugate with product norm at least one, does not bound the degree tightly, and does not prove H1. The underlying large-conjugate/imaginary-energy method is prior art in the cited twinheterodox/Left to Solve reduction; this is a local sharpening of the gap-one bookkeeping, not a claim of solving Green28.

## Three-exceptional-fibre cubic constraint

Assume the exact gap-one H1 hypotheses and |R|=3. Write the three exceptional difference weights as d_1,d_2,d_3, and put e_i=d_i-1. From the signed-deviation identities,
\[
\sum_i e_i=-1,\qquad \sum_i e_i^2=1.
\]
Hence \(\sum_{i<j}e_ie_j=0\). By Vieta after shifting by one,
\[
d_1+d_2+d_3=2,\qquad \sum_{i<j}d_id_j=1.
\]
Also
\[
p:=d_1d_2d_3=(d_1-1)(d_2-1)(d_3-1)>0,
\]
where the product equality follows by expanding the right side and using the two moment identities. Thus d_1,d_2,d_3 are the three real roots of
\[
f(t)=t^3-2t^2+t-p.
\]
The discriminant is
\[
\operatorname{disc}(f)=p(4-27p)=\prod_{i<j}(d_i-d_j)^2\ge0.
\]
Since p>0, this gives p≤4/27. Equality would force a repeated root. The only repeated-root possibilities of f occur at t=1/3 (double) and t=4/3 (simple), with p=4/27. But every d_i is an algebraic integer: each difference weight is a finite sum of products of the algebraic-integer input weights. A rational algebraic integer must be an integer, so d_i=1/3 is impossible. Therefore
\[
\boxed{0<p<4/27.}
\]
This also proves that the three exceptional weights are pairwise distinct.

**Norm consequence.** The product used by the external large-embedding argument is
\[
\prod_{i=1}^3 d_i(d_i-1)=p^2.
\]
Thus its distinguished real absolute value is p²<16/729. If K is the number field generated by the exceptional weights and m=[Q(p):Q], the algebraic norm of the nonzero algebraic integer p is a nonzero rational integer. Since one conjugate is p∈(0,4/27), the product of the absolute values of its other m−1 conjugates is at least 1/p>27/4. Consequently at least one nonidentity conjugate p' satisfies
\[
\boxed{|p'|>(27/4)^{1/(m-1)}.}
\]
Here m≥2, since a rational algebraic integer in (0,4/27) cannot exist. This is a quantitative conjugate-separation statement, but it does not bound m and does not by itself contradict the complex-embedding inequalities. It is not a proof of H1 or Green28.

**Scope and formalization note.** This derivation is on paper only. It uses the exact gap-one assumptions, algebraic integrality of the weights, and the already established moment identities. No Lean theorem or CI check is claimed.

## Arithmetic negative control for |R|=3

The cubic and norm inequalities above are not, by themselves, contradictory. An explicit algebraic configuration demonstrates this. Let
\[
p=4-\sqrt{15},\qquad p'=4+\sqrt{15}.
\]
Then p and p' are the two conjugates of the algebraic integer satisfying \(X^2-8X+1=0\), and
\[
0<p<4/27<p'.
\]
Let d_1,d_2,d_3 be the three roots of \(t^3-2t^2+t-p\). Since \(0<p<4/27\), the signs at 0, 1/3, 1 and at +∞ show that the three roots are distinct and lie respectively in \((0,1/3)\), \((1/3,1)\), and \((1,\infty)\). They are algebraic integers because they are roots of a monic polynomial over the ring of integers \(\mathbb Z[p]\). They satisfy exactly
\[
\sum_i d_i=2,\quad \sum_{i<j}d_id_j=1,\quad \prod_i d_i=\prod_i(d_i-1)=p.
\]
Thus the scalar gap-one moment identities, positivity, nontriviality, algebraic integrality, and the distinguished-embedding product condition all hold.

Under an extension of the conjugate embedding \(p\mapsto p'\), the three roots become the roots of \(t^3-2t^2+t-p'\). Its discriminant is negative, so there is one real root x and a conjugate pair \(u\pm iv\). Exact rational bounds \(7.87<p'<7.88\) and evaluations at \(2.70,2.71\) give \(2.70<x<2.71\). Therefore
\[
v^2=\frac{p'}x-\left(1-\frac x2\right)^2
>\frac{787}{271}-\left(\frac{71}{200}\right)^2
>\frac{111}{40},
\]
so the imaginary energy is \(I=2v^2>111/20=5.55\). The large-product condition is also satisfied because
\[
\left|\prod_i z_i(z_i-1)\right|=|p'|^2>1.
\]
In particular the external inequalities \(3\le4I\) and \(9\le(2+2I)(1+2I)\) both hold with a wide margin for \(r=3,\delta=1\).

This is an **arithmetic negative control only**, not a weighted-dice example and not a counterexample to Green28: no supports A,B or original atom weights a,b have been constructed. Its conclusion is methodological but important: the moment identities, integrality, product norm, and the two scalar imaginary-energy inequalities cannot alone eliminate the three-fibre branch. A successful proof must exploit additional incidence/first-collision structure of the original supports and weights.

## First-collision refinement when |R|=3

Normalize the least labels to r=s=0. The boundary sum z has exactly the two representations (0,z) and (z,0), so flatness gives
\[a_z+b_z=1,\qquad 0<a_z,b_z<1.\]
Both boundary weights are algebraic integers by the exact H1 hypotheses. The difference fibre at zero contains (0,0) and (z,z), hence
\[u:=d(0)\ge 1+a_zb_z>1.\]
Under |R|=3, the signed-deviation lemma says there is exactly one exceptional weight above one and exactly two below one. Therefore u is the unique weight above one; write the other two as v,w∈(0,1). The three-fibre symmetric identities yield
\[u+v+w=2,\qquad uv+uw+vw=1.\]
Consequently
\[v+w=2-u,\qquad vw=1-u(2-u)=(u-1)^2.\]
The discriminant of the quadratic with roots v,w is
\[(v-w)^2=(2-u)^2-4(u-1)^2=u(4-3u).\]
Since v,w are distinct (the cubic discriminant is nonzero), this gives
\[\boxed{1<u<4/3,\qquad p=uvw=u(u-1)^2.}\]
Moreover the first-collision boundary pair contributes a_z b_z to d(0), so
\[\boxed{0<a_zb_z\le u-1.}\]
This is a genuine use of the distinguished difference fibre and the first-collision boundary weights, beyond the scalar cubic identities. It is still not a contradiction: the inequalities do not yet exclude a positive algebraic-integer boundary pair or realize the other support fibres. The next target is to combine the complementary algebraic integers a_z and b_z with the two subunit exceptional fibres and the full flat sum-fibre equations.

All of this remains an on-paper deduction under the exact H1 assumptions. No Lean theorem or CI check is claimed.

## The forced complementary representations at sum 2z

Normalize the least labels to 0 and let z be the first collision. Write α=a(z), β=b(z). The exact first-collision hypotheses give α,β>0, α+β=1, hence q=αβ∈(0,1). Every support weight below z equals 1.

Consider the sum fibre at 2z. It contains (z,z), of weight q. Every other representation (i,j) with i+j=2z lies in exactly one of two classes: i<z<j, or j<z<i. (If i=z or j=z, then the other coordinate is z.) In the first class a(i)=1; in the second b(j)=1. Since the full sum fibre has total weight 1 and q<1, at least one such complementary representation must exist, and the exact equation is
\[
\boxed{\sum_{\substack{i\in A,\ i<z\\2z-i\in B}} b(2z-i)+
\sum_{\substack{j\in B,\ j<z\\2z-j\in A}} a(2z-j)=1-q.}
\]
All terms in these sums are positive algebraic integers. This is an incidence-level constraint not recorded by the three aggregate exceptional difference weights.

Meanwhile the zero-difference fibre is exactly
\[
d(0)=1+q+\sum_{x\in A\cap B,\ x>z}a(x)b(x).
\]
Thus, in the |R|=3 case where u=d(0) is the unique exceptional weight above one,
\[
u-1-q=\sum_{x\in A\cap B,\ x>z}a(x)b(x),\qquad 1<u<4/3.
\]
The two equations couple the boundary product q to (i) reflected cross-boundary support labels at sum 2z and (ii) common labels in the zero-difference fibre. They do not yet imply a contradiction: the complementary sums may contain several positive algebraic-integer terms, and no bound on their number or conjugates has been proved.

**Status.** This is an exact consequence of first-collision, positivity, integrality, and flatness of the sum fibre at 2z. It is a paper lemma, not Lean-verified. It does not solve the |R|=3 branch.

## Reflected pairs occupy distinct nonzero difference layers

Assume the exact gap-one H1 hypotheses, normalize the least labels to 0, let the first collision be z, and assume |R|=3. Define the two finite index sets
\[
L_A=\{i\in A:i<z,\ 2z-i\in B\},\qquad
L_B=\{j\in B:j<z,\ 2z-j\in A\}.
\]
Every element of L_A gives a reflected representation (i,2z-i) of the sum 2z, in a difference layer
\[
k_i=i-(2z-i)=2i-2z<0.
\]
Every element of L_B gives (2z-j,j), in a layer
\[
\ell_j=(2z-j)-j=2z-2j>0.
\]
The maps i↦k_i and j↦ell_j are injective, and their images have opposite signs. Thus all reflected pairs occupy pairwise distinct nonzero difference labels. In particular there are exactly |L_A|+|L_B| distinct nonzero layers generated by the reflected pairs.

The zero layer is exceptional and satisfies d(0)>1, since it contains (0,0) with weight 1 and (z,z) with weight q>0. The signed-deviation lemma gives, when |R|=3, exactly one exceptional layer above 1 and exactly two below 1. Therefore 0 is the unique exceptional layer above 1, and every nonzero attainable difference k has d(k)≤1. It follows for every reflected pair that
\[
0<b(2z-i)\le d(2i-2z)\le1\quad(i\in L_A),
\]
and
\[
0<a(2z-j)\le d(2z-2j)\le1\quad(j\in L_B).
\]
The first inequalities hold because the low-coordinate atom has weight 1 and the reflected pair is one positive summand of its difference fibre.

Since |R|=3 and 0∈R, exactly two nonzero difference labels belong to R. Hence at most two reflected pairs can land in exceptional nonzero layers. Every other reflected pair lands in a nonexceptional layer and has total difference-fibre weight exactly 1. Equivalently, if M=|L_A|+|L_B|, at least max(0,M−2) of the reflected pairs lie in difference fibres with d(k)=1.

**Scope.** This is a support-incidence refinement of the sum-2z identity: the reflected-pair-to-difference-layer map is injective, and all reflected high-side atom weights are at most 1 in the distinguished real embedding. It does not show M>2, does not identify which two nonzero layers are exceptional, and does not force a contradiction. It is an on-paper deduction from the exact H1 hypotheses, not Lean-verified and not a solution of H1 or Green28.


## Reflected-pair difference-fibre constraint

Normalize the least support labels to 0 and retain the first-collision assumptions. Consider a reflected representation of the sum fibre at \(2z\).

**Case A-low / B-high.** Let \((i,j)\in A\times B\), where \(i<z<j\) and \(i+j=2z\). Its difference is \(k=i-j<0\), and \(a(i)=1\). Let \((x,y)\ne(i,j)\) be any other representation of the same difference, so \(x-y=k\). The crossed pairs \((i,y)\) and \((x,j)\) are distinct representations of the same sum \(t=i+y=x+j\). Since \(j>z\) and \(x\ge0\), \(t=x+j>z\). Flatness of this sum fibre therefore gives the exact pairwise inequality
\[
\boxed{b(y)+a(x)b(j)\le1.}
\]
In particular \(y\not<z\): if \(y<z\), then \(b(y)=1\), making the left side strictly greater than 1. Thus every other representation \((x,y)\) in this negative difference fibre has \(y\ge z\). If additionally \(x<z\), then \(a(x)=1\), and the inequality sharpens to \(b(y)+b(j)\le1\).

**Case B-low / A-high.** Let \((j,i)\in A\times B\), where \(i<z<j\) and \(i+j=2z\). Its difference is \(k=j-i>0\), and \(b(i)=1\). For any other representation \((x,y)\ne(j,i)\) with \(x-y=k\), the crossed pairs \((j,y)\) and \((x,i)\) have common sum \(t=j+y=x+i>z\), since \(i<z\) and \(x\ge0\) alone is not sufficient for this bound; instead use \(j>z\) and \(y\ge0\), so \(t=j+y>z\). Flatness yields
\[
\boxed{a(j)b(y)+a(x)\le1.}
\]
Consequently \(x\not<z\), since \(a(x)=1\) would make the left side greater than 1. Hence every other representation in this positive difference fibre has \(x\ge z\). If also \(y<z\), then \(b(y)=1\), and the inequality becomes \(a(j)+a(x)\le1\).

These are support-incidence restrictions, not just statements about the three aggregate exceptional weights: a reflected negative-difference fibre cannot contain any other representation whose B-coordinate lies below \(z\), and a reflected positive-difference fibre cannot contain any other representation whose A-coordinate lies below \(z\). They also give explicit pairwise weight inequalities on every additional representation. The argument allows multiple representations in a difference fibre and does not assume that a reflected layer is exceptional.

**Limit.** The inequalities do not yet bound the number of reflected pairs, force their difference labels into \(R\), or contradict \(|R|=3\). They are on-paper consequences of first-collision flatness and nonnegative support labels; they are not Lean-verified and do not solve H1 or Green28.


## Injectivity of reflected labels into nonzero difference layers

With the same normalization, define
\[
L_A=\{i\in A: i<z,\ 2z-i\in B\},\qquad
L_B=\{j\in B: j<z,\ 2z-j\in A\}.
\]
A reflected pair from the first class has difference \(i-(2z-i)=2i-2z<0\); a reflected pair from the second has difference \((2z-j)-j=2z-2j>0\). Each map is injective, and the two image sets have opposite signs. Thus all \(M=|L_A|+|L_B|\) reflected pairs occupy pairwise distinct nonzero difference layers.

In the \(|R|=3\) case, \(d(0)>1\) because the zero-difference fibre contains \((0,0)\) and \((z,z)\), with weights \(1\) and \(q>0\). The signed-deviation lemma gives exactly one exceptional difference weight above one, so this is \(d(0)\); every nonzero difference weight is therefore at most one. Since each reflected pair contributes its positive high-side atom weight to its own difference layer,
\[
0<b(2z-i)\le d(2i-2z)\le1\quad(i\in L_A),
\]
\[
0<a(2z-j)\le d(2z-2j)\le1\quad(j\in L_B).
\]
But the sum-\(2z\) identity says the sum of all these high-side weights is \(1-q<1\), so each is in fact strictly below one. Since only two nonzero exceptional layers remain when \(|R|=3\), at most two reflected pairs can occupy exceptional nonzero layers. At least \(\max(0,M-2)\) reflected pairs therefore lie in nonexceptional layers with difference weight exactly one.

This is an exact counting consequence, not a contradiction: a nonexceptional reflected layer can be completed to total difference weight one by additional representations. The preceding reflected-pair difference-fibre inequalities constrain where those additional representations can lie, but do not yet exclude them. The result remains paper-only and does not solve H1 or Green28.


## Completion constraints inside each reflected difference fibre

Continue with the normalization \(r=s=0\) and \(z>0\). Fix \(i\in L_A\) and put \(h=z-i>0\). The reflected pair \((i,i+2h)=(i,2z-i)\) lies in a negative difference fibre. Any other representation in this same fibre has the form \((x,x+2h)\), with \(x\in A\), \(x+2h\in B\), and \(x\ne i\). The two crossed pairs
\[
(i,x+2h),\qquad (x,i+2h)=(x,2z-i)
\]
have the same sum
\[
t=2z+x-i.
\]
Since \(x\ge0\) and \(i<z\), \(t>z\). Their positive weights are
\[
b(x+2h),\qquad a(x)b(2z-i),
\]
and flatness of the sum fibre gives
\[
\boxed{b(x+2h)+a(x)b(2z-i)\le1.}
\]
If \(x<i\), then \(x<z\) and the early-weight condition gives \(a(x)=1\), so this sharpens to \(b(x+2h)+b(2z-i)\le1\). If \(x>i\), then \(t>2z\). If \(x<i\), then \(z<t<2z\).

Symmetrically, fix \(j\in L_B\) and put \(h=z-j>0\). Any other representation in its positive difference fibre is \((y+2h,y)\), with \(y\in B\), \(y+2h\in A\), and \(y\ne j\). The crossed pairs \((2z-j,y)\) and \((y+2h,j)\) have common sum \(t=2z+y-j>z\). Their weights give
\[
\boxed{a(2z-j)b(y)+a(y+2h)\le1.}
\]
If \(y<j\), then \(b(y)=1\) and this becomes \(a(2z-j)+a(y+2h)\le1\). If \(y>j\), then \(t>2z\); if \(y<j\), then \(z<t<2z\).

These inequalities are exact consequences of the crossing bijection and flatness. They say that every additional representation in a reflected difference fibre forces a two-term complementary constraint in a sum fibre strictly above \(z\); the side of \(2z\) is determined by the order of the low coordinates. The inequalities do not by themselves yield a contradiction, and different such constraints may involve different sum fibres. No uniqueness or disjointness of these sum fibres is assumed. This remains an on-paper lemma, not Lean-verified.


## Structure of sum fibres strictly between z and 2z

Normalize \(r=s=0\), so every atom at a support label strictly below \(z\) has weight one. Let \(t\) be an attainable sum with \(z<t<2z\).

There is a sharp dichotomy:

1. If the fibre contains a pair \((u,v)\) with \(u<z\) and \(v<z\), its weight is \(a(u)b(v)=1\). Since all other summands are strictly positive and the fibre total is one, this is the unique representation of \(t\).
2. Otherwise, no representation has both coordinates below \(z\). No representation can have both coordinates at least \(z\), because their sum would be at least \(2z\). Thus every representation has exactly one coordinate below \(z\) and the other at least \(z\). The low-coordinate atom has weight one, so flatness becomes the exact complementary-weight equation
\[
\boxed{\sum_{\substack{u\in A,\ u<z\\v\in B,\ v\ge z\\u+v=t}} b(v)
+\sum_{\substack{u\in A,\ u\ge z\\v\in B,\ v<z\\u+v=t}} a(u)=1.}
\]

In particular, every crossed sum fibre generated by two distinct representations in one reflected difference fibre with \(z<t<2z\) is in case 2. For the negative reflected fibre indexed by \(i\in L_A\), each other representation \((x,x+2h)\) with \(x<i\) gives \(t=2z+x-i\in(z,2z)\) and the two crossed representations contribute \(b(x+2h)+b(2z-i)\) to the displayed exact equation. All remaining representations of that sum fibre, if any, contribute the nonnegative remainder; they cannot be low-low or high-high.

This upgrades the earlier pairwise inequality to a full fibre-completion identity on the intermediate-sum range. It still does not force the remainder to vanish, identify distinct sum fibres across different reflected layers, or contradict \(|R|=3\). This is an on-paper consequence, not Lean-verified.


## Mixed-orientation intermediate sum fibres when `|R|=3`

Assume the first-collision normalization \(r=s=0\), \(z>0\), all support labels are nonnegative, every supported atom below \(z\) has normalized weight \(1\), and
\[
(A\cap B)\cap[0,z)=\{0\}.
\]
Assume also the exact gap-one hypotheses and \(|R|=3\).

The signed-deviation identities give exactly one exceptional difference layer with weight \(>1\). Indeed, for \(e_k=d(k)-1\), \(\sum_R e_k=-1\), \(\sum_R e_k^2=1\), and \(e_k>-1\). At least one \(e_k\) is positive by the distinguished boundary layer. Two positive deviations are impossible: the sole remaining negative deviation would have magnitude \(1\) plus the sum of the positives, hence exceed \(1\), contradicting \(e_k>-1\). Since \(d(0)>1\) (the zero-difference fibre contains \((0,0)\) of weight \(1\) and \((z,z)\) of positive weight), the unique layer with \(d(k)>1\) is \(k=0\). Consequently,
\[
k\ne0,\quad k\in D\quad\Longrightarrow\quad d(k)\le1.
\]

Now fix an attainable sum \(t\in(z,2z)\) with no low-low representation. Every representation has exactly one coordinate below \(z\) and one coordinate at least \(z\). Call its orientation A-low/B-high or A-high/B-low.

**Claim.** If the fibre at \(t\) contains representations of both orientations, then it consists of exactly
\[
(0,t),\qquad (t,0),
\]
and \(t\in A\cap B\). In particular,
\[
a(t)+b(t)=1.
\]

**Proof.** Choose opposite-orientation representations \((x,y)\) and \((u,v)\), with \(x<z\le y\) and \(v<z\le u\). Since they have the same sum, the crossed pairs \((x,v)\) and \((u,y)\) have the same difference \(k=x-v=u-y\). Their weights are respectively \(1\) and \(a(u)b(y)>0\). Hence \(d(k)>1\), so the unique-large-layer fact forces \(k=0\). Thus \(x=v\) and \(u=y\). The common label \(x=v\in A\cap B\cap[0,z)\) must be \(0\), giving the two displayed representations and \(u=y=t\in A\cap B\).

There cannot be a third representation \((p,q)\). If \(p<z\le q\), compare it with \((t,0)\): the crossed pairs \((p,0)\) and \((t,q)\) have common difference \(p=t-q\), with weights \(1\) and \(a(t)b(q)>0\). Therefore \(p=0\), \(q=t\), the already listed representation. If \(q<z\le p\), compare with \((0,t)\); the crossed pairs \((0,q)\) and \((p,t)\) similarly force \(q=0\), \(p=t\). These exhaust the possible orientations. Finally, flatness of the sum-\(t\) fibre gives \(a(t)+b(t)=1\). The argument is symmetric under exchanging \(A,a\) with \(B,b\). \(\square\)

**What this adds.** The previous exact intermediate-fibre identity allowed arbitrary positive remainder. The mixed-orientation case is now completely classified: it has exactly two swapped diagonal representations and yields a new common-support relation \(a(t)+b(t)=1\). It also implies that every other intermediate fibre with more than one representation must have a single orientation throughout.

**Limit.** This does not classify multi-representation fibres of a single orientation, nor does it bound how many common labels \(t\in(z,2z)\cap A\cap B\) can occur. The relation \(a(t)+b(t)=1\) is compatible with positivity and is not yet a contradiction. This is a paper proof, not a Lean theorem, and does not settle H1 or Green28.


## One-orientation intermediate fibres: matching structure of crossed differences

Assume \(|R|=3\) and the first-collision normalization \(r=s=0\). As established above, \(d(0)>1\) and every nonzero attainable difference satisfies \(d(k)\le1\).

Fix \(t\in(z,2z)\) with no low-low representation, and suppose its entire sum fibre has one orientation, say A-low/B-high. Enumerate its representations as
\[
(u_i,v_i),\quad v_i=t-u_i,\quad u_i<z\le v_i,\quad i=1,\ldots,m.
\]
The \(u_i\) are pairwise distinct, the \(v_i\) are pairwise distinct, and the early-weight condition gives \(a(u_i)=1\). Put \(\beta_i=b(v_i)>0\). Flatness of the sum-\(t\) fibre says
\[
\sum_{i=1}^m\beta_i=1.
\]

For each unordered pair \(i<j\), the two crossed pairs
\[
(u_i,v_j),\qquad (u_j,v_i)
\]
have common difference
\[
k_{ij}=u_i-v_j=u_j-v_i=u_i+u_j-t<0.
\]
Thus \(k_{ij}\ne0\) and \(d(k_{ij})\le1\). Their combined contribution to this difference fibre is \(\beta_i+\beta_j\).

For a fixed difference label \(k\), define
\[
E_k=\{\{i,j\}:i<j,\ k_{ij}=k\}.
\]
This is a matching: if \(\{i,j\},\{i,\ell\}\in E_k\), then \(u_i+u_j=u_i+u_\ell\), hence \(u_j=u_\ell\), so \(j=\ell\). All crossed ordered pairs arising from distinct edges are distinct. Therefore their total contribution is exactly
\[
C_k=\sum_{\{i,j\}\in E_k}(\beta_i+\beta_j)
=\sum_{i\in V_k}\beta_i\le d(k)\le1,
\]
where \(V_k\) is the set of vertices covered by the matching. In particular, if \(V_k\) is not the whole index set and \(d(k)=1\), the difference fibre has additional representations of total weight
\[
1-C_k=1-\sum_{i\in V_k}\beta_i>0.
\]
If \(V_k\) is the whole index set and \(d(k)=1\), there are no additional representations in that difference fibre.

There are at least \(m-1\) distinct labels among \(k_{1j}\), \(j=2,\ldots,m\), because the \(u_j\) are distinct. Hence at least \(\max(0,m-3)\) of these distinct nonzero labels are ordinary (have \(d(k)=1\)): among the three exceptional layers, one is \(k=0\), leaving at most two nonzero exceptional labels.

Two small cases sharpen this count.

- If \(m=2\), then \(\beta_1+\beta_2=1\). The single crossed difference is nonzero and has \(d(k)\le1\), so \(d(k)=1\) and its entire difference fibre consists of exactly \((u_1,v_2)\) and \((u_2,v_1)\).
- If \(m=3\), the three labels \(k_{12},k_{13},k_{23}\) are pairwise distinct. At most two can be exceptional, so at least one is ordinary. Its matching consists of a single edge and misses the third index. Consequently its difference fibre contains additional representations, whose total weight is exactly the omitted \(\beta_\ell\).

The same statements hold with \(A,a\) and \(B,b\) exchanged for a B-low/A-high fibre.

**Scope and limitation.** This is an exact incidence lemma for actual supports and positive weights; it does not assume pair-sum injectivity for \(m\ge4\). It forces an extra representation in at least one ordinary crossed-difference fibre whenever a one-orientation intermediate sum fibre has exactly three representations. It does not yet constrain where those extra representations lie strongly enough to contradict the crossing barrier or \(|R|=3\). The \(m=2\) case produces an isolated two-representation ordinary difference fibre, which is also compatible with the current hypotheses. This is a paper proof, not Lean-verified.


## Three-representation refinement: at least two crossed differences are ordinary

Continue with a one-orientation intermediate sum fibre of size \(m=3\), with distinct crossed labels \(k_{12},k_{13},k_{23}\) and positive \(\beta_1+\beta_2+\beta_3=1\).

The three crossed labels are all nonzero. Each has a crossed-pair contribution
\[
d(k_{ij})\ge \beta_i+\beta_j=1-\beta_\ell,
\]
where \(\ell\) is the omitted index. Since the only difference layer with weight \(>1\) is \(k=0\), every nonzero exceptional layer has weight strictly below \(1\). There are exactly two such nonzero exceptional layers when \(|R|=3\). Write their deficits as \(x=1-d(r_1)>0\) and \(y=1-d(r_2)>0\). The signed-deviation identities give
\[
(d(0)-1)-x-y=-1,
\qquad\text{hence}\qquad x+y=d(0)>1.
\]

**At most one of \(k_{12},k_{13},k_{23}\) can be exceptional.** Indeed, if two were exceptional, their deficits would be bounded by the two omitted weights, say \(x\le\beta_i\) and \(y\le\beta_j\), with \(i\ne j\). Therefore
\[
x+y\le\beta_i+\beta_j=1-\beta_\ell<1,
\]
contradicting \(x+y>1\).

Consequently at least two of the three pairwise distinct crossed labels are ordinary:
\[
d(k_{ij})=1.
\]
For each such ordinary label, its crossed-difference fibre consists of the two crossed representations plus additional representations of total weight exactly the omitted \(\beta_\ell>0\).

Moreover, at least one of the two nonzero exceptional difference layers lies outside \(\{k_{12},k_{13},k_{23}\}\). This conclusion is stronger than merely finding one ordinary crossed label.

**Limit.** The extra representations in the two ordinary difference fibres may be different, and their crossed sum fibres may overlap or lie above \(2z\). No disjointness is assumed. The result does not yet rule out the configuration; it identifies two mandatory positive residual masses and an exceptional difference layer outside the triangle of pairwise crossings.


## Residual representations in ordinary crossed differences

Assume a one-orientation intermediate sum fibre
\[
(u_i,v_i),\quad v_i=t-u_i,\quad u_i<z\le v_i,\quad i=1,2,3,
\]
with \(u_i\) distinct, \(v_i\) distinct, \(a(u_i)=1\), and \(\beta_i=b(v_i)>0\), \(\sum_i\beta_i=1\). As proved above, at least two crossed labels \(k_{ij}=u_i-v_j<0\) are ordinary, and the \(k_{ij}\) are pairwise distinct.

Fix an ordinary label \(k_{ij}\), and let \((x,y)\) be any additional representation of this difference:
\[
x-y=u_i-v_j=k_{ij}.
\]
Then
\[
\boxed{y\ge z.}
\]

**Proof.** The crossed pairs \((u_i,y)\) and \((x,v_j)\) have the same sum
\[
s=u_i+y=x+v_j.
\]
By the first-collision crossing barrier, \(s>z\), except potentially the distinguished boundary crossing at \(s=z\). That boundary case is impossible here: the sum-\(z\) condition would force \(x=0\) (as \(v_j\ge z>0\)); then the common difference gives \(y=v_j-u_i\), and the sum equation gives \(u_i+y=z\), so \((u_i,y)\) is a second sum-\(z\) representation with both coordinates nonzero unless \(u_i=0\). If \(u_i=0\), then \(y=z\), contrary to \(y<z\). Thus \(s>z\).

If \(y<z\), then both \(u_i,y<z\), so \((u_i,y)\) has weight \(1\), and \(s=u_i+y<2z\). But \((x,v_j)\) is a distinct positive-weight representation of the same intermediate sum, contradicting uniqueness of a sum fibre containing a low-low representation. Therefore \(y\ge z\). \(\square\)

There is a useful consequence for any such residual representation. If its crossed sum \(s=u_i+y\) satisfies \(s<2z\), then \(x=s-v_j<z\). Hence the intermediate sum-\(s\) fibre contains two A-low/B-high representations:
\[
(u_i,y),\qquad (x,v_j).
\]
It cannot contain exactly two representations. Indeed, the two representations have crossed difference \(k_{ij}\), and the \(k_{ij}\)-difference fibre already contains at least three distinct pairs: the original triangle pair \((u_i,v_j)\), the other original crossed pair \((u_j,v_i)\), and the additional pair \((x,y)\). The previously proved two-representation lemma says that a two-point sum fibre would have exactly two crossed-difference representations. Contradiction.

Thus:
\[
\boxed{z<u_i+y<2z\quad\Longrightarrow\quad
\text{the sum-}(u_i+y)\text{ fibre has at least three representations}.}
\]
The symmetric statements hold for a B-low/A-high triangle after exchanging \(A,a\) and \(B,b\).

**Limit.** Residual representations with \(u_i+y\ge2z\) remain possible. Even when the induced sum is below \(2z\), the conclusion “at least three representations” is not a contradiction: the three-representation analysis forces two ordinary crossed layers but does not prohibit them. No bound has yet been obtained on the number or total weight of these induced fibres.


## The two support maxima form an isolated ordinary difference

Continue under the exact gap-one assumptions with \\( |R|=3 \\), normalized first collision (r=s=0), and the one-orientation three-representation fibre
\\[
(u_i,v_i),\\quad u_i<z\\le v_i,\\quad a(u_i)=1,\\quad \\beta_i=b(v_i)>0,\\quad
\\beta_1+\\beta_2+\\beta_3=1.
\\]
Let (U=\\max A) and (V=\\max B).

First, every normalized atom weight is at most one. For (x\\in A), the sum fibre at (x) contains ((x,0)) with weight (a(x)b(0)=a(x)), so positivity and flatness imply (a(x)\\le1). Similarly (b(y)\\le1) for every (y\\in B). The maximal sum (U+V) has the unique representation ((U,V)); hence
\\[
a(U)b(V)=1,
\\]
and therefore
\\[
a(U)=b(V)=1.
\\]
Since (a(z)=\\alpha<1), (b(z)=\\beta<1), and (z\\in A\\cap B), we have (U>z) and (V>z).

The maxima cannot coincide. If (U=V), then the zero-difference fibre contains the three distinct positive contributions
\\[
(0,0):1,\\qquad (z,z):q=\\alpha\\beta>0,\\qquad (U,U):1.
\\]
Thus (d(0)\\ge2+q>2), contradicting the already established three-exceptional-layer bound (1<d(0)<4/3). Consequently (U\\ne V).

Now (k_*:=U-V\\ne0), and the pair ((U,V)) contributes weight one to (d(k_*)). For (|R|=3), the signed-deviation argument established that (d(0)>1) is the unique difference layer above one. Hence every nonzero attainable difference has (d(k)\\le1). It follows that
\\[
\\boxed{d(k_*)=1,\\qquad
\\{(x,y)\\in A\\times B:x-y=k_*\\}=\\{(U,V)\\}.}
\\]
So the difference of the two support maxima is an ordinary singleton difference fibre.

Moreover, (k_*) is outside the triangle of crossed labels
\\[
\\{k_{12},k_{13},k_{23}\\},\\qquad k_{ij}=u_i-v_j<0.
\\]
Indeed, at least two of these three distinct labels are ordinary, while at most one is exceptional. If (k_*=k_{ij}) were ordinary, its fibre would already contain the two distinct crossed pairs ((u_i,v_j)) and ((u_j,v_i)), in addition to ((U,V)); their positive weights would force (d(k_*)>1). If (k_{ij}) were exceptional, it is nonzero and therefore has (d(k_{ij})<1), again impossible because it contains the unit-weight pair ((U,V)).

**What this adds.** The top support pair is not merely a unit-weight representation: its difference is forced to be a singleton ordinary layer, disjoint from all three crossed labels of the original one-orientation triangle. Thus outside that triangle we have at least one ordinary singleton layer (k_*), in addition to the previously forced nonzero exceptional layer outside the triangle.

**Limit.** This does not yet force a second representation of (k_*), nor does it identify (k_*) with the exceptional nonzero layer. The residual crossed-fibre problem remains open. This deduction is on paper only, not Lean-verified.


## Two distinct sum incidences generated by each residual ordinary-difference representation

Keep a one-orientation three-representation fibre
\\[
(u_i,v_i),\\quad v_i=t-u_i,\\quad u_i<z\\le v_i,\\quad
\\beta_i=b(v_i)>0,\\quad \\beta_1+\\beta_2+\\beta_3=1,
\\]
and an ordinary crossed label (k_{ij}=u_i-v_j=u_j-v_i), with omitted index \\(\\ell\\). Let \\( (x,y) \\) be any additional representation of this difference. The previous residual-support lemma gives (y\\ge z).

Crossing this residual pair with each of the two original crossed pairs gives two sum labels
\\[
s_i:=u_i+y=x+v_j,\\qquad
s_j:=u_j+y=x+v_i.
\\]
They are distinct because (u_i\\ne u_j) (equivalently (v_i\\ne v_j)). Both are strictly greater than (z), by the first-collision crossing barrier and the explicit exclusion of its distinguished boundary case. Flatness of these two sum fibres gives the two separate inequalities
\\[
b(y)+a(x)\\beta_j\\le1,
\\qquad
b(y)+a(x)\\beta_i\\le1.
\\]
Adding them and using \\(\\beta_i+\\beta_j=1-\\beta_\\ell\\) yields
\\[
\\boxed{2b(y)+a(x)(1-\\beta_\\ell)\\le2.}
\\]
In particular, if (x<z), then (a(x)=1), and
\\[
b(y)\\le 1-\\max(\\beta_i,\\beta_j)
\\le \\frac{1+\\beta_\\ell}{2}.
\\]

**Incidence consequence.** Every residual representation creates two *different* sum fibres, not one. For a fixed ordinary label (k_{ij}), distinct residual pairs have distinct (s_i)-labels and distinct (s_j)-labels separately, since (s_i=x+v_j) and (s_j=x+v_i) and the residual first coordinates (x) are distinct. Cross-collisions between the two families are still possible: (s_i(x)=s_j(x')) exactly when (x'-x=v_j-v_i=u_i-u_j). Therefore one cannot count all induced sum fibres as pairwise distinct without an additional argument.

**Limit.** These inequalities are compatible with positive residual masses summing to \\(\\beta_\\ell\\). They do not force (x<z), do not exclude the branch (s_i,s_j\\ge2z), and do not yet imply a contradiction. This is a paper-only refinement, not Lean-verified.


## Translation-graph bound for the two induced sum families

Fix one ordinary crossed-difference label \(k_{ij}\) from a one-orientation three-representation fibre, and let
\[
X=\{x:(x,y_x)\in A\times B,\ x-y_x=k_{ij},\ (x,y_x)\text{ is an additional representation}}.
\]
Write \(n=|X|\), and put \(\Delta=v_j-v_i=u_i-u_j\ne0\). The two induced-sum maps are
\[
F(x)=x+v_j,\qquad G(x)=x+v_i.
\]
Each is injective on \(X\), so \(|F(X)|=|G(X)|=n\). A cross-family collision
\[
F(x)=G(x')
\]
is equivalent to \(x'=x+\Delta\). Thus the number of labels in \(F(X)\cap G(X)\) equals the number of directed edges \(x\to x+\Delta\) with both endpoints in \(X\).

Because \(\Delta\ne0\), this directed graph is a disjoint union of finite directed paths: every vertex has at most one predecessor and one successor, and a directed cycle is impossible since each step changes the integer by the same nonzero amount. Hence it has at most \(n-1\) edges. Therefore
\[
|F(X)\cap G(X)|\le n-1,
\qquad
\boxed{|F(X)\cup G(X)|\ge n+1.}
\]
Equivalently, among the \(2n\) induced incidences, at least two sum labels occur in exactly one of the two families. This is stronger than merely knowing that the two maps are individually injective; it quantifies the cross-family overlap without assuming that all induced sums are distinct.

**Scope.** The conclusion concerns only the labels induced by this fixed ordinary difference fibre. A sum fibre at one of these labels may still contain unrelated representations, and labels arising from different ordinary difference fibres may coincide. The bound alone gives no contradiction with flatness and does not settle the branch where induced sums are at least \(2z\). It is a paper proof, not Lean-verified.


## Exact real-factorization laboratory (implementation status: unvalidated)

A separate clean PR, based directly on current main, now contains an exact SageMath research instrument:
- PR: https://github.com/MILANA808/milana808.github.io/pull/551
- Source: research/green28_factorization_lab.py
- Tests: research/tests/test_green28_factorization_lab.py
- Usage and proof boundary: research/GREEN28_EXACT_FACTORIZATION_LAB.md
- Dedicated workflow: .github/workflows/green28-factorization-lab.yml

For a fixed monic 0-1 target R in Q[x], the intended algorithm obtains all exact roots in QQbar, groups real roots into linear factors and nonreal conjugate pairs into real quadratic factors over AA, and enumerates every assignment of these real-irreducible factor copies to monic P and Q. It checks P,Q coefficientwise for nonnegativity and 0-1 membership using exact algebraic comparisons. This is exhaustive for the fixed target if the SageMath root and coercion operations behave as specified. The degree-bounded driver enumerates every monic 0-1 target up to the supplied degree.

**Critical boundary:** no SageMath execution has been completed in this session. The dedicated workflow is present, but no workflow run or status check was returned for the PR head at the time of this entry. Therefore the code is committed for review, not yet validated as a working instrument. A bounded no-counterexample result would not prove the unbounded conjecture; a counterexample must be independently checked from exact coefficients.


### Runtime validation update — 2027-01-01T21:21:30Z

The dedicated SageMath workflow has now executed the five regression tests successfully twice. The first completed run was workflow 53201115867, job 164748253375; its log reports 5 tests and OK. On the updated PR head, workflow 53201269810 has also completed the same test step successfully. The extended degree-8 exhaustive scan in that second run remains in progress; its artifact has not yet been produced. Do not report a degree-8 mathematical search result until the workflow completes and the JSON artifact is inspected.


### Bounded scan adjustment — 2027-01-01T21:23:56Z

The degree-8 exhaustive run (workflow 53201269810) remained in progress for several minutes without producing an artifact. To avoid presenting an unbounded wait as progress, the dedicated workflow was changed to a degree-6 scan with a 10-minute job timeout. In workflow 53201686442, all five SageMath regression tests have completed successfully and the degree-6 scan step is now running. No degree-6 or degree-8 result is available yet.
