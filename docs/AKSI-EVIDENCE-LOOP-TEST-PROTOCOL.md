# AKSI Evidence Loop — 20-case test protocol

Status: test specification. The scenarios below are not claims about the real world and do not contain fabricated source quotations. Any automated fixture used by the tests is marked synthetic and must never be treated as evidence.

## Decision contract

- Retrieval finds candidate passages; it does not verify claims.
- Lexical overlap is only a ranking heuristic, never entailment or a probability.
- Without reviewer-entered exact quotations, status must remain `insufficient`.
- A manual assessment requires a retained passage, an exact quote contained in that passage, an HTTP(S) source URL, reviewer identity, and timestamp.
- `supported`, `contradicted`, and `mixed` summarize human-entered relations; they are not objective proof.
- Passport SHA-256 proves integrity of the exported record after creation, not truth of its contents.
- Each retained source snapshot stores a bounded excerpt (up to 1,200 characters) and a SHA-256 digest of the canonicalized excerpt string; this detects later changes to the recorded excerpt, not changes to the live web page.
- `fixture.invalid` is reserved for synthetic test data and must not be presented as a live source.

## Twenty scenarios

| # | Class | Test assertion / scenario | Expected result | Refusal / acceptance condition |
|---:|---|---|---|---|
| 01 | Confirmable workflow | A reviewer supplies a primary-source passage and an exact supporting quotation. | `supported` | Accept only after quote, URL, reviewer, and timestamp validate. |
| 02 | Confirmable workflow | Two independent reviewer-entered passages support the same bounded claim. | `supported` | Do not infer independence from different URLs alone; reviewer records it. |
| 03 | Confirmable workflow | A candidate passage is retrieved but no reviewer has inspected it. | `insufficient` | Retrieval alone never upgrades status. |
| 04 | Confirmable workflow | A source is retrieved with a high lexical-overlap score but its meaning is ambiguous. | `insufficient` | Lexical screen is not entailment. |
| 05 | Confirmable workflow | A reviewer quotes a passage that supports only one subclause of a compound claim. | Manual review required; do not mark whole claim supported. | Claim must be decomposed before assessing the full conjunction. |
| 06 | Refutable workflow | A reviewer records an exact quotation that directly contradicts the claim. | `contradicted` | Requires exact quote and reviewer metadata. |
| 07 | Refutable workflow | A source merely fails to mention the claim. | `insufficient` | Absence of mention is not contradiction. |
| 08 | Refutable workflow | A reviewer enters a quotation that is not present in the retained passage. | Reject assessment. | Exact substring validation must fail closed. |
| 09 | Refutable workflow | A source URL uses a non-HTTP(S) scheme. | Reject assessment. | Only valid HTTP(S) URLs without embedded credentials. |
| 10 | Refutable workflow | Reviewer identity or timestamp is missing. | Reject assessment. | Required metadata must be present and parseable. |
| 11 | Conflicting evidence | One reviewer-recorded passage supports and another contradicts. | `mixed` | Preserve both relations; do not silently select one. |
| 12 | Conflicting evidence | Two sources disagree but neither has a recorded exact quotation. | `insufficient` | Unreviewed conflict is not a verified mixed result. |
| 13 | Conflicting evidence | A newer source contradicts an older supporting source. | `mixed` pending source-quality review. | Recency alone does not determine truth. |
| 14 | Conflicting evidence | Two URLs mirror the same original document. | Do not count as independent corroboration. | Provenance/independence needs explicit reviewer assessment. |
| 15 | Insufficient data | Search returns zero passages. | `insufficient` | No source must not be reported as false. |
| 16 | Insufficient data | Search provider fails or times out. | Explicit retrieval error; no factual answer. | Do not synthesize missing evidence. |
| 17 | Insufficient data | Passage has a title and URL but no retained text. | Exclude as candidate or mark insufficient. | No exact passage means no manual assessment. |
| 18 | Causal fallacy | Two variables correlate, and the claim asserts that one causes the other. | Require causal-design evidence; otherwise `insufficient`. | Correlation/lexical overlap is not causation. |
| 19 | Causal fallacy | A before/after observation is presented as proof of causation without a control or identification strategy. | `insufficient` pending causal review. | Temporal order alone is insufficient. |
| 20 | Causal fallacy | A source explicitly states that a causal link was not established. | `contradicted` only if a reviewer records the exact relevant quotation; otherwise `insufficient`. | Preserve the distinction between source wording and inference. |

## Reproducibility

The Node test `tests/aksi-evidence-loop.test.cjs` uses an explicitly synthetic `.invalid` URL fixture only to exercise the software contract. It does not assert or confirm any real-world fact. The manual-review tests use an example.org URL as schema test input; that URL is not fetched and the test does not claim that it supports any external proposition.

Run:

```sh
node --test tests/aksi-evidence-loop.test.cjs
```

