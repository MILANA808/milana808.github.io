# Repository guide for coding agents

This repository is the primary public AKSI web product and documentation repository. Treat repository files and CI results as the source of truth; do not infer capabilities from names, roadmap items or marketing text.

## Start here

1. Read `README.md` for repository roles and product boundaries.
2. Read `llms.txt` for a concise machine-readable project map.
3. Read `.well-known/aksi.json` for the public AKSI discovery manifest.
4. Read `CONTRIBUTING.md` before editing or proposing changes.
5. For the signed-sum research task, read `research/lattice-lab/README.md` and `research/lattice-lab/DFS_REFINEMENT_AUDIT.md`.

## Repository map

- `index.html`, browser modules and portal directories: static browser-first product.
- `research/`: research portals and technical notes.
- `research/lattice-lab/`: bounded signed-sum Python solver, Lean formalization, tests and refinement audit.
- `bridge/`, `AKSI-VAI.md`, `verify/`: evidence interchange and verification surfaces.
- `docs/`: architecture, product baseline and integration contracts.
- `Milana-backend` (separate repository): optional execution plane; do not assume it is configured or healthy.

## Lattice Lab reproduction

Python regression suite (Python 3.12+):

```bash
python -m unittest discover -s research/lattice-lab/tests -p 'test_*.py' -v
```

Lean formalization (Lean 4.34.1 and pinned Mathlib):

```bash
cd research/lattice-lab/formal
lake update
lake build --wfail
```

The automated workflow additionally runs LeanChecker, an axiom audit and the isolated Velvet pilot. Inspect the workflow run for the exact commit SHA. Never reuse an earlier green run as evidence for later code.

## Evidence and claim discipline

- A passing finite test suite is not a proof for all inputs.
- A Lean theorem proves only its stated proposition under its assumptions and dependencies.
- A structural stack/path invariant is not a full refinement proof of the Python loop.
- Hashes and signatures support integrity/provenance checks; they do not prove factual truth, identity or trusted time.
- A browser-local simulation is not evidence of real-world or quantum-hardware performance.
- Mark unfinished work as open. Do not silently weaken tests or replace proof obligations with comments.

## Safe contribution rules

- Do not commit credentials, private keys, user data or secrets.
- Do not enable external network calls, persistence or destructive actions without an explicit user-facing permission model.
- Prefer small, testable changes and preserve existing interfaces.
- Include the exact tested commit SHA and workflow run URL in research status updates.
- For mathematical changes, state assumptions and provide counterexample tests where possible.
- Open a focused issue or pull request for independent review: https://github.com/MILANA808/milana808.github.io/issues/new

## Interaction boundary

The public site provides static, read-only documents and source. The experimental browser interface is `/bot.html`; after its scripts load, it exposes `window.AKSI_BOT`. Read `docs/AKSI-BROWSER-AGENT-INTERFACE.md` before automating it; it documents current methods, browser-local state, network calls and side-effect boundaries. This is not a stable remote API or an MCP server. Do not claim that a remote agent can execute arbitrary actions or access another user's browser-local memory. A future remote tool API must have a versioned schema, authentication/authorization model, rate limits, privacy policy and auditable execution receipts.
