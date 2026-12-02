# Matrix multiplication exponent — external status snapshot (2026-12-02)

This note corrects the research context for the AKSI Matrix Multiplication Lab. It distinguishes published/preprint claims from what the AKSI verifier itself establishes.

## Current primary-source picture

1. **OpenAI, 2026-10-02 — upper bound over the complex numbers.** The manuscript *An Upper Bound of 9/4 for the Matrix Multiplication Exponent* states that for every epsilon > 0, two n×n complex matrices can be multiplied in O_epsilon(n^(9/4+epsilon)) arithmetic operations, hence omega_C <= 9/4.
   - Source: https://github.com/openai/math/tree/main/preprints/Matrix-Multiplication-Nine-Fourths-October-2-2026
   - The manuscript gives an upper-bound argument, not a matching lower bound.

2. **Doğan, Lysikov, Sakabe, Walter, 2026-11-06 — upper bound over every field.** Their preprint *Tensor value and the 9/4 bound for matrix multiplication* gives an exposition and proof of the <= 9/4 upper bound valid over every field.
   - arXiv: https://arxiv.org/abs/2611.09716
   - This is an independent exposition of the upper-bound direction, not the new lower-bound direction.

3. **OpenAI, 2026-11-24 — exact-equality claim.** The preprint *The matrix multiplication exponent is nine fourths* claims omega = 9/4 over every field and gives a matching lower-bound argument for formal arithmetic circuits.
   - Source: https://github.com/openai/math/tree/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026
   - The repository's Lean scope note says the square exponent is formalized over every field for division-free programs computing formal polynomial identities; it also states the dual exponent alpha = 1/2 and a rectangular exponent formula.
   - Lean scope: https://github.com/openai/math/blob/main/lean/docs/107.md
   - Broader scope note: https://github.com/openai/math/blob/main/lean/docs/379.md

## Important qualification

The exact-equality manuscript and its Lean formalization are available primary sources, but this status snapshot is not a claim that the result has completed peer review or achieved universal expert consensus. A machine-checked Lean theorem is strong evidence about the formal statement proved by the checked code; an independent audit must still verify that the formal definitions and theorem statements faithfully encode the intended mathematical model.

The scope note lean/docs/379.md explicitly says that the paper's separate finite-size lower bound of at least ceil(n^(9/4)/2) nonscalar multiplication/division gates at each n >= 2 remains unformalized. Do not conflate that finite-size gate-count statement with the formalized asymptotic square-exponent statement.

## What AKSI's current verifier does — and does not — establish

The AKSI 0.1 verifier checks a finite bilinear decomposition exactly by testing every coefficient of the multiplication tensor on pairs of standard basis inputs. The Strassen 2×2 fixture passes 64 exact rational coefficient checks at rank 7.

This is a finite-dimensional upper-bound witness checker. It does **not** prove an asymptotic exponent lower bound, does not independently reproduce the November 24 proof, and does not establish omega = 9/4.

## Corrected AKSI research target

The open engineering/research task is no longer “discover whether omega is 9/4” as though no such claim exists. The responsible target is:

1. Pin an exact upstream revision of the November 24 source and Lean development.
2. Rebuild the relevant Lean targets with the upstream toolchain and record logs.
3. Independently audit the formal definitions, assumptions, axioms, theorem chain, and circuit model.
4. Compare the paper's prose claims with the exact formal statements, especially the lower-bound transfer and the role of division.
5. Produce a separate AKSI verifier/report that records what was reproduced, what was independently checked, and what remains unverified.

Any AKSI contribution must be described as a reproduction, audit, simplification, or genuinely new result — never as the discovery of an already published theorem.
