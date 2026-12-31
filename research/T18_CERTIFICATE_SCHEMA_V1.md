# T18 certificate schema v1 — design RFC

**Status:** proposed contract for review; not frozen, not implemented, and not a Lean theorem.  
**Scope:** finite rational transition matrices and harmonic observables only.  
**Parent design:** `research/T18_MARKOV_HARMONIC_DESIGN.md`

## 1. Trust boundary

The discovery solver is untrusted. It may emit a candidate certificate, but it does not get to certify its own output. The independent evaluator and Lean checker recompute every mathematical condition from the encoded transition matrix and candidate. No residual, row sum, determinant, rank, or uniqueness boolean supplied by the solver is accepted as proof data.

The certificate is a finite algebraic object. It does not encode a probability space, filtration, conditional expectation, almost-sure absorption, or hitting-probability semantics. Solver/run metadata (algorithm version, input/output hashes, and holdout seed commitment) belongs in a separately versioned experiment manifest, not in this mathematical certificate; it is provenance, never proof data.

## 2. Canonical state model

- States are exactly the integers `0, ..., n-1`; this is the sole state ordering.
- `n` is at least 3, and at least one state is interior (the ascending complement of the boundary set is nonempty). This keeps the v1 discovery task from accepting a vacuous zero-dimensional uniqueness claim.
- The transition matrix is dense and row-major with exactly `n` rows and exactly `n` entries per row. Dense encoding avoids ambiguous sparse-zero, duplicate-edge, and ordering semantics in v1.
- Every rational is a pair `[numerator, denominator]` of canonical base-10 integer **strings**. The numerator grammar is `0` or an optional `-` followed by a nonzero digit and then digits; the denominator is a positive nonzero digit followed by digits. Numerator and denominator are coprime; zero is encoded only as `["0","1"]`. No plus sign, leading zero, negative zero, decimal, exponent, JSON number, whitespace, or negative denominator is accepted. String encoding avoids silent precision loss in JavaScript JSON number parsing; implementations must parse the decimal strings into arbitrary-precision integers.
- Every entry is nonnegative, and every row sums exactly to one.
- Boundary indices are strictly increasing, unique, in range, and contain at least two states. For v1, every boundary state is absorbing: its matrix row is exactly the corresponding unit row.
- Boundary values are exact rationals using the same canonical encoding. At least two boundary values must differ; this makes the required observable nonconstant.
- The observable vector has exactly `n` canonical rationals and agrees with every declared boundary value.
- Interior indices are derived, not supplied: the ascending complement of the boundary indices.

## 3. Proposed JSON shape

```json
{
  "schema": "aksi.t18.harmonic-certificate",
  "schema_version": 1,
  "state_count": 5,
  "transition": [
    [["1","1"],["0","1"],["0","1"],["0","1"],["0","1"]],
    [["1","3"],["0","1"],["1","3"],["1","3"],["0","1"]],
    [["0","1"],["1","2"],["0","1"],["0","1"],["1","2"]],
    [["0","1"],["1","4"],["0","1"],["0","1"],["3","4"]],
    [["0","1"],["0","1"],["0","1"],["0","1"],["1","1"]]
  ],
  "boundary": [
    {"state":0,"value":["0","1"]},
    {"state":4,"value":["1","1"]}
  ],
  "observable": [["0","1"],["5","9"],["7","9"],["8","9"],["1","1"]],
  "uniqueness": {
    "claimed": true,
    "inverse_of_i_minus_q": [
      [["4","3"],["4","9"],["4","9"]],
      [["2","3"],["11","9"],["2","9"]],
      [["1","3"],["1","9"],["10","9"]]
    ]
  }
}
```

The example is illustrative only; it is not a hidden test and must not be treated as one. The matrix shown is the public branching fixture C. The inverse witness is checked from scratch against the derived interior block.

## 4. Exact semantics of the uniqueness witness

Let `B` be the boundary indices and `T` their ascending complement. Let `Q` be the submatrix of `P` indexed by `T × T`, and `A = I - Q`.

