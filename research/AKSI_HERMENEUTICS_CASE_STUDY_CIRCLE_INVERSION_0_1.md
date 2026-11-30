# AKSI Machine Hermeneutics — Case Study 01: Circle Inversion

**Status:** REPRODUCIBLE TECHNICAL CASE STUDY / HUMAN EVALUATION NOT YET RUN  
**Version:** 0.1  
**Date:** 2026-11-30  
**Implementation under study:** `aksi-geometric-knowledge-core.js`, `invertCircle`  
**Deterministic checks:** `scripts/test_aksi_hermeneutics_circle_inversion.cjs`

## 1. Purpose

This is the first concrete test object for the AKSI Machine Hermeneutics research program. It asks whether a small mathematical operation already implemented in AKSI can be explained in a way that is:

- faithful to the implementation and mathematical definition;
- understandable at more than one level;
- testable by worked examples and counterexamples;
- useful for predicting unfamiliar cases.

This document does **not** report a human-subject study. No participant comprehension, learning-time, or retention results have been collected. Passing code tests is evidence about implementation behavior, not evidence that a person understands the mathematics.

## 2. Artifact identity and provenance

- Repository: `MILANA808/milana808.github.io`
- Source file: `aksi-geometric-knowledge-core.js`
- Function: `invertCircle(z, radius, center)`
- Function contract in source: inversion in a circle, with the center represented as `{ infinity: true }`.
- Test file: `scripts/test_aksi_hermeneutics_circle_inversion.cjs`

The source computes the displacement from the circle center, its Euclidean distance using `Math.hypot`, and the inverted radial scale. It returns an explicit infinity marker only when the computed distance is exactly zero.

For a reproducible external review, record the Git commit SHA and source-file hash at the time of review. A branch name alone is not an immutable artifact identifier.

## 3. Mathematical claim

Let the inversion circle have center (c\in\mathbb{R}^2) and radius (R>0). For a point (z\ne c), define:

\[
I_{c,R}(z)=c+\frac{R^2}{\lVert z-c\rVert^2}(z-c).
\]

Let (d=\lVert z-c\rVert\). The displacement from the center is multiplied by (R^2/d^2), so its new length is:

\[
d'=\frac{R^2}{d}.
\]

Therefore:

\[
d\,d'=R^2.
\]

The direction from the center is preserved: the image lies on the same ray from (c), but at reciprocal radial distance.

### Immediate consequences

