# AKSI Mission 2 — Real-world evidence and signed review

## Scope and status

This stage adds a browser-side real-source retrieval adapter and signed reviewer-assessment envelope. Network access is subject to browser CORS, target-site policy, and availability. Search-result snippets are retained separately and are never represented as successfully fetched page snapshots.

## Retrieval states

- `results_returned`: the existing AKSI search provider returned search records.
- `fetched`: a direct browser fetch of the target URL returned an HTTP success response and non-empty text.
- `http_error`, `timeout`, `unavailable`, `invalid_url`: target page fetch did not succeed.
- A search snippet may remain available after a failed target fetch, but is labelled `search_result_only`; it is not a page snapshot.
- `requested_url`, `final_url`, `http_status`, `retrieved_at`, provider, page excerpt, and SHA-256 of the excerpt are retained when available.

Browser CORS restrictions mean that a failed fetch does not prove that a page is offline; it means AKSI could not retrieve it in this browser context. The adapter rejects obvious localhost/private IP targets and caps response bodies (2 MiB by default); browser-side DNS rebinding and network policy remain outside this client-only control.

## Claim candidates

The current extractor splits answer text at sentence boundaries. It labels outputs as heuristic candidates, not semantically atomic claims. It does not infer entailment. Human review remains required for `supports`, `contradicts`, or `unclear`.

## Reviewer signature

The signer uses the existing AKSI Crypto Provider (ECDSA P-256 / SHA-256). Its private CryptoKey is non-extractable and persisted in IndexedDB. The signature binds the digest of the unsigned passport payload and the reviewer label.

The public key is embedded in the passport. Verification without an externally pinned fingerprint proves only that the signer controls the corresponding private key. It does not prove the reviewer's civil identity or organizational role. A pinned fingerprint can establish key continuity only if the pin is distributed through an independent trusted channel.

No post-quantum claim is made.

## Independent verification

The verifier recomputes the outer passport digest, source excerpt hashes, quote/source relationships, assessment evidence count and status from recorded relations, and the ECDSA signature. It rejects a changed URL, quote, review label, or signed payload even if an attacker recomputes the unkeyed outer SHA-256 digest.

The verifier detects URL, quote, review-label and payload changes after a reviewer signature, even if an attacker recomputes the outer unkeyed digest. Without a reviewer signature, SHA-256 alone cannot prevent an attacker from changing both the record and its digest. The verifier cannot establish that the source is authoritative, that the reviewer interpreted it correctly, or that a self-presented public key belongs to a named person.

## Reproduction

```sh
node --test tests/aksi-mission2-real-evidence.test.cjs
```

The CI suite uses deterministic network mocks. It does not depend on third-party websites being available. Live retrieval can be tested interactively in the browser by calling `AKSIRealSourceEvidence.gather(query)` from the page console.
