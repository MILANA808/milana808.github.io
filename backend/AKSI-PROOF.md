# AKSI Proof v1

AKSI Proof is the first concrete implementation of the project's human–AI trust layer.

## What it proves

- The canonical proof record has not changed since it was hashed.
- When an Ed25519 server key is configured, the signature can verify the record against the published public key.
- The record identifies provider/model/time and can carry claims, evidence and verification status.

## What it does not prove

A valid hash or signature does **not** prove that an AI claim is true. Truth requires evidence and an explicit verification process. AKSI therefore keeps `claims`, `evidence` and `verification` separate from `integrity`.

## API

`POST /api/proof` creates a proof record.

`POST /api/proof/verify` verifies its SHA-256 integrity and, when present, Ed25519 signature.

Chat endpoints now include a `proof` object in their response.

## OpenAI

The backend already supports an OpenAI-compatible provider. Enable it only on the server:

```bash
AKSI_ALLOW_REMOTE=1
AKSI_LLM_PROVIDER=openai
OPENAI_API_KEY=<server-secret>
OPENAI_MODEL=<model-id>
```

Never commit `OPENAI_API_KEY`, `sk-*`, or any private signing key to this repository. The browser must never receive the OpenAI secret.

## Signing

Optional server-side signing uses:

```bash
AKSI_SIGNING_PRIVATE_KEY=<base64-encoded PEM Ed25519 private key>
```

Without this variable AKSI still produces a SHA-256 proof record. Existing browser-side Ed25519 runtime signing remains compatible with the architecture.


## Verification states (hardened receipt implementation)

The verifier distinguishes these states:

- `HASH_VALID_UNSIGNED`: the record digest matches; no Ed25519 signature was supplied.
- `SIGNATURE_VALID_UNTRUSTED`: the signature is mathematically valid, but its public key is not in the configured trust store.
- `AUTHENTICATED_SIGNATURE_VALID`: the signature is valid and its public key matches an out-of-band trusted key.
- `SIGNATURE_INVALID`: the supplied signature or key material is invalid.
- `SIGNATURE_VALID_TRUST_STORE_INVALID`: the signature verifies, but the configured trust store is malformed; signer authentication is not granted.
- `HASH_INVALID` / `INVALID_RECORD`: the digest or record shape is invalid.

Configure trusted signer keys server-side using `AKSI_TRUSTED_SIGNING_PUBLIC_KEYS`: a comma-separated list of base64-encoded raw 32-byte Ed25519 public keys. Provision these keys through a trusted deployment channel; do not trust a public key merely because it is embedded in a receipt.

If `AKSI_SIGNING_PRIVATE_KEY` is set but malformed or not Ed25519, proof creation fails loudly instead of silently falling back to unsigned records.

A valid hash or signature still does not prove that the underlying AI claim is true. This change hardens receipt integrity and signer authentication only.
