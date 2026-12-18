# AKSI toy ECDLP relation-generation experiment (2026-12-04)

## Objective

Test the complete *mechanical* chain that a factor-base/index-calculus-style ECDLP method needs on a tiny elliptic-curve group:

1. choose a factor base;
2. find decompositions of target points as sums of factor-base points;
3. translate each decomposition into a linear equation in unknown discrete logarithms;
4. solve the relation system modulo the prime subgroup order;
5. recover a target logarithm and verify it by elliptic-curve scalar multiplication.

This is a toy pipeline test, not a cryptanalytic result.

## Exact setup

Curve over F_103:

- E: y^2 = x^3 + 5 (mod 103)
- total group cardinality, including infinity: 97
- prime subgroup order: 97
- generator: G = (2, 42)
- factor base: (2,42), (3,49), (6,18), (8,38)
- log(G) fixed to 1

The implementation enumerates all curve points, constructs all pairwise factor-base sums, and records every relation kG = Q_i + Q_j that is found.

## Observed result

- factor-base size: 4
- relations collected: 10
- unknown factor-base logarithms: 3
- relation matrix rank: 3 (full column rank)
- recovered factor-base logarithms: 1, 55, 29, 93
- independent scalar-multiplication checks: 4/4 passed
- all recorded point decompositions rechecked: passed
- target: 56G = (44, 76)
- recovered target logarithm: 56
- final point equality check: passed

The machine-readable result is in `research/results/ecdlp-toy-relation-index-calculus-2026-12-04.json`. The runnable source is `research/ecdlp_toy_relation_index_calculus.py`.

The modular solver now validates that its modulus is prime and rejects empty, ragged, or dimension-mismatched relation systems before elimination. Regression coverage includes composite modulus and malformed dimensions. The dedicated research CI runs these tests plus the four-curve BSGS/Pollard-rho baseline script.

## What this establishes

It establishes that the implemented relation bookkeeping, modular linear-system solver, and final logarithm verification are internally consistent on this specific 97-element toy group. It is a useful test of the end-to-end *plumbing* that was absent from the earlier BSGS/Pollard-rho-only smoke test.

## What this does not establish

- It does not show that Semaev polynomials or an index-calculus relation oracle is efficient.
- It does not establish a sub-Pollard-rho complexity bound.
- It does not establish that enough smooth/decomposable relations can be found on cryptographic-size curves.
- It does not demonstrate any attack on Ed25519, secp256k1, Bitcoin, or real keys.
- The factor base is tiny and was selected for this toy instance; the relation set is exhaustively constructed from only four points.

## Next falsification gates

1. Remove any reliance on a hand-selected tiny factor base: measure relation yield and rank as the field and factor-base bound vary across many reproducible toy curves.
2. Add negative tests: underdetermined systems, inconsistent relations, duplicate relations, and composite moduli.
3. Separate relation-oracle cost from linear algebra cost and report full end-to-end operation counts.
4. Only after the Python reference is stable, formalize finite-field group identities and the linear-relation implication in Lean 4.
5. Keep the Semaev/polynomial stage explicitly marked as unimplemented until its roots, filtering, and relation correctness are independently validated.

## Reproducibility

The script uses fixed public parameters and no random seed. Run:

```bash
python3 research/ecdlp_toy_relation_index_calculus.py
```

The expected result is recorded in the JSON file. GitHub blob object ID for the committed script:

`377f99e4ed43fe57bde1eb1ce5d313ae58addde5`

This is Git's SHA-1 blob identifier, not a SHA-256 digest and not proof of mathematical correctness.
