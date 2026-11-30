# AKSI Machine Hermeneutics — Research Program 0.1

**Status:** HYPOTHESIS / DESIGN SPECIFICATION  
**Version:** 0.1  
**Created:** 2026-11-30  
**Scope:** Human understanding of machine-generated scientific and technical artifacts  
**Relationship:** Companion research layer to AKSI Decision Integrity and AKSI Reality / Discovery Engine

## 1. Executive definition

Machine hermeneutics is proposed here as the disciplined process of turning machine-generated scientific or technical artifacts into human-understandable, inspectable mental models.

It is not merely a natural-language explanation generator. A useful explanation must help a person:
1. identify what the artifact claims or does;
2. understand the mechanism and assumptions;
3. distinguish evidence from interpretation;
4. identify limitations and failure modes;
5. predict behavior in new or counterfactual situations;
6. decide what can safely be trusted, used, modified, or rejected.

The term is used as a proposed research direction inspired by a speculative 2033 scenario. This document does not claim that machine hermeneutics is already an established scientific discipline or that the fictional scenario is a forecast.

## 2. Research problem

As machine systems produce increasingly complex proofs, algorithms, models, materials, designs, and experimental apparatus, the cost of human comprehension may become a bottleneck.

A machine may produce an artifact faster than a human can understand it. Merely exposing source code, a proof trace, a model card, or a fluent explanation does not guarantee that a human has acquired a correct mental model.

The research question is:

**Can we systematically reduce the time and effort required for a human to build a correct, useful, and appropriately calibrated mental model of a machine-generated artifact, without hiding material complexity or overstating certainty?**

## 3. Core hypotheses

### H1 — Layered explanation improves comprehension

For a fixed artifact and audience, a structured explanation that connects purpose, mechanism, assumptions, evidence, limitations, and examples will improve comprehension over an unstructured text explanation.

### H2 — Interactive and multimodal representations improve transfer

A combination of text, diagrams, executable examples, simulations, spatial or tactile representations (where appropriate), and guided questions may improve a person's ability to apply the concept to unfamiliar cases.

This is an empirical hypothesis. Spatial or architectural metaphors must not be assumed to help every domain or every learner.

### H3 — Teach-back and prediction reveal understanding better than self-reported confidence

A user who can explain the mechanism, predict outputs for new inputs, identify a counterexample, and state limitations provides stronger evidence of understanding than a user who merely reports that an explanation was clear.

### H4 — Human understanding can be measured as a multidimensional outcome

Time-to-Human-Understandable-Explanation (TTHUE) can be operationalized, but elapsed time alone is insufficient. It must be paired with correctness, transfer, retention, calibration, and error detection.

### H5 — Comprehension records can become auditable evidence

A structured comprehension record can capture which concepts were explained, which tests the learner passed, which uncertainties remain, and which claims were independently verified. Such a record does not prove a person's internal mental state; it records observable assessment outcomes.

## 4. Distinctions that must remain explicit

| Concept | Question answered | What it does not establish |
|---|---|---|
| Explanation | Can a mechanism be described? | That the description is correct or understood |
| Interpretability | Can relevant internal or external behavior be inspected? | That a human has a correct mental model |
| Formal verification | Does a formal claim follow under stated assumptions? | That the system is useful or safe in every context |
| Empirical validation | Does observed behavior meet a test criterion? | Universal correctness outside tested conditions |
| Human comprehension | Can a person explain, predict, and transfer the concept? | That the artifact itself is true or safe |
| Authorization | Is use permitted under policy and risk controls? | That the user understands every internal detail |

Understanding, correctness, verification, and authorization are separate gates.

## 5. AKSI Machine Hermeneutics pipeline

Proposed pipeline:

Machine artifact → artifact inventory → claim decomposition → evidence and provenance map → mechanism model → audience model → explanation representations → teach-back → prediction and counterexample tests → comprehension assessment → human decision

### Stage 1 — Artifact inventory

Accept artifacts such as:
- mathematical proofs and proof-assistant projects;
- source code, algorithms, and compiler outputs;
- scientific papers and datasets;
- trained models and evaluation reports;
- circuit, material, and instrument designs;
- experiment protocols and observed results.

Capture the exact version, hash, creator/runtime where known, dependencies, input data, and provenance.

### Stage 2 — Claim decomposition

Split the artifact into atomic claims:
- intended purpose;
- claimed capability;
- mechanism;
- assumptions;
- dependencies;
- empirical claims;
- formal claims;
- safety-relevant claims;
- known limitations.

Each claim receives a type and verification status. Do not mix a measured result with a theoretical guarantee.

