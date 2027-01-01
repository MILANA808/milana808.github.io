# AKSI: global research-frontier scan — 2027-01-01

**Status:** focused, source-linked frontier scan; not an exhaustive systematic review and not a novelty clearance.
**Purpose:** identify research directions for AKSI that survive comparison with current work in automated conjecturing, invariant synthesis, formal verification, and autonomous scientific discovery.
**Decision:** do not claim novelty for a generic agent loop, CEGIS, trace-based invariant mining, proof certificates, Lean verification, or scenario-based protocol proofs. Investigate a narrowly defined composition gap before implementation.

## 1. Scope and method

Searches were run on 2027-01-01 across arXiv, PMLR/ICML, Springer/CAV, PLDI, ScienceDirect/Automatica, PLOS, GitHub primary repositories, and research-group pages. Search themes:

- automated conjecturing and theorem finding;
- inductive and quantitative invariant synthesis;
- probabilistic model checking and proof certificates;
- semantic invariants across environments;
- bisimulation, trace mining, and scenario-based verification;
- AI-driven formal proof discovery;
- end-to-end autonomous scientific discovery and evidence quality.

Primary-source abstracts, publisher pages, paper full text where accessible, repository documentation, and benchmark pages were prioritized. This is a targeted scan, not a systematic review: no exhaustive Scopus/Web of Science/OpenAlex export, citation graph, all-language coverage, or paywalled full-text audit was performed. Search results can miss relevant work. A novelty claim would require a preregistered systematic search and expert review.

## 2. Research frontier: findings that directly constrain AKSI claims

### 2.1 Automated conjecturing and theorem finding is an established field

Zhang & Tan, *Automated Conjecturing and Theorem Finding: A Survey* (2026), distinguishes symbolic methods (top-down lemma discovery, bottom-up theory exploration, symbolic enumeration) from data-driven methods (statistical analogy, neural/LLM methods, discovery from experimental data). It also treats interestingness and evaluation as central issues.

Source: https://www.sciopen.com/article/10.1007/s11390-026-6040-0

**Implication:** a general claim that AKSI generates hypotheses and tries to prove them is not, by itself, a novel contribution.

### 2.2 Invariant synthesis and counterexample-guided refinement have strong prior art

- *Bisimulation Learning* (Abate, Giacobbe, Schnitzer, 2024): learn a state classifier and ranking functions from samples, validate generalization with SMT, add counterexamples, and iterate in a CEGIS loop. https://arxiv.org/abs/2405.15723
- *Towards neural-network-guided program synthesis and verification* (2025): NeuGuS extracts integer logical formulas from trained network weights and biases. https://link.springer.com/article/10.1007/s10703-024-00468-9
- *Inductive First-Order Formula Synthesis by ASP: A Case Study in Invariant Inference* (2026): orthogonal slices and incremental pruning for first-order invariant synthesis; reports acceleration of distributed-system invariant inference. https://arxiv.org/abs/2601.03854
- *Automated loop invariant inference through learning-guided program structure analysis* (PLOS ONE, 2026): combines program structure, control flow, data dependence, learning-derived templates, SMT constraints, and formal validation. https://doi.org/10.1371/journal.pone.0360726

**Implication:** AKSI's T13 finite trace-to-candidate loop is a useful prototype, but it does not establish a new invariant-synthesis method. T13.3's path/stack identities are representation-level properties, not semantic scientific laws.

### 2.3 Probabilistic certificates and supermartingale methods are already mature

- Chatterjee et al., *Fixed Point Certificates for Reachability and Expected Rewards in MDPs* (TACAS 2025): certificates for arbitrary finite MDPs, soundness formalized in Isabelle/HOL, verified checker, integration with Storm. https://arxiv.org/abs/2501.11467
- Abate, Giacobbe & Roy, *Quantitative Supermartingale Certificates* (CAV 2025): quantitative certificates for reachability, safety, reach-avoid, stability, costs/rewards, and temporal specifications. https://link.springer.com/chapter/10.1007/978-3-031-98679-6_1
- Rickard, Abate & Margellos, *Data-driven certificate synthesis* (Automatica, March 2026): learns certificates from trajectories and derives PAC-style generalization guarantees using compression/scenario methods. https://doi.org/10.1016/j.automatica.2025.112798
- Kura, Unno & Tsukada, *Supermartingales for Unique Fixed Points* (PLDI 2026): ranking-supermartingale witnesses for uniqueness of fixed points and lower-bound verification. https://pldi26.sigplan.org/details/pldi-2026-papers/105/Supermartingales-for-Unique-Fixed-Points-A-Unified-Approach-to-Lower-Bound-Verificat

