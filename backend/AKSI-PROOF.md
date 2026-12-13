# AKSI Proof — canonical provenance records

## What the receipt establishes

- SHA-256 can establish that the canonical record matches its digest.
- An Ed25519 signature can be checked for cryptographic validity.
- Signer authentication is reported only when the signature's public key matches an independently configured trust anchor.

A hash or signature does **not** establish that the AI's claims are true. Claims, evidence, and verification status remain separate fields.

## API

- `POST /api/proof` creates a bounded canonical proof record.
- `POST /api/proof/verify` verifies its digest and signature/trust state.

## Integrity states

| State | Meaning |
|---|---|
| `HASH_VALID_UNSIGNED` | Digest matches; no signature is present. |
| `SIGNATURE_VALID_UNTRUSTED_KEY` | Ed25519 signature verifies, but signer key is not independently trusted. |
| `AUTHENTICATED_SIGNATURE_VALID` | Digest and signature verify, and signer key matches the configured trust anchor. |
| `INVALID` | Digest, signature, trust anchor, or record validation failed. |

The response also exposes `hash_valid`, `signature_valid`, `signer_trusted`, and `signature_status` separately. A public key embedded in the receipt is never treated as a trust anchor.

## Server configuration

Optional signing key (base64-encoded PEM containing an Ed25519 private key):

```bash
AKSI_SIGNING_PRIVATE_KEY=<base64-encoded-PEM>
```

Optional trust anchor (base64-encoded raw 32-byte Ed25519 public key):

```bash
AKSI_SIGNING_PUBLIC_KEY=<base64-encoded-raw-public-key>
```

Configure the public key independently from the receipt producer. Do not copy a key from an untrusted receipt and treat it as trusted.

If a configured private key or trust anchor is malformed, the proof operation fails loudly; it does not silently downgrade to unsigned mode.

## Canonicalization and limits

The proof core uses sorted-key compact UTF-8 JSON, rejects non-string object keys, unsupported Python values, NaN and infinities, excessive nesting, excessive item counts, and records over 1 MB. Question, answer, provider, model, claims and evidence also have explicit limits.

## OpenAI-compatible provider

Remote providers are opt-in and server-side only:

```bash
AKSI_ALLOW_REMOTE=1
AKSI_LLM_PROVIDER=openai
OPENAI_API_KEY=<server-secret>
OPENAI_MODEL=<model-id>
```

Never commit API keys or private signing keys. The browser must never receive the OpenAI secret.

## Verification boundary

A matching digest proves byte integrity. A signature verified against an independently provisioned trust anchor authenticates the signer key under that trust configuration. Neither proves truth, correctness, scientific validity, or that all execution events were captured.
