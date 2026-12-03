# AKSI Proof Engine v0.1 — design and verification contract

**Status:** design baseline plus first proof-receipt hardening implementation; formal proof engine not yet implemented  
**Branch:** `aksi/proof-engine-v0.1-design`  
**Scope:** mathematical/scientific claims, reproducible computation, counterexample search, and portable verification records.

## 1. Purpose

AKSI Proof Engine is a research assistant for turning a proposed claim into a structured, inspectable verification task. It must distinguish formal proof from numerical evidence, finite testing, heuristic search, and an unverified hypothesis.

The engine is not an oracle and must not label a claim true merely because a model generated an explanation or a computation returned a plausible value.

## 2. Existing repository baseline (observed on main)

The repository already contains several related components. v0.1 must integrate rather than duplicate them:

- `backend/proof.py`: canonical JSON, SHA-256 record hash, optional Ed25519 signature, and a verifier.
- `backend/test_proof.py`: hash round-trip and tamper-detection tests.
- `modules/aksi-semantic-proof-validator.js`: deterministic re-execution of one semantic engine and comparison of output fields.
- `aksi-research-lab.js` and `tests/aksi-research-lab.test.cjs`: Bayesian calculation, gradient descent, and fold partition helpers.
- `tests/aksi-semantic-proof-validator.test.cjs`: detects altered deterministic outputs and proof arrays.

These components do not yet constitute a general mathematical proof engine. Deterministic re-execution is not a formal proof; a record hash is not evidence that a claim is true.

## 3. Mandatory result classes

Every result MUST have exactly one primary class:

| Class | Meaning | Permitted wording |
|---|---|---|
| `FORMAL_PROOF` | A proof object accepted by a named proof checker/kernel under explicit axioms | “Proved in system X from assumptions A” |
| `COMPUTATIONAL_VERIFICATION` | A deterministic computation independently repeated with matching inputs and outputs | “Reproduced computationally” |
| `FINITE_TESTING` | A finite, explicitly described test set passed | “Passed N tests in domain D” |
| `COUNTEREXAMPLE_FOUND` | A concrete input falsifies the stated claim | “Disproved by this counterexample” |
| `HEURISTIC_SUPPORT` | Search, sampling, numerical approximation, or model reasoning supports but does not prove | “Evidence supports; not proved” |
| `UNVERIFIED` | Insufficient evidence or verification unavailable | “Not verified” |

A result may additionally carry multiple evidence items, but it may not collapse these classes into a generic “verified” boolean.

## 4. Input contract

A task is a versioned JSON object with:

- `task_schema`: fixed schema identifier;
- `claim_id`: stable identifier;
- `claim`: exact proposition, without silently rewriting its meaning;
- `domain`: arithmetic, algebra, analysis, combinatorics, cryptography, or another declared domain;
- `variables`: names, types, and domains;
- `assumptions`: explicit axioms, constraints, and preconditions;
- `quantifiers`: explicit universal/existential scope where applicable;
- `units`: required for physical quantities;
- `requested_methods`: permitted checkers/solvers or “auto”;
- `resource_limits`: time, memory, search bounds, and precision;
- `source_refs`: optional provenance references, never treated as proof by themselves.

If the proposition is ambiguous, underspecified, or lacks a domain, the engine must return `UNVERIFIED` with a structured clarification reason rather than inventing assumptions.

## 5. Execution pipeline

1. **Parse:** validate schema and normalize only representation, not mathematical meaning.
2. **Formalize:** produce a typed expression and list every assumption added by the user or system.
3. **Static checks:** type/domain checks, dimensional checks where relevant, and unsupported-operation detection.
4. **Plan:** select independent methods appropriate to the claim class.
5. **Execute:** run deterministic exact arithmetic first where possible; use interval/numerical methods only with precision and error bounds recorded.
6. **Search counterexamples:** state the search domain, bounds, ordering, seed, and whether the search is exhaustive.
7. **Independent check:** verify proof objects with a named checker or recompute using a separately implemented path. Repeating the same function is a reproducibility check, not an independent proof.
8. **Classify:** assign one of the six result classes above.
9. **Receipt:** emit a canonical, versioned record with inputs, assumptions, software versions, method, outputs, evidence, limitations, and integrity metadata.
10. **Replay:** a clean environment can replay the deterministic portion from the receipt.

## 6. Receipt contract

A receipt must include:

- schema/version and unique task ID;
- exact claim and canonicalized input;
- assumptions and their provenance;
- result class and human-readable conclusion;
- method/checker name, version, and configuration;
- exact arithmetic/numeric precision and error bounds, if applicable;
- search bounds, seed, and completeness status;
- evidence artifacts and their hashes;
- execution environment and dependency lock/version identifiers;
- timestamps as metadata, not as proof;
- known limitations and failed/unavailable checks;
- SHA-256 integrity digest;
- optional signature with an independently configured trust anchor.

**Trust rule:** verifying a receipt hash proves only that the bytes match the digest. Verifying a signature under a trusted, externally pinned public key authenticates the signer of the receipt. Neither establishes that the mathematical claim is true.

## 7. Security and correctness requirements