If `uniqueness.claimed` is true, the inverse witness must be a dense `|T| × |T|` rational matrix `W`. The checker verifies both exact products:

- `A * W = I`
- `W * A = I`

Only then may the formal theorem conclude uniqueness of the interior solution for the fixed boundary values. The checker must not trust a determinant string, a rank value, or a solver-supplied uniqueness flag.

If uniqueness is not claimed, v1 encodes exactly `{"claimed": false}` and forbids an inverse field. No uniqueness statement may be displayed or inferred. A missing witness is not evidence of non-uniqueness; it means uniqueness was not certified.

## 5. Recomputed checks (never solver assertions)

The independent evaluator and Lean checker independently derive and verify:

1. exact top-level schema and version; reject unknown, missing, duplicate, or wrongly typed fields;
2. dimensions, state indexing, canonical ordering, and all rational encodings;
3. non-negativity and exact row sums of `P`;
4. absorbing boundary rows and exact boundary-value agreement;
5. exact harmonicity `h(i) = Σⱼ P(i,j)h(j)` for every state;
6. for arbitrary rational weight vectors `μ`, preservation of total mass under `(μP)(j)=Σᵢ μ(i)P(i,j)`; when `μ` is componentwise nonnegative, independently verify that `μP` is componentwise nonnegative; when `μ` is also normalized, conclude that `μP` is a probability distribution;
7. exact expectation preservation for arbitrary rational initial weights (including signed weights), with the probability-distribution interpretation stated only when `μ` is nonnegative and normalized;
8. the finite-step expectation result by induction in the formal development;
9. both inverse products if and only if uniqueness is claimed.

The universal distribution/expectation theorem is proved over arbitrary `μ` in Lean; it is not reduced to a single sample distribution embedded in this certificate.

## 6. Strict parsing and canonicalization

- UTF-8 only; reject BOM and malformed UTF-8.
- Reject duplicate object keys before ordinary object materialization.
- Reject unknown keys at every object level.
- Require `state_count`, `state`, and `schema_version` to be bounded JSON integers in the ordinary integer grammar; reject floats and exponent notation. Rational numerator/denominator components must be strings matching the canonical grammar above, never JSON numbers.
- Reject negative zero, noncanonical rational pairs, zero/negative denominators, oversized dimensions, ragged matrices, duplicate or unsorted boundary indices, and out-of-range indices.
- Apply an explicit implementation limit for `n` and total matrix entries before allocation; the limit must be declared in the evaluator and Lean parser documentation and tested at both sides of the boundary.
- Do not put a self-hash inside the certificate. If content hashes are needed for experiment provenance, define a separate canonical byte representation and hash it externally; the certificate checker must not treat a hash as a mathematical proof.

### 6.1 Pinned Lean parser audit — blocking finding

The repository's formal project pins Lean/Mathlib 4.34.1. The exact Lean source at tag `v4.34.1`, `src/Lean/Data/Json/Parser.lean` (source blob `e0bf1a0114e453a1460c634a0554a5df731dc816`), was inspected directly.

The pinned `Json.Parser.objectCore` inserts each parsed key with `kvs.insert k v` and does not test whether the key already exists. Therefore duplicate keys are silently overwritten (last value wins) before the resulting `Json.obj` is returned. A duplicate-key rejection requirement is **not** satisfied by calling `Lean.Json.parse` and validating the resulting object.

The same parser source has no application-level nesting-depth limit in its recursive array/object parser. Its JSON number exponent path can shift a `JsonNumber` by a caller-supplied exponent; the certificate must not let untrusted exponent notation trigger large intermediate allocations before schema validation. The raw byte cap alone is not a substitute for token, exponent, and nesting limits.

**Implementation rule:** direct `Lean.Json.parse` on untrusted certificate bytes is prohibited for v1 unless a bounded pre-parser has already rejected duplicate keys, disallowed numeric forms, excessive nesting, oversized tokens, BOM, and invalid UTF-8 before tree materialization. The safer alternative is a dedicated bounded parser that produces the certificate structure directly. Duplicate-key comparison must use decoded JSON key strings, so escaped-equivalent names (for example, `"a"` and `"\\u0061"`) are duplicates too.

