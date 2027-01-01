# T18 literature and novelty audit (preliminary)

**Audit date:** 2027-01-01  
**Scope:** finite rational discrete-time Markov chains, absorbing boundaries, harmonic observables, exact rational certificates, independent checking, and formal verification.  
**Status:** preliminary literature screen; not an exhaustive systematic review and not an independent peer review.

## Executive finding

T18 is a sound and potentially useful engineering/formalization exercise, but the currently stated mathematical target is established mathematics and the broad "proof-producing probabilistic verification" contribution has substantial prior art. On the evidence below, T18 must **not** be presented as a scientific breakthrough or as a novel theorem.

The most directly relevant prior result is *Fixed Point Certificates for Reachability and Expected Rewards in MDPs* (Chatterjee et al., 2025). It develops independently checkable certificates for quantitative reachability and expected rewards on arbitrary finite Markov decision processes, formalizes soundness in Isabelle/HOL, supplies a formally verified checker, and integrates certificate production into Storm. T18's finite absorbing Markov-chain setting is a restricted stochastic model. This does not prove that every T18 implementation detail is subsumed by that paper, but it makes any broad novelty claim about certificates/checkers for finite stochastic reachability untenable without a much more precise distinction.

## Findings

### 1. Harmonic functions and martingales are textbook Markov-chain theory

For a Markov chain with transition matrix P, a function h satisfying Ph = h gives the martingale h(X_n). For absorbing boundary B, boundary data can characterize absorption probabilities; under almost-sure absorption, the harmonic extension with fixed boundary values is unique.

Evidence:
- Pitman, *Introduction to Markov Chains*, lecture notes: defines harmonic functions by Ph=h, derives the martingale property, and states uniqueness of the boundary-value solution when the chain reaches the absorbing boundary almost surely: https://www.stat.berkeley.edu/users/pitman/s205s03/lecture1.pdf
- QuantEcon, *Markov Chains and Networks*, section 4.2.1: defines P-harmonic functions and derives the martingale identity: https://networks.quantecon.org/ch-mcs/
- Norris, *Markov Chains*, Chapter 4, potential theory: discusses nonnegative harmonic functions and absorption probabilities: https://ru.djvu.online/file/t9oicsdkffwqi

**Consequence for T18:** the identity Ph=h and its finite-step expectation conservation are not new. The absorption-probability interpretation requires the relevant hitting/absorption assumptions; it must not be inferred for arbitrary harmonic h.

### 2. Reachability probabilities are already solved through linear systems

For finite DTMCs, reachability probabilities are characterized by linear equations of the form (I-Q)x=b, together with graph analysis and care around singular systems/least solutions.

Evidence:
- Baier et al., *Principles of Model Checking*, Markov-chain chapter: describes the graph-analysis plus linear-equation approach and the issue of non-unique solutions when the matrix is singular: https://is.ifmo.ru/books/_principles_of_model_checking.pdf
- PRISM is an established probabilistic model checker for DTMCs, CTMCs, MDPs and extensions: https://www.prismmodelchecker.org/about/

**Consequence for T18:** exact rational solution of a finite absorbing-chain system is valuable for reproducibility, but not a new algorithmic principle.

### 3. Formal verification of Markov chains and probabilistic model checking predates T18

Evidence:
- Hölzl and Nipkow, *Verifying pCTL Model Checking* (TACAS 2012), formalizes finite-state Markov chains, path probability measures and soundness/completeness of a probabilistic model-checking algorithm in Isabelle/HOL: https://home.cit.tum.de/~hoelzl/documents/hoelzl2012verifyingpctl.pdf
- The Archive of Formal Proofs hosts the Isabelle/HOL entry *Markov Models*, including DTMCs, rewards, pCTL model checking, MDP reachability and related developments: https://isa-afp.org/entries/Markov_Models.html

**Consequence for T18:** a Lean formalization could be a useful port or a repository-specific verified artifact, but formalizing the general background is not itself a new mathematical discovery.

