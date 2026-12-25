# AKSI Blind Experiment 01 — sealed linear-transition invariant recovery

## Question

Can the existing AKSI exact-rational nullspace engine recover hidden integer coefficients from transition-delta observations without being given the answer, then survive unseen transitions and reject a hidden mutation?

## Blindness boundary

The host-side evaluator generates five fresh four-coordinate tasks. For each task it chooses a hidden primitive integer vector and generates transition deltas in its nullspace. The discovery process receives only:
- generic coordinate names `x0` … `x3`;
- the training transition-delta rows.

It does **not** receive the random seed, expected coefficients, held-out rows, negative controls, or generator/evaluator source. The discovery process runs in a read-only Docker container with networking disabled. Only the discovery module, the small runner, and the training JSON are mounted into that container.

The evaluator checks the returned candidate only after the discovery container exits. It then reveals the seed and hashes so the run can be reproduced.

## Run

Requirements: Python 3.12+ and Docker.

```sh
python3 research/blind-experiment-01/blind_experiment.py
python3 -m unittest discover -s research/blind-experiment-01 -p 'test_*.py' -v
```

A completed run reports five independent tasks, exact coefficient recovery, 100 hidden valid transitions per task, and rejection of one hidden mutated transition per task. The output reveals the seed only after discovery has finished.

For deterministic post-run reproduction:

```sh
python3 research/blind-experiment-01/blind_experiment.py --seed <revealed-hex-seed>
```

## Interpretation and limits

This is an **internal sealed evaluation**, not an independently authored external benchmark. The hypothesis class is declared in advance: homogeneous integer linear invariants over four raw coordinates. The test hides coefficients and challenge data, not the broad mathematical class.

A pass would demonstrate blind coefficient recovery for this narrow class using the existing AKSI discovery implementation. It would not demonstrate arbitrary semantic feature invention, source-code understanding, polynomial discovery, automatic Lean proof synthesis, universal implementation refinement, general autonomous mathematical discovery, or scientific novelty.

The discovery code is reused from `research/structure-discovery/discovery.js`; no duplicate nullspace implementation is introduced. Every run records source hashes, container image identity, seed (revealed post-run), hidden-evaluation hash, and finite holdout counts.




## First valid strict-isolation run — 2026-12-25

**PASS** — exact tested source head `79db5bc00c33513902dc78d22be791a01cbb1c5e`; workflow run [#51705872444](https://github.com/MILANA808/milana808.github.io/actions/runs/51705872444).

- 5/5 exact hidden coefficient recoveries.
- 500/500 hidden valid transitions passed.
- 5/5 hidden negative controls rejected.
- The container received only three individual read-only file mounts: `discovery.js`, `blind_runner.js`, and `training.json`.
- The evaluator, generator, report, seed, holdout rows, and mutations were not mounted.

Full seed, coefficients, hashes, image identity, and run metadata are in [RESULTS-2026-12-25.md](./RESULTS-2026-12-25.md). This remains an internal blind test within a predeclared homogeneous-linear hypothesis class, not an external benchmark.