### Stage 3 — Evidence graph

Represent relationships among claims, assumptions, source passages, datasets, code, tests, proofs, and counterexamples as a typed graph.

Possible edge types:
- supports;
- contradicts;
- assumes;
- implements;
- tests;
- derives-from;
- bounded-by;
- supersedes.

A source link is not automatically supporting evidence. The system must identify the exact proposition the source supports.

### Stage 4 — Mechanism model

Build the most faithful model that is practical for the artifact:
- mathematical definitions and derivations;
- control-flow and data-flow graphs;
- state-transition systems;
- causal diagrams where causal assumptions are justified;
- interactive simulations;
- minimal executable examples;
- physical or spatial models where they preserve relevant structure.

Every simplification must be labelled. The system must expose where the analogy breaks.

### Stage 5 — Audience and prerequisite model

Estimate the knowledge prerequisites required for a target explanation. Ask for the target level only when necessary; otherwise offer a default explanation and make prerequisites visible.

Possible levels:
- introductory;
- practitioner;
- domain expert;
- formal/mathematical.

Do not infer a person's intelligence from speed, vocabulary, or a single quiz.

### Stage 6 — Explanation generation

Generate multiple linked representations:
1. one-sentence purpose;
2. plain-language overview;
3. precise technical description;
4. diagram or graph;
5. worked example;
6. executable or interactive demonstration;
7. assumptions and limitations;
8. failure modes and counterexamples;
9. links to primary evidence;
10. questions that test understanding.

The simplified explanation must remain consistent with the formal or technical artifact.

### Stage 7 — Teach-back and prediction

Ask the learner to:
- explain the mechanism in their own words;
- predict behavior for a new input;
- identify what changes if an assumption is removed;
- identify a plausible failure case;
- distinguish what is proven from what is merely observed.

Score answers against a transparent rubric. Permit "I don't know" and preserve uncertainty.

### Stage 8 — Comprehension report

Produce a report containing:
- concepts covered;
- prerequisite gaps;
- assessment tasks;
- correctness by concept;
- prediction accuracy;
- counterexample detection;
- transfer performance;
- remaining uncertainty;
- source and artifact versions;
- assessor and rubric version.

Do not claim to measure an internal mental state directly.

## 6. Operationalizing TTHUE

Define TTHUE as the elapsed active learning time from the start of exposure to an artifact until a learner reaches a preregistered comprehension threshold.

A candidate threshold must include all of:
- minimum mechanism explanation score;
- minimum novel-case prediction score;
- minimum assumptions/limitations score;
- minimum counterexample or failure-mode score.

Report TTHUE together with:
- comprehension accuracy;
- transfer score;
- retention after a delay;
- confidence calibration;
- error-detection rate;
- completion/dropout rate.

Do not optimize TTHUE alone. A shorter explanation that creates confident misunderstanding is a regression.

### Experimental design

For each artifact:
1. Recruit participants with documented relevant prerequisites.
2. Randomly assign participants to explanation conditions.
3. Keep the underlying artifact and assessment difficulty fixed.
4. Compare plain text, layered text, diagram-supported, interactive, and (where relevant) spatial representations.
5. Blind-score teach-back and prediction tasks where feasible.
6. Measure immediate and delayed retention.
7. Report confidence intervals, missing data, and subgroup limitations.
8. Replicate with a second artifact and a second participant group.

Use a preregistered protocol and publish negative results.

## 7. Didactic architecture: physical spaces as one interface, not a requirement

The speculative story imagines buildings that embody machine-generated concepts. AKSI should treat this as one possible interface modality, not as a scientific fact or a necessary product direction.

A didactic environment could be:
- a 2D interactive map;
- a 3D spatial environment;
- an AR/VR experience;
- a physical exhibit;
- a tactile model;
- a sequence of simulations;
- a conventional text-and-diagram interface.

Evaluate whether spatial mapping improves learning for the target concept. For example, a physical flow model may help explain fluid dynamics, while a high-dimensional abstract proof may be distorted by a literal architectural analogy.

Accessibility, cognitive load, motion sensitivity, cost, and alternative non-spatial representations must be considered.

## 8. Integration with the other AKSI research pillars

### Decision Integrity

DecisionPacket should record:
- which artifact was interpreted;
- which claims were extracted;
- which sources and proofs were consulted;
- which explanation version was shown;
- which comprehension assessments were completed;
- what uncertainty remained;
- who authorized the next action.

A comprehension record must not be represented as proof that the underlying decision is correct.

### Reality / Discovery Engine

