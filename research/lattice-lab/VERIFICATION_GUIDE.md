> **Current status — 2026-12-02, supersedes the historical snapshot text below.** The bounded-enumeration work in PR [#346](https://github.com/MILANA808/milana808.github.io/pull/346) was merged into `aksi/lattice-lab-1.2-exact-pruned-enumeration` (not `main`). Merge commit: `9a18f05b108e82d5b5902b6c1c5542c7a89801e8`; tested head: `b4cf5a6336285dc0ef3cafcce91d78853d7e45f4`. Exact-head workflow run [46959157168](https://github.com/MILANA808/milana808.github.io/actions/runs/46959157168) completed successfully; the corresponding PR workflow [46959168583](https://github.com/MILANA808/milana808.github.io/actions/runs/46959168583) and Research Lab workflow [46959168692](https://github.com/MILANA808/milana808.github.io/actions/runs/46959168692) also completed successfully. The Lean log confirms a successful 8,925-job build, leanchecker success, and axiom audit of 135 declarations using only `propext`, `Classical.choice`, and `Quot.sound`. The Python log confirms the configured test/experiment steps, ML-DSA-65 smoke test, SHA-256 manifest and provenance/artifact steps succeeded. The workflow emitted Node.js 20 deprecation warnings; these are maintenance warnings, not test failures. Configured `lake check-test` and `lake check-lint` were not completed in this run and must not be reported as passed. The Lean theorem proves equality of finite mathematical DP and exhaustive models; the Python code is supported by differential tests, but a formal Python-to-Lean operational refinement is still **not proved**. No global CVP/SVP result, cryptographic break, or universal speedup is claimed. The default `main` branch was not changed by PR #346. See the ledger's latest entry below for details.

---

# AKSI Lattice Lab — public verification guide

**Purpose:** one entry point for readers who want to understand, reproduce, inspect, and challenge the bounded signed-coefficient enumeration research.

**Code snapshot checked by CI run #431:** `7a110e3f712702e46d3aea8b6c8dd0cb8e1cf0ff`. The public documentation entry point was added in later documentation-only commits; current branch head at publication is `881e4d6ce6dd719ef143c7cdce10edee7f387473`. PR [#346](https://github.com/MILANA808/milana808.github.io/pull/346) is public, open, draft, and not merged. The default branch has not been changed by this research branch.

> **Current verification state:** GitHub Actions run [#431](https://github.com/MILANA808/milana808.github.io/actions/runs/46953938373) for this exact head was observed in progress on 2026-12-02. Do not treat it as a pass until its Python and Lean jobs and relevant steps finish successfully. Earlier CI runs cover earlier commits only.

## Start here

1. Read the mathematical scope and limitations below.
2. Inspect the [Python implementation](bounded_coefficient_search.py) and [direct predicate tests](tests/test_lattice_14.py).
3. Inspect the [Lean formalization](formal/AksiLatticeFormal.lean) and the [Python/Lean correspondence note](PYTHON_LEAN_SUFFIX_RESIDUE_CORRESPONDENCE.md).
4. Check the [formal verification ledger](FORMAL_VERIFICATION_LEDGER.md) and the [live CI run](https://github.com/MILANA808/milana808.github.io/actions/runs/46953938373).
5. Re-run the commands in **Reproduce locally**. Report the exact commit SHA and tool versions with any result.

## What is being checked

Let integer weights be (w_0,\ldots,w_{n-1}\), let the coefficient radius be (r\geq0\), and restrict every coefficient to the finite set ({-r,-r+1,\ldots,r\}\). A bounded assignment has weighted sum

`z(c) = \sum_{i=0}^{n-1} c_i w_i`.

At a prefix with partial sum (s\), the remaining suffix can be checked modulo several integers (p\). For a positive target (+M\), a necessary condition is that ((M-s)\bmod p\) is in the suffix's reachable-residue set. For a negative target (-M\), the corresponding condition is ((-M-s)\bmod p\).

The implementation tracks the two signs independently across all active moduli. It rejects a prefix only when the positive sign is ruled out by at least one modulus **and** the negative sign is ruled out by at least one modulus. The modulus ruling out the positive sign may differ from the modulus ruling out the negative sign.

This is a sound *necessary-condition filter* for the finite coefficient suffix: if it rejects, no bounded suffix assignment can reach either signed target. If it accepts, that does **not** prove a completion exists.

## What the formal statements mean

The Lean source contains the recursive suffix-residue DP and an independent exhaustive coefficient-list model. The declaration `suffix_residues_dp_eq_exhaustive` states equality of those two finite-set models. The additional declarations `suffix_residue_dp_sum_mem` and `multi_modular_signed_target_pruning_is_sound_for_dp` connect a bounded coefficient list to the recursive DP and state the multi-modulus, sign-coherent soundness result for that model.

These are mathematical statements in Lean's finite-set model. They do not automatically certify the Python interpreter, the GitHub-hosted file, or every behavior of the complete production enumerator. That source-to-model refinement remains a separate obligation.

## Evidence available at this snapshot

- An independent local reproduction of the suffix-residue recurrence, production predicate logic, and exhaustive suffix oracle checked **283,960** small-space prefix/target cases with **zero false rejections**. A separate deterministic randomized batch checked **102,729** cases with zero false rejections. These are independent algorithm-logic checks, not execution of the repository's unittest file, not Lean compilation, and not CI evidence.
- `tests/test_lattice_14.py` contains direct predicate soundness checks, a cross-modulus sign-coherence counterexample, deterministic random cases, and exhaustive small weight spaces. It is committed but must be considered unexecuted on this head until run #431 (or a later run for the same/newer head) confirms the test step.
- The recursive DP and the new Lean soundness declarations are present in the source at the snapshot SHA above. Their compilation and axiom audit on this exact SHA are pending until the current workflow logs confirm them.
- Earlier successful Lean/Python CI records in the ledger concern earlier source snapshots. They are historical evidence only and must not be presented as validation of the latest additions.

## Reproduce locally

From the repository root, using the branch head shown above:

```bash
# Confirm the exact source snapshot first
git rev-parse HEAD

# Python standard-library test suite
python --version
python -m unittest discover -s research/lattice-lab/tests -v

# Lean formalization (Lean 4.34.1; resolve dependencies first)
lean --version
cd research/lattice-lab/formal
lake update
lake build --wfail
```

The GitHub workflow additionally runs deterministic toy experiments, exact-reference sweeps, the post-quantum signature smoke test, manifest generation, and build-provenance attestation. Those steps are separate from the theorem proof and must be read from the actual [workflow logs](https://github.com/MILANA808/milana808.github.io/actions/runs/46953938373).

## Exact scope and non-claims

This work concerns finite coefficient boxes and finite residue sets. It does **not** establish any of the following:

- completeness outside the chosen coefficient radius or finite search box;
- a general solution to global CVP or SVP;
- improved asymptotic complexity or a universal runtime speedup;
- a practical attack on LWE, ML-KEM, or any production cryptographic parameter set;
- quantum advantage or use of physical GPUs;
- formal verification of Python execution or the entire production enumerator.

The virtual 12 × 4 topology elsewhere in the lab is a logical scheduling simulation executed on a host CPU, not 48 physical GPU devices. Hashes, signatures, and attestations can identify artifacts and support provenance; they do not prove a mathematical claim true.

## How to report a result

A useful independent report should include:

- exact commit SHA and repository branch;
- Python, Lean, and Mathlib versions;
- exact command or CI run URL;
- full pass/fail output and failed/skipped steps;
- input bounds, coefficient radius, moduli, and random seed;
- whether the result is a mathematical proof, a finite executable test, an independent reproduction, or merely a source inspection.

Please report counterexamples as reproducible inputs rather than only screenshots or conclusions.

## Research files

- [Bounded enumeration completeness overview](BOUNDED_ENUMERATION_COMPLETENESS.md)
- [Formal verification ledger](FORMAL_VERIFICATION_LEDGER.md)
- [Python/Lean suffix-residue correspondence](PYTHON_LEAN_SUFFIX_RESIDUE_CORRESPONDENCE.md)
- [Production bounded search](bounded_coefficient_search.py)
- [Direct signed-residue tests](tests/test_lattice_14.py)
- [Lean source](formal/AksiLatticeFormal.lean)
- [Lattice Lab README](README.md)

## Status discipline

This page is a dated snapshot, not a live green badge. Update the status only after inspecting the exact-head workflow run, individual jobs, and relevant step logs. Preserve failed attempts and distinguish **source present**, **locally reproduced**, **unit tests passed**, **Lean kernel build passed**, **leanchecker passed**, **axiom audit passed**, and **source-to-model refinement proved** as separate claims.
