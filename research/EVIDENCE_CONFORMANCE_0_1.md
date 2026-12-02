# AKSI Evidence Conformance 0.1

**Status:** implementation prototype; latest Evidence Lifecycle CI run #49 passed on code commit `061222260ee9284acf488651263178e99df55d3a`; 12 Python tests and 10 differential tests passed. Broader repository CI is 9/10 complete, with browser E2E still running at the time of this update.  
**Scope:** parity between the dependency-free JavaScript and Python validators for the existing AKSI Evidence Lifecycle v1 schema.

## Problem found

The JSON Schema declares constraints that the two local validators did not enforce:
- `maxLength` was ignored, including the 160-character `record_id` bound.
- `minItems` was ignored, including the requirement for at least one decision alternative.

A record could therefore be accepted by both local validators despite violating the published schema. This is a real conformance defect, not a theoretical concern.

The JavaScript implementation also detected `uniqueItems` by serializing values in insertion order. JSON object member order is not semantically significant, so that approach can misclassify structurally equal objects if a schema later applies `uniqueItems` to objects. Both implementations now use structural JSON equality for this keyword.

## Changes in 0.1

1. Enforce `maxLength` and report `STRING_TOO_LONG`.
2. Enforce `minItems` and `maxItems` with stable issue codes.
3. Compare `uniqueItems` values structurally rather than relying on object-key insertion order or lossy equality.
4. Add cross-runtime tests that execute the Node CLI and compare validity plus issue code/path pairs with the Python implementation.
5. Keep the two implementations dependency-free.

## Acceptance criteria

- The published example record is accepted by both implementations.
- A record identifier longer than 160 characters is rejected by both.
- An empty decision alternatives array is rejected by both.
- Duplicate source references are rejected by both.
- The JavaScript and Python implementations return the same validity result and issue code/path pairs for each shared fixture.

## Implemented keyword support (v1 schema subset)

The current validators explicitly implement `$ref`, `const`, `enum`, `type`, `minLength`, `maxLength`, `pattern`, `format` (`date`, `date-time`, `uri`), `minItems`, `maxItems`, `uniqueItems`, `items` (single-schema form), `required`, `properties`, and `additionalProperties: false`. Schema annotations `$schema`, `$id`, `title`, and `description`, plus the `$defs` reference container, are accepted as metadata/definitions. Unsupported assertion keywords, schema-valued `additionalProperties`, and tuple-form `items` are reported as `UNSUPPORTED_SCHEMA_KEYWORD` instead of silently ignored. A CI inventory test checks that the active AKSI v1 schema stays within this declared subset.

This support matrix is deliberately narrower than JSON Schema Draft 2020-12. The reference-validator differential tests cover representative fixtures and selected edge cases; they do not prove complete standards conformance.

## Explicit limits

This is **not** a complete JSON Schema Draft 2020-12 implementation. The validators implement a documented subset used by the current AKSI record schema. They do not claim full JSON Schema conformance, formal verification, factual truth, source authenticity, or mathematical correctness.

A valid record means only that it passed the implemented structural and semantic checks. It does not mean that its claims are true. SHA-256 can detect content changes relative to a trusted digest; by itself it cannot establish who authored the content or whether it is correct.

## Next steps

- Run CI on this branch and fix any failures.
- Expand conformance vectors from the exact schema keyword inventory.
- Compare both implementations against a mature Draft 2020-12 validator on the same fixtures.
- Keep pull-request path filters aligned with every conformance test so relevant changes cannot silently skip CI.
- Test JSON Schema `uniqueItems` equality for object member-order independence and equivalent integer/float JSON numbers.
- Publish a machine-readable support matrix and reject unsupported schema keywords rather than silently ignoring them.
- Obtain review from an independent maintainer before calling this a reusable standard.
