# AKSI proof log — signed-sum DFS refinement

## Baseline decision

Исходная точка: 0f376fb8f9c005e580725db95d6c67ceba505bb5. PR #425/#426 исключены из базовой линии. Причина: не проходили Pipeline #274.

- Approved baseline commit: `0f376fb8f9c005e580725db95d6c67ceba505bb5`
- Baseline verification: Pipeline #274, run [50414995807](https://github.com/MILANA808/milana808.github.io/actions/runs/50414995807), conclusion: success.
- PR #425 and PR #426: excluded; no code or documentation from those branches is imported.
- `OperationalFramesMatchPath` from PR #425: not imported. Any new definition must be authored independently on this baseline and checked against the approved executable specification.
- Working branch: `aksi-formalization-base`, created directly from the approved baseline commit.
- Git access: GitHub ref/API access is available. A local shell checkout is not available in this execution environment; the remote working branch is the isolated work target.
- Baseline source blobs checked:
  - Lean `research/lattice-lab/formal/AksiLatticeFormal.lean`: `3e7ef79b2a7818b65728b24b6a079d7dbe45d23f`
  - Python `research/lattice-lab/signed_sum_solver.py`: `d7faa62fa5409465103e66e350348068309bef98`
- Executable specification supplied for this work was retrieved by its exact blob SHA `31e56e446b1b43f41fc5cd42277b523a56eeafb2`. It is not present as a path in the approved baseline tree; it is treated as an external, source-derived specification only, not imported into the baseline.

## A1 — unified DFS operational invariant

Status: not yet implemented or verified.

Acceptance requirements:
- Define `DFSOperationalStateInvariant` over the operational state and its fixed parameters.
- Include the stack/path recursive correspondence with an explicit nonempty-path guard for every child-parent step.
- Include cursor bounds `-r ≤ cursor ≤ r+1`, parent cursor advancement before child processing, stable candidate provenance, and pruning soundness.
- Prove the initial-state invariant.
- Verify the exact resulting commit with `lake build --wfail`, LeanChecker, and the axiom audit; record `#print axioms` for the invariant and initialization theorem.
- No `sorry`, `admit`, or `sorryAx`; permitted axioms only: `[propext, Classical.choice, Quot.sound]`.

No A1 theorem is claimed proven by this entry.
