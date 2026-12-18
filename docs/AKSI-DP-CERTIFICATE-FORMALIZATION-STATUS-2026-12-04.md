# AKSI DP Certificate — formalization status

Last verified against branch head: `b3482df9a1d3821be0974e9ada1da458773365ca` (2026-12-13).

## Current verified implementation

### Python

`research/dp_certificate/knapsack_certificate.py` provides:
- a suffix-oriented 0/1-knapsack DP producer;
- an independent verifier that checks every supplied recurrence cell and the selected-item witness without calling the solver;
- strict canonical JSON v0 serialization and parsing;
- duplicate-key rejection at every object depth, exact field sets, and rejection of Boolean-as-integer values;
- explicit limits: 8 MiB UTF-8 payload, 128 items, capacity 4096, and 500,000 DP table cells.

The certificate contains an `(n+1) × (W+1)` table. Producer and verifier are O(nW) in the table dimensions. This is a transparent full-table certificate, not a compact certificate or speedup.

### Lean 4.19

The pinned Lake package in `formal/ed25519` compiles the DP certificate modules:
- Bellman recurrence and suffix-table correspondence;
- direct recurrence checker and its soundness/completeness properties;
- full-table equality with the canonical finite suffix table;
- typed v0 table and full-certificate contracts;
- strict canonical JSON decoder in `AKSI.DPCertificate.JsonBoundary`;
- matching decoder resource limits: 8 MiB payload, 128 items, capacity 4096, and 500,000 table cells;
- Boolean input, witness, and full-certificate acceptance predicates;
- soundness theorem connecting accepted JSON to `DecodedV0Certificate.Valid`.

The JSON decoder accepts only the exact compact canonical representation produced by the Python serializer. Lean's `Json.compress` serialization and Python's descending-key canonical serializer are aligned.

### Shared cross-language fixtures

Both Lean (`include_str`) and Python consume the same 83 deterministic payloads:
- 40 accepted generated certificates;
- 43 rejected payloads, including duplicate keys, unknown fields, Boolean capacity, leading whitespace, malformed claims/tables, and capacity above the configured limit, item-count overflow, and DP-table cell overflow.

The corpus is reproducible with `python research/dp_certificate/generate_differential_corpus.py`; the Python test suite regenerates it in memory and checks byte-for-byte equality with the checked-in fixtures.

The current dedicated workflow passed on the branch head:
https://github.com/MILANA808/milana808.github.io/actions/runs/49067209892

The Python suite passed 18 tests, including the 1,000-instance deterministic comparison with exhaustive subset enumeration, shared-corpus regeneration, resource-limit regressions, rejection of non-object certificate inputs (`None`, list, string, integer), and oversized selected-index witnesses. Lean compiled all modules, all 83 shared differential payload checks, and the theorem axiom audit.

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
4. Python and Lean agree on all 83 shared deterministic canonical and malformed payload fixtures.
5. CI compiles the formal modules and runs the regression suite.

Not established:
- a formal verification of the Python implementation;
- a theorem proving equivalence of Python and Lean acceptance for every possible payload;
- arbitrary noncanonical JSON acceptance (the decoder intentionally rejects it);
- compactness or an asymptotic improvement;
- any cryptographic break or new ECDLP result.

## Next work

1. Add a generated deterministic differential corpus and compare both implementations on every payload.
2. Expand the corpus with property-based and fuzz-generated cases, and investigate a formal correspondence theorem between Python and Lean acceptance.
3. Review the full PR change set semantically before merging into `main`.

Run Python tests from the repository root:

```bash
python -m unittest discover -s research/dp_certificate -v
```


## Follow-up hardening (2026-12-13)

`verify_certificate` now rejects non-dictionary certificate inputs with `False` before reading fields. Regression coverage was added for `None`, list, string, and integer inputs. CI run [49071455140](https://github.com/MILANA808/milana808.github.io/actions/runs/49071455140) passed both Python (17 tests) and Lean on commit `68a23d8590b929ccaf97090cbbd59ec6a7754dd9`.

The Lean witness boundary also rejects a selected-index list longer than the item list before resolving indices. This bounds repeated list transformations in the resolver. A shared malformed JSON fixture exercises this rejection in both implementations.

The dedicated workflow now also runs the eight toy ECDLP relation-pipeline tests and the BSGS/Pollard-rho baseline script; the expanded checks passed in [run 49071999222](https://github.com/MILANA808/milana808.github.io/actions/runs/49071999222) on commit `01a3fc399f17b95e4deaa66a6f361616d521db6e`: 18 DP tests, 8 relation-pipeline tests, four-curve BSGS/Pollard-rho smoke run, full Lean build, and theorem axiom audit.
