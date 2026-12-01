# AKSI privacy and identity-default remediation — 2026-12-02

## Scope

This change set removes owner-specific identity data and date-derived defaults from the canonical public product repository. It does not change production deployment, authentication policy, private repositories, or account data.

## Changes made

- Removed the hard-coded owner birth-date dependency from `adia-ref.js`. ADIA now uses a neutral age factor of `0.5` unless a caller explicitly supplies an age factor. The optional `ageFactor(now, birthDate)` helper requires an explicit date; no owner date is embedded.
- Removed owner-specific identity strings from backend comments and the default user prompt.
- Removed the fabricated owner DID from the local node registry and ORIGIN responses. A missing cryptographic identity is now represented as an empty public-key field / `null`, not as a DID-shaped personal label.
- Replaced date-derived deterministic seeds in training and simulation defaults with the neutral fixed seed `314159265`.
- Replaced owner-specific resonance-seed defaults with `AKSI_RESONANCE_DEFAULT_V1`.
- Redacted seed fields in the historical training report while preserving its metrics, model hash, dataset provenance, and original workflow reference. The report explicitly says that this historical run cannot be reproduced from the redacted copy. New training runs regenerate a fresh report and model artifact using the neutral seed.
- Added `tests/aksi-privacy-defaults.test.cjs` and wired it into `npm test`.

## Security findings reconciled against current code

- The current `aksi-crypto-provider.js` stores non-extractable private CryptoKeys in IndexedDB and rejects plaintext fallback. Its own status contract correctly states that same-origin script execution can still invoke signing; this is not an XSS sandbox.
- Current `aksi-pq.js` persists only classical non-extractable CryptoKeys and public material. Persistent ML-KEM identity is disabled; no PQ security claim should be made.
- `lab/index.html` intentionally exports an educational private key only after a warning and explicit confirmation. It remains a demo and must not be used for production identity.
- `aksi-vai-receipts.js` creates an in-memory extractable Ed25519 key and embeds its own public key in each receipt. This can demonstrate self-consistency, but without a trusted key registry it does not establish an authenticated signer identity. Treat as a separate evidence-pipeline issue.
- The older engineering audit's PQ-vault findings describe an earlier state and should not be read as proof of the current implementation.

## Items intentionally not changed

- `Milana-backend/app/db_sqlite.py` uses a legacy seed when verifying old password hashes. Replacing that value without a migration could lock out accounts with legacy hashes. This requires a deliberate migration or password-reset decision; no authentication behavior was changed here.
- The `Agi` repository is a fork of third-party code and remains quarantined. Its README contains owner contact/identity information; no changes were made to the fork in this PR.
- Legal attribution and copyright-holder text in secondary repository licenses were not edited.
- `AKSI-TEST-1` already has tests asserting that public identity and owner-purpose profiles are unconfigured by default; it was not changed.

## Verification status

- The new privacy-default test is included in the canonical `npm test` chain.
- The main-product workflow should regenerate the training report and model artifact using the neutral seed, then verify the generated hashes and source-isolated split.
- CI results must be checked against the exact PR head SHA before this change is considered verified.
