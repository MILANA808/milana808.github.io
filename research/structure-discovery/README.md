# AKSI Structure Discovery — Ω prototype 0.1

**Status:** executable research prototype; discovers exact linear and bounded-degree polynomial candidate relations from finite samples. Not a new mathematical theorem and not yet a Lean-verified discovery pipeline.

## Research question

Can a small, deterministic system infer candidate algebraic invariants from finite observations, then actively challenge those candidates with new structures?

This prototype implements a deliberately narrow slice:

1. receive integer-valued feature vectors for generated finite structures;
2. compute the exact rational nullspace of the observation matrix using exact rational RREF arithmetic backed by reduced JavaScript `BigInt` fractions;
3. emit primitive integer coefficient vectors (c) proposing homogeneous relations (c \cdot x = 0);
4. validate candidates on a separate, larger finite domain;
5. return a concrete counterexample and nonzero residual when a candidate fails;
6. export a finite-observation certificate and verify it with a separately packaged checker (`verify-certificate.js`) that recomputes every residual using BigInt arithmetic;
7. expand original integer features into all monomials up to a caller-selected degree (currently capped at 6), then run the same exact nullspace discovery to propose polynomial identities.

The input feature map is supplied by the experiment. The polynomial extension automatically enumerates monomial combinations, but it does **not** infer arbitrary mathematical concepts, invent semantic feature maps, or prove universal statements.

## Reproducible experiments

Run:

```sh
node --test research/structure-discovery/*.test.cjs
```

| Family | Discovery observations | Independent finite validation | Candidate relation |
|---|---:|---:|---|
| Simple undirected graphs | all 8 graphs on 3 labelled vertices | all 64 graphs on 4 labelled vertices | degree-sum − 2 × edge-count = 0 |
| Loop-free directed graphs | 48 of 64 graphs on 3 labelled vertices | all 4,096 graphs on 4 labelled vertices | outdegree-sum = indegree-sum = arc-count |
| Set partitions | all 23 partitions across carrier sizes 1–4 | all 52 partitions of a 5-element carrier | sum of block sizes − carrier size = 0 |
| Polynomial sequence experiment | six points (x, x²), x = 0…5 | five unseen points, x = 6…10 | y − x² = 0 (degree ≤ 2 candidate language) |

A deliberately false graph candidate, degree-sum − edge-count = 0, is rejected. The returned counterexample has one edge, degree sum 2, edge count 1, and residual 1.

These are rediscoveries of elementary conservation identities. Their role is to test the discovery/validation mechanism across three data families, not to claim new mathematics.

## What is and is not established

- **Established by executable tests:** the implementation returns the stated nullspace basis on the included training samples; the separate verifier rejects malformed encodings, unsupported degrees, duplicate terms, and altered coefficients; the listed candidates pass the explicitly enumerated validation domains; the false candidate is rejected with a concrete witness; a counterexample-guided loop adds a failed witness and recomputes candidates; an empty candidate space is not reported as success.
- **Not established:** universal validity for all finite sizes; completeness of the candidate language; uniqueness or mathematical importance of a candidate; proof of any conjecture; ability to infer useful feature maps autonomously. The polynomial experiment validates on five unseen values but remains finite evidence.
- **Important limitation:** finite validation is evidence, not proof. A relation may hold on every tested object and fail at a larger size.
- **Arithmetic limitation:** feature inputs must be safe JavaScript integers or BigInts. The enumeration helpers are intentionally bounded by bit-mask representation and are only used at the small sizes in these tests.

## Prior art and novelty boundary

This direction is related to established theory-exploration and conjecture-generation systems:

- QuickSpec generates equational conjectures by interleaving term generation and random testing: https://arxiv.org/abs/2109.03721
- IsaCoSy synthesizes conjectures over recursively defined datatypes, filters them with counterexample checking, and passes candidates to an inductive prover: https://www.research.ed.ac.uk/en/publications/isacosy-synthesis-of-inductive-theorems/
- Hipster connects theory exploration to Isabelle/HOL theorem proving: https://research.chalmers.se/en/publication/252360
- FunSearch searches program space with an evaluator and has reported mathematical constructions in extremal combinatorics: https://www.nature.com/articles/s41586-023-06924-6

