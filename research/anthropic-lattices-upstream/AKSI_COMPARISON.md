# AKSI ↔ Anthropic lattice research: first-pass technical comparison

**Status: preliminary source-level comparison; no equivalence or independent-discovery claim.**

## What the two projects currently do

| Axis | Anthropic `lattices/` | AKSI Lattice Lab |
|---|---|---|
| Main mathematical object | Integral and module lattices; paper 1 includes modules over `R = ℤ[x]/(xⁿ + 1)` | q-ary lattice built from a finite matrix over `ℤ_q` |
| LWE variant | Module-LWE / negacyclic polynomial-ring structure | Ordinary finite-dimensional LWE toy instances |
| Embedding | The formalized papers contain lattice algorithms and reductions; the Module-LWE proof uses its own quantum-machine model | Kannan embedding plus classical LLL and bounded coefficient enumeration |
| Computation model | Quantum word RAM; asymptotic statements | Classical Python experiments on tiny finite instances |
| Verification | Lean 4, `lake build`, Comparator and independent `nanoda` kernel replay as described upstream | Python tests, independent finite exhaustive oracles, CI; not yet Lean formalization |
| Claimed scale | Asymptotic theorems under stated rank/degree/modulus conditions | Exhaustive low-dimensional toy parameter sets only |

## Exact overlap

Both projects study lattice-based cryptography and LWE-family problems. That is a genuine subject-matter overlap.

It does **not** establish that the algorithms are the same, that code was copied, or that AKSI independently discovered Anthropic's results.

The central structural gap is decisive: Anthropic's first paper works with module lattices over the negacyclic ring `ℤ[X]/(Xⁿ + 1)`; AKSI's current generator and Kannan embedding operate on a conventional q-ary lattice over `ℤ_q`. These are related mathematical settings, but they are not interchangeable without an explicit ring/module construction and a proof preserving the relevant properties.

## What Anthropic's formalization does and does not establish

The upstream README reports 132 main statements and 190 further statements, with Comparator checking the correspondence between `Challenge/` and `Solution/`, and an independent `nanoda` kernel replay. It also explicitly says the reader must judge whether the Lean statements and definitions faithfully express the papers. Some remarks are not formalized, some running-time bounds differ by logarithmic factors, and `lattices/` is a research artifact not maintained by Anthropic.

The README also says the algorithms are asymptotic and are not practical for the current ML-KEM/ML-DSA parameter sets. Therefore this work is not evidence that deployed post-quantum cryptography has been practically broken.

## First theorem to audit

Start with `QL.Minimal.ModuleLWETheorem` in `PaperDefs/P01/Cases.lean` and trace it through:

1. `Challenge/Paper1.lean` — the challenge statement.
2. `proof/QL/Minimal/ModuleLWE.lean` — the formal proof path.
3. `proof/QL/Named/MinimalLWE.lean` — the named program theorem.
4. `proof/QLStatement/P01/Witnesses.lean` and related files — the explicit algorithm/program correspondence.

Key statement features to check against the paper: fixed rank quantification, sufficiently large powers-of-two degree, noise and modulus ranges, fraction of square matrices excluded, success probability, and quasi-polynomial time exponent.

## AKSI work required before any theorem-level comparison

- Define a module-LWE instance over `ℤ_q[X]/(Xⁿ + 1)`, including negacyclic multiplication and exact coefficient encoding.
- Specify secret and error distributions precisely; do not silently substitute uniform bounded coefficients for the paper's distributions.
- Prove the ring/module-to-integer-lattice embedding identities and determinant/volume relations.
- Build tiny exhaustive test oracles for the module variant and compare two independently implemented references.
- Only then compare AKSI's classical embedding/search with the theorem's quantum algorithm. They may solve different tasks under different assumptions.
- Port small foundational identities to Lean 4 first; do not copy theorem statements and call them proved.

## Falsification criteria

The proposed correspondence is rejected or narrowed if any of the following occurs:

- AKSI's ring multiplication or module action disagrees with the upstream definition.
- A claimed reduction fails on a finite exact counterexample.
- The parameter mapping changes the secret/error distribution or the success condition.
- A claimed runtime omits an oracle cost, input-size term, or dependence on rank/degree.
- A Lean theorem only proves a weaker/different proposition than the corresponding paper statement.

## Current conclusion

**Proved here:** only the source snapshot and the structural distinction stated above, based on the pinned upstream material and AKSI's documented current architecture.

**Not proved here:** equivalence of algorithms, a new attack, a break of ML-KEM/ML-DSA, or any novel theorem about general LWE.

Next deliverable: a line-by-line formal correspondence table for the Module-LWE definitions and the first theorem, followed by a minimal negacyclic-ring implementation and exact test vectors in AKSI.

## Closer reading of the Module-LWE proof path

The first theorem is not just a bare statement copied into Lean. The source path is:

