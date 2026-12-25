# AKSI T10 — Automatic Lean Transition Proof Synthesis

## Audit baseline

T10 is a separate research branch initially based on T9 PR #450 at source HEAD
`dec6f06c305de8341fef616b8e51a55abae204db`. The T9 branch has since
advanced; the current corrected source HEAD is recorded below. This T10
branch has not yet been rebased onto that correction.

T9 PR #450 remains open and Draft. Pipeline #537 (run
`51691820180`) failed during Lean elaboration. Two concrete compiler errors
were corrected in commit `250c86e4aa4c147239115faeacfc69baeae0d8af`.
Pipeline #538 (run `51692232192`) resolved Lean dependencies, passed the
finite signed-sum regression, and entered `lake build --wfail`; its final
result had not yet been established at this audit. A further T9 commit
`facf0a4b0b955e83088447a914482d4fbe85a8c7` adds a helper theorem deriving
the Python initial-state invariant from the existing Lean initialization
invariant and `python_initial_state_refines_lean`. A fresh exact-HEAD pipeline
was queued as run `51692522769`.

No T9 merge is authorized by this audit. Do not merge before the exact T9
HEAD has completed the full required checks.

## Exact existing transition semantics

The existing `PythonDFSStep` is reused. It has exactly three constructors:

### advance

Input stack must be `rest ++ [frame]`. The old cursor satisfies
`frame.nextCoefficient ≤ r`; the indexed weight must exist. The transition
increments only the active frame cursor and leaves `path` unchanged.
Crucially, the constructor also requires negative branch guards:
- no viable nonterminal child exists (`hnotPush`);
- no terminal success exists (`hnotSuccess`).

A recognizer cannot identify advance merely from “cursor changed by one”.
It must recompute the candidate child and terminal-success conditions.

### push

Input stack must be `rest ++ [parent]`. The coefficient equals the old
parent cursor; the indexed weight exists; the child index is parent index + 1;
the child partial sum is parent partial plus coefficient times weight; the
child cursor is `-r`; child candidates equal the executable viability filter;
the child is nonterminal and viable.

Output stack is `rest ++ [parent with cursor + 1, child]`; output path is
input path appended with the coefficient. Parent cursor advancement and child
creation are one atomic Lean relation, although CPython performs intermediate
mutations while executing the loop.

### pop

Input stack must be `rest ++ [parent, child]`; child cursor is beyond radius.
Output removes child, retains parent, and applies `dropLast` to path.
Root pop is not this constructor: it is the separate
`PythonDFSRootExhaustion` event and preserves the path.

## T10 recognizer design

Do not use a caller-supplied constructor tag. The input pair itself must
determine the branch.

The sound implementation should return a typed witness, not a bare Bool:
an option/sum carrying a constructor-specific witness from which Lean can
construct `PythonDFSStep r weights moduli previous next`.

The implementation must inspect the finite stack shapes and verify every
field equation and guard. A final soundness theorem should have the shape:

`recognizePythonDFSTransition ... = some witness -> PythonDFSStep ...`

The exact return type must be chosen after checking whether the constructor
witness can be represented without duplicating the state model.

A tempting implementation using `Classical.propDecidable` or
`Classical.choice` is not an executable recognizer. It may yield a
kernel-checked proposition but does not satisfy the automatic computational
recognition goal. Prefer explicit decidable comparisons and a constructive
sum of constructor witnesses. If this cannot be implemented without a
classical/noncomputable step, document that limitation rather than presenting
it as executable synthesis.

## Trace construction

Once one-step recognition returns a proof, recurse over the ordered state
list without sorting, repairing, skipping, or normalizing states. Reject an
empty list. For each adjacent pair, call the recognizer and build the existing
`PythonDFSListTrace` by induction. Keep terminal success and root exhaustion
as separate terminal relations; do not model them as ordinary steps.

## Critical trust boundaries

- Python generator/checker and JSON exporter are untrusted for transition
  correctness.
- SHA-256 and Git blob SHA-1 establish provenance/integrity relative to
  supplied bytes, not semantic truth or authenticity.
- Lean data literals are untrusted until checked by Lean propositions.
- The Lean kernel checks constructed proof terms.
- The existing Lean transition relation is the formal specification. This
  task does not prove that all CPython executions implement it.
- A finite successful trace is not universal implementation refinement.

## Current blockers and next actions

1. Complete T9 Pipeline #537 on exact HEAD
   `dec6f06c305de8341fef616b8e51a55abae204db`.
2. Inspect compiler/LeanChecker output before making any T10 Lean edits.
3. Add a constructive one-step recognizer using explicit constructor witnesses.
4. Prove recognizer soundness and rejection of malformed transitions.
5. Build list-trace proof construction from adjacent states.
6. Add positive tests for advance/push/pop and negative mutations of cursor,
   path, stack, partial sum, candidates, index, and parameters.
7. Exercise at least one real successful run and one root-exhaustion run.
8. Run full exact-HEAD pipeline, LeanChecker, axiom audit, placeholder scan,
   Python regressions, generated trace compilation, and Velvet.
9. Only then consider merging T9. Keep T10 as a separate Draft until its
   own checks pass.

