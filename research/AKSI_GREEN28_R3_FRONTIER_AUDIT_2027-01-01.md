# Green 28 — R3 reduction audit and current frontier

**Date:** 2027-01-01  
**Scope:** inspect the accepted external R3 reduction in Open Math Agents and update AKSI's research frontier. No AKSI Lean/code changes; no novelty claim.

## 1. R3 is an accepted reduction artifact, not a proof of Green28

Repository: https://github.com/lefttosolve2/open-math-agents  
File: `reductions/Green28.green_28.R3.lean`  
File blob: `6777a069541060655f698a660cb207ea92568064`  
File length: 3,594 lines  
Placeholders: 0 occurrences of `sorry`, 0 occurrences of `admit`.

The file was introduced by PR #307501:
- PR: https://github.com/lefttosolve2/open-math-agents/pull/307501
- PR title: `Green28.green_28.R3`
- merged: 2026-12-19T22:31:40Z
- head commit: `617fabea6124d51049005ee7264d3228aa5dd89e`
- merge commit: `08a9dd9b4976539fe14d4fe88523c91787025b5b`
- changed files: exactly `reductions/Green28.green_28.R3.lean`.

GitHub Actions `check-proof #307501`:
- run ID: `50053029711`
- conclusion: success
- exact head SHA: `617fabea6124d51049005ee7264d3228aa5dd89e`
- job `check`: success
- steps `Pinned formal-conjectures`, `Lean toolchain and Mathlib cache`, and `Compile and audit axioms`: success.

The source blob at that checked commit is the same blob currently present on main. This establishes that the R3 reduction itself was accepted by the repository's Lean compilation/axiom-audit workflow. It does NOT prove either open hypothesis H1 or H2.

## 2. What the R3 reduction proves/reduces

The checked theorem is:
`OMA.R_Green28_green_28_R3.main : H1 → H2 → type_of% @Green28.green_28`.

The reduction first transports the probability statement to normalized monic nonnegative polynomials, handles the reciprocal-prefix case, and invokes the totally-real result. For the remaining non-totally-real factor it uses:
- degree ≤ 1 and degree 2 elementary cases;
- degree 3–4 result reused from the earlier reduction;
- degree 5 result reused from R2.H1;
- a new degree 6 binary-factor theorem `deg6_binary`;
- for degree 7, a structural classification: any non-binary factor has either itself or its reverse supported on `{0,2,4,7}`;
- for every non-binary factor of degree ≥5, at least two internal zeros and non-reflected support, eliminating reflected-support and single-internal-gap cases across all degrees.

The two remaining hypotheses are:

### R3.H1 — degree-seven core

`P.natDegree = 7`, `P.natDegree < Q.natDegree`, coefficients of P at indices 1,3,5,6 are zero, product is binary and non-palindromic, and some coefficient of P has a non-real algebraic conjugate. Conclusion: P is binary.

This is the even-interior family (P(x)=1+a x^2+b x^4+x^7), up to reversal.

A proof file exists on the repository's main tree:
`proofs/Green28.green_28.R3.H1.lean`, blob `5e6d99db1d3dfd8c322918307863bfbf46fda54f`, 735 lines, with no `sorry` or `admit` in the fetched file. This audit has not yet matched that proof file to its own exact accepted CI run; do not claim its independent verification until that run is located.

### R3.H2 — degree-eight-and-higher core

`8 ≤ P.natDegree`, `P.natDegree < Q.natDegree`, `P.support.card + 1 ≤ P.natDegree`, there exists (i) with (P_i>0) and (P_{deg P-i}=0) (non-reflected support), product binary and non-palindromic, and some coefficient of P has a non-real algebraic conjugate. Conclusion: P is binary.

This is the genuinely open high-degree core. The first descendant R3.H2.R1 merely splits by `P.natDegree ≤ 3` versus `3 < P.natDegree`; since the parent already assumes `8 ≤ P.natDegree`, its H1 branch is vacuous. A six-line child proof closes that vacuous branch by `omega`; the other branch retains the actual H2 problem. Do not count this as substantive progress on the core.

## 3. Relation to the R2 two-representation theorem

The external theorem `letac_unfair_dice_two_representations` is a separate, Lean-formalized partial result: at most two support-pair representations per sum force both dice to be fair. It applies to arbitrary finite integer supports and arbitrary real probabilities. Its formalization reports no `sorry`, custom axioms, or `native_decide`, and the axiom set `[propext, Classical.choice, Quot.sound]`.

The polynomial bridge is exact: normalize the factors by their values at 1 to obtain finite probability laws. If the product is 0–1 and every exponent has at most two support-pair representations, every attainable product coefficient equals 1, so the normalized convolution is constant on its support. The external theorem then forces both factors to have all positive coefficients equal. Thus the whole R2 subcase is excluded by prior art.

This condition is additional; general Green28/H2 permits three or more support-pair representations for some sum. Therefore neither the R2 theorem nor the 6×7 subcase solves R3.H2.

## 4. Corrected AKSI target and next action

Do not return to:
- the interval/geometric-series special case;
- the at-most-two-representations R2 case;
- the 6×7 profile under R2;
- the degree-six case already handled in the accepted R3 reduction;
- the totally-real coefficient case.

The current candidate frontier is:
1. verify the status and exact checked SHA for the R3.H1 degree-seven even-interior proof;
2. focus on R3.H2: degree ≥8, at least two internal zeros, non-reflected support, non-real algebraic conjugate, binary product;
3. search for a concrete lemma that rules out one of these remaining support patterns or constrains the first non-real conjugate, with exact algebraic counterexample search before Lean.

Do not modify external repositories or claim external work as AKSI's discovery. Any AKSI result still requires a separate independent proof review and all AKSI acceptance gates on one exact SHA.

## 5. AKSI repository boundary

- No AKSI theorem or counterexample for Green28 has been produced.
- No AKSI Lean/production source, website, deployment, DNS, or PR #549 was changed.
- The previous R2 correction remains valid; this report adds the accepted R3 reduction as a more refined frontier.
