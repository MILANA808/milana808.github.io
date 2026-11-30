# AKSI Research Discovery Index 0.1

**Project:** AKSI / Milana  
**Primary repository:** https://github.com/MILANA808/milana808.github.io  
**Public project site:** https://milana808.github.io/  
**Research area:** machine-assisted mathematical explanation, human-AI interaction, reproducible educational experiments  
**Status:** exploratory research artifacts; not a validated scientific discipline or demonstrated learning intervention.

## Short abstract

AKSI's Machine Hermeneutics work explores a testable question: can an AI system produce explanations and interactive representations that help a person understand a mathematical concept well enough to solve unfamiliar problems independently?

The first case study is circle inversion. The repository includes a mathematical specification, an interactive browser laboratory, deterministic regression checks, and automated Chromium interaction tests. The research program proposes a later human-comprehension study comparing an ordinary text explanation with an interactive, layered explanation.

## Primary artifacts

- Research program: [AKSI Machine Hermeneutics Research Program 0.1](AKSI_HERMENEUTICS_RESEARCH_PROGRAM_0_1.md)
- Circle inversion case study: [AKSI Hermeneutics Case Study — Circle Inversion 0.1](AKSI_HERMENEUTICS_CASE_STUDY_CIRCLE_INVERSION_0_1.md)
- Interactive laboratory: [Circle Inversion Lab](circle-inversion-lab.html)
- Browser interaction test: [Playwright/Chromium test](../scripts/test_aksi_circle_inversion_browser.cjs)
- CI workflow: [AKSI Hermeneutics Regression](../.github/workflows/aksi-hermeneutics-regression.yml)

## Mathematical core

For a center (c\) and radius (R>0\), the inversion of a point (z\ne c\) is

\[
I_{c,R}(z)=c+\frac{R^2}{\|z-c\|^2}(z-c).
\]

If (d=\|z-c\|\), the image distance is (d'=R^2/d\), hence (dd'=R^2\). Applying the inversion twice returns the original point for ordinary finite points away from the center. The center is treated as a singular case in the current lab.

## Evidence ledger

### Implemented artifacts

- An interactive HTML laboratory with controls for center, radius, and point coordinates.
- A displayed invariant and a second-inversion/reversibility demonstration.
- A small learning task with answer checking.
- Deterministic mathematical and UI regression checks.
- A Playwright test that exercises the lab in Chromium in CI.

### Test evidence

The project record identifies successful GitHub Actions runs for the browser-test workflow on commit `183be6c29f1cf06084c095ab90590f31ea5f909f`:

- [AKSI Hermeneutics Regression — run 46511387563](https://github.com/MILANA808/milana808.github.io/actions/runs/46511387563)
- [AKSI Research Lab — run 46511387541](https://github.com/MILANA808/milana808.github.io/actions/runs/46511387541)
- [AKSI Hermeneutics Regression — run 46511378880](https://github.com/MILANA808/milana808.github.io/actions/runs/46511378880)

These runs support only the specific automated checks executed by those workflows. They do not establish correctness for every possible input, cross-browser compatibility, accessibility, improved human comprehension, or scientific novelty.

### Not yet demonstrated

- No human-subject comprehension study has been run.
- No measured improvement in learning, transfer, retention, or confidence calibration is claimed.
- No independent peer review or external replication is claimed.
- “Machine Hermeneutics” is a working research label used by this project, not a claim that a recognized scientific discipline has been established.
- The lab uses floating-point arithmetic and does not implement a complete extended-complex-plane treatment of infinity.

## Proposed human-comprehension evaluation

A pilot study can compare:
1. a conventional text explanation; and
2. the AKSI interactive, layered explanation.

Both groups should receive equivalent pre-tests and post-tests, including an unfamiliar transfer problem. Measure answer accuracy, explanation quality, transfer, delayed retention, confidence calibration, and error detection. Record sample size, protocol, exclusions, raw anonymized results, and analysis decisions. Do not claim efficacy before collecting and analyzing participant data.

## Related project work

- [PR #304 — AKSI: introduce Machine Hermeneutics research program](https://github.com/MILANA808/milana808.github.io/pull/304) — open research PR; not merged.
- [PR #303 — P vs NP foundations](https://github.com/MILANA808/milana808.github.io/pull/303) — separate exploratory mathematical work; it is not a solution to P vs NP.

## Discovery keywords

AKSI, Milana, machine hermeneutics, AI explainability, explainable AI, human-AI interaction, mathematical education, circle inversion, inversion geometry, interactive mathematics, mathematical visualization, reproducible research, browser-based experiment, human comprehension, knowledge transfer, evidence-based AI.

## Hashtags

#AKSI #MachineHermeneutics #AIExplainability #ExplainableAI #HumanAIInteraction #MathematicalEducation #CircleInversion #InteractiveMathematics #ReproducibleResearch #EvidenceBasedAI

## Citation / attribution

When referring to this work, cite the repository and the specific artifact or pull request. Distinguish the implemented software and automated test evidence from proposed human-subject research. Do not describe this work as a proof of AGI, a solution to an open mathematical problem, or evidence of improved learning unless future independent evidence supports that claim.

**Last updated:** 2026-12-01
