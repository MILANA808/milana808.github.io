# T18 — finite stochastic transition systems and harmonic observables

**Status:** design gate only; no implementation, theorem, experiment, or novelty claim has been accepted.  
**Design branch:** `aksi/t18-markov-harmonic-design-2026-12-31`  
**Base:** `2b157eb5fce7c3149031e18a53884dbc7e8707f4`

## 1. Why this family

T17 studies deterministic adjacent swaps on a fixed three-element list. T14 studies deterministic Petri-net marking updates with a conditional weighted-conservation premise. T18 should change the semantics, not merely the shape of the state.

Candidate family: **finite stochastic transition systems**, represented by rational Markov kernels. A state does not have one deterministic successor; it has a probability distribution over successors. The target property is therefore not pathwise equality of a quantity. It is a harmonic-observable equation: the conditional expected next value equals the current value.

This is a materially different proof obligation from T14/T17:
- deterministic preservation: (I(s')=I(s)) for each allowed step;
- stochastic harmonicity: (h(s)=\sum_{s'}P(s,s')h(s')), an expectation over possible successors.

The distinction must remain explicit in code, certificates, UI and scientific claims.

## 2. Prior-art review and classification

The mathematical ingredients are established:
- Harmonic functions of finite Markov chains and the connection to martingales are standard; a finite-state reference gives the harmonic equation (Ph=h) and the conditional-expectation identity (E[h(X_{t+1}) | X_t] = h(X_t)): https://quantecon.github.io/book-networks.mystmd/ch-mcs/
- For finite Markov chains, hitting probabilities solve a harmonic/Dirichlet equation on non-boundary states: https://people.math.wisc.edu/~roch/mdp/roch-mdp-chap3.pdf
- Mathlib 4 provides measure-valued Markov kernels and the `IsMarkovKernel` interface: https://leanprover-community.github.io/mathlib4_docs/Mathlib/Probability/Kernel/Defs.html
- For this first exact finite experiment, a rational matrix on `Fin n` is a deliberately smaller algebraic model; importing the full measure-theoretic kernel API is optional and must not be confused with having formalized stochastic processes.
- Lean's probability-kernel design is described in the Mathlib community documentation: https://leanprover-community.github.io/blog/posts/basic-probability-in-mathlib/

This is **not** a claim that AKSI discovered martingales, harmonic functions, Markov chains, or a new theorem. The initial classification is **engineering validation / rediscovery of a known mathematical structure**. A novelty claim is prohibited unless a later, specific result survives a literature review and independent expert review.

A separate candidate considered and not selected for T18 is deterministic number-conserving cellular automata. That area has established characterizations (Boccara & Fukś, 1998: https://arxiv.org/abs/adap-org/9712003), probabilistic extensions (Fukś, 2004: https://arxiv.org/abs/nlin/0305051), and an existing Lean formalization of bounded grids and computable cellular automata (Silváši & Tomášek, 2020: https://doi.org/10.1016/j.scico.2020.102471). It would be a legitimate alternative research area, but it is less attractive as the first stochastic-semantic transfer and has direct overlap with published Lean CA work.

## 3. Mathematical model (proposed)

Use a finite state space (S=\mathrm{Fin}(n)), with (n\ge 3), and an exact rational transition matrix
(P:S\to S\to\mathbb Q).

Required kernel premises:
1. (P(i,j)\ge 0) for every pair (i,j);
2. each row sums exactly to one: (\sum_jP(i,j)=1).

A candidate observable is (h:S\to\mathbb Q). Its harmonicity certificate is:
[
\forall i\in S,\quad h(i)=\sum_{j\in S}P(i,j)h(j).
]

For a probability distribution (\mu:S\to\mathbb Q), require (\mu(i)\ge0) and (\sum_i\mu(i)=1). Define one-step propagation by
[
(\mu P)(j)=\sum_{i\in S}\mu(i)P(i,j).
]
Row-stochasticity and non-negativity of (P) imply that (\mu P) is again a probability distribution. The precise proof target is:
[
\sum_j(\mu P)(j)h(j)=\sum_i\mu(i)h(i),
]
for every probability distribution (\mu), assuming (Ph=h). The finite-sum proof is by rearranging the sums and applying the harmonic equation at each state. Then prove the corresponding (k)-step statement by induction over repeated propagation.

The algebraic identity itself does not need probability normalization or non-negativity; those premises are required only for the probability-distribution interpretation. Keep a separate general finite-weight lemma if useful, rather than hiding the distinction.

**Important boundary:** this finite algebraic theorem is an exact expected-value identity. It is not yet a construction of a probability space, a filtration, or a full measure-theoretic martingale theorem. Do not call it a fully formalized stochastic-process martingale until those objects and the conditional-expectation theorem are actually formalized. Likewise, do not identify (h) with a boundary hitting probability without separately proving the required absorption/reachability assumptions and the Dirichlet uniqueness/representation theorem.

## 4. Discovery task (proposed fixture)

Use a small finite directed weighted graph with:
- at least two absorbing boundary states (A_0,A_1);
- transient interior states;
- exact rational outgoing probabilities;
- boundary values (h(A_0)=0), (h(A_1)=1).

The discovery process receives the transition matrix and boundary constraints, then solves the exact rational harmonic equations for interior values. It may use exact Gaussian elimination / fraction arithmetic. The system must report rank, consistency and whether the solution is unique under the supplied boundary constraints. It must not silently choose an arbitrary solution when uniqueness is absent.

This is a finite instance-discovery exercise, not a claim of discovering a general Markov-chain algorithm. The first public fixture should be small enough for exhaustive exact checking and readable certificates. Holdout fixtures should use new graph topologies and fresh rational transition weights generated only after the discovery artifact is committed.

## 5. Runtime-to-Lean certificate contract

The certificate should contain:
- schema/version and canonical state ordering;
- exact rational transition matrix (numerator/denominator pairs; no floats);
- the transition matrix itself; the evaluator and Lean checker recompute every row sum exactly (no solver-supplied row-sum assertion is trusted);
- boundary-state declarations and exact boundary values;
- candidate rational observable vector;
- no solver-supplied residual or residual boolean; the evaluator and Lean checker recompute every harmonic equation from the matrix and observable; any residual shown in diagnostics is non-authoritative;
- if and only if uniqueness is claimed: an exact inverse witness for the transient matrix (I-Q), where Q is the interior-to-interior block; schema v1 accepts this two-sided inverse witness and no determinant-only substitute;
- no solver/run metadata in the mathematical certificate; keep algorithm/version, input/output hashes, and seed commitment in the separately versioned experiment manifest;
- no unverified claim that the candidate is unique or is a hitting probability.

Lean must independently check:
1. matrix dimensions and canonical indexing;
2. non-negativity and exact row sums;
3. boundary constraints;
4. every harmonic equation;
5. preservation of probability-distribution normalization and non-negativity under (\mu P);
6. expectation preservation for arbitrary rational initial distributions;
7. finite-step expectation preservation by induction;
8. if uniqueness is claimed, independently verify the inverse witness for (I-Q) and derive uniqueness from it.

The Lean theorem must consume the parsed certificate values, not a hard-coded expected vector or a copied answer. A strict parser must reject duplicate JSON keys, BOM, invalid UTF-8, malformed rationals, zero denominators, out-of-range indices, missing states and extra/unrecognized schema fields unless explicitly versioned.

For schema v1, object-member order is intentionally restricted to the decoded-key sequence specified in `research/T18_CERTIFICATE_SCHEMA_V1.md` §10: root `schema`, `schema_version`, `state_count`, `transition`, `boundary`, `observable`, `uniqueness`; boundary objects `state`, `value`; uniqueness object `claimed`, then `inverse_of_i_minus_q` only when claimed. The parser rejects any out-of-order member with a distinct order error. Duplicate detection uses decoded keys before order validation, including escaped-equivalent names. Tests must exercise every adjacent member swap at each object level. This is a schema-level order restriction, not a claim that arbitrary JSON objects are ordered.

## 6. Independence and sealed holdout

Separate the roles and files:
- **generator:** creates the finite Markov instance and keeps holdout seed/data inaccessible to discovery;
- **discovery:** sees only the training instance and emits candidate + certificate;
- **independent evaluator:** separate implementation; verifies the candidate by recomputing all exact equations from the original transition matrix, without importing the discovery solver;
- **Lean checker:** checks the emitted certificate and theorem independently of the discovery code.

The holdout evaluates a **committed discovery algorithm/artifact**, not a fixed candidate vector against an unrelated new kernel. Before holdout generation, commit the executable/source artifact, its immutable revision and a cryptographic hash, together with the declared input/output contract and resource budget. Only after that commit may a separate custodian generate holdout instances from a fresh seed, retain both seed and reference solutions outside the discovery process, and publish a commitment to the seed/data. The frozen discovery artifact receives each instance but never the seed or reference solution; it must produce and freeze its output artifact/hash before the independent evaluator receives the reference answer. Only after outputs are fixed may the custodian reveal seed and instances for deterministic replay. Record artifact, instance, output, evaluator versions, resource limits, commitment and reveal in the experiment manifest. If no separate custodian and enforceable access separation exist, label the run **non-blind**; same-repository folders, process conventions, or a public seed are not a sealed holdout. Public fixtures A/B/C are permanently excluded. This is a proposed protocol, not evidence that a holdout has run.

Negative and mutation controls:
- alter one transition probability so a row no longer sums to one;
- alter probabilities while preserving row sum but breaking harmonicity;
- mutate one candidate value;
- mutate a boundary value;
- provide a constant candidate when nonconstant boundary constraints are required;
- corrupt rational encoding, duplicate a JSON key, or permute state order without updating the certificate.

Every invalid control must be rejected for the intended reason, not merely by a generic parse failure.

## 7. Baselines and falsification

Compare against:
- exact rational Gaussian elimination on the same equations;
- a trivial constant-observable baseline (must fail the nonconstant boundary task);
- an independent evaluator using a different code path/library;
- small exhaustive kernels where all candidate vectors can be checked.

Falsifiers include any nonzero exact residual, non-stochastic row, disagreement between discovery and independent evaluator, certificate accepted after a mutation, mismatch between runtime certificate and Lean values, or failure of deterministic replay.

No performance superiority claim is permitted without a predeclared benchmark protocol, equal budgets, repeated runs and raw results.

## 8. Acceptance gates before implementation

Do not start implementation until:
1. a precise finite-kernel and distribution-propagation definition is agreed internally;
2. the target theorem and its assumptions are written without ambiguity;
3. the first fixture has a unique nonconstant rational solution, or the task is redesigned;
4. the exact proof boundary is distinguished from full measure-theoretic martingale and hitting-probability claims;
5. the discovery/evaluator/Lean trust boundaries and holdout isolation are specified;
6. prior-art comparison is recorded, including the existing Mathlib kernel abstractions;
7. repository inventory confirms no parallel Markov/harmonic implementation exists.

Implementation acceptance later requires all relevant checks on one exact SHA: `lake build --wfail`, LeanChecker, full and theorem-specific axiom audits under the repository allowlist, placeholder scan, parser/certificate tests, negative and mutation controls, independent evaluator, sealed holdout replay, and all required workflows. A skipped conditional job is reported as skipped, not passed. Python/UI tests are not mathematical proof.

## 9. Current decision

**Selected for further design:** finite rational Markov kernels with harmonic observables and exact expected-value preservation.

**Verified at design level:** public development fixtures A and B have nonconstant rational harmonic solutions and nonzero exact determinants for their transient Dirichlet matrices. A third branching-topology fixture is added below as an additional public arithmetic check. These are not sealed holdouts and are not Lean theorems.

**Not yet accepted:** any runtime implementation, Lean theorem, sealed experiment, external replication, full martingale formalization, hitting-probability theorem, or scientific novelty claim.

**Next safe action:** obtain an independent review of the schema/design and establish a genuinely separate holdout custodian with enforceable isolation. Keep the schema proposed and do not freeze it or begin parser/evaluator/Lean implementation until those gates are satisfied. Only then freeze the reviewed contract, commit the discovery artifact, and generate fresh holdout instances through the separate custodian. Do not reuse public fixtures A/B/C as holdout.


## 10. Preliminary exact fixtures (public design examples, not holdout)

Two small instances were checked with exact rational arithmetic to ensure the proposed target is non-vacuous and has a unique nonconstant solution under the stated boundary values. These examples are public and must **not** be reused as sealed holdout data.

### Fixture A — four states

State order is (0,1,2,3). States 0 and 3 are absorbing with values 0 and 1. The nonzero transition probabilities are:
- (P(0,0)=1), (P(3,3)=1);
- (P(1,0)=1/3), (P(1,2)=2/3);
- (P(2,1)=1/4), (P(2,3)=3/4).

The candidate is (h=(0,3/5,9/10,1)). All four rows sum to one and exact multiplication gives (Ph=h). On transient states, (I-Q) has determinant (5/6\ne0), so the two interior values are uniquely determined by the boundary values.

### Fixture B — five states

State order is (0,1,2,3,4). States 0 and 4 are absorbing with values 0 and 1. The nonzero transition probabilities are:
- (P(0,0)=1), (P(4,4)=1);
- (P(1,0)=1/2), (P(1,2)=1/2);
- (P(2,1)=1/3), (P(2,3)=2/3);
- (P(3,2)=1/4), (P(3,4)=3/4).

The candidate is (h=(0,3/8,3/4,15/16,1)). All five rows sum to one and exact multiplication gives (Ph=h). The transient matrix (I-Q) has determinant (2/3\ne0), so the interior solution is unique.

These checks validate only the arithmetic of the two displayed finite fixtures. They do not constitute a Lean proof, a sealed holdout, an independent external replication, a general solver-completeness result, or a hitting-probability theorem. The two examples are development fixtures and must be excluded from future blind evaluation.


## 11. Preliminary exact fixture C — branching topology (public development example)

This third fixture is public development data, not a blind holdout. It tests a topology different from the two path-shaped examples above: one transient state branches to two other transient states, which can return to the branch state or reach either absorbing boundary.

State order is (0,1,2,3,4). States 0 and 4 are absorbing with values 0 and 1. The nonzero transition probabilities are:
- (P(0,0)=1), (P(4,4)=1);
- (P(1,0)=1/3), (P(1,2)=1/3), (P(1,3)=1/3);
- (P(2,1)=1/2), (P(2,4)=1/2);
- (P(3,1)=1/4), (P(3,4)=3/4).

The candidate is (h=(0,5/9,7/9,8/9,1)). Every row sums exactly to one and (Ph=h) exactly. For the transient block Q on states (1,2,3), (det(I-Q)=3/4\ne0), so the interior solution is unique for the fixed boundary values.

This is an exact rational arithmetic check only. It is neither a Lean proof nor a sealed holdout, and it must remain excluded from blind evaluation.
