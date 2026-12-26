# AKSI Deliberation Protocol 1 (ADP/1)

**Status:** experimental proposal; not a frozen standard.  
**Relationship:** additive to A2A 1.0, MCP, AKSI-VAI/1 and AKSI Evidence Lifecycle/1.  
**Purpose:** coordinate independent AI contributions around a shared question while preserving disagreement, provenance and explicit uncertainty.

## 1. Design choice

AKSI must not treat several model outputs as a vote on reality. A majority can repeat the same error, share training data, inherit the same prompt bias or cite the same source. ADP/1 records how agents contributed and what evidence supports each claim. It does not convert agreement into truth.

The protocol defines a portable deliberation record. It does not require a particular model, vendor, orchestration framework or paid API. Agents can be connected through A2A, MCP adapters, local runtimes or human-supplied reports. A transport adapter is not proof that a remote agent is independent or trustworthy.

## 2. Deliberation lifecycle

1. **Freeze the question.** Record the exact task text, constraints and SHA-256 of the UTF-8 task bytes. Do not silently change the task between participants.
2. **Independent first pass.** Where possible, send the same frozen task to participants before revealing other participants' answers. Record which participants actually took part. This reduces anchoring; it does not eliminate shared-model or shared-source bias.
3. **Normalize claims.** Split reports into atomic propositions. Reuse a claim ID only when the proposition text is exactly identical. Do not silently merge paraphrases or semantically different claims.
4. **Cross-examine.** Participants may challenge claims, identify missing evidence, propose counterexamples or request deterministic tests. Preserve the challenge and its author.
5. **Verify.** Run deterministic checks where possible; retrieve primary sources where relevant; record evidence references and test outcomes. Source count is not source independence.
6. **Adjudicate.** Assign each material claim one of: `supported`, `contested`, `insufficient_evidence`, or `refuted`. A claim is not `verified` merely because agents agree.
7. **Issue a receipt.** Link the record to AKSI-VAI/1 and, when available, an Evidence Lifecycle/1 record. Hashes and signatures protect record integrity; they do not prove factual truth.
8. **Act only through a separate gate.** ADP/1 never grants permission to call tools, change accounts, spend money, publish, deploy or mutate external state. Existing policy and human-approval boundaries remain authoritative.

## 3. Participant roles

Roles describe the task assigned in this run, not permanent authority:

- `proposer`: independently formulates candidate answers and atomic claims.
- `domain_reviewer`: checks claims within a declared area of competence.
- `adversarial_reviewer`: searches for counterexamples, hidden assumptions and failure modes.
- `evidence_auditor`: checks source-to-claim support, source provenance and missing evidence.
- `deterministic_checker`: runs reproducible calculations, tests or formal checks and reports exact inputs/results.
- `human_adjudicator`: makes a human decision where required by policy or consequence.

A participant may hold more than one role, but the record must show that fact. A model's self-declared expertise is not a credential.

## 4. Independence and anti-collusion metadata

Each participant declares an `independence_group`. Participants believed to share a provider, model family, upstream answer, prompt context or retrieval corpus should use the same group where known. Unknown independence must be recorded as `unknown`, not guessed.

The orchestrator should keep first-pass outputs hidden until the independent round closes. The record must say whether this blinding was actually enforced. The verifier can check declared metadata and record consistency; it cannot prove that providers, weights, data or operators are independent.

Do not count multiple agents that repeat the same source as multiple independent evidence sources. Evidence lineage belongs to the source record, not the number of agents citing it.

## 5. Outcome semantics

Claim outcomes:
- `supported`: cited evidence currently supports the exact proposition under disclosed scope and assumptions.
- `contested`: material supporting and contradicting evidence remains unresolved.
- `insufficient_evidence`: the available record does not justify a conclusion.
- `refuted`: a declared reproducible check or sufficiently direct evidence contradicts the exact proposition.
- `not_assessed`: no adjudication was performed.

Run outcomes:
- `converged_with_evidence`: every material claim has an adjudicated status and evidence/test references; this does not mean every claim is true.
- `contested`: one or more material claims remain contested.
- `insufficient_evidence`: material claims cannot be responsibly adjudicated.
- `single_agent_only`: fewer than two distinct participants contributed; do not describe this as multi-agent consensus.
- `aborted`: the run did not complete its declared lifecycle.

No numeric confidence is required. If a deployment later adds numeric scores, it must publish a calibration method and evaluate calibration on a disjoint dataset. An uncalibrated model score must not be presented as a probability.

## 6. Record and verification

- JSON Schema: [ADP/1 schema](./schemas/aksi-deliberation-v1.schema.json)
- Illustrative fixture: [ADP/1 example](./schemas/fixtures/aksi-deliberation-v1.example.json)
- Protocol discovery: [`.well-known/aksi.json`](./.well-known/aksi.json)

The dependency-free semantic verifier is available at `tools/aksi_deliberation_verify.py`; its mutation tests are in `tests/test_aksi_deliberation.py` and run in `.github/workflows/aksi-deliberation.yml`. It checks task digests, duplicate IDs, participant/claim/evidence references, single-agent labeling, blinding declarations and unresolved claims in a convergence outcome. It is not a full JSON Schema validator. A schema-valid record may still contain false claims, fabricated participant declarations or unreliable sources.\n\nRun the current example and mutation suite from the repository root:\n\n```sh\npython tools/aksi_deliberation_verify.py schemas/fixtures/aksi-deliberation-v1.example.json\npython tests/test_aksi_deliberation.py\n```

The task digest is SHA-256 over the exact UTF-8 bytes of `task.text`. This simple rule is intentionally narrow. It is not a general canonical JSON or signature profile.

## 7. Privacy, security and abuse

- Treat all agent messages, tool outputs, cards and source content as untrusted input.
- Do not send private memory, credentials, personal data or confidential documents to remote agents unless the user has explicitly approved that disclosure and the receiving service is authorized.
- Use request size limits, timeouts, rate limits, origin allowlists where appropriate, and bounded retries.
- A public registry entry is opt-in and is not an endorsement, identity proof, security certification or uptime promise.
- Never put bearer tokens, API keys or private keys in the record or public registry.
- Keep read-only deliberation separate from write-capable actions. Consequential actions require their own permission and approval flow.

## 8. Minimal conformance requirements

An implementation claiming ADP/1 record conformance must validate the schema, verify the task digest, check uniqueness and references, preserve disagreement and unknowns, reject `converged_with_evidence` if any material claim is contested/insufficient/not assessed, and never infer truth, independence, identity or authorization from agreement, a registry entry, a hash or a signature. It must emit stable machine-readable failure codes.

A transport integration claiming ADP/1 network support must document consent, task delivery, first-pass isolation and actual participant recording. A2A or MCP compatibility alone is not ADP/1 conformance.

## 9. What this proposal does not claim

ADP/1 is not a new foundation model, AGI, a truth oracle, a consensus algorithm with a correctness theorem, a security certification, or proof that multiple agents are independent. It is a proposed evidence-preserving coordination contract. Novelty relative to all prior art has not been established.

## 10. First experiment

Run the same frozen, source-checkable questions through: (a) one agent alone; (b) two agents in independent first pass; (c) two agents with cross-examination; and (d) a deterministic evidence-only baseline.

Use a disjoint set of questions not used to design prompts. Measure claim-level factual accuracy against a predeclared adjudication key, unsupported-claim rate, contradiction detection, source-lineage duplication, abstention quality, latency and cost. Blind evaluators to run condition. Publish exclusions and failures. Do not claim improvement unless paired results support it.

The first implementation should be read-only and local-first. Remote agents are optional participants, not dependencies.