- No `eval`, dynamic code generation, or execution of untrusted proof payloads.
- Bounded execution: explicit limits for time, memory, recursion, search space, and output size.
- Fail closed on malformed schemas, unsupported numeric values, non-finite floats, invalid proof objects, missing checker, and resource exhaustion.
- Preserve exact integers/rationals; never silently convert exact values to binary floating point.
- Numerical claims must carry precision, algorithm, tolerances, and error bounds; “close enough” is not a proof.
- Canonical serialization must reject non-standard JSON values and define treatment of Unicode and numeric representations.
- A public key embedded in the same receipt is not a trust anchor. Trusted signer keys must be pinned/configured out of band.
- Missing or invalid signatures must never be reported as authenticated.
- Model-generated text is untrusted input and is never itself a proof artifact.

## 8. v0.1 acceptance gates

v0.1 is not releasable until all gates pass:

1. Schema validation tests cover valid, malformed, ambiguous, and oversized inputs.
2. Exact arithmetic tests cover integer and rational operations, overflow/resource bounds, and serialization edge cases.
3. Every result class has positive and negative fixtures.
4. Counterexample fixtures include known false claims with explicit counterexamples.
5. At least one formal proof checker is integrated for a narrowly defined supported fragment; otherwise the release must be described as a computational verification prototype, not a proof engine.
6. Deterministic receipts replay in a clean CI job and produce identical canonical outputs (excluding explicitly volatile metadata).
7. Tampering, malformed receipt, untrusted key, missing key, invalid signature, and dependency mismatch tests fail closed.
8. Documentation states the supported mathematical fragment and all known limitations.

## 9. Initial benchmark policy

Do not claim “100 mathematical problems solved” or broad scientific capability from a hand-picked demo. Start with a public, versioned benchmark whose cases have authoritative expected outcomes and include:

- known identities/theorems with explicit assumptions;
- deliberately false statements with counterexamples;
- edge cases and boundary conditions;
- cases outside the supported fragment that must be rejected;
- numeric cases with known error bounds.

Publish the benchmark source, expected outcomes, run command, raw machine-readable output, and exact commit SHA. Report accuracy separately by result class and include false-positive rate. A system that correctly refuses unsupported claims is preferable to one that fabricates a proof.

## 10. Known baseline audit findings to address before calling existing proof records authenticated

The current `backend/proof.py` baseline has important limitations that the implementation must resolve or explicitly preserve as non-authenticated mode:

1. `verify_proof()` verifies an Ed25519 signature using the public key carried inside the same proof object. This checks internal signature consistency, not signer identity or trust.
2. When no signature is present/configured, `signature_valid` is `null`, but `integrity_status` can still be `VALID` if the hash matches. The API must distinguish `HASH_VALID_UNSIGNED` from `AUTHENTICATED_SIGNATURE_VALID`.
3. `_private_key()` converts malformed configured signing-key data into `None`; this can silently downgrade a misconfigured signing deployment to unsigned mode. Production configuration must fail loudly.
4. The JSON serializer currently uses Python defaults, including allowing non-standard NaN/Infinity values. Canonical serialization must reject these and have a defined numeric policy.
5. The current record builder has no strict schema/size validation. Inputs must be validated and bounded before signing/hashing.

These are audit findings from source inspection, not proof of an exploitable remote vulnerability. Their runtime exposure depends on API wiring and deployment configuration.

## 11. Roadmap

- **v0.1a — Contract and baseline audit:** this document, threat model, schema and result taxonomy.
- **v0.1b — Safe receipt core:** strict schema, canonicalization, hash/signature state separation, trusted-key verification.
- **v0.1c — Exact computation core:** typed integers/rationals and deterministic arithmetic with resource limits.
- **v0.1d — Counterexample harness:** bounded exhaustive search with explicit domain and replayable fixtures.
- **v0.1e — Formal checker adapter:** one narrowly scoped proof checker, pinned version, independent CI verification.
- **v0.1f — Public benchmark:** fixed dataset, negative controls, raw results, reproducible release artifact.

## 12. Claim discipline

Until the acceptance gates pass, describe this work as a design and prototype. Do not claim a new theorem, scientific discovery, AGI, quantum advantage, post-quantum security, or production readiness without independent evidence.


## 13. Implementation update on this branch

The first hardening slice is now implemented in `backend/proof.py` and covered by `backend/test_proof.py`:

- Integrity states now distinguish unsigned hash validity, a self-consistent signature with an untrusted key, and a signature authenticated by an independently configured Ed25519 public-key trust anchor.
- A public key embedded in the proof record is never accepted as a trust anchor.
- Malformed configured private keys and malformed trust anchors fail explicitly rather than silently downgrading.
- Canonical JSON rejects NaN, infinities, non-string keys, unsupported Python values, excessive nesting/item count, and records over 1 MB.
- Builder input bounds cover question, answer, provider, model, claims and evidence.
- A dedicated GitHub Actions workflow runs the Python proof tests.

The trust anchor is provisioned as `AKSI_SIGNING_PUBLIC_KEY`, containing base64-encoded raw 32-byte Ed25519 public key material. The signer private key remains server-side.

**Validation status:** source files were fetched back from the branch after writes. GitHub Actions execution is required before describing the tests as passing. This implementation hardens provenance receipts; it is not a formal mathematical proof checker.
