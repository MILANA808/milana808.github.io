# AKSI Polynomial Proof 0.1 — Soundness Boundary

**Status:** prototype in AKSI Bot v1.6.0 branch  
**Target fragment:** bounded polynomial expressions over rational coefficients

## Claim

If the checker accepts an equation `L = R` and returns `ALGEBRAIC_IDENTITY_PROVED`, it has normalized both sides to the same sparse polynomial in `Q[x_1,...,x_n]`. Therefore their difference is the zero polynomial, and:

\[
\forall (r_1,\ldots,r_n)\in\mathbb R^n,\quad L(r_1,\ldots,r_n)=R(r_1,\ldots,r_n).
\]

This is a genuine universal algebraic identity within the accepted grammar, not a sampled numerical check.

## Accepted fragment

- variables with ASCII identifiers;
- rational and finite decimal constants;
- parentheses, unary signs, addition, subtraction, multiplication;
- non-negative integer powers from 0 to 8; exponent zero returns the multiplicative identity, including the convention `0^0 = 1` within this polynomial-expression grammar;
- division only by a nonzero rational constant;
- at most 512 input characters, 2,048 sparse terms, total degree 32, coefficient components at most 4,096 bits.

Variable denominators, roots, trigonometric functions, inequalities, quantifiers, matrices, and arbitrary functions are rejected.

## Why normalization is sound

A polynomial is represented as a finite map from canonical monomials to exact rational coefficients. Addition combines coefficients of identical monomials; multiplication adds exponent vectors and multiplies coefficients. Coefficients are normalized exact fractions.

Each parser operation is interpreted by the corresponding ring operation in \(\mathbb Q[x_1,\ldots,x_n]\). By structural induction, the sparse map denotes the same polynomial as the parsed expression. If the canonical maps for L and R are identical, their difference has every coefficient equal to zero; hence it is the zero polynomial. The natural embedding \(\mathbb Q\hookrightarrow\mathbb R\) preserves the identity for every real substitution.

## Example

\[
(x+y)^2=x^2+2xy+y^2
\]

Expansion gives the same three monomials and coefficients on both sides. The checker returns `ALGEBRAIC_IDENTITY_PROVED`.

A deliberately false equation such as:

\[
x^2+1=(x+1)(x-1)
\]

returns `NOT_IDENTICAL`. This means the normalized polynomials differ; it is not merely a failed numerical sample. Since a nonzero polynomial over the infinite field \\(\\mathbb Q\\) cannot vanish at every rational point, a rational witness exists. The current API does not yet promise to find or return that witness; any future witness generator must substitute it independently into both original sides before displaying it.

## Evidence and limitations

- The certificate contains both canonical polynomial maps and their difference.
- The verifier recomputes from the original equation and compares the maps.
- The proof method is algorithmic and exact; it does not depend on floating-point sampling or a language model.
- Zero coefficients are removed during addition and canonical serialization; the zero polynomial has an empty canonical term list. The checker uses the polynomial convention `0^0 = 1` for exponent-zero syntax.\n- The current JavaScript checker is not itself formally verified in Lean/Coq. The soundness argument is for the specified normalization algorithm; implementation correctness still requires tests and external review.
- The certificate is replayable but not digitally signed. It does not authenticate the author or execution environment.

## Next step

Port the sparse-polynomial kernel and certificate checker to a small trusted proof kernel (for example, a pinned Lean 4 environment), then cross-check browser output against the kernel. Until then, label results as algebraic identity proofs from the AKSI checker, not externally kernel-verified proof objects.