1. If (d=R), then (d'=R): points on the inversion circle are fixed.
2. If (0<d<R), then (d'>R): points inside the circle (but not at the center) map outside.
3. If (d>R), then (0<d'<R): points outside map inside.
4. Applying the same inversion twice returns the original finite non-center point, because (R^2/(R^2/d)=d), with direction unchanged.

The center is a singular point. In the extended plane, it is conventionally mapped to infinity and infinity maps back to the center. The current JavaScript API emits an infinity marker for the center but does **not** accept that marker as an input point; full extended-plane round-trip behavior is not implemented by this function.

## 4. Worked example

Take center (c=(0,0)), radius (R=2), and point (z=(1,0)).

The original distance is (d=1). The image distance is:

\[
d'=\frac{2^2}{1}=4.
\]

The direction is the positive horizontal direction, so:

\[
I_{(0,0),2}(1,0)=(4,0).
\]

Check the invariant:

\[
1\cdot4=4=R^2.
\]

Applying inversion again sends ((4,0)) back to ((1,0)).

## 5. Counterexamples and boundary cases

- **Not reflection:** inversion does not generally mirror a point across the circle. It preserves the ray from the center and reciprocates the distance.
- **Not reciprocal Cartesian coordinates:** ((x,y)\mapsto(1/x,1/y)) is a different transformation.
- **Center:** the formula divides by zero at (z=c); the mathematical extension uses infinity. A numeric pair of finite coordinates is not a valid substitute.
- **Point on the circle:** it remains where it is; it is not sent to the opposite side.
- **Radius zero or negative:** outside this operation's contract; the implementation rejects it.
- **Floating-point limits:** the implementation uses finite-precision JavaScript numbers. Extremely large or small inputs can still exceed representable range; the regression checks cover selected cases, not every possible magnitude.

## 6. What the implementation tests establish

The deterministic test script checks:

1. the worked example (1\mapsto4) for radius 2;
2. the radial identity (d\,d'=R^2) for a translated center and non-axis-aligned point;
3. the double-inversion property for a finite non-center point;
4. fixed points on the inversion circle;
5. translation of the circle center;
6. explicit center handling;
7. rejection of a zero radius.

A passing run supports the claim that these selected cases behave as expected. It does not constitute a formal proof of the implementation for all floating-point inputs, nor a formal proof assistant verification of the mathematical theorem.

## 7. Human-comprehension assessment pack

Use the questions below to evaluate whether an explanation has produced transferable understanding. The answer key is included for a transparent scoring rubric; hide it from participants during assessment.

### Teach-back questions

1. Explain in your own words what happens to a point's distance from the circle center.
2. A circle has radius 3. A point is 6 units from its center. How far from the center is its image?
3. What happens to a point that is 1 unit from the center when the radius is 3?
4. Why does a point on the inversion circle stay fixed?
5. Why is the center a special case?
6. Is circle inversion the same as reflecting a point across the circle? Explain.
7. If the center moves from ((0,0)) to ((5,-2)), what part of the rule changes?

### Novel-case prediction

For center (c=(5,-2)), radius (R=3), and point (z=(9,-2)):

- predict the image coordinates;
- show the distance calculation;
- verify the radial invariant.

### Answer key

1. The direction from the center stays the same; the distance (d) becomes (R^2/d).
2. (d'=9/6=1.5).
3. It maps to distance (9/1=9), on the same ray.
4. Its distance is (R), so (R^2/R=R).
5. Its distance is zero, so the formula divides by zero; the extended-plane definition maps it to infinity.
6. No. Reflection is a different operation; inversion preserves the ray and changes radial distance reciprocally.
7. Subtract the new center first, apply the same radial rule, then add the center back.
8. The novel case has displacement ((4,0)), original distance 4, image distance (9/4=2.25), and image coordinate ((7.25,-2)). The invariant is (4\cdot2.25=9).

### Scoring rubric (0–2 per item)

- **0:** incorrect, absent, or contradicts the defining rule.
- **1:** partly correct but misses a key condition or gives no valid reasoning.
- **2:** correct, explains the mechanism, and handles the relevant assumptions.

Score mechanism, prediction, boundary conditions, distinction from reflection, and transfer separately. Do not collapse all performance into a single IQ-like or intelligence score.

## 8. Proposed human experiment

Compare two explanation conditions using the same artifact and the same assessment:

- Condition A: concise plain-language explanation plus formula.
- Condition B: layered explanation, worked example, diagram, counterexample, and prediction task.

Randomize participants where feasible. Record relevant mathematical prerequisites before assignment. Blind-score teach-back and novel-case predictions if feasible. Measure:

- active time to the preregistered comprehension threshold (TTHUE);
- correctness on the novel case;
- ability to state assumptions and boundary conditions;
- confidence calibration;
- delayed retention.

A small pilot can test feasibility and improve the rubric. It cannot establish a universal advantage for diagrams, spatial metaphors, or layered explanations. Report sample size, uncertainty, missing data, and limitations. Do not publish participant data without appropriate consent and privacy protections.

## 9. Acceptance and falsification

### Technical acceptance

- deterministic script passes in the target Node environment;
- every tested property is tied to a stated mathematical invariant;
- center and radius boundary cases are explicit;
- implementation limitations are disclosed.

### Human-evaluation acceptance

No claim of improved human understanding is allowed until a documented participant study has been run and analyzed. Any comparison must include correctness and transfer, not speed alone.

### Falsification / revision triggers

Revise the explanation design if participants can repeat the formula but fail novel predictions; if a diagram increases confidence without increasing accuracy; or if the layered version does not outperform the simpler baseline on preregistered comprehension outcomes.

## 10. Current evidence ledger

| Statement | Status |
|---|---|
| The inversion formula maps radial distance (d) to (R^2/d) | Mathematical consequence of the definition |
| The JavaScript function implements the stated formula for ordinary finite non-center inputs | Source inspection plus selected deterministic tests |
| The selected regression cases pass | Pending CI run for this commit |
| The explanation improves human comprehension | Unknown; no human study yet |
| Spatial/architectural representations improve learning | Hypothesis; untested here |
| The function is formally verified for all floating-point inputs | Not established |

**Conclusion:** This case study demonstrates a traceable route from an existing AKSI function to a mathematical claim, worked example, explicit limitations, and reproducible checks. It does not yet demonstrate that AKSI can teach people more effectively. That requires a human evaluation, not another assertion.

## 11. Interactive laboratory

A browser-based interactive companion is available at [circle-inversion-lab.html](./circle-inversion-lab.html). It calls the repository's existing `AKSIGeometricKnowledgeCore.invertCircle` function, plots the source point and image, reports the radial invariant and a second inversion, and includes a short transfer question.

The page is a teaching/demo artifact, not a human-subject experiment. Its automated checks verify selected page contracts and a mathematical smoke case; they do not establish browser compatibility across all devices or improved learning outcomes.
