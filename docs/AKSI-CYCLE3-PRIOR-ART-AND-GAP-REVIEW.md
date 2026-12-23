# AKSI Cycle 3 — prior-art and research-gap review

Date: 2026-12-23  
Status: preliminary literature map, not a novelty claim.

## 1. Closest established lines of work

| Area | Established work | What it already covers | Consequence for AKSI |
|---|---|---|---|
| Retrieval-augmented generation and citation quality | ALCE (Gao et al., EMNLP 2023): https://aclanthology.org/2023.emnlp-main.398/ | End-to-end retrieval, generated answers with citations, and evaluation of correctness/citation quality. | Retrieval + answer + source links is not novel by itself. |
| Atomic factuality evaluation | FActScore (Min et al., EMNLP 2023): https://aclanthology.org/2023.emnlp-main.741/ | Decomposes long-form output into atomic facts and checks support against knowledge sources. | Claim decomposition and source-backed factual scoring already have substantial prior art. |
| Citation faithfulness | Wallat et al. (2024): https://arxiv.org/abs/2412.18004 | Distinguishes citation correctness from whether the model actually relied on the cited source; identifies post-rationalization. | A passport listing sources is not enough; AKSI eventually needs evidence-to-claim attribution and a test for post-hoc citation. |
| RAG attribution analysis | MIRAGE (Qi et al., 2024): https://arxiv.org/abs/2406.13663 | Uses model-internal signals to attribute answer tokens to retrieved documents. | Source presence and true contribution are distinct. |
| Attribution bias | Abolghasemi et al., Findings ACL 2025: https://aclanthology.org/2025.findings-acl.1087/ | Studies sensitivity and bias in RAG attribution. | AKSI must test source-author and metadata bias, not just lexical relevance. |
| Risk governance | NIST AI RMF and Generative AI Profile: https://www.nist.gov/itl/ai-risk-management-framework and https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence | Lifecycle risk management, measurement, documentation, and governance. | Transparent uncertainty and audit trails align with established governance practices; they are not unique scientific contributions. |
| LLM + Lean proof assistance | Lean Copilot (PMLR 2025): https://proceedings.mlr.press/v288/song25a.html | Integrates language models with Lean to suggest proof steps, premises, and completions. | Combining a model with a proof assistant is established. |
| Agentic theorem proving | APOLLO (NeurIPS 2025): https://papers.nips.cc/paper_files/paper/2025/hash/3b77109ad4dd4ba82d07cacd4b24207e-Abstract-Conference.html; Ax-Prover (2025/2026): https://arxiv.org/abs/2510.12787; OpenProver (2026): https://arxiv.org/abs/2607.09217 | Modular planner/worker/verifier and agentic Lean proof workflows. | Multi-agent proof orchestration and feedback from Lean are not novel by themselves. |

## 2. What AKSI currently demonstrably has

- A browser answer route with explicit local, semantic, calculator, web-evidence, and abstention routes.
- Web retrieval through `AKSI_INTERNET.gather`.
- Candidate preparation with lexical overlap explicitly labelled as neither probability nor entailment.
- Human evidence assessment that requires an exact quote contained in the retained passage, an HTTP(S) URL, reviewer identity, and timestamp.
- An Evidence Passport whose canonical SHA-256 digest detects modification of the exported record.
- A formal Lean model of selected DFS operational properties, with termination and full Python refinement still open.

These are implementation facts, not evidence that the whole architecture is novel or that the system can automatically fact-check arbitrary claims.

## 3. Current gaps

1. **Atomic claim extraction:** free-form answers are not yet reliably decomposed into atomic propositions with stable identifiers.
2. **Evidence attribution:** retrieved sources are not yet mapped to individual claims at sentence/span level.
3. **Citation faithfulness:** the current passport records observed source references; it does not prove that a generator relied on each cited source.
4. **Source quality:** authority, independence, date, primary/secondary status, and conflicts are not automatically adjudicated.
5. **Causal reasoning:** a lexical match cannot distinguish correlation, temporal order, mechanism, and causal identification.
6. **Reviewer calibration:** reviewer agreement, disagreement resolution, and provenance of reviewer identity are not yet measured.
7. **Replay and signatures:** SHA-256 provides record integrity only relative to the stored digest. It does not authenticate the issuer or protect against an attacker who can replace both record and digest. Signed, externally anchored receipts need separate trust policy.
8. **Formal bridge:** no theorem yet connects the full browser request pipeline to a formal evidence/decision semantics.
9. **Evaluation:** no public benchmark, gold annotations, baseline comparison, ablations, or measured false-support/false-abstention rates have been produced for AKSI.

## 4. Plausible research question — not yet a novelty claim

Can an answer system maintain a machine-checkable chain from each atomic claim to retrieved passages, reviewer decisions, source provenance, and a tamper-evident receipt, while formally specifying when it must abstain?

To support a contribution claim, AKSI would need:
- a precise formal data model and threat model;
- comparison against ALCE, FActScore, and citation-faithfulness baselines;
- a dataset with independent human annotations;
- measurable improvements or a clearly new formal guarantee;
- reproducible code and exact artifact versions;
- an ablation showing which component causes the improvement.

Until then, the responsible description is: **an integration prototype exploring evidence provenance, explicit human review, and verifiable answer records**.
