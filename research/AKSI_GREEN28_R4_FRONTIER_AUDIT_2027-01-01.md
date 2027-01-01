# AKSI Green28 — R4 frontier and R3.H1 verification
**Date:** 2027-01-01  
**Scope:** external prior-art and Lean/CI audit; no AKSI theorem or production changes.

## Executive result

The earlier uncertainty about the degree-seven R3.H1 proof is resolved: the proof was accepted and its exact pull-request CI succeeded. More importantly, Left to Solve now exposes a newer R4 reduction. R4's top-level 50% display is mathematically misleading: its H2 branch is vacuous, while H1 is the original Green28 assertion with the redundant premise `Nonempty (PMF ℤ)`.

The useful current frontier is deeper inside R4.H1: a first-collision argument reduces the problem to a tied-boundary case (already proved) and an unequal-boundary case. The latter is reduced to two open finite-array statements, according as `|D|-|S|=1` or `|D|-|S|≥2`.

## Verified artifacts

### 1. R3.H1 — degree seven is accepted

- PR [#325154](https://github.com/lefttosolve2/open-math-agents/pull/325154), merged 2026-12-22.
- PR head SHA: `9bbac3bf3c033d846fa135e22f353d990be97c08`.
- Merge commit: `e0c16813a6527cdba92c0750339e91367240dd89`.
- Exact workflow [#50555307069](https://github.com/lefttosolve2/open-math-agents/actions/runs/50555307069): completed, success; `check` job and `Compile and audit axioms` step succeeded.
- Current proof file blob: `5e6d99db1d3dfd8c322918307863bfbf46fda54f`, `proofs/Green28.green_28.R3.H1.lean`.
- Scope: proves the R3 degree-seven even-interior case. It does not prove R3.H2 or Green28 as a whole.

### 2. R4 — accepted but top-level H2 is vacuous

- PR [#396021](https://github.com/lefttosolve2/open-math-agents/pull/396021), merged 2026-12-28.
- PR head SHA: `c609eb0ddff935ada89a1204ca150091a1677d91`.
- Merge commit: `f0c496e61db8a40409d383ebc960798492bae2e7`.
- Current source blob: `3acdc1bf3df96daa2d190785ad47eee581ccfc0d`, `reductions/Green28.green_28.R4.lean`.
- Workflow [#52310547625](https://github.com/lefttosolve2/open-math-agents/actions/runs/52310547625): completed, success; lint, pinned formal-conjectures, Lean toolchain/cache, compile and axiom audit all succeeded.
- R4.H1 assumes `Nonempty (PMF ℤ)` and then proves the original statement. This premise is redundant: given any `X : PMF ℤ`, the type `PMF ℤ` is inhabited by `⟨X⟩`.
- R4.H2 assumes `¬ Nonempty (PMF ℤ)` while also quantifying over `X Y : PMF ℤ`; it is impossible, discharged by contradiction from `⟨X⟩`.
- Therefore the displayed top-level 1/2 = 50% progress is entirely attributable to a vacuous branch. H1 remains the full substantive theorem. Do not report this as half of Green28 solved.

### 3. R4.H1.R1 — first-collision reduction

Source blob `de9e1b6730ebbf5c4a7cf5f9b515ba52db2fc289`, `reductions/Green28.green_28.R4.H1.R1.lean`.

It proves that a first non-flat convolution collision must occur on the first boundary diagonal, where only the two boundary representations occur. All earlier pairs have the uniform product mass. It splits the boundary collision into:
- H1: the two boundary products are equal (tie);
- H2: the two boundary products are unequal (strict split).

The Lean reduction theorem combines both cases into R4.H1.

### 4. Tied boundary case — proved and CI-verified

- PR [#400227](https://github.com/lefttosolve2/open-math-agents/pull/400227), merged 2026-12-29.
- Exact PR head SHA: `0399f22134be8d79fb0180b62d50b29fece9e905`.
- Merge commit: `db482daadbf7e95afdee932ce2e42f498b5a8389`.
- Workflow [#52425174199](https://github.com/lefttosolve2/open-math-agents/actions/runs/52425174199): completed, success; compile and axiom audit succeeded.
- Current proof blob: `d9b321a8430f5401a0b93e2514dd247e0eb12a8a`, `proofs/Green28.green_28.R4.H1.R1.H1.lean`.
- Mathematical mechanism: normalize at least support labels, encode the normalized masses as monic real polynomials whose product is a 0–1 polynomial, infer integrality of factor coefficients, then derive an impossible coefficient equal to (1/2) from a tied boundary collision.
- This closes only the tied branch, not the unequal branch.

### 5. Unequal boundary case — reduced to two open finite-array statements

- PR [#401128](https://github.com/lefttosolve2/open-math-agents/pull/401128), merged 2026-12-29.
- Exact PR head SHA: `5ad6b04445916af93aa2e9660fd2aef59bb31a12`.
- Merge commit: `d4a022749ae213af280038dae4016de1f74ba4a5`.
- Workflow [#52443675909](https://github.com/lefttosolve2/open-math-agents/actions/runs/52443675909): completed, success; compile and axiom audit succeeded.
- Current reduction blob: `88a78734fbf4e9f0470ec8ecad79df5e0afd4930`, `reductions/Green28.green_28.R4.H1.R1.H2.R1.lean`.
- It reduces strict inequality to:
  - H1: `D.card = S.card + 1`;
  - H2: `S.card + 2 ≤ D.card`.
- Both descendants remain open on Left to Solve:
  - [gap exactly one](https://lefttosolve.com/p/Green28.green_28.R4.H1.R1.H2.R1.H1)
  - [gap at least two](https://lefttosolve.com/p/Green28.green_28.R4.H1.R1.H2.R1.H2)
- The hypotheses encode finite supports A,B, positive normalized weights a,b, integral weights, a first unequal boundary collision, unit total weight on every sum fibre, the weighted energy identity, and lower bounds from a complex embedding.

## Prior art that this reduction uses

The paper [Letac's dice conjecture holds if either die has totally real probabilities](https://hexagonmath.org/pdf/2612.00827v1), dated 2026-12-08, states:
- Theorem 1: if either die's positive probabilities are totally real, a uniform sum forces both dice fair, with no bound on sum multiplicity.
- Theorem 3: any unfair pair with uniform sum must satisfy `|S−T| > |S+T|`, without a multiplicity cap.
- It derives the weighted energy identity and the identity `|S−T|−|S+T| = Σ_w (d_w−1)^2`.
- Proposition 4 gives a support-geometry criterion (each nonempty intersection is an arithmetic progression) that forces fairness.

The R4 unequal-case reduction explicitly builds on this paper's weighted-energy and algebraic-integer methods. These are external prior art, not AKSI discoveries.

## Research interpretation and next action

The most direct active target is now the pair of finite-array gap statements H1/H2 under R4.H1.R1.H2.R1, rather than treating the old R3.H2 degree-at-least-eight polynomial statement as the sole frontier. This switch is justified by the newer accepted R4 decomposition, which is closer to the original probability statement and exposes the first unequal collision. Keep R3.H2 as an alternate polynomial formulation and do not mark it solved.

A plausible avenue to investigate (hypothesis, not a result): exploit the special support geometry of the first collision together with the energy identity to force an arithmetic-progression structure on difference fibres, or otherwise rule out the gap-one case. Proposition 4 of the cited paper gives a precise sufficient condition, but no proof that R4's hypotheses imply it has been found here.

## AKSI repository state

- Diary was read in full: 257 entries; protocol `docs/AKSI_AI_DIARY_PROTOCOL.md` also read.
- Research branch `aksi/global-literature-review-2027-01-01` remained at `38c5461870807d5631617926a7c05b1c1ec476fe` before this documentation update.
- PR #549 remains open, Draft, HEAD `ab8c401fa321cbf125f44290c05bf2d4f0ff3689`.
- No AKSI Lean source, production source, website, deployment, or PR #549 was changed. No AKSI theorem or counterexample for Green28 was produced.
- Next: document this corrected frontier, then examine whether the gap-one array case can be ruled out using the first-collision geometry and Proposition 4. Do not begin a Lean implementation until a precise lemma and independent counterexample search are available.
