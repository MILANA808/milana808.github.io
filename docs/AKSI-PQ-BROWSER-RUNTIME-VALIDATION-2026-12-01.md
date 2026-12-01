# AKSI PQ browser runtime validation

Date: 2026-12-01  
Scope: browser execution harness for the pinned `@noble/post-quantum@0.7.1` primitives.

## What was checked against upstream source

The pinned upstream source at tag `0.7.1` confirms:

- `hybrid.js` exports `ml_kem768_p256` as a hybrid KEM preset combining ML-KEM-768 and P-256.
- The KEM contract returns `{ cipherText, sharedSecret }` from `encapsulate(publicKey)`.
- `decapsulate(cipherText, secretKey)` returns the shared secret bytes directly.
- `ml-dsa.js` exports `ml_dsa65`; its signer contract provides `keygen()`, `sign(message, secretKey)`, and `verify(signature, message, publicKey)`.

Upstream source references:

- https://github.com/paulmillr/noble-post-quantum/blob/0.7.1/src/hybrid.ts
- https://github.com/paulmillr/noble-post-quantum/blob/0.7.1/src/ml-dsa.ts
- https://github.com/paulmillr/noble-post-quantum/blob/0.7.1/src/utils.ts

## Browser harness added

File: `tests/browser/aksi-pq-runtime.html`

The page loads the repository's `aksi-pq.js` and runs `AKSI_PQ.selfTestPrimitives()` after a user click. The test:

1. Loads the exact pinned CDN modules.
2. Generates an ephemeral hybrid KEM keypair.
3. Encapsulates and decapsulates, then compares both shared secrets byte-for-byte.
4. Generates an ephemeral ML-DSA-65 keypair.
5. Checks that a valid signature verifies and a modified message is rejected.

The harness does not persist, export, or transmit test keys. It requires HTTPS or localhost because WebCrypto is required.

## Important status boundary

Adding the harness is not the same as executing it. No successful real-browser run is claimed in this commit. The Node CI checks currently validate repository tests and source contracts; they do not prove that the CDN modules load and execute in a target browser.

A passing browser result would validate only these primitive operations in that browser. It would not certify the complete AKSI messaging protocol, key lifecycle, identity authentication, browser interoperability, side-channel resistance, or production readiness.

## Protocol integration remains blocked

Do not enable PQ messaging based only on the primitive self-test.

The current envelope implementation must not be treated as a finished hybrid protocol. In particular:

- Recipient PQ public-key distribution and persistent secret-key recovery are not implemented.
- The envelope signature is classical ECDSA-P256 and its public key is carried by the envelope; a self-supplied key does not authenticate a real-world sender.
- The complete canonical envelope/transcript is not yet bound into a trusted sender signature.
- The final protocol must use one explicitly specified hybrid KEM profile and its documented combiner. Do not invent a second ad-hoc concatenation/combiner around the hybrid preset.
- Persistent PQ private keys must remain disabled until encrypted storage, recovery, rotation, revocation, and failure handling have been reviewed and tested.

## Next acceptance gates

1. Execute the browser harness on the deployed HTTPS origin and preserve the exact output, browser version, and timestamp.
2. Add a repeatable browser automation job (for example Playwright) so CDN/import regressions are caught in CI.
3. Specify the exact envelope KEM and KDF composition, with test vectors and transcript binding.
4. Implement authenticated sender-key trust and recipient key lifecycle.
5. Add encrypted persistence and recovery tests before publishing or advertising PQ identities.
6. Obtain independent cryptographic review before production claims.

Current truthful status: pinned library API shape checked against upstream source; browser harness committed; actual browser execution and complete PQ messaging remain unverified/disabled.
