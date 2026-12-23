# AKSI Evidence Demonstrator — reproducible contract

Status: executable software-contract demonstration; all evidence text and URLs are synthetic fixtures. This document does not assert external facts or scientific novelty.

## Run

Requires Node.js 22 (the CI runtime).

```sh
node --test tests/aksi-evidence-public-demo.test.cjs && node scripts/aksi-evidence-public-demo.cjs
```

The command runs assertions and prints the five scenario outcomes plus passport verification.

## Demonstrated cases

| Case | Expected | Meaning |
|---|---|---|
| Supporting quotation | `supported` | A reviewer-entered relation with an exact quote is recorded. |
| Contradicting quotation | `contradicted` | A reviewer-entered contradictory relation is retained. |
| No reviewed evidence | `insufficient` | No evidence is not treated as falsity. |
| Causal inference | `insufficient` | Co-occurrence does not establish causation; reviewer relation remains unclear. |
| Passport modification | `invalid` | Editing the exported record after sealing changes the digest. |

## Passport contents

The passport records the reviewed relation, exact quote, retained passage, source title and URL, reviewer label, and review timestamp. These are assertions entered by a reviewer; the demonstrator does not authenticate the reviewer or independently validate the source.

## Security and epistemic limits

- Lexical overlap is candidate ranking only, not entailment, probability, or truth.
- `supported` / `contradicted` are summaries of reviewer-entered assessments, not objective proof.
- Fixture URLs use the reserved `.invalid` domain and are not fetched.
- SHA-256 detects changes relative to the stored digest. It does not authenticate the source, reviewer, issuer, timestamp, or truth. An attacker able to replace both payload and digest can recompute the digest.
- This is a Node.js reproducibility demonstrator, not a live-browser or live-web end-to-end verification.
- No claim of scientific novelty or post-quantum security is made.

## Reproducibility record

Record the output of `node --version`, `git rev-parse HEAD`, and the exact CI run for the commit being evaluated. The PR's current HEAD and CI state must be checked again after every push.
