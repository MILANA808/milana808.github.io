# AKSI Trust Gate

**Offline verification for AI-agent decision receipts.** Trust Gate lets a developer fail a build when an AKSI receipt is altered, signed by an unexpected key, detached from its receipt chain, or marked DEFERRED when policy requires ALLOWED.

## What it checks

- Protocol and version: aksi-decision-receipt / 0.2.
- Canonical JSON digest (receipt_id, SHA-256).
- Ed25519 signature over the canonical payload.
- Signer identity against an out-of-band pinned SHA-256 fingerprint.
- Ordered receipt-chain linkage (prev_receipt_hash).
- Optional policy gate: every receipt must be ALLOWED.

It runs locally with Node.js built-ins. It makes no network requests and sends no receipt data anywhere.

## Quick start

Node.js 20 or newer:

~~~sh
node scripts/aksi-trust-gate.cjs \
  --input ./receipt.json \
  --trusted-fingerprint "$AKSI_TRUSTED_FINGERPRINT"
~~~

For a workflow that must reject deferred decisions:

~~~sh
node scripts/aksi-trust-gate.cjs \
  --input ./receipts.json \
  --trusted-fingerprint "$AKSI_TRUSTED_FINGERPRINT" \
  --require-allowed
~~~

receipts.json may contain one receipt object or an ordered array. For arrays, the first receipt must have a null prev_receipt_hash; each later receipt must contain the SHA-256 hash of the previous full receipt JSON serialization.

## GitHub Actions

After checking out your repository, pin the signer fingerprint in a protected repository or organization variable. Obtain that fingerprint independently from the signer; do not copy it from the receipt being checked.

~~~yaml
- uses: actions/checkout@v4
- name: Verify agent decisions
  uses: MILANA808/milana808.github.io/actions/aksi-trust-gate@<PINNED_COMMIT_SHA>
  with:
    receipts: artifacts/aksi-receipts.json
    trusted-fingerprint: ${{ vars.AKSI_TRUSTED_FINGERPRINT }}
    require-allowed: "true"
~~~

Pin the action to a reviewed commit SHA, not a floating branch or tag. The action expects Node.js to be available on the runner.

## Trust model and limits

A valid signature proves that the payload was signed by the private key corresponding to the verified public key. The pinned fingerprint binds that key to the identity the operator chose to trust. The hash chain detects modification, deletion or reordering relative to the retained chain. None of these proves that the AI answer is factually true, that all actions were captured, or that the signing key was uncompromised.

The fingerprint must be distributed out-of-band and protected. If an attacker can change both the receipt and the trusted fingerprint, the pin provides no protection. This MVP does not implement key rotation, revocation, transparency logs, remote attestation or policy-language evaluation.

## Test

~~~sh
node tests/aksi-trust-gate.test.cjs
~~~

Expected output: AKSI Trust Gate tests: OK.

## Commercial path

- **Free:** local CLI and GitHub Action for one team.
- **Paid pilot candidate:** policy packs, key lifecycle, team dashboards, incident export and integration support.
- **Enterprise candidate:** self-hosted verifier gateway, organization key registry, audit retention and support SLA.

These are product directions, not currently available paid services or guaranteed revenue. The MVP is an integration wedge; pricing and demand must be validated with real users.
