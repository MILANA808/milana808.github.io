# AKSI security audit — 2026-12-01

Base: `main` at `0da3c92a8f0c50e3c9ad76bdb7cae1516711808d`.

This document records findings reproduced by source inspection. It is not a claim that the full repository has been exhaustively audited.

## Confirmed findings

### P0 — canonical JSON drops an own `__proto__` property

File: `aksi-core-v3.js`, `canonical()`.

The object-key sorting reducer uses a normal `{}` accumulator and assigns `a[x] = v[x]`. For the own key `__proto__`, this invokes the legacy prototype setter instead of creating an own data property. The serialized canonical representation can therefore omit user data. Hashes/signatures over this representation do not bind the omitted property.

Required fix: construct a null-prototype accumulator or define own data properties explicitly; add vectors with own `__proto__` keys, nested objects, arrays, and insertion-order permutations.

### P0 — side-effect actions can bypass explicit approval

File: `modules/aksi-agent-orchestrator.js`, `execute()`.

Approval is gated only by `action.requiresApproval`. The registered descriptor separately records `sideEffect`, but execution does not require approval when `sideEffect === true` and `requiresApproval === false`.

Required fix: treat either flag as requiring explicit approval (or reject unsafe registration); test both descriptor combinations and ensure no action callback runs when approval is absent or denied.

### P0 — approval input is mutable across the approval/execution boundary

File: `modules/aksi-agent-orchestrator.js`, `validatePlan()` and `execute()`.

The plan step wrapper is frozen, but `step.input` is not cloned/frozen. The approval callback receives that object and the action later receives the same reference. A callback can mutate the approved parameters before execution.

Required fix: snapshot input before approval, pass an isolated immutable snapshot to approval, and execute exactly the approved snapshot. Define supported input types and reject values that cannot be safely cloned. Add a regression test that mutates the callback's input and asserts execution sees the original approved value.

### P1 — branch protection is disabled on main

GitHub branch metadata for `main` reports `protected: false` and `protection.enabled: false`. This is a repository governance risk, not an application runtime defect. Configure required reviews/status checks in repository settings; this cannot be safely changed through the current available code-only workflow.

## Scope and limits

- Source files were inspected on the current `main` commit above.
- No production code is changed by this audit note.
- No CI result is implied by these source findings.
- Additional review is required for browser load order, backend integration, storage failure behavior, cryptographic identity trust, ledger integrity, and complete E2E coverage.
- No PR is merged and `main` is untouched.
