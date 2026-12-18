# AKSI JCS implementation status

**Status: partial implementation; not yet the complete WP2 migration.**

## Implemented in this branch

- Added `aksi-jcs.js`, a browser/Node-compatible canonical serializer for already-parsed JSON-compatible values.
- Uses ECMAScript number serialization and default UTF-16 code-unit property ordering.
- Preserves array order and rejects non-finite numbers, unsupported JavaScript values, cycles, sparse arrays, non-plain objects, and lone surrogates.
- Added focused Node regression tests and shared JSON examples.

## Not yet implemented

- Duplicate-key-rejecting JSON text parser. Standard `JSON.parse` loses duplicate member information, so it must not be used as the security boundary for untrusted receipt JSON.
- Python implementation and byte-for-byte cross-runtime vector execution.
- Migration of VAI, Decision Receipt, CLI and backend signing/verification to this module/profile.
- RFC 8785 Appendix B full numeric vector suite and full RFC test corpus.
- End-to-end signed receipt tests for altered metadata, missing/wrong signer pin, and trust/chain distinctions.

## Security boundary

This module canonicalizes in-memory values; it cannot detect duplicate names after a normal JSON parser has discarded them. Callers must not treat it as a complete signed-receipt parser. No existing signature format is silently changed by this patch.
