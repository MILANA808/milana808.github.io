# AKSI Lattice Lab — bounded signed-sum coverage

**Status:** open research implementation; the mathematical characterization is formalized in Lean, while refinement of the concrete Python DFS control flow remains in progress. This page is a research note, not a peer-reviewed publication and not a claim of a novel theorem.

## Research question

For a positive integer radius (r) and a nonempty nondecreasing list of positive integers
(w_1,\ldots,w_n), characterize when every integer in
\[
[-r\sum_i w_i,\; r\sum_i w_i]
\]
has a representation
\[
t=\sum_i c_iw_i,\qquad c_i\in\mathbb Z,\quad -r\le c_i\le r.
\]

The Lean development formalizes the equivalence between this bounded signed-sum coverage property and the recursive ascending no-gap condition
\[
w_k\le 2r\sum_{j<k}w_j+1.
\]
The first term is included: with positive integer weights it forces (w_1=1).

This is a classical-style coverage criterion. **We do not claim mathematical novelty.** The current contribution is a machine-checked formalization, an executable search implementation with independent witness checking, and a reproducible verification workflow. Any novelty claim would require a separate prior-art review and expert assessment.

## Source map

- Lean formalization: [formal/AksiLatticeFormal.lean](formal/AksiLatticeFormal.lean)
- Python reference solver: [signed_sum_solver.py](signed_sum_solver.py)
- Python regression tests: [tests/](tests/)
- Operational refinement audit: [DFS_REFINEMENT_AUDIT.md](DFS_REFINEMENT_AUDIT.md)
- Automated proof workflow: [aksi-automated-proof-pipeline.yml](../../.github/workflows/aksi-automated-proof-pipeline.yml)
- Main repository: https://github.com/MILANA808/milana808.github.io
- Public research portal: https://milana808.github.io/research/

## What is implemented

The Python reference solver uses an iterative explicit-stack DFS and three suffix-based pruning filters:

1. remaining interval capacity;
2. suffix GCD divisibility;
3. exact reachable residue sets for configured moduli.

A separate verifier checks any returned coefficient vector against the original equation and bounds. The solver supports negative, zero, repeated and unsorted weights; the theorem above has the narrower positive, nondecreasing assumptions stated explicitly.

The regression suite compares the implementation with an independent brute-force oracle over a deterministic finite test domain (46,860 parameter combinations in the recorded suite). Finite differential testing is evidence against implementation bugs in that domain; it is not a universal proof.

## What is not yet proved

The current open obligation is a complete refinement proof from the concrete Python mutable stack/path/cursor loop to the Lean mathematical model. In particular, the following are still proof obligations:

- one unified invariant for stack order, path, frame indices, partial sums, candidate ordering and cursor state;
- preservation for advance, rejected child, viable child push, terminal check and backtrack/pop;
- refinement of the concrete suffix capacity, GCD and modular-residue table builders;
- branch exhaustion, termination, return soundness, completeness and first-witness ordering.

The structural stack/path lemmas and the isolated Velvet pilot do not by themselves establish this full refinement. Consult the audit file for the exact current boundary and CI history.

## Reproduce

Requirements: Python 3.12+ and Lean 4.34.1 with the pinned Mathlib dependencies.

Python regression suite:

```bash
python -m unittest discover -s research/lattice-lab/tests -p 'test_*.py' -v
```

Lean build:

```bash
cd research/lattice-lab/formal
lake update
lake build --wfail
```

The GitHub Actions proof pipeline additionally runs LeanChecker, an axiom audit (configured allowlist: `propext`, `Classical.choice`, `Quot.sound`), the Python regression suite and the separate Velvet pilot. Always inspect the run attached to the exact commit being evaluated; an earlier green run does not verify later edits.

## Independent review and collaboration

We welcome mathematically specific criticism and independent reproduction, especially from researchers in:

- additive and combinatorial number theory;
- formal verification, Lean 4 and proof engineering;
- algorithms, search and constraint solving;
- cryptographic engineering and reproducible software assurance.

Useful review tasks include checking theorem assumptions and edge cases, reviewing the Lean proof dependencies, independently implementing the solver, testing pruning soundness, and assessing the distinction between the theorem and its implementation.

To engage:

1. Open a public issue with the exact file, theorem, commit SHA and a minimal counterexample or reproducible command: https://github.com/MILANA808/milana808.github.io/issues/new
2. Submit a focused pull request for a proof correction, test or independent implementation.
3. For an institutional or commercial evaluation, use the repository issue as the public technical entry point and request a private follow-up only after a real contact channel is established by the project owner. No private contact address is published here.

Please do not report the project as peer reviewed, independently certified, production cryptography, or a proof of Python/Lean refinement unless those milestones have actually been completed.

## Machine and AI-agent discovery

Start with:

- [`/llms.txt`](https://milana808.github.io/llms.txt) — concise project and research index;
- [`/.well-known/aksi.json`](https://milana808.github.io/.well-known/aksi.json) — machine-readable capability/discovery manifest;
- [`/AKSI-VAI.md`](https://milana808.github.io/AKSI-VAI.md) — evidence interchange protocol;
- [`/bot.html`](https://milana808.github.io/bot.html) — experimental browser chat surface;
- this page and the linked source files — authoritative technical context for this work.

The browser page exposes an experimental JavaScript object after its scripts load: `window.AKSI_BOT`, with `status()`, `ask(text)`/`think(text)` and `research(topic)` methods. This is a browser-local integration surface, not a versioned remote API. Its behavior may depend on browser storage, user-enabled network research and optional runtime modules. Do not send secrets or private data to it.

**Current machine-access boundary:** public static documents and source are readable without authentication. There is no claim here of an unauthenticated public REST/MCP endpoint for arbitrary remote execution. Any future tool endpoint must publish a versioned schema, rate limits, privacy rules, provenance format and explicit action permissions before it is advertised as callable.

## Citation

- Machine-readable GitHub citation metadata: [CITATION.cff](../../CITATION.cff).


Until a citable preprint or DOI is issued, cite the source repository and the exact commit SHA or release tag used for reproduction:

> MILANA808, *AKSI Lattice Lab: bounded signed-sum coverage*, source repository, https://github.com/MILANA808/milana808.github.io/tree/main/research/lattice-lab

This is a working research artifact, not a journal or conference publication.