**Implication:** T18's finite Markov-chain harmonic equations and certificate/checker framing overlap established mathematical and formal-verification work. T18 must not be presented as a scientific breakthrough without a genuinely distinct theorem, algorithmic advantage, or application result.

### 2.4 Cross-environment invariant-function learning exists

Gui, Li & Ji, *Discovering Physics Laws of Dynamical Systems via Invariant Function Learning* (ICML 2025), uses causal analysis and a neural architecture to separate intrinsic dynamics from environment-specific mechanisms, including environments whose functional forms differ. https://proceedings.mlr.press/v267/gui25a.html

Zou et al., *Analytical Lyapunov Function Discovery: An RL-based Generative Approach* (ICML 2025), generates symbolic Lyapunov candidates and uses falsification plus formal verification. https://proceedings.mlr.press/v267/zou25a.html

**Implication:** merely claiming that a learned relation persists under multiple representations or environments is not novel. T13.4 only tests three finite encodings of one dataset; it is not equivalent to discovering an invariant law across interventions or environments.

### 2.5 Distributed protocol verification has moved especially quickly in 2026

- Yao et al., *DistAI: Data-Driven Automated Invariant Learning for Distributed Protocols* (OSDI 2021): simulates protocols at different instance sizes, mines strongest sample-consistent invariants, and uses an SMT prover plus counterexample-guided weakening; it reports 13 protocols. https://www.usenix.org/conference/osdi21/presentation/yao
- Zhang et al., *Basilisk: Using Provenance Invariants to Automate Proofs of Undecidable Protocols* (OSDI 2025): statically derives provenance invariants via atomic sharding and proves safety for 16 protocols. https://www.usenix.org/conference/osdi25/presentation/zhang-tony
- Cao et al., *IC3Syn: Synthesizing Inductive Invariants for Distributed Protocols via IC3 and Large Language Models* (2026; SOSP 2026): combines IC3 with LLM protocol reasoning, reports candidate invariants for 29 protocols and proves them inductive for unbounded protocols in TLAPS. https://arxiv.org/abs/2605.24619
- Mora et al., *Message Chains for Distributed System Verification* (OOPSLA 2023): message-chain structure helps verification and supports mining meaningful specifications from execution examples. https://doi.org/10.1145/3622876
- Ang, Pîrlea & Mathur, *Scenario Proofs for Verification of Distributed Protocols* (submitted 11 Oct 2026): formal scenarios describe representative causal histories and phases; coverage and semi-commutation establish that all feasible executions are represented; correctness is proved over representative executions. https://arxiv.org/abs/2610.15408
- Feng et al., *Efficient Multi-modal Verification of Distributed Protocols* (submitted 14 Dec 2026): Veil/Lean combines dynamic validation, SMT, interactive proofs, abstraction round-trips, automated refinement proofs, and temporal liveness reasoning; it reports 3 previously unknown violations and extensive protocol verification. https://arxiv.org/abs/2612.22330
- Feng et al., *Certified Program Synthesis with a Multi-Modal Verifier* (2026): staged validation, automated proof, and interactive Lean proof in one pipeline. https://arxiv.org/abs/2604.16584

**Implication:** data-driven trace mining, invariant learning, provenance-based invariant generation, IC3/LLM synthesis, dynamic testing + SMT + Lean, abstraction/refinement, and scenario proofs are all established. The proposed scenario-synthesis composition is therefore not a safe novelty claim; it is only a possible engineering experiment whose exact delta must survive an artifact-level comparison with DistAI, Basilisk, IC3Syn, Message Chains, Scenario Proofs, and Veil.

### 2.6 Research-level Lean proof discovery is now benchmarked

- *Formal Conjectures* (2026 paper): the paper's initial snapshot had 2,615 Lean statements, including 1,029 open research conjectures; it provides frozen evaluation subsets and emphasizes human review of formalization fidelity. https://arxiv.org/abs/2605.13171
- The live project page, checked 2027-01-01, reports a growing corpus of 7,040 statements, 2,864 open, 4,176 solved, and 2,614 formally proved. It includes subject areas such as probability and stochastic processes. These live counts are not the same snapshot as the paper's initial counts. https://google-deepmind.github.io/formal-conjectures/
- Tsoukalas et al., *Advancing Mathematics Research with AI-Driven Formal Proof Search* (2026): AlphaProof Nexus reports 9/353 open Erdős problems solved, 44/492 OEIS conjectures proved, and other research outcomes; it uses LLM agents and Lean verification. https://arxiv.org/abs/2605.22763

**Implication:** proof-producing mathematical discovery is a real frontier with public zero-contamination evaluation, not a hypothetical future goal. AKSI should eventually measure itself on an established benchmark or produce an externally scrutinized theorem, not only on self-generated toy data.

### 2.7 The wider AI-science field warns against self-certifying research loops