A pre-parser followed by `Json.parse` is acceptable only if tests establish that both passes accept exactly the same JSON grammar and the pre-parser enforces every resource/security limit before the second pass. Do not claim this is implemented until the pinned-toolchain tests prove it.

## 7. Negative and mutation tests

Each mutation must be rejected for the intended semantic reason:

- row sum changed away from one;
- probability made negative while keeping syntactically valid rational encoding;
- probability mass redistributed while preserving row sum but breaking harmonicity;
- one observable coordinate changed;
- one boundary value changed;
- a boundary row made non-absorbing;
- one inverse entry changed so one of the two products fails;
- matrix row/column order permuted without updating the rest;
- duplicate JSON key, unknown field, BOM, malformed UTF-8, zero denominator, unreduced fraction, negative denominator, noncanonical integer strings, JSON-number rational components, float, ragged row, duplicate boundary index, and out-of-range index.

A generic parse rejection is not sufficient for semantic mutations; tests must assert the intended failure class.

## 8. Open decisions before freezing

1. **Provisional v1 resource profile (proposal, not yet runtime-validated):** `3 ≤ n ≤ 8`; at least one interior state; at least two boundary states; at most 256 KiB of raw certificate bytes; at most 256 ASCII digits per rational numerator or denominator; and at most `6 × 6` entries in the optional inverse witness. Reject the byte limit before parsing/materializing JSON, and reject dimensions/string lengths before allocating matrices or big integers. These conservative caps cover the public fixtures while bounding dense matrix work. They are not yet accepted implementation limits: benchmark and test them on the pinned Lean toolchain and target runtime, including just-below/at/just-above boundary cases, then either freeze them or document measured replacements.
2. **Blocking parser gate:** implement and test the bounded raw-input parser/pre-parser described in §6.1 against pinned Lean 4.34.1. Demonstrate duplicate-key rejection (including escaped-equivalent keys), rejection of numeric decimals/exponents and overlong integer tokens before allocation, BOM/invalid UTF-8 rejection, and a hard nesting-depth limit. Do not rely on Lean 4.34.1 `Json.parse` alone: its `objectCore` overwrites duplicate keys and its recursive parser has no v1 depth cap.
3. The independent evaluator must be a separately implemented code path and must not import the discovery solver.
4. The Lean representation and parser boundary must be inspected to ensure rational strings are parsed into arbitrary-precision integers and normalized exactly, with no JSON-number precision loss or float conversion.
5. A reviewer independent of the schema author must review this contract before it is declared frozen.
6. A sealed holdout protocol remains separate: commit the discovery artifact first; only then generate and commit a seed commitment; keep holdout data and seed inaccessible to discovery; reveal them only after the evaluator result is fixed. Public fixtures A/B/C are permanently excluded.


## 8.1 Provisional bounded-input profile

The initial implementation should deliberately target small, auditable certificates rather than unbounded matrices. The proposed limits above are a security/resource envelope for v1, not a mathematical restriction on finite Markov chains. A later schema version may raise them only with reproducible resource measurements and matching parser/evaluator/Lean tests. The evaluator must enforce the raw-byte limit before UTF-8 decoding; the parser must enforce token/string and nesting limits before allocating large structures; and rational parsing must reject overlong decimal strings before constructing arbitrary-precision integers. A JSON library that silently discards duplicate keys is insufficient: duplicate-key rejection must happen while reading the raw object structure, before conversion into a map-like JSON object.

## 9. Decision

This document is a reviewable schema proposal, not an accepted/frozen interface. No runtime or Lean implementation should begin until the open decisions are closed, the independent evaluator boundary is reviewed, and the holdout protocol is operationally credible. T18 remains a validation of established finite Markov-chain mathematics, not a novelty claim.
