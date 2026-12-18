# AKSI Math Intelligence 0.1 — Mathematical Contract

**Status:** implementation prototype in PR #319  
**Scope:** exact evaluation of a restricted arithmetic language  
**Non-claim:** this is not a general theorem prover, quantum computer, or AGI.

## 1. Value domain

A rational value is represented by a pair (n,d) in Z x Z_{>0}, normalized so that gcd(|n|,d)=1. Zero is represented as 0/1.

The implementation uses JavaScript BigInt for integer components. It never converts an intermediate rational to IEEE-754 Number.

## 2. Expression grammar

The current grammar supports:
- integer and finite decimal literals (decimal literals are exact base-10 rationals);
- parentheses;
- unary plus and minus;
- binary addition, subtraction, multiplication, division;
- integer powers with exponent magnitude at most 256;
- a small fixed phrase map for Russian and English fractions and operation words.

All other syntax is rejected. Variable expressions, equations, symbolic algebra, units, transcendental functions, calculus, matrices, and quantum circuits are outside this module's current scope.

Resource limits: input length 256 characters, literal length 256 digits, reduced numerator/denominator at most 4096 bits, exponent magnitude at most 256.

## 3. Arithmetic semantics

For normalized rationals a/b and c/d, with b,d>0:

\[
\\frac ab+\\frac cd=\\frac{ad+bc}{bd}
\]

\[
\\frac ab-\\frac cd=\\frac{ad-bc}{bd}
\]

\[
\\frac ab\\cdot\\frac cd=\\frac{ac}{bd}
\]

\[
\\frac ab\\div\\frac cd=\\frac{ad}{bc},\\quad c\\ne0
\]

After each operation, numerator and denominator are divided by their positive greatest common divisor; a negative denominator is moved to the numerator. Division by zero and invalid powers are rejected.

A finite decimal such as 0.1 is interpreted as 1/10, not as a binary floating-point approximation.

## 4. Soundness statement for the mathematical specification

Let E be any expression accepted by the grammar, and let [[E]]_Q denote its usual interpretation over the rational field. If the evaluator returns a rational pair r, the intended soundness property is:

\[
\\operatorname{eval}(E)=r \\implies [[E]]_{\\mathbb Q}=r.
\]

The proof is by structural induction on the parsed expression tree:
1. Literal nodes denote exactly the rational value constructed from their decimal/integer text.
2. Unary nodes preserve the induction hypothesis under additive inverse.
3. Binary nodes preserve it by the field definitions above; division is accepted only when the divisor is nonzero.
4. Integer powers are repeated multiplication (or reciprocal of a nonzero value for negative powers).
5. GCD normalization preserves value because n/d=(n/g)/(d/g) for positive g dividing both components.

This is a proof of the arithmetic specification, not a formal verification of this JavaScript implementation. The implementation is still subject to ordinary software defects; tests and independent review remain necessary.

## 5. Evidence contract

The result class COMPUTATIONAL_VERIFICATION means exact evaluation of an accepted expression in this grammar. It does not mean a new theorem has been discovered.

The replay certificate records the original input, normalized expression, AST, and reduced result. The verifier reparses and reevaluates the original input and compares the AST and result fields. It is not digitally signed and does not authenticate an author.

Finite regression tests are evidence against implementation defects in the tested cases, not a proof of all possible program executions.

## 6. First exactly checkable example

Input: Сколько будет одна треть плюс одна шестая?

Normalized expression: 1/3 + 1/6

Exact result:

\[
\\frac13+\\frac16=\\frac26+\\frac16=\\frac36=\\frac12.
\]

This result is exact in Q; no floating-point rounding is involved.

## 7. Next mathematically meaningful milestone

The polynomial identity checker is now present as a bounded prototype in `aksi-polynomial-proof.js`. It proves identities for all real substitutions within its accepted grammar when both sides normalize to the same polynomial, for example:

\[
(x+y)^2=x^2+2xy+y^2.
\]

The checker must use exact rational coefficients, canonical monomial ordering, and a small independent certificate verifier. It must reject division by variable expressions and unsupported constructs. A non-identity result is not automatically a counterexample; a witness must be separately constructed and checked.

That bounded symbolic fragment is a stronger research demonstrator than calling ordinary model-generated explanations mathematical proofs.
