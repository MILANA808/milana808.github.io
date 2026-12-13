# AKSI Knapsack Certificate Format — v0

Status: implemented in Python and decoded/validated by Lean; interoperability evidence is finite, not a universal cross-language equivalence proof. Last checked: 2026-12-13.

## Mathematical problem

Input is an ordered finite list of items and a non-negative capacity. Each item has a strictly positive integer weight and a non-negative integer value. Each input position may be selected at most once. Maximize total value subject to total weight not exceeding capacity.

## Canonical JSON transport envelope

The logical envelope contains exactly five top-level fields:
- `schema`: `aksi.knapsack.dp-certificate.v0`;
- `instance`: exactly `weights`, `values`, and `capacity`;
- `table`: the complete suffix-oriented DP table;
- `selected_indices`: strictly increasing selected item positions;
- `claimed_value`: the witness value and optimum claimed by the certificate.

The canonical wire encoding is compact JSON with object keys sorted in descending lexical order at every object level. No insignificant whitespace is permitted. This exact byte representation matches the Lean 4.19 `Json.compress` output used by the decoder.

The example below is illustrative; the three valid and four invalid shared payloads live in `formal/ed25519/AKSI/DPCertificate/fixtures/`.

## Table semantics

For n items and capacity W, table has n+1 rows and each row has W+1 entries. Entry table[i][c] is the optimum for the suffix beginning at item i with remaining capacity c.

- Base row: table[n][c] = 0 for every c in [0, W].
- If weight[i] > c: table[i][c] = table[i+1][c].
- Otherwise: table[i][c] = max(table[i+1][c], value[i] + table[i+1][c-weight[i]]).
- Claimed optimum: table[0][W].

## Witness semantics

`selected_indices` must be strictly increasing, distinct integers in [0, n). Its total weight must be at most W and its total value must equal `claimed_value`. Recurrence verification establishes the DP upper bound; the witness establishes attainability.

## Validation rules

- Parse integers exactly; reject booleans where an integer is required.
- Reject negative capacity, non-positive weights, and negative values.
- Reject unsupported schema versions, malformed dimensions, unknown fields, duplicate object keys, and out-of-range or duplicate indices.
- Never trust `claimed_value` or table entries without checking them.
- Resource limits on payload size, n, W, and total table cells are implementation policy and remain to be enforced explicitly at the transport boundary.

## Implementations

Python:
- `serialize_certificate` emits the canonical v0 envelope.
- `verify_serialized_certificate` rejects duplicate keys at every nesting level, validates types and exact field sets, checks the recurrence and witness, then requires exact canonical re-serialization.
- The checker does not call the solver.

Lean:
- `AKSI.DPCertificate.JsonBoundary.decodeV0Certificate` parses canonical JSON into typed values.
- `acceptsV0Input` validates the schema, parallel arrays, positive weights, and recurrence table.
- `acceptsV0Witness` validates ordered indices, feasibility, and claimed value.
- `acceptsV0Json` combines parsing and typed acceptance.
- `acceptsV0Json_sound` proves accepted JSON decodes to a certificate satisfying `DecodedV0Certificate.Valid`.

## Resource bounds

Both implementations reject payloads larger than 8 MiB, instances with more than 128 items, capacities above 4096, or tables whose expected dimensions exceed 1,000,000 cells. These are explicit engineering limits, not mathematical restrictions on the underlying knapsack problem.

## Cross-language evidence and limitations

Lean and Python consume the same deterministic corpus of 81 payloads: 40 accepted and 41 rejected. The corpus generator is checked in at `research/dp_certificate/generate_differential_corpus.py`; Python tests regenerate the payloads and compare them byte-for-byte with the shared fixtures. The rejected cases cover duplicate keys, unknown fields, wrong types, tampering, malformed claims, and resource-limit violations. The dedicated CI compiles the Lean examples and passes the Python suite.

This does not prove Python-to-Lean equivalence for all inputs and does not formally verify the Python source. The parser intentionally rejects semantically equivalent but noncanonical JSON formatting. The resource caps are implementation-level guardrails and do not change the mathematical theorem.

## Complexity

The table and current verifier are O(nW). This is a transparent auditable baseline, not a compact certificate, performance improvement, or novelty claim.