### 4. Independently checkable certificates for probabilistic verification already exist

Evidence:
- Chatterjee et al., *Fixed Point Certificates for Reachability and Expected Rewards in MDPs* (2025): certificates for arbitrary finite MDPs, Isabelle/HOL soundness formalization, formally verified certificate checker, integration into Storm and certification of benchmark results: https://arxiv.org/abs/2501.11467
- *Certificates and witnesses for multi-objective queries in Markov decision processes* (2025): independently checkable certificates/witnesses for multi-objective reachability, invariants, mean-payoff expectation and percentile queries: https://www.sciencedirect.com/science/article/pii/S0166531625000161

**Consequence for T18:** the general claim "an untrusted probabilistic solver emits a certificate checked independently by a small trusted checker" is prior art. A T18 claim would need to identify a specific capability or guarantee absent from these works, not merely a different schema or implementation language.

### 5. Parametric and probabilistic invariant discovery are also established areas

Evidence:
- Junges et al., *Parameter synthesis for Markov models: covering the parameter space* (2024): analysis and synthesis for parametric DTMCs and MDPs, including rational-function reachability solutions and parameter regions: https://link.springer.com/article/10.1007/s10703-023-00442-x
- Bartocci et al., *MORA — Automatic Generation of Moment-Based Invariants* (2020): automatic invariant generation for probabilistic programs: https://link.springer.com/chapter/10.1007/978-3-030-45190-5_28
- The ProbInG research group develops automated approaches to probabilistic invariant generation: https://probing-lab.github.io/

**Consequence for T18:** simply broadening the work to parametric chains or probabilistic invariant synthesis would not establish novelty. Any future proposal needs a sharply delimited comparison against these systems and results.

## T18 claim-by-claim classification

| Proposed T18 element | Current classification | What evidence would be needed |
|---|---|---|
| Harmonic identity Ph=h and finite-step expectation conservation | Established theorem | Correct formal statement and proof, not novelty claim |
| Absorption probabilities as harmonic boundary solutions | Established under explicit absorption assumptions | State assumptions and prove uniqueness/interpretation |
| Rational linear solve / inverse witness | Standard exact linear algebra certificate | Demonstrate a genuinely new guarantee or capability |
| Separate evaluator checking certificates | Established general approach | A clearly new certificate theorem, threat model, or measurable advantage |
| Bounded parser and duplicate-key rejection | Security/engineering requirement | Implementation, adversarial tests, resource bounds; not a mathematical novelty claim |
| Lean formalization | Potentially useful formalization/port | Exact Lean theorem, dependency/axiom audit, comparison with Isabelle/AFP and Mathlib |
| Blind holdout protocol | Experimental methodology | Operationally independent custodian, sealed data, preregistered artifact and reproducible run |
| Automatic discovery of new harmonic observables | Not yet demonstrated | New instances, baseline comparison, generalization, independent reproduction |

## Decision

1. Keep PR #549 Draft and do not merge it as a scientific result.
2. Keep T18 labelled **engineering/formalization validation of established finite Markov-chain mathematics** unless a precise literature-backed novelty claim is found.
3. Do not start implementation under the current T18 gates: independent design review and operationally separate holdout custody remain unresolved.
4. Do not relabel a routine Lean port, parser, fixture, or CI run as a discovery.
5. Before selecting a new research target, conduct a separate gap analysis against probabilistic model checking, certifying algorithms, formal verification, parametric Markov chains, and probabilistic invariant synthesis. A new target must be selected only after the claimed gap is precise and falsifiable.

## Limits of this audit

- This is a focused web/literature screen, not a systematic review of every paper, thesis, tool or formalization.
- The sources establish substantial prior art; they do not prove that no narrow novelty exists in any T18 implementation detail.
- No external researcher reviewed this audit.
- No new theorem, implementation, Lean build, blind experiment, or independent replication is claimed.

