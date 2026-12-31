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
- Harmonic functions of finite Markov chains and the connection to martingales are standard; a finite-state reference gives (Ph=h) and ℓ([h(X_{t+1})\mid X_t]=h(X_t)): https://quantecon.github.io/book-networks.mystmd/ch-mcs/
- For finite Markov chains, hitting probabilities solve a harmonic/Dirichlet equation on non-boundary states: https://people.math.wisc.edu/~roch/mdp/roch-mdp-chap3.pdf
- Mathlib provides Markov kernels and the `IsMarkovKernel` interface: https://leanprover-community.github.io/mathlib_docs/probability/kernel/basic.html
- Lean's probability-kernel design is described in the Mathlib community documentation: https://leanprover-community.github.io/blog/posts/basic-probability-in-mathlib/

This is **not** a claim that AKSI discovered martingales, harmonic functions, Markov chains, or a new theorem. The initial classification is **engineering validation / rediscovery of a known mathematical structure**. A novelty claim is prohibited unless a later, specific result survives a literature review and independent expert review.

A separate candidate considered and not selected for T18 is deterministic number-conserving cellular automata. That area has established characterizations (Boccara & Fukś, 1998: https://arxiv.org/abs/adap-org/9712003), probabilistic extensions (Fukś, 2004: https://arxiv.org/abs/nlin/0305051), and an existing Lean formalization of bounded grids and computable cellular automata (Silváši & Tomášek, 2020: https://doi.org/10.1016/j.scico.2020.102471). It would be a legitimate alternative research area, but it is less attractive as the first stochastic-semantic transfer and has direct overlap with published Lean CA work.

## 3. Mathematical model (proposed)

Use a finite state space (S=\mathrm{Fin}(n)), with (n\ge 2), and an exact rational transition matrix
(P:S\to S\to\mathbb Q).

Required kernel premises:
1. (P(i,j)\ge 0) for every pair (i,j);
2. each row sums exactly to one: (\sum_jP(i,j)=1).

A candidate observable is (h:S\to\mathbb Q). Its harmonicity certificate is:
[
\forall i\in S,\quad h(i)=\sum_{j\in S}P(i,j)h(j).
]

For a probability distribution (\mu:S\to\mathbb Q), define one-step propagation by
[
(\mu P)(j)=\sum_{i\in S}\mu(i)P(i,j).
]
The proof target is exact expectation preservation:
[
\sum_j(\mu P)(j)h(j)=\sum_i\mu(i)h(i).
]
Then prove the corresponding (k)-step statement by induction over repeated propagation, provided the kernel and harmonicity premises hold.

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
- row-stochasticity witness or data to check every row sum;
- boundary-state declarations and exact boundary values;
- candidate rational observable vector;
- exact residual for every harmonic equation (required to be zero);
- solver metadata: algorithm/version, input hash, output hash, seed commitment where applicable;
- no unverified claim that the candidate is unique or is a hitting probability.

Lean must independently check:
1. matrix dimensions and canonical indexing;
2. non-negativity and exact row sums;
3. boundary constraints;
4. every harmonic equation;
5. expectation preservation for arbitrary rational initial distributions;
6. finite-step expectation preservation by induction.

The Lean theorem must consume the parsed certificate values, not a hard-coded expected vector or a copied answer. A strict parser must reject duplicate JSON keys, BOM, invalid UTF-8, malformed rationals, zero denominators, out-of-range indices, missing states and extra/unrecognized schema fields unless explicitly versioned.

## 6. Independence and sealed holdout

Separate the roles and files:
- **generator:** creates the finite Markov instance and keeps holdout seed/data inaccessible to discovery;
- **discovery:** sees only the training instance and emits candidate + certificate;
- **independent evaluator:** separate implementation; verifies the candidate by recomputing all exact equations from the original transition matrix, without importing the discovery solver;
- **Lean checker:** checks the emitted certificate and theorem independently of the discovery code.

The holdout must be generated after the candidate artifact is fixed. Publish a commitment before evaluation; reveal the seed and exact holdout after evaluation for replay. Do not describe a same-repository evaluator as an external independent audit.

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

**Not yet accepted:** a concrete graph fixture, a unique solution witness, any code, Lean theorem, experiment result, or scientific novelty claim.

**Next safe action:** construct and independently solve two or more small candidate kernels by hand/exact arithmetic; verify that the nonconstant Dirichlet solution is unique; then freeze the first training/holdout protocol before implementation.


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
