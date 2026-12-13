# AKSI DP Certificate — formalization status

Last verified against branch head: `3834b4f9c1947f36d00672dc9d804511a62f5055` (2026-12-13).

## Current verified implementation

### Python

`research/dp_certificate/knapsack_certificate.py` provides:
- a suffix-oriented 0/1-knapsack DP producer;
- an independent verifier that checks every supplied recurrence cell and the selected-item witness without calling the solver;
- strict canonical JSON v0 serialization and parsing;
- duplicate-key rejection at every object depth, exact field sets, and rejection of Boolean-as-integer values.

The certificate contains an `(n+1) × (W+1)` table. Producer and verifier are O(nW) in the table dimensions. This is a transparent full-table certificate, not a compact certificate or speedup.

### Lean 4.19

The pinned Lake package in `formal/ed25519` compiles the DP certificate modules:
- Bellman recurrence and suffix-table correspondence;
- direct recurrence checker and its soundness/completeness properties;
- full-table equality with the canonical finite suffix table;
- typed v0 table and full-certificate contracts;
- strict canonical JSON decoder in `AKSI.DPCertificate.JsonBoundary`;
- Boolean input, witness, and full-certificate acceptance predicates;
- soundness theorem connecting accepted JSON to `DecodedV0Certificate.Valid`.

The JSON decoder accepts only the exact compact canonical representation produced by the Python serializer. Lean's `Json.compress` serialization and Python's descending-key canonical serializer are aligned.

### Shared cross-language fixtures

Both Lean (`include_str`) and Python consume the same seven payload files:
- valid: ordinary optimum, empty instance with zero capacity, overweight item;
- rejected: duplicate key, unknown field, Boolean capacity, leading whitespace.

The current dedicated workflow passed on the branch head:
https://github.com/MILANA808/milana808.github.io/actions/runs/49047980927

The Python suite passed 14 tests, including the 1,000-instance deterministic comparison with exhaustive subset enumeration. Lean compiled all modules, all seven shared-fixture examples, and the theorem axiom audit.

## Axiom audit

The audited theorems report only Lean foundational dependencies:
- `dp_is_exact_optimum`, `verified_certificate_is_optimal`, `decodedV0Certificate_to_verifiedCertificate`: `propext`, `Quot.sound`;
- JSON acceptance soundness theorems: `propext`.

No `sorryAx` appeared in those audited dependency reports. A source scan of the changed Lean files found no `sorry`, `admit`, or custom `axiom` declarations; the keyword hits were explanatory comments.

## Exact boundary — what is and is not established

Established:
1. Lean proves the mathematical 0/1-knapsack recurrence has the stated optimum.
2. Lean proves soundness of its typed and JSON acceptance predicates.
3. Python independently checks the supplied DP table and witness.
4. Python and Lean agree on the seven shared canonical and malformed payload fixtures.
5. CI compiles the formal modules and runs the regression suite.

Not established:
- a formal verification of the Python implementation;
- a theorem proving equivalence of Python and Lean acceptance for every possible payload;
- arbitrary noncanonical JSON acceptance (the decoder intentionally rejects it);
- compactness or an asymptotic improvement;
- any cryptographic break or new ECDLP result.

## Next work

1. Add a generated deterministic differential corpus and compare both implementations on every payload.
2. Add explicit resource limits for payload size, item count, capacity, and table cell count at the transport boundary.
3. Review the full PR change set semantically before merging into `main`.

Run Python tests from the repository root:

```bash
python -m unittest discover -s research/dp_certificate -v
```
