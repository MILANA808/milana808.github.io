# AKSI Discovery Capability Matrix

Baseline: `94799eead5725169f2c2cf7184033232971efa69` (main, AMDE specification).
Scope: inventory from [AMDE](./AKSI_AUTONOMOUS_DISCOVERY_ENGINE.md), not a fresh execution audit. PR references below are development lines, not assertions that their latest heads are merged or verified.

| Capability | Existing starting point | Missing for autonomous discovery | Acceptance experiment |
|---|---|---|---|
| Discover | Ω (#433): exact finite polynomial candidates over supplied features | source-to-state extraction and feature discovery | blind algorithm, record supplied vs inferred features |
| Hypothesize | Ω: bounded candidate families | typed conjecture generation from program transitions | emit scoped invariant without target statement |
| Challenge | Ω: finite validation and residuals | independent held-out search and minimization | negative controls and reproducible minimal counterexamples |
| Prove | Lattice Lab and Lean pipeline (#443) | automatic translation and proof search for generated claims | exact SHA, build --wfail, LeanChecker, axiom audit, no placeholders |
| Transfer | Python–Lean refinement research (#443) | explicit cross-problem maps and preservation proofs | second problem, prove mapping and compare cost |

## Supporting infrastructure
- Virtual World Lab: reproducible toy experiments, not a calibrated real-world model.
- Certificate parser (#434): separate work; do not assume cross-runtime equivalence.
- Knowledge ledger: proposed unified schema; integrity is not truth.

## First blind experiment
Freeze source and budget before execution. Separate discovery inputs from held-out challenges; hide target invariant and human proof notes. Record all manual annotations. Run a simple enumeration baseline. Preserve failed candidates and minimized counterexamples. A finite pass is not a universal proof. A formal proof is about its exact model; implementation correspondence and novelty require separate evidence.

## Gate
No autonomous discovery claim until the source-to-claim path, independent checking, nontriviality review and prior-art review are recorded. Current status: architecture and component inventory, not a completed autonomous experiment.
