# AKSI Research Artifact 0.1 — P versus NP: definitions, reductions, and a falsifiable work plan

**Status:** foundational research protocol and executable teaching checks.  
**Not a proof:** this artifact does not prove P = NP or P ≠ NP and does not claim progress toward resolving the Millennium Problem.

## 1. The question

A decision problem is represented as a language L over finite strings. Input size is the length of its encoded string, not the numerical value represented by that string.

- **P** is the class of decision languages decidable by a deterministic algorithm in polynomial time.
- **NP** is the class of decision languages whose YES instances have certificates verifiable by a deterministic polynomial-time algorithm (equivalently, decidable by a nondeterministic polynomial-time machine).

The established inclusion is **P ⊆ NP**. The open question is whether **P = NP**.

This is not an ordinary numerical equation. There is no operation such as taking a root, applying Viète's formulas, or changing 1 into 12 that settles it.

## 2. A concrete certificate example: 3-SAT

An instance is a Boolean formula in conjunctive normal form with three literals per clause. A certificate is a proposed truth assignment to its variables.

A verifier:
1. checks that the assignment has one Boolean value per variable;
2. evaluates every literal and clause;
3. accepts exactly when every clause is satisfied.

The certificate length is linear in the number of variables and the verification work is polynomial in the encoded formula length. Thus 3-SAT is in NP.

This does **not** show that a satisfying assignment can always be found in polynomial time. Verification and search are different tasks.

## 3. Polynomial-time many-one reductions

For decision problems A and B, A ≤p B means there is a polynomial-time computable function f such that:

x ∈ A if and only if f(x) ∈ B.

The direction matters. If A ≤p B and B has a polynomial-time solver, then A also has a polynomial-time solver.

The Cook–Levin theorem establishes that SAT is NP-complete. Therefore, if any NP-complete problem (for example SAT or 3-SAT) is shown to be in P, then P = NP. Conversely, proving P ≠ NP requires ruling out polynomial-time algorithms for all NP problems; testing many instances cannot establish that universal claim.

## 4. Why polynomial roots and Viète do not settle P versus NP

For a polynomial with roots r_i, Viète's formulas relate symmetric sums/products of roots to coefficients. Such identities are algebraic facts about a polynomial.

P versus NP is a statement about asymptotic computational resources over all encoded instances of decision problems. A root transformation may be useful inside a particular algorithm, but it contributes to P versus NP only if one proves:
- a precise encoding and input-size measure;
- a correct algorithm or reduction;
- a polynomial upper bound (for a P result), or a valid lower-bound argument strong enough for a separation result;
- correctness for every input in the stated problem class.

A numerical pattern, finite experiment, symbolic manipulation, or root-finding routine is not a complexity-class proof.

## 5. AKSI experiment plan

### Work package A — verifier correctness
Implement a small 3-SAT instance parser and certificate verifier. Test valid/invalid assignments, malformed input, empty clauses, repeated literals, and boundary sizes. Compare against an independently written truth-table solver for small instances.

### Work package B — reduction checker
Represent reductions with explicit source/target problem identifiers, mapping function, equivalence condition, and measured construction size. For small instances, exhaustively check that the mapping preserves YES/NO answers. This is a finite regression check, not a proof of the reduction for all inputs.

### Work package C — complexity accounting
Record input encoding, number of variables/clauses, operation counts, and asymptotic derivation. Do not infer polynomial time from a small timing benchmark.

### Work package D — proof discipline
Any universal mathematical claim must be stated as a theorem with definitions, lemmas, and a complete proof. A Lean/Coq formalization may check a formalized proof, but does not make an incomplete or incorrectly stated theorem true.

## 6. Acceptance criteria

- Definitions use encoded input length.
- Verifier accepts exactly valid certificates.
- Independent small-instance oracle agrees on all enumerated cases.
- Reduction direction and equivalence are explicit.
- Complexity bounds are derived, not guessed from runtime.
- Negative results and counterexamples are retained.
- No statement says AKSI solved P versus NP unless a complete, independently reviewed proof is supplied.

## 7. References

- Stephen A. Cook, “The Complexity of Theorem-Proving Procedures” (1971).
- Richard M. Karp, “Reducibility Among Combinatorial Problems” (1972).
- Clay Mathematics Institute, Millennium Prize Problems: https://www.claymath.org/millennium-problems/

**Research integrity note:** this document is a structured study plan built on established complexity theory. It is not a new theorem, a proof, or a claim of a breakthrough.