Therefore, **automatic conjecture generation plus counterexample checking is not novel in itself**. The current AKSI artifact is a small exact-arithmetic implementation of one restricted invariant language, paired with a separate finite-certificate checker. Any novelty claim would require a substantially stronger capability, systematic comparison against prior systems, and an independently useful new result.

## Next research gates

1. Expand beyond monomial-polynomial identities to structured algebraic expressions, inequalities, and relational invariants.
2. Make feature extraction itself declarative and typed, with provenance for every observation.
3. Formalize the rational nullspace certificate and the refinement step in Lean 4.
4. Connect finite observations to universal proof obligations; never promote finite validation to a theorem.
5. Benchmark candidate quality, false-positive rate, search cost, and generalization against QuickSpec-style and symbolic baselines.
6. Extend the counterexample oracle beyond bounded exhaustive domains, while retaining explicit resource limits and a clear UNKNOWN outcome when search is incomplete.

## Provenance

The code has no third-party runtime dependencies. The exact test command and generated finite domains are committed alongside the implementation. CI status is reported separately from this document and must be checked at the tested commit SHA.


## Lean formalization milestone

The formal project at research/lattice-lab/formal now includes AksiLatticeFormal.StructureCertificate. It models integer polynomial terms, exact evaluation over integer observation rows, certificate well-formedness, and a Boolean checker. The central theorem states that an accepted certificate is well-formed and its polynomial evaluates to zero on every observation explicitly listed in that certificate.

**Scope boundary:** the abstract theorem in this module is finite-observation soundness only. The T4 extension now parses actual JSON into this model, but does not prove equivalence of all JavaScript and Lean parsing behaviors, nor does it establish a polynomial identity outside the listed observations. The Lean structural predicate checks nonempty, unique feature names and rejects names consisting only of ASCII space/tab/newline/carriage-return characters. The Lean model also enforces that the declared maximum degree equals the actual maximum term degree. Exact-head CI is required before describing a particular revision as verified.


## T4 — cross-language JSON certificate verification

The T4 branch adds a Lean 4 JSON parser for the concrete
`aksi.finite-polynomial-invariant/v2` payload. It reads `schema`,
`scope`, `featureNames`, `maxDegree`, `terms` (including
`coefficient` and `featurePowers`), and `observations`. Coefficients and
observation values are encoded as canonical decimal strings and decoded to
Lean `Int`, so their arithmetic is arbitrary precision. Exponents and the
declared maximum degree are parsed as natural-number JSON values and the
structural predicate caps total degree at six.

The parser returns a subtype carrying the Lean `WellFormed` proof. The
JSON-level checker rejects parse/schema failures and reuses the formal
finite-observation checker. The theorem
`checkFinitePolynomialCertificateJson_sound` states that every accepted
JSON payload parses to a well-formed certificate and its polynomial vanishes
on every observation listed in that payload.

Shared fixture files under `fixtures/` are read by both the Node.js tests and
a Lean executable (`lake exe aksiCertificateFixtures`). Ten fixtures cover
valid certificates, noncanonical integer text, malformed coefficient text,
coefficient tampering, feature-dimension mismatch, nonzero residual, the
maximum supported degree six, rejection of degree seven, duplicate JSON
object keys, and decimal-form degree tokens. The last two deliberately expose
current parser-language differences: JavaScript JSON.parse accepts a duplicate
key (using the last value) and Number.isSafeInteger accepts 2.0, while Lean's
JSON parser rejects duplicate keys and getNat? requires an integer-form token.
CI asserts these differing outcomes rather than pretending the validators are
equivalent.

**Important boundary:** this parser proves soundness for its own decoded
representation; it does not yet prove that every payload accepted by the
JavaScript verifier is accepted by Lean, or vice versa. Lean's JSON parser
requires integer-valued JSON number tokens for `maxDegree` and
`featurePowers`; JavaScript's `Number.isSafeInteger` also accepts some
equivalent decimal/exponent spellings. A future schema-equivalence theorem
must either normalize those encodings or narrow both validators to the same
canonical JSON language. Unknown extra object properties are currently
ignored by both implementations. The checker remains finite-observation-only:
it does not prove a universal polynomial identity or the correctness of the
candidate-discovery algorithm.