- `PaperDefs/P01/Cases.lean`: minimal theorem statement.
- `proof/QL/Minimal/Secret.lean`: defines `ReturnsSecrets`; proves a single program returns the secrets for all admissible keys at a good matrix, then bounds the fraction of bad matrices.
- `proof/QL/Minimal/ModuleLWE.lean`: derives the stated Module-LWE guarantee from `exists_returnsSecrets`; the proof checks the relation between the public sample, the negacyclic module product and the bounded secret/error pair.
- `proof/QL/P01/Main/ModuleLWE.lean`: defines the input interpretation and the lattice-list-decoding/key-filtering program.
- `proof/QLStatement/P01/Keys/ModuleLWE.lean` and `proof/QL/P01/Witness/ModuleLWE.lean`: key/sample predicates and the explicit witness-side statement.

A particularly important distinction: the Lean theorem quantifies over matrices (A) except for a stated small fraction; for those good matrices it guarantees success on every admissible bounded key/sample covered by the formal predicate. It is not a claim that every matrix is solved, nor that the algorithm works at practical standardized parameter sizes.

The proof's geometric route is based on module-lattice decoding/listing and a normalized-minimum-determinant condition (`GoodMatrix` in the upstream source). It is not the AKSI Kannan-embedding + classical LLL pipeline. That is a concrete algorithmic difference, not merely a different programming language.

## First AKSI module-ring prototype

AKSI now has an original, integer-only implementation of:
- coefficientwise ring addition, negation and subtraction;
- negacyclic multiplication using (X^n=-1);
- matrix-vector multiplication over the ring;
- generation of samples (b=A s+e pmod q).

A separate scratch execution of the same arithmetic checked:
- (X^2=-1) for degree 2;
- associativity and distributivity exhaustively for all degree-2 ring elements at (q=3) (729 triples);
- associativity exhaustively for degree 1 at (q=5) (125 triples);
- one explicit matrix/module sample equation with signed error coefficients.

This is a finite test of the arithmetic implementation, not a proof for all (n,q). The committed unittest file has not yet been run in GitHub CI, and no module-LWE recovery or lattice embedding has been implemented yet.

## Exact module q-ary lattice transfer (AKSI result)

AKSI now expands each negacyclic ring multiplication into an integer matrix \(\widehat A\). With (m) sample polynomials, (d) secret polynomials and ring degree (n), the expanded matrix has shape (mn\times dn). The implemented row basis is

\[
B=\begin{pmatrix}qI_{mn}&0\\ \widehat A^{\mathsf T}&I_{dn}\end{pmatrix}.
\]

For row coefficients \((z,u)\in\mathbb Z^{mn}\times\mathbb Z^{dn}\), the lattice vector is
\[
(z,u)B=(qz+u\widehat A^{\mathsf T},u).
\]
Because the public sample satisfies \(b=A s+e\pmod q\), the integer vector
\[
z=(b-e-\widehat A s)/q
\]
exists coefficientwise. Therefore \((b-e,s)\in\Lambda_q(\widehat A)\), and its difference from target \((b,0)\) is \((-e,s)\). In the Kannan extension with final row \(((b,0),M)\), the coefficient vector \((z,s,-1)\) gives exactly \((-e,s,-M)\).

The determinant follows from block triangularity:
\[
\det B=q^{mn},\qquad \det B_{\rm Kannan}=M q^{mn}.
\]

**Status:** these are exact algebraic identities for the stated row/column convention. The Python implementation checks the identities with integer arithmetic on fixtures and tests the negacyclic expansion against direct ring multiplication. The determinant formula follows mathematically from the block-triangular basis; the current tests check the constructed block shape and the reported determinant value, but do not yet include a separate generic determinant verifier.

**What this does not prove:** that the embedded vector is shortest, unique, inside a chosen coefficient box, found by LLL, or useful against a cryptographic parameter set. No recovery algorithm for Module-LWE has been added.

## Exact scope of the upstream key predicate

The upstream key is not defined by an arbitrary named probability distribution. In `proof/QLStatement/P01/Keys/ModuleLWE.lean`, `IsKey` means both:
1. the ring equation (b\equiv As+e\pmod q) in (R=\mathbb Z[X]/(X^n+1)); and
2. the explicit norm inequality
\[
C^2\,\operatorname{keyNormSq}(s,e)^{D+m}<q^{2m},
\]
where `keyNormSq` is the sum of squares of all integer coefficients of the (D) secret polynomials and (m) error polynomials.

Thus the guarantee is for all keys satisfying this deterministic norm predicate, not for arbitrary unbounded secrets/errors. The simplified square-rank theorem in `Cases.lean` further chooses (C=5^D), requires sufficiently large powers-of-two degree, and states its own modulus range and exceptional-matrix fraction. This distinction must be preserved in every comparison with AKSI's small-secret toy distribution.
