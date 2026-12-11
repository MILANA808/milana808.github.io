# AKSI Knapsack Certificate Format — v0

Status: interoperability specification only; not yet a Lean-verified parser.

## Mathematical problem

Input is an ordered finite list of items and a non-negative capacity. Each item has a strictly positive integer weight and a non-negative integer value. Each input position may be selected at most once. Maximize total value subject to total weight not exceeding capacity.

## Canonical JSON transport envelope

```json
{
  "schema": "aksi.knapsack.dp-certificate.v0",
  "instance": {"weights": [2, 3, 4], "values": [4, 5, 7], "capacity": 5},
  "table": [
    [0, 0, 0, 4, 5, 9],
    [0, 0, 0, 5, 5, 5],
    [0, 0, 0, 0, 7, 7],
    [0, 0, 0, 0, 0, 0]
  ],
  "selected_indices": [0, 1],
  "claimed_value": 9
}
```

The example is illustrative. Python now provides `serialize_certificate` and `verify_serialized_certificate` for this complete envelope. The parser rejects unknown top-level and instance fields, unsupported schema identifiers, malformed values, and booleans where integer values are required.

## Table semantics

For n items and capacity W, table has n+1 rows and each row has W+1 entries. Entry table[i][c] is the optimum for the suffix beginning at item i with remaining capacity c.

- Base row: table[n][c] = 0 for every c in [0, W].
- If weight[i] > c: table[i][c] = table[i+1][c].
- Otherwise: table[i][c] = max(table[i+1][c], value[i] + table[i+1][c-weight[i]]).
- Claimed optimum: table[0][W].

## Witness semantics

selected_indices must be strictly increasing, distinct integers in [0, n). Its total weight must be at most W and its total value must equal claimed_value. Recurrence verification establishes the DP upper bound; the witness establishes attainability.

## Validation rules

- Parse integers exactly; reject booleans where an integer is required.
- Reject negative capacity, non-positive weights, and negative values.
- Reject unsupported schema versions, malformed dimensions, and out-of-range or duplicate indices.
- Never trust claimed_value or table entries without checking them.
- Resource limits on n, W, and total table cells are implementation policy, not mathematical theorems.

## Current proof boundary

Python now serializes and parses the complete v0 envelope and validates recurrence cells and the witness without calling the solver. Tests cover round-trip parsing, tampering, unknown fields, and boolean-as-integer rejection.

Lean proves exact optimality of the mathematical recurrence and a proof-carrying certificate interface. It does not yet parse this format or prove that Python's table-checking procedure implies the Lean predicates.

The table and current checker are O(nW). This is a transparent baseline, not a compact certificate or a novelty claim.