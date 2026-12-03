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

`aksi-ed25519-strict.js` exposes a fail-closed verifier. It requires a 64-byte signature and a 32-byte public key, then delegates verification to libsodium's detached Ed25519 verifier. If the bundle cannot load, verification returns false; there is no fallback to permissive WebCrypto verification.

The cross-browser test exercises the vendored file itself in Chromium, Firefox, and WebKit using all 12 upstream SpecCheck vectors plus RFC 8032 Test 1 and negative mutations.

## Security scope

This is a candidate verifier component. It does not by itself migrate existing Decision Receipt or AKSI-VAI verification paths, certify the full browser application against XSS, or prove Ed25519 cryptographic security.