- Kramer et al., *Automated Scientific Discovery: From Equation Discovery to Autonomous Discovery Systems* (2026 review): surveys equation discovery, symbolic regression, and closed-loop systems. https://link.springer.com/article/10.1007/s10994-025-06955-2
- *Unifying AI-assisted scientific discovery around exploration, hypothesis generation, and testing* (2026): identifies the transition from hypothesis to executable test and feedback as a persistent bottleneck. https://www.sciencedirect.com/science/article/pii/S2666389926001698
- *Workflow Closure Is Not Scientific Closure in Auto-Research Systems* (2026): warns that internal workflow completion, self-evaluation, and publication-shaped artifacts do not replace independent epistemic control. https://www.alphaxiv.org/en/abs/2605.26200
- *Large Language Model Agents for Autonomous Scientific Research: A Lifecycle Survey of Methods, Systems, Benchmarks, and Risks* (2026): reports uneven maturity and emphasizes reliability, reproduction, and external validation. https://www.mdpi.com/3043-0097/1/2/8

**Implication:** a closed internal AKSI loop is engineering progress, not independent scientific validation. Failed hypotheses, negative results, provenance, and external critique must be first-class outputs.

## 3. What the current AKSI evidence actually establishes

### T13.3
The previously audited sealed run demonstrates a finite internally isolated experiment with separate discovery and evaluator stages, a post-discovery holdout, and exact integer checks. The surviving relations are explainable by DFS representation (path length, stack frames, frame indices). One candidate was rejected on holdout. This is evidence that the experimental pipeline can preserve a hypothesis/evaluation boundary; it is not evidence of a new mathematical law.

Known limits:
- internal GitHub Actions isolation is not third-party custody;
- the original training artifact expired, so the exact full run cannot currently be replayed from that artifact;
- finite holdout success is not a universal proof;
- no external replication is established.

### T13.4
Three finite encodings of the same dataset produced matching canonical candidate subspaces, and a semantic mutation produced a counterexample. This is a useful metamorphic test, not a general representation-invariance theorem.

### T18
T18's finite rational Markov-chain design overlaps existing work on harmonic functions, probabilistic model checking, fixed-point certificates, and formalized DTMC/MDP verification. It remains a Draft design proposal; it has no implemented bounded parser, independent evaluator, Lean theorem, independent human review, or T18 holdout execution.

## 4. Best next route for a genuine mathematical result

### Primary route: solve or refute one open research conjecture in a public Lean benchmark

The most defensible next step is not to invent another generic invariant-learning architecture. It is to attempt a precisely sourced, genuinely open mathematical problem with a zero-contamination evaluation path.

The live Formal Conjectures corpus reports 7,040 statements, 2,864 open and 186 in probability theory/stochastic processes at access time. Its 2026 paper describes frozen benchmark subsets and a process for auditing formalization fidelity. The corpus is growing, so counts must be frozen with a specific commit/tag before any experiment.

**Proposed pilot:**

1. Select one open conjecture in probability/stochastic processes from a frozen Formal Conjectures tag, not from an unpinned live page.
2. Read the original paper/problem source and every nonstandard Lean definition. Audit quantifiers, assumptions, domains, edge cases, and whether the Lean statement really matches the published mathematical question.
3. Record the exact repository tag/commit, Lean toolchain, Mathlib version, theorem statement, and dependency closure.
4. Establish a baseline: existing proof search, Mathlib lemmas, known variants, and whether the problem has been solved informally or elsewhere since formalization.
5. Attempt a proof and, separately, search for counterexamples to the statement. A failed proof is not evidence that the conjecture is false.
6. If a proof is found, require Lean kernel acceptance, axiom audit, no sorry/admit, and a proof that compiles from a clean checkout. If a disproof is found, produce a concrete counterexample and formal proof of failure.
7. Ask a domain mathematician to review the original-source correspondence and the mathematical argument. A kernel-checked proof of a misformalized statement is not a solution to the intended problem.
8. Publish the exact problem, source correspondence, proof/disproof, full build logs, commit hashes, and limitations.

**Success gate:** one previously unresolved, correctly formalized research conjecture is proved or refuted; the Lean kernel accepts the result; independent mathematical review confirms the intended statement. If only a known theorem is formalized, classify it as formalization work, not new discovery.

This route does not claim that AKSI has invented a new theorem-proving algorithm. It gives AKSI a fair opportunity to make a real mathematical contribution.

### Secondary engineering hypothesis: proof-carrying scenario synthesis from traces

A possible systems-research question remains: can a system infer compact causal-history scenarios from raw concurrent-protocol traces and prove their coverage modulo semi-commutation, reusing that behavioral characterization across multiple properties?

