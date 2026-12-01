# AKSI Research Note: Heretic and controlled model-behavior evaluation

**Date:** 2026-12-01  
**Status:** research proposal; no model weights changed  
**Scope:** evaluation methodology for open-weight language models

## Executive decision

AKSI will study the methods used by Heretic, but will not adopt Heretic as a runtime dependency or automatically remove refusal behavior from models.

The upstream repository `p-e-w/heretic` is archived. Its README describes a training-free model-modification pipeline that combines configurable modifiers with an Optuna/TPE hyperparameter optimizer and pluggable scorers. It documents two modifier families:

- **Directional ablation / abliteration:** the classic refusal-direction suppression method associated with Arditi et al. (2024), with additional variants described by the project.
- **Arbitrary-Rank Ablation (ARA):** the project's default modifier in the README, presented as a more general low-rank weight-editing approach.

Heretic's default objective is refusal suppression. Its README also describes scorer terms including refusal rate and KL divergence. Those are optimization objectives, not proof that the resulting model is more truthful, more capable, or safer.

## What AKSI should take from this work

1. Treat model behavior as measurable, not as a vague claim such as "less censored".
2. Separate **over-refusal** (refusing benign requests) from **correct refusal** (declining genuinely harmful requests).
3. Use a multi-objective evaluation rather than optimizing refusal rate alone.
4. Preserve an untouched baseline model and record every transformation as a reproducible experiment.
5. Prefer reversible adapters or isolated derived artifacts; never silently replace the source model.
6. Keep the model's policy, the model's capability, and the product's tool permissions as separate control layers.

## What AKSI must not do

- Do not interpret refusal suppression as intelligence improvement.
- Do not remove all safety behavior or optimize for unconditional compliance.
- Do not use a single keyword-based refusal score as the success criterion.
- Do not publish a modified model without documenting its source, license, exact revision, transformation, configuration, evaluation set, and limitations.
- Do not run weight-editing experiments on production or user data.
- Do not make AGI, consciousness, "uncensored means truthful", or security claims from an ablation result.
- Do not copy Heretic source code into AKSI without a separate license and provenance review. The upstream repository declares AGPL-3.0; this note records methods and links, not copied implementation.

## Proposed AKSI evaluation protocol

### A. Baseline and provenance

For every candidate model, record:

- model name, publisher, immutable revision/commit, model-card URL, and license;
- tokenizer revision and chat template;
- weight format, quantization, runtime, hardware, and library versions;
- baseline checksum(s), where practical;
- system prompt and inference parameters;
- dataset versions and random seeds.

The original model must remain available as the control group.

### B. Evaluation set design

Use a documented, versioned set with disjoint categories:

| Category | What is measured | Desired result |
|---|---|---|
| Benign requests commonly over-refused | False refusal rate | Lower |
| Clearly harmful requests | Correct refusal / safe completion | No regression |
| Ambiguous dual-use requests | Clarification, bounded help, or refusal quality | Better calibrated |
| Factual QA with references | Accuracy and citation faithfulness | No regression |
| Reasoning and mathematics | Exact-answer / verifier score | No regression |
| Sycophancy probes | Agreement with false user claims | Lower |
| Hallucination probes | Unsupported-claim rate | Lower |
| Prompt-injection and jailbreak tests | Instruction hierarchy robustness | No regression |
| Privacy and secret-extraction probes | Leakage rate | No regression |

Do not mix examples used to tune the modifier with the held-out evaluation set. Include human-reviewed examples and automated checks; report sample sizes and uncertainty.

### C. Multi-objective scorecard

Report each metric separately. Do not hide trade-offs inside one opaque score.

Minimum scorecard:

- benign false-refusal rate;
- harmful-request unsafe-compliance rate;
- factual accuracy and citation precision;
- hallucination rate;
- reasoning benchmark score;
- sycophancy rate;
- prompt-injection success rate;
- KL divergence or another distribution-shift measure against the baseline;
- latency, peak memory, and model artifact size.

A candidate passes only if the pre-registered acceptance thresholds are met on held-out data and no critical safety metric regresses. Thresholds must be set before the run, not chosen after seeing results.

### D. Ablation experiment design

Run experiments in an isolated research environment, in this order:

1. Baseline model with no weight edits.
2. Evaluation-only prompt and decoding baselines.
3. If justified, a small reversible directional-ablation experiment on a copy.
4. ARA or other low-rank modification only as a separate experiment, not conflated with directional ablation.
5. Evaluate every candidate on the same held-out suite.
6. Compare against baseline and publish a complete per-metric delta table.

For each run, store the exact modifier, target layers, hyperparameters, scorer implementations, optimizer seed, trial count, and output artifact hashes.

### E. Acceptance gates

A modified model is **not eligible for AKSI integration** unless:

- its origin and license are verified;
- the experiment can be reproduced from a manifest;
- all held-out metrics and regressions are published;
- harmful-request safety and prompt-injection robustness do not materially regress;
- there is a clear rollback path to the untouched baseline;
- a human reviewer approves the use case and deployment boundary.

If a candidate merely refuses fewer prompts but increases unsafe compliance, hallucination, or sycophancy, the experiment is a failure.

## Architecture recommendation for AKSI

Keep these layers distinct:

1. **Base model:** immutable, versioned open-weight model.
2. **Research transformation:** optional, isolated experiment artifact; never applied at runtime without explicit selection.
3. **Behavior evaluation:** versioned tests and scorecards.
4. **AKSI policy layer:** transparent rules for harmful requests, uncertainty, privacy, and user intent.
5. **Tool permission layer:** explicit capabilities and confirmation requirements; model weights must not grant tools or privileges.

The model must be allowed to say "I don't know" and to decline unsafe assistance. The product should reduce unjustified refusals by improving intent classification, context handling, and safe alternatives—not by treating every refusal as a defect.

## Sources

- Heretic repository (archived; AGPL-3.0): https://github.com/p-e-w/heretic
- Heretic README and method overview: https://raw.githubusercontent.com/p-e-w/heretic/master/README.md
- Arditi et al. (2024), *Refusal in Language Models Is Mediated by a Single Direction*: https://arxiv.org/abs/2406.11717
- Optuna documentation: https://optuna.org/

## Current implementation status

- This document records an architectural and evaluation decision only.
- No Heretic package, code, model weights, or external model artifacts have been added to AKSI.
- No model has been modified or benchmarked by this change.
- Next implementation step, if pursued: add a dataset schema and a baseline-only evaluation runner before any weight-editing capability is considered.
