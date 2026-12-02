# AKSI SHA-256 provenance — historical evidence and limits

Status: evidence note. This records what the currently inspected public Git history proves and what it does not prove.

## Algorithm origin is not project origin

SHA-256 is not an AKSI-created algorithm. It belongs to the SHA-2 family specified by NIST in FIPS 180-2, published in August 2002. NIST's history describes SHA-2 as developed by NSA and standardized by NIST. The 2025 AKSI work concerns use of the standard SHA-256 algorithm to fingerprint project files, not invention of SHA-256.

References:
- NIST FIPS 180-2: https://csrc.nist.gov/pubs/fips/180-2/final
- NIST Secure Hash Standard history: https://csrc.nist.gov/csrc/media/projects/crypto-standards-development-process/documents/briefing_book_to_cov.pdf

## Earliest located AKSI repository evidence in 2025

Repository: `MILANA808/Milana-backend`.

1. Commit `5a2f2ff20e8169e06cd77401f4264c5251308e0a`, dated 2025-10-31 09:23:59 UTC, adds `.github/workflows/aksi-proof.yml`. The workflow writes a timestamp to `PROOF_SHA256.txt` and attempts to run `sha256sum` for whichever of these files exist in that checkout:
   - `AKSI-Manifest.md`
   - `app/main.py`
   - `render.yaml`
   - `Dockerfile`

   Commit: https://github.com/MILANA808/Milana-backend/commit/5a2f2ff20e8169e06cd77401f4264c5251308e0a

2. Commit `d554d01b7e8bd994a552c6771e3598a9a586f83a`, dated 2025-10-31 09:24:18 UTC, adds `PROOF_SHA256.txt`. The exact file content at that commit is:
   ```
   # AKSI Proof (SHA256)
   2025-10-31T09:24:18Z

   ```
   It contains no digest lines. Therefore this commit proves a timestamped proof-file/workflow mechanism was introduced, but it does not prove that the selected source files were successfully hashed in that recorded run.

   Commit: https://github.com/MILANA808/Milana-backend/commit/d554d01b7e8bd994a552c6771e3598a9a586f83a

3. Commit `dcffefc383f27ae90d672611a706de31b14237fa`, dated 2025-10-31 10:20:09 UTC, changes the timestamp in `PROOF_SHA256.txt`; its diff contains no source digest lines.

   Commit: https://github.com/MILANA808/Milana-backend/commit/dcffefc383f27ae90d672611a706de31b14237fa

These are the earliest relevant records found in the repository-scoped GitHub commit search performed on 2026-12-02. They are not proof that no earlier private, deleted, unindexed, or other-repository use existed.

## What is and is not established

Established:
- By 2025-10-31, the AKSI backend repository contained a GitHub Actions workflow intended to generate SHA-256 file digests.
- The workflow's intended file list and implementation are visible in the committed workflow source.
- A timestamped `PROOF_SHA256.txt` was committed by the bot.

Not established by the currently inspected 2025 records:
- Any actual SHA-256 digest value for those source files in the two inspected proof-file commits.
- A cryptographic signature over the 2025 manifest.
- A durable AKSI signing identity or proof of who controlled a private signing key.
- Tamper-evident external timestamping or transparency-log anchoring for the 2025 file.
- That SHA-256 was invented by AKSI (it was standardized in 2002).

## Important 2026 simulator finding

The 2026 browser supercomputer simulator source includes both:
- a standard Web Crypto SHA-256 path when `crypto.subtle` is available; and
- a fallback `hashStr` based on a 32-bit FNV-1a-style rolling hash.

The fallback is not SHA-256 and is not a cryptographic integrity mechanism. It must never be labelled as SHA-256 or used as a security signature. The simulator also models virtual nodes and GPUs in browser JavaScript; this is a scheduling/compute simulation, not evidence of physical GPU hardware.

Relevant historical commits:
- Supercomputer simulator core: https://github.com/MILANA808/milana808.github.io/commit/a405496d829177ed12083b818c9e1520bef84b97
- Fabric v3.0, 12 nodes × 4 virtual GPUs: https://github.com/MILANA808/milana808.github.io/commit/f6880b060686fc5ee826ca6147bbe0e9495feffd
- Virtual Cluster Lab with explicit CPU-simulation caveats: https://github.com/MILANA808/milana808.github.io/commit/93ba7d40c8cd4d0f409a27b76b7084e4a066c0d6
- Math & Quantum Lab with explicit virtual-GPU/CPU-simulation caveats: https://github.com/MILANA808/milana808.github.io/commit/f0b55b6cb833af27a7a15f061c89a1d87aa5a675

## Next evidence required for a stronger 2025 claim

1. Locate a 2025 GitHub Actions run for `AKSI Proof` and inspect its exact log and artifacts.
2. Recover any archived `PROOF_SHA256.txt` versions that contain digest lines.
3. Recompute the digest of the exact source tree at the referenced commit, if the original tree and exact file bytes are still available.
4. Compare the recomputed values byte-for-byte with any archived manifest.
5. If historical runs/artifacts are unavailable, preserve the negative finding rather than manufacturing a missing digest.

A SHA-256 digest identifies bytes with high collision resistance; it does not by itself prove when the bytes existed, who authored them, or that the mathematical claims in those bytes are true. Those require separate source-control, signature, timestamp/provenance, and formal-proof evidence.
