# AKSI DP Certificate: Direct Recurrence Checker Design

Date: 2026-12-04
Status: design specification; not a completed Lean proof.

## Objective

Replace the current baseline predicate

`candidate = finiteSuffixTable items capacity`

with a checker that validates a supplied finite suffix-DP table locally, by checking its shape, base row, and Bellman transitions. The checker must not construct the canonical table and compare the two whole values.

## Certificate convention

For items `items = [a_0, ..., a_(n-1)]` and capacity `W`, the certificate contains rows `R_0, ..., R_n`, each with cells for capacities `0, ..., W`.

- Exactly `n + 1` rows.
- Exactly `W + 1` natural-number cells in every row.
- The terminal row `R_n` consists only of zeroes.
- For each item index `i < n` and capacity `c <= W`:

  `R_i[c] = max(R_(i+1)[c], a_i.value + R_(i+1)[c - a_i.weight])` when `a_i.weight <= c`;

  otherwise

  `R_i[c] = R_(i+1)[c]`.

The conditional is important: the exclude transition is always available; the include transition is available only when the item fits. This is equivalent to the shared core's Bellman recurrence, whose out-of-capacity include branch contributes zero under `max`.

## Proposed checker decomposition

1. `rowHasWidth W row`: checks `row.length = W + 1`.
2. `rowIsZero W row`: checks the terminal row has the required width and all cells are zero.
3. `transitionCell item nextRow c`: computes the expected value at capacity `c`, using total list access with a safe default only after shape validation, or a proof-carrying bounded accessor.
4. `rowMatchesTransition item W current next`: checks every capacity from zero through W against the Bellman transition.
5. `checkRows items W rows`: consumes items and rows in lockstep; rejects missing rows, extra rows, and malformed widths.
6. `acceptsRecurrenceTable`: exposes the executable Boolean result.

## Proof obligations

- **Shape soundness:** acceptance implies exactly `items.length + 1` rows and `W + 1` cells per row.
- **Base soundness:** the final row is all zeroes.
- **Transition soundness:** every accepted adjacent row pair satisfies the Bellman recurrence at every capacity in the certificate range.
- **Table-to-model theorem:** the accepted finite table equals `finiteSuffixTable items W`.
- **Optimum extraction:** the first row's cell at capacity `W` equals `dp items W`.
- **Malformed-input safety:** wrong row counts and widths return false; no partial indexing or panic is permitted.

## Engineering constraints

- The checker must inspect the supplied table directly; it must not call `finiteSuffixTable` or `dp` to decide acceptance.
- Use bounded iteration over `List.range (W + 1)` or a structurally recursive capacity traversal.
- Avoid unchecked `get!`; if list indexing is used, make the width precondition explicit and prove the access is in bounds.
- Keep the existing canonical equality checker temporarily as a reference baseline until the recurrence checker and its soundness proof compile in CI.
- Add adversarial tests for missing/extra rows, short/long rows, a nonzero terminal cell, and a single altered transition cell.
- Preserve the distinction between Lean theorem results and Python/JSON transport correctness. This specification does not claim that Python JSON has been parsed or verified by Lean.

## Acceptance criteria for declaring this milestone complete

The milestone is complete only when:
1. the executable Lean checker validates the recurrence directly;
2. Lean proves acceptance implies the table invariant and the DP optimum claim;
3. malformed dimensions are rejected without exceptions;
4. the Lean CI job compiles all new modules;
5. regression tests cover valid and tampered tables.

Until then, the current `TableVerifier.lean` remains a canonical-table equality baseline, not the direct recurrence checker.