However, this composition must first be compared at artifact and algorithm level against:
- DistAI (sample-driven invariant learning and counterexample-guided refinement);
- Basilisk (automatically derived provenance invariants);
- IC3Syn/I3DP (neuro-symbolic invariant inference for 29 protocols);
- Message Chains (trace-based specification mining);
- Scenario Proofs (formal coverage and semi-commutation);
- Veil (multi-modal Lean/SMT/model-checking and refinement proofs).

The sources inspected do not by themselves prove that this exact composition is already implemented, but they make the space crowded. Treat it as a hypothesis only. Do not start implementation until those artifacts and papers are compared line by line.

## 6. Decision and guardrails

1. Do not claim novelty for the generic AKSI agent loop, finite trace mining, CEGIS, certificates, or Lean checking.
2. Do not resume T18 implementation or merge PR #549 on the basis of this literature scan.
3. Do not treat T13.3/T13.4 as mathematical discovery.
4. Prioritize a source-audited, frozen open mathematical conjecture from Formal Conjectures as the next route to a genuine theorem/disproof; do not select one until its original source, formalization, known status, and benchmark version are checked.
5. Keep proof search, counterexample search, formalization audit, and independent mathematical review as separate evidence gates.
6. Treat automatic scenario synthesis as a secondary hypothesis only; prior art in DistAI, Basilisk, IC3Syn, Message Chains, Scenario Proofs, and Veil makes the space highly crowded.
7. No paid external model is required for the proposed core. A model may suggest candidates, but only deterministic checkers and Lean proofs decide acceptance.
8. Keep fact, hypothesis, failed attempt, and proven theorem separate in the diary.
9. This report is not peer reviewed and is not an exhaustive systematic review.

## 7. Source register

1. Zhang & Tan (2026), Automated Conjecturing and Theorem Finding: A Survey — https://www.sciopen.com/article/10.1007/s11390-026-6040-0
2. Yao et al. (2021), DistAI — https://www.usenix.org/conference/osdi21/presentation/yao
3. Zhang et al. (2025), Basilisk — https://www.usenix.org/conference/osdi25/presentation/zhang-tony
4. Cao et al. (2026), IC3Syn — https://arxiv.org/abs/2605.24619
5. Abate et al. (2024), Bisimulation Learning — https://arxiv.org/abs/2405.15723
6. Kobayashi et al. (2025), NeuGuS — https://link.springer.com/article/10.1007/s10703-024-00468-9
7. Yang, Pîrlea & Sergey (2026), First-Order Formula Synthesis by ASP — https://arxiv.org/abs/2601.03854
8. Chatterjee et al. (2025), Fixed Point Certificates — https://arxiv.org/abs/2501.11467
9. Abate et al. (2025), Quantitative Supermartingale Certificates — https://link.springer.com/chapter/10.1007/978-3-031-98679-6_1
10. Rickard et al. (2026), Data-driven certificate synthesis — https://doi.org/10.1016/j.automatica.2025.112798
11. Kura et al. (2026), Supermartingales for Unique Fixed Points — https://pldi26.sigplan.org/details/pldi-2026-papers/105/Supermartingales-for-Unique-Fixed-Points-A-Unified-Approach-to-Lower-Bound-Verificat
12. Gui et al. (2025), Invariant Function Learning — https://proceedings.mlr.press/v267/gui25a.html
13. Zou et al. (2025), Analytical Lyapunov Function Discovery — https://proceedings.mlr.press/v267/zou25a.html
14. Mora et al. (2023), Message Chains — https://doi.org/10.1145/3622876
15. Ang et al. (2026), Scenario Proofs — https://arxiv.org/abs/2610.15408
16. Feng et al. (2026), Efficient Multi-modal Verification of Distributed Protocols — https://arxiv.org/abs/2612.22330
17. Feng et al. (2026), Certified Program Synthesis with a Multi-Modal Verifier — https://arxiv.org/abs/2604.16584
18. Firsching et al. (2026), Formal Conjectures — https://arxiv.org/abs/2605.13171
19. Formal Conjectures live corpus — https://google-deepmind.github.io/formal-conjectures/
20. Tsoukalas et al. (2026), AI-Driven Formal Proof Search — https://arxiv.org/abs/2605.22763
21. Kramer et al. (2026), Automated Scientific Discovery review — https://link.springer.com/article/10.1007/s10994-025-06955-2
22. Unifying AI-assisted scientific discovery (2026) — https://www.sciencedirect.com/science/article/pii/S2666389926001698
23. Workflow Closure Is Not Scientific Closure (2026) — https://www.alphaxiv.org/en/abs/2605.26200
24. Lifecycle Survey of Autonomous Scientific Research (2026) — https://www.mdpi.com/3043-0097/1/2/8
