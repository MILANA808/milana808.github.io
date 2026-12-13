# AKSI DP Certificate: Direct Recurrence Checker

Date: 2026-12-04; implementation status updated 2026-12-13.

<badge>Implemented and CI-compiled</badge>

## Objective

Validate a supplied finite suffix-DP table locally by checking its shape, base row, and Bellman transitions. The checker must inspect the supplied table rather than construct a canonical table and compare the two whole values.

## Certificate convention

For items `items = [a_0, ..., a_(n-1)]` and capacity `W`, the certificate contains rows `R_0, ..., R_n`, each with cells for capacities `0, ..., W`.

- Exactly `n + 1` rows.
- Exactly `W + 1` natural-number cells in every row.
- The terminal row `R_n` consists only of zeroes.
- For each item index `i < n` and capacity `c <= W`:

  `R_i[c] = max(R_(i+1)[c], a_i.value + R_(i+1)[c - a_i.weight])` when `a_i.weight <= c`;

  otherwise `R_i[c] = R_(i+1)[c]`.

## Implemented Lean modules

- `AKSI.DPCertificate.RecurrenceChecker`: executable direct recurrence acceptance predicate.
- `AKSI.DPCertificate.RecurrenceCheckerTests`: regression examples for valid and malformed tables.
- `AKSI.DPCertificate.FullTableEquality`: theorem connecting accepted finite recurrence tables with the canonical finite suffix table.
- `AKSI.DPCertificate.JsonBoundary`: separate strict canonical JSON transport decoder and soundness theorem.

The dedicated CI compiles the recurrence checker, tests, full-table theorem, and JSON boundary under the pinned Lean 4.19 toolchain.

## Proof obligations and current status

- Shape soundness: acceptance implies the required row and column dimensions.
- Base soundness: the terminal row is all zeroes.
- Transition soundness: each accepted adjacent row pair satisfies the Bellman recurrence for every capacity in the certificate range.
- Table-to-model theorem: the accepted finite table equals `finiteSuffixTable items W`.
- Optimum extraction: the first row's cell at capacity `W` equals the mathematical DP value.
- Malformed dimensions: missing/extra rows and short/long rows are rejected by the checker.

## Engineering boundary

The checker inspects the supplied table and does not use `finiteSuffixTable` or `dp` as its acceptance decision. The JSON decoder is a separate layer: transport parsing and mathematical table acceptance are distinct responsibilities.

The JSON decoder currently accepts only strict compact canonical JSON. The shared cross-language fixture matrix checks three accepted and four rejected payloads. This finite interoperability evidence is not a theorem of equivalence for all Python and Lean inputs.

## Complexity and limitations

The certificate and verifier are O(nW) in table dimensions. There is no compact-certificate or asymptotic speedup claim. Resource caps for hostile or oversized JSON payloads remain a transport-hardening task.
