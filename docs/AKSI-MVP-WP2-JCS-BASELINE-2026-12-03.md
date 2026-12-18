# AKSI MVP WP2 — canonical receipt baseline

**Date:** 2026-12-03  
**Scope:** read-only baseline inventory for the WP2 canonical receipt/JCS implementation.  
**Base commit:** `20788d97f9de36f28cfd3a65febda565d167ef65`  
**Status:** implementation NOT complete. This document records observed incompatibilities and acceptance criteria; it does not claim RFC 8785 conformance.

## Observed implementations

| Component | Current behavior | WP2 issue |
|---|---|---|
| `aksi-vai-receipts.js` | Recursive serializer using `JSON.stringify`, object keys sorted with default JS sort | No explicit JCS profile validation; unsupported JS values can serialize inconsistently or fail late; no duplicate-key-aware parser |
| `aksi-receipt.js` | Separate recursive serializer; omits object properties whose value is `undefined` | Different canonicalization contract from VAI; no duplicate-key-aware parser |
| `tools/aksi-seal.mjs` | Third recursive serializer, used for signed CLI envelope | Same implementation family but no shared normative module or conformance suite |
| Backend `app/core/crypto.py` | `json.dumps(ensure_ascii=False, sort_keys=True, separators=(",", ":"))` | Python number formatting and parsing behavior are not specified to match ECMAScript/JCS |
| Backend `app/middleware/aksi_seal.py` | Parses response bytes with ordinary `json.loads` before signing | Duplicate object names are not rejected before conversion to a Python dictionary |

## Required WP2 contract

1. One versioned canonicalization profile: RFC 8785 JSON Canonicalization Scheme (JCS), UTF-8 bytes.
2. One signed receipt envelope identifier: `AKSI-VAI/1`; compatibility formats must be adapters, not parallel definitions of canonical JSON.
3. Reject non-JSON values, non-finite numbers, invalid Unicode (including lone surrogates), and duplicate object names at parse time.
4. Preserve array order. Sort object property names by UTF-16 code units as required by JCS.
5. Use ECMAScript-compatible number serialization; Python `json.dumps(sort_keys=True)` is not an acceptable substitute.
6. Cross-runtime conformance vectors must be shared by browser JavaScript, Node.js, and Python.
7. Signature validity, signer fingerprint, signer trust, and chain validity remain separate result fields.
8. No fallback to a weaker serializer or verifier when the required implementation is unavailable.

## Minimum conformance cases

- RFC 8785 Appendix B number serialization vectors, including negative zero, exponent boundaries, and large/small finite binary64 values.
- UTF-16 property ordering with non-BMP and BMP keys.
- Escaping of control characters, quote, backslash, and valid Unicode.
- Nested arrays/objects; array order preserved.
- Reject NaN, positive/negative Infinity, undefined, BigInt, sparse arrays, unsupported object prototypes, and lone surrogates.
- Reject duplicate decoded property names, including escaped-equivalent names such as `"a"` and `"\\u0061"`.
- Cross-runtime byte-for-byte equality for every accepted vector.
- RFC 8032 Ed25519 known-answer tests plus altered payload, altered signature, wrong fingerprint, missing pin, and tampered metadata tests.

## Explicit non-claims

- This baseline is not an implementation of JCS.
- Existing custom serializers are not certified RFC 8785 implementations.
- A valid signature over canonical bytes proves byte integrity under the selected key; it does not prove truth, signer identity without an independent pin, or cryptographic security of the whole application.
- SHA-256 hashes and CI artifacts establish integrity/provenance of tested artifacts, not correctness of the algorithm.

## Next implementation sequence

1. Select and pin audited RFC 8785 implementations for browser/Node and Python, or vendor reviewed implementations with license and upstream commit recorded.
2. Add shared immutable vectors and run them in all three runtimes.
3. Add duplicate-key-rejecting parsers at every JSON receipt ingestion boundary.
4. Migrate VAI, Decision Receipt, CLI, and backend to the same canonical bytes; preserve old formats only as explicitly versioned compatibility adapters.
5. Add negative trust and metadata-tampering tests before changing any product-facing “verified” status.
6. Record exact dependency versions, source hashes, CI run IDs, and known limitations in the release evidence.
