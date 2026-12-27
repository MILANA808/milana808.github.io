# T5: strict certificate text profile (experimental)

The existing v2 object verifier is unchanged. The new strict text entry point is
a restricted v2 profile, not a claim of compatibility with every v2 JSON text.
It intentionally rejects duplicate keys, unknown fields, decimal/exponent number
tokens and negative zero. Producers using those spellings must re-encode.
No v3 schema has been introduced.

## Intended profile
- UTF-8 input; byte-level decoding policy and invalid UTF-8 rejection still need
  a shared implementation and tests. The current text APIs receive strings.
- JSON whitespace and strings use JSON syntax. Object keys must be unique after
  JSON escape decoding, at every nesting level.
- Root keys: schema, scope, featureNames, maxDegree, terms, observations.
- Term keys: coefficient, featurePowers. No additional keys.
- schema = aksi.finite-polynomial-invariant/v2; scope = finite-observations-only.
- Numeric tokens for degree and powers: one ASCII digit 0 through 6.
- Signed coefficients and observations: decimal strings matching 0 or
  -?[1-9][0-9]*, with no leading zero, plus sign, whitespace or negative zero.
- Nonzero coefficients, nonempty distinct feature names (not solely ASCII
  whitespace), nonempty terms and observations, matching dimensions, unique
  monomials, and actual maximum degree equal to maxDegree.
- Acceptance requires zero residual on each supplied observation only.

## Verification status
This is an implementation target, not a proved equivalence theorem. The Lean
well-formed subtype and checker soundness are distinct from a proof that the
raw-text parsers agree. Shared fixtures are regression tests, not a proof.
Unicode edge cases, byte decoding, resource limits and a formal grammar and
cross-language equivalence remain open. No universal polynomial identity follows.