## Acceptance status at branch creation

No T10 recognizer or new theorem is claimed as implemented by this audit note.
This commit records the audited semantics and a constructive implementation
plan. T10 acceptance levels remain pending.


## Follow-up audit: T9 Pipeline #537 failure and correction

The exact T9 source HEAD `dec6f06c305de8341fef616b8e51a55abae204db`
was checked by Pipeline #537 (run `51691820180`). Python regression and
Velvet setup succeeded, but the Lean build failed before LeanChecker,
placeholder rejection, and axiom audit could run. The compiler reported two
concrete errors in the new T9 declarations:

1. The `PythonDFSListTrace.singleton` induction alternative was written
   with one pattern variable although Lean expected zero.
2. The root-exhaustion refinement proof introduced
   `pythonDFSStateToLean exhausted` as the existential witness even though
   the target existential was over `PythonDFSState`. The witness must be
   `exhausted`; the relation proof performs the state translation.

Both exact defects were corrected in T9 commit
`250c86e4aa4c147239115faeacfc69baeae0d8af` on the T9 branch.
A new exact-HEAD pipeline was queued as run `51692232192` at the time of
this update. This is a correction, not yet a verified pass. No merge is
permitted until that run completes all mandatory checks.

The original T9 failure also exposed why the `#print axioms` lines alone
cannot be treated as acceptance: the failed build printed
`sorryAx` in the terminal-refinement declaration after the elaboration
errors. This declaration must be rechecked after the compiler errors are
fixed, and the axiom audit must complete independently.

## T10 implementation status

At this point the T10 branch contains this audit and design document only.
There is no executable transition recognizer, no proof synthesizer, and no
new T10 soundness theorem yet. The implementation target remains a
constructive finite recognizer that derives the constructor from the two
states and builds a kernel-checkable `PythonDFSStep`. Do not replace this
with a classical decision procedure or a theorem whose input already
contains the desired transition proof.


## Subsequent T9 work: deriving the initial invariant

The previous certificate required a field
`startInvariant : DFSOperationalStateInvariant ... (pythonDFSStateToLean start)`.
That field is a proof obligation supplied by whoever constructs the
certificate. It is not automatically obtained merely from the JSON start
state.

To close this specific gap, T9 commit
`facf0a4b0b955e83088447a914482d4fbe85a8c7` adds
`python_initial_state_invariant`. Under the same explicit initialization
hypotheses used by `initial_state_invariant` (nonempty weights, duplicate-free
moduli, valid moduli, and nonempty initial viable candidates), it transports
the existing invariant across
`python_initial_state_refines_lean`. This is a proof-producing bridge, not
a proof that the hypotheses themselves are true for arbitrary input.

The helper is not yet accepted: its exact HEAD requires a completed
`lake build --wfail`, LeanChecker, axiom audit, placeholder scan, and the
rest of the full pipeline. Run `51692522769` was queued for that exact HEAD.

The T10 branch itself still has no executable recognizer. The initial-state
helper does not solve the one-step recognition problem and must not be
presented as T10 transition synthesis.


## T10.2 implementation update — 2026-12-25

The POP recognizer is no longer merely a design proposal. PR #452 now contains the proof-carrying `pythonDFSLastTwo` extractor, `pythonDFSRecognizePop`, soundness and completeness theorems, and five negative examples. The first code-complete HEAD `9cb661f71afcf91d6ca62ad9c9e91581d54f93d8` passed the full existing proof pipeline.

A separate axiom audit has been added for the executable extractor and recognizer, rejecting `Classical.choice`, `Classical.decEq`, and `Classical.propDecidable`. The negative examples and this theorem-specific gate are awaiting final exact-head CI. Until that run passes, POP is IMPLEMENTED / BUILD-VERIFIED at the earlier code HEAD, but the complete T10.2 release is not yet VERIFIED.

ADVANCE and PUSH recognizers, a unified decider, arbitrary trace recognition, and proof synthesis remain NOT IMPLEMENTED. The abstract DFS model still does not establish universal refinement of every concrete Python interpreter-loop step.


## T10.2 release status — 2026-12-25

The earlier statements in this document that no executable transition recognizer existed describe the pre-T10.2 state and are historical. The POP recognizer is now implemented and verified in the main-branch integration PR #457 at source SHA `2ec4ee57fa3497ad62eadf2bcc70d65b94ffd523` (Pipeline #51711070361; provenance #51711070409; Structure Discovery #51711070521).

This does **not** complete automatic transition-proof synthesis for the whole DFS. Only POP has a constructive executable recognizer. ADVANCE and PUSH recognizers, a unified transition decider, and universal Python-source refinement remain open research tasks.


## Post-merge status — 2026-12-25

T10.2 POP recognition is merged into `main` at `9685aaf07aa3d1a9d76348d16a7212aed0b5f1d2` (PR #457). The exact integrated tree passed the post-merge proof pipeline and provenance attestation. Earlier statements in this document that no executable POP recognizer existed are historical and superseded by the T10.2 update.

The overall transition-proof program is not complete: ADVANCE/PUSH recognizers and a unified constructive transition decider remain open.