The discovery process should produce a hermeneutic package for every significant machine-generated result:
- artifact;
- claim set;
- evidence graph;
- mechanism model;
- explanation bundle;
- assessment protocol;
- limitations;
- reproducibility instructions.

The explanation process may expose missing assumptions or contradictions and thereby generate new research questions.

### AKSI Knowledge and Memory

Store versioned links between artifacts, explanations, claims, evidence, assessments, and corrections. Preserve the difference between original source material and AKSI-generated interpretation.

## 9. Technical implementation proposal

Build incrementally, reusing existing AKSI modules where their behavior is verified.

Suggested logical modules:
- artifact-registry: immutable artifact identity and provenance references;
- claim-decomposer: candidate atomic claims with human review;
- evidence-graph: typed claim/evidence relationships;
- mechanism-model: diagrams, state models, and executable examples;
- audience-profile: declared prerequisites and explanation preferences;
- explanation-builder: linked multi-level representations;
- teachback-assessor: rubric-based assessment;
- prediction-lab: novel input and counterfactual tasks;
- comprehension-report: transparent assessment report;
- hermeneutic-verifier: consistency checks between explanation and source artifact.

These are proposed boundaries, not claims that these modules already exist.

## 10. Minimum viable experiment

Select one small, independently verifiable artifact, preferably:
- a short Lean theorem with a machine-checkable proof; or
- a deterministic algorithm with a complete test suite.

Create:
1. a plain-language explanation;
2. a layered explanation with diagram;
3. a worked example;
4. a counterexample;
5. a teach-back rubric;
6. a novel-case prediction task;
7. a delayed-retention check.

Compare two explanation conditions with a small pilot. Treat the pilot as feasibility evidence, not definitive proof. Publish the protocol, anonymized aggregate results, rubric, artifact hash, and limitations.

## 11. Safety and governance

For high-impact artifacts, comprehension is not the sole authorization condition. Require independent technical validation, risk analysis, domain expert review, and explicit human authorization.

Never use a beautiful explanation to conceal:
- weak evidence;
- untested assumptions;
- uncertainty;
- missing provenance;
- contradictory results;
- dangerous capabilities.

Do not require every person to understand every low-level implementation detail. Define risk-proportionate understanding: users need enough understanding for their role and the consequences of the action.

## 12. Acceptance criteria for version 0.1

The research prototype is accepted only when:
- one artifact is registered with stable identity and provenance;
- claims are decomposed and linked to source evidence;
- at least two explanation formats are produced;
- simplifications and analogy limits are disclosed;
- teach-back and novel-case prediction are assessed;
- TTHUE is measured alongside correctness and transfer;
- the report distinguishes verified facts, observations, hypotheses, and unknowns;
- a second person can reproduce the assessment from published instructions.

## 13. Falsification and failure conditions

The hypotheses must be revised or rejected if:
- layered explanations do not improve comprehension over a fair baseline;
- spatial or multimodal formats increase cognitive load without improving transfer;
- learners become more confident but less accurate;
- assessment scores fail to predict performance on novel cases;
- explanation generation systematically omits important assumptions;
- the process is too expensive or slow for practical use.

## 14. Research references and prior art to review

This program must be compared with established work rather than presented as wholly unprecedented. Review and cite primary sources for:
- hermeneutics and philosophy of understanding;
- human-computer interaction and cognitive load;
- explainable AI and interpretable machine learning;
- interactive theorem proving and proof visualization;
- scientific visualization and embodied cognition;
- intelligent tutoring systems and formative assessment;
- model cards, datasheets for datasets, and software provenance;
- human factors and safety cases.

Potential starting points include:
- Donald Schön, The Reflective Practitioner (1983);
- John Sweller, work on cognitive load theory;
- George A. Miller, "The Magical Number Seven, Plus or Minus Two" (1956), with modern caveats;
- Ribeiro, Singh, and Guestrin, "Why Should I Trust You?" (LIME, 2016);
- Doshi-Velez and Kim, "Towards A Rigorous Science of Interpretable Machine Learning" (2017);
- Mitchell et al., "Model Cards for Model Reporting" (2019);
- Gebru et al., "Datasheets for Datasets" (2021).

Verify bibliographic details and relevance before treating this list as a literature review.

## 15. Final research statement

AKSI Machine Hermeneutics aims to make machine-generated knowledge not merely visible, but learnable, inspectable, criticizable, and usable by people.

Its success is not measured by how impressive an explanation looks. It is measured by whether people can accurately explain the mechanism, predict new cases, identify limitations, and make appropriately informed decisions.

**Core principle: a machine discovery is not ready for responsible human use merely because it has been generated or explained; it must be validated, understood to a risk-appropriate level, and governed.**
