# Vendored libsodium.js 0.8.4 provenance

The browser strict-verification helper loads a local, pinned copy of the official libsodium.js browser distribution.

- Upstream repository: https://github.com/jedisct1/libsodium.js
- Release tag: `0.8.4`
- Dereferenced upstream commit: `2830fcf2ce8cefd3fdc7e1efc9fc1cee1d2d95b7`
- Upstream file: `dist/browsers/sodium.js`
- Upstream Git blob SHA-1: `3ec431497855847a470fa48725ed87dd5eef9232`
- File size at retrieval: 1,029,302 bytes
- License: upstream `LICENSE` copied alongside the bundle.

The checked-in copy was fetched from the exact release tag and its Git blob SHA was compared with the upstream blob before committing. The resulting AKSI Git blob should be rechecked against that SHA during review.

## Runtime contract

`aksi-ed25519-strict.js` exposes the `AKSI-Ed25519-Strict-v1` fail-closed verifier. It requires a 64-byte signature and a 32-byte public key, checks the libsodium runtime version (`1.0.22`), and delegates detached verification to libsodium. If the bundle cannot load or verification fails, the result is false; there is no fallback to permissive WebCrypto verification in the integrated flows.

Decision Receipt (`aksi-receipt.js`) and AKSI-VAI (`aksi-vai-receipts.js`) use this helper for signature verification. Signing in those flows still uses WebCrypto Ed25519. The integration does not mean every Ed25519 path elsewhere in the repository has been migrated.

## Conformance evidence

The vendored browser test runs the 12 upstream SpecCheck vectors, RFC 8032 Test 1, negative message/signature mutations, and receipt/VAI integration. The dedicated workflow passed Chromium, Firefox, and WebKit on:
- [PR #372 merge verification](https://github.com/MILANA808/milana808.github.io/actions/runs/47105005912)
- [PR #373 integration verification](https://github.com/MILANA808/milana808.github.io/actions/runs/47106348350)

This is reproducible conformance evidence for the tested vectors and browser builds, not a proof of all possible encodings or a proof of cryptographic strength.

## Security scope and remaining work

- The verifier component and the two integrations are implemented; the clause-by-clause review of the exact libsodium 1.0.22 source is recorded below. Broader adversarial coverage and formal verification remain open.
- The 12-vector bitmap is finite evidence, not a complete proof of canonical point decoding, small-order rejection, or all scalar edge cases.
- The runtime version-string check is not a cryptographic content-integrity check. A CI regression test now recomputes the Git blob ID and passed on Chromium, Firefox, and WebKit; this checks byte identity, not binary correctness.
- This does not certify the full browser application against XSS or key misuse, nor does it prove the live service's signing-key custody.
- Other cryptographic paths (including ECDSA P-256 seals, AES-GCM vaults, backend signing, and legacy verification paths) require separate audits.
- No claim is made that Ed25519 is post-quantum or unbreakable.


## Exact source review and bundle identity

The exact upstream libsodium `1.0.22` verification source was reviewed:
- `open.c` Git blob: `b5280a7d45af88f6f09a19d6682a242743274773`
- `ed25519_ref10.c` Git blob: `788781995dd8f59b9590647a8a57cecb37f2c420`

The verifier checks canonical S and public-key encoding, rejects small-order R and A encodings, decodes A, computes the double-scalar multiplication, and compares the computed canonical point encoding with R. The small-order check is backed by the upstream seven-entry encoding blacklist.

The checked-in `vendor/libsodium-0.8.4/sodium.js` file has Git blob SHA-1 `3ec431497855847a470fa48725ed87dd5eef9232`, exactly matching the upstream 0.8.4 distribution blob recorded above. A CI regression test recomputes this Git blob ID from the checked-in bytes and passed in the three-browser workflow run 47152071054. This verifies source-file identity, not the correctness of the upstream implementation or the toolchain that produced it.
