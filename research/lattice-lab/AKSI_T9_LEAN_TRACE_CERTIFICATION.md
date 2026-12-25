# AKSI T9 — Lean Trace Certification & Reachability Construction

## Status and scope

This T9 branch is based on T8 PR #449 at source HEAD
`7a77e337661a6e6a915a734f2d464873bbf8a367`. It is a separate research
branch. Existing PRs #443, #448, #433, #434, #447, and #449 are not merged
or closed by this work.

T9 deliberately separates three artifacts:

1. JSON is a transport envelope.
2. The Python exporter emits Lean *state data* after strict parsing and
   source/digest checks.
3. A Lean `PythonDFSListTrace` is a proof-carrying object. Its constructors
   require an actual Lean proof of every adjacent `PythonDFSStep`.

The exporter never emits `accepted := true`, a `PythonDFSStep` proof, or a
`PythonDFSReachable` proof. It cannot certify transitions by itself.

## Existing formal model reused

The audited Lean module already contains:

- `PythonDFSState` and `pythonDFSStateToLean`;
- `PythonDFSStep` with `advance`, `push`, and non-root `pop`;
- `PythonDFSTerminalSuccess` and `PythonDFSRootExhaustion`;
- `PythonDFSReachable`;
- `python_dfs_step_refines_lean`;
- `python_dfs_reachable_refines_lean`;
- `python_terminal_success_refines_lean` and
  `python_root_exhaustion_refines_lean`;
- the existing invariant-preservation and abstract termination development.

The T9 proof layer reuses these declarations. It does not redefine the DFS
transition semantics or duplicate the ranking/termination proof.

## Lean additions

The Lean module now adds:

- `PythonDFSListTrace`: a nonempty list trace indexed by its start and finish
  states. The `snoc` constructor requires a proof of the existing
  `PythonDFSStep` relation for the last adjacent pair.
- `python_dfs_list_trace_to_reachable`: constructs the existing
  `PythonDFSReachable` proof from the proof-carrying list trace.
- `PythonDFSTraceCertificate`: bundles the finite trace, an equality binding
  its start state to the concrete `pythonDFSInitialState`, the starting
  operational invariant, and an explicit terminal-success or root-exhaustion
  event.
- `python_dfs_trace_certificate_reachable`: extracts concrete Python
  reachability.
- `python_dfs_trace_certificate_lean_reachable`: lifts the trace to the
  existing Lean operational reachability relation under the existing modulus
  validity condition.
- `python_dfs_trace_certificate_terminal_refines_lean`: maps the terminal
  event to the existing Lean terminal event.

These theorems are general theorem statements over a *proof-carrying* trace.
They do not infer transition proofs from arbitrary runtime data. The Lean
kernel checks the proof terms supplied for the transition constructors.

## Strict JSON-to-Lean state exporter

New file: `python_trace_to_lean.py`.

It:

- rejects duplicate JSON keys;
- rejects decimal-form numbers and non-standard numeric constants;
- rejects unknown/missing top-level fields;
- checks nested schema keys;
- invokes the T8 independent finite checker;
- requires the source file and checks its SHA-256 and Git blob SHA-1;
- checks that the requested source revision is present;
- exports observed loop-boundary states as `List PythonDFSState` literals;
- embeds source and trace digests as comments for provenance.

The exported Lean definition is **data only**. A compiling imported state
list does not prove that the states are adjacent, that the trace hook observed
every transition, or that CPython follows the Lean model.

The Automated Proof Pipeline now generates one real trace from
`signed_sum_solver.py`, exports it, and compiles the generated Lean module.
This checks the JSON-to-Lean data path and Lean syntax on an actual run. It
does not yet produce a `PythonDFSListTrace` proof for that generated sample.

## Tests

New tests in `tests/test_t9_trace_import.py` cover:

- successful export of real observed states;
- duplicate-key rejection;
- decimal-number rejection;
- unknown top-level field rejection;
- trace digest tampering;
- non-exact Boolean-as-integer event sequence rejection;
- unknown nested event-payload field rejection;
- source-file mismatch.

The existing T8 tests remain in place. The main Python regression workflow
discovers both test files.

## Acceptance levels

| Level | T9 status | Evidence boundary |
|---|---|---|
| 1 — certificate representation | **Partially reached** | Lean proof-carrying trace/certificate types exist; exporter emits typed state data. |
| 2 — transition validation | **Proof-carrying only** | Lean requires a proof of each existing `PythonDFSStep`; no executable Bool validator from arbitrary JSON is claimed. |
| 3 — reachability construction | **Theorem implemented; CI pending** | A Lean theorem constructs `PythonDFSReachable` from the proof-carrying list trace. |
| 4 — real trace certification | **Not reached** | The generated sample is imported as data, but no proof object is yet constructed from its observed transitions. |
| 5 — universal refinement | **Not established** | No proof of complete CPython execution semantics or trace-hook completeness exists. |

## Trusted computing base and threat model

- Python generator, Python checker, JSON parser, and SHA digests are untrusted
  with respect to the mathematical transition claim.
- The exporter validates source identity and transport shape, but source
  identity is provenance, not semantic correctness.
- Lean state data is also untrusted until used in a proof.
- A `PythonDFSListTrace` value is trusted only after Lean elaborates and the
  kernel checks its proof term.
- The existing Lean definitions and axioms remain subject to the repository's
  LeanChecker and axiom audit allowlist.
- The CI workflow itself is evidence of reproducibility, not a mathematical
  premise of the theorem.

Tampered state, reordered state, missing state, invalid transition, and
invalid terminal event must fail to construct the corresponding proof object.
Duplicate keys, decimal numbers, unknown fields, digest mismatch, and source
mismatch are rejected by the exporter. A changed SHA cannot by itself prove
or disprove transition correctness.

## Known limitations and next work

1. No generic parser directly inside Lean is added.
2. No executable Lean Bool validator with a proved soundness theorem is added.
3. No automated tactic/compiler currently constructs each
   `PythonDFSStep` proof from exported states.
4. The proof-carrying certificate requires a nonempty DFS run with a starting
   invariant and an explicit terminal event. Empty-input and no-initial-target
   returns are separate Python branches and are not represented by this
   nonempty DFS certificate.
5. The T8 observation hook samples loop boundaries. Its completeness with
   respect to all interpreter microsteps is not formally established.
6. No universal CPython-to-Lean refinement is claimed.

The next concrete research problem is to build a Lean-side transition
certificate synthesizer or a verified executable transition checker whose
soundness theorem constructs `PythonDFSStep` proofs from imported states,
then certify one actual successful and one exhausted trace end-to-end.
