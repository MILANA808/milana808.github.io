# Anthropic lattice research: source pin and verification plan

**Status:** source linked; independent reproduction not yet performed.
**Upstream:** https://github.com/anthropics/formal-math
**Subproject:** `lattices/`
**Pinned upstream commit:** `487d55985d80f85f6b749248c513ec43eae38336` (merge commit adding the four lattice papers and Lean formalization; 2026-11-30).
**License:** Apache-2.0. Preserve upstream `LICENSE`, `NOTICE`, copyright and SPDX notices when redistributing or modifying files.
**Lean toolchain:** `leanprover/lean4:v4.34.1`; Mathlib revision is pinned in upstream `lattices/lake-manifest.json`.

## Source snapshot strategy

The full upstream project is large and self-contained. This branch carries a clearly labelled, selected source
snapshot under `research/upstream/anthropic-lattices/`, pinned to the exact commit above. It includes the
upstream README, license and notice, Lean toolchain and manifest, departures note, and the four paper entry files.
It is not a full fork or clone; the upstream repository remains authoritative for all omitted files.
This avoids presenting a partial copy as the complete project. AKSI's own experiments and changes remain separate.

## What the four papers claim

1. **P01 — Galactic quasi-polynomial quantum algorithms for integral and module lattices.**
   Includes formal statements for integral and module lattices, and a square-matrix search Module-LWE result
   for fixed module rank and sufficiently large degree. The upstream README explicitly says the algorithms
   are asymptotic and not practical for current ML-KEM / ML-DSA parameter sets.
2. **P02 — Approximate search SVP reduces to SIS and SIVP and, quantumly, to LWE and GapSVP.**
   Studies worst-case-to-average-case and search/decision reductions for lattice problems.
3. **P03 — A converse of the dual attack, and a quantum equivalence of SIVP and LWE at small noise rates.**
   Formalizes relations between Gaussian distinguishers, dual vectors, SIVP and LWE under stated regimes.
4. **P04 — Public-key encryption from GapSVP ... classically.**
   Gives classical adaptive reductions from GapSVP / related lattice problems to decision-LWE under large-modulus
   and parameter assumptions.

These are statements to audit, not results AKSI has reproduced. The paper titles and theorem descriptions are
summarized from the upstream Lean entry files and README; use the pinned sources as the authoritative text.

## Initial comparison with AKSI

| Area | Anthropic lattice artifact | Current AKSI Lattice Lab |
|---|---|---|
| Mathematical objects | Integral lattices, module lattices, Gaussian distributions, LWE/SIS | q-ary integer lattices and toy ordinary LWE |
| Algorithms | Classical and quantum reductions/programs, including quantum word-RAM model | Classical exact-arithmetic LLL plus bounded coefficient enumeration |
| Verification | Lean 4 statements/proofs, Comparator and independent nanoda kernel checks | Python unit tests, exact Fraction/integer arithmetic, exhaustive finite toy oracles |
| Scale | Asymptotic theorems with explicit hypotheses | Tiny finite instances; no production parameter claims |
| Module/ring LWE | Explicitly represented in P01 | Not implemented yet |

**Conclusion so far:** there is genuine overlap in LWE and lattice mathematics, but the methods and proof strength differ substantially. No evidence supports a claim that AKSI independently discovered the same algorithms, that Anthropic copied AKSI, or that AKSI has reproduced the Anthropic results.

## Verification work to perform

### A. Verify upstream artifact
- Build the pinned `lattices/` project with its pinned Lean toolchain and Mathlib manifest.
- Run `lake env lean scripts/PrintAxioms.lean`.
- Run the upstream Comparator check, including all declared configurations.
- Record exact commands, tool versions, exit codes, logs, resource usage and artifact hashes.
- Audit `docs/departures.md` and compare every headline theorem against the corresponding paper PDF.
- Treat the build as execution of untrusted project code; use an isolated runner.

### B. Translate only shared definitions first
- Write a correspondence table for integer q-ary LWE lattices vs. module lattices over
  ℤ[X]/(X^n+1).
- Compare ordinary LWE and Module-LWE sample distributions, dimensions/ranks, modulus, noise, and secret
  distributions. Do not silently identify different definitions.
- Map AKSI's Kannan embedding and bounded search to the exact CVP/SVP notions used upstream.
- Identify which AKSI lemmas can be formalized in Lean without assuming any Anthropic theorem.

### C. Independent proof obligations
1. Formalize the q-ary basis map and determinant identity.
2. Formalize the Kannan embedding witness identity with explicit sign and row/column conventions.
3. Prove the bounded coefficient enumerator is complete **inside its declared coefficient box**.
4. Prove candidate validation is sound for the declared centered-error interval.
5. For any proposed Module-LWE extension, define the ring, module rank, coefficient encoding and distribution before implementing an algorithm.

### D. Reproduction criteria
A result is marked **reproduced** only when an independently implemented artifact matches the formal statement's
definitions and hypotheses, passes independent checks, and records the exact parameters and resources.
A passing Python test suite is not a proof of an asymptotic theorem. A SHA-256 digest proves byte integrity,
not mathematical correctness. Lean kernel checking proves the Lean proposition as encoded, not that the
encoding faithfully captures the paper without a separate statement audit.

## Known caveats to preserve

- Upstream README labels the project a research artifact, not maintained and not accepting contributions.
- Some running-time bounds are represented with logarithmic-factor differences; see upstream `docs/departures.md`.
- The README explicitly states that readers must judge whether the formal statements correspond to the papers.
- The upstream build downloads Lean/Mathlib dependencies and executes Lean tactics/macros; isolate the build.
- Do not claim a break of ML-KEM, ML-DSA, production LWE, or general lattice problems from these toy experiments.

## First implementation milestone

Create an isolated Lean 4 project for AKSI's exact q-ary and Kannan identities, pinned to a compatible toolchain.
Keep Python as the experimental harness. Only after the foundational definitions are independently checked should
we implement a ring/module-LWE toy model and compare it with P01's formal definitions.
