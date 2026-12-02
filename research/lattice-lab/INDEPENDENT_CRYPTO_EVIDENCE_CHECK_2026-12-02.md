# Independent cryptographic evidence check — 2026-12-02

## Scope

This record documents an independent local check of the evidence artifact produced by GitHub Actions run `46920563716` (workflow `AKSI Lattice Lab`, run number 401), for head commit `b8aa8e8eed55e20ffcdc3a26f3558fd6ae3e21b8` on branch `aksi/bounded-enumeration-completeness-theorem`.

The run completed with conclusion `success`; both `lean-formal-proof` and `toy-lwe` jobs completed successfully. The pull request is #346 and its base is `aksi/lattice-lab-1.2-exact-pruned-enumeration`, not `main`.

## Artifact identity

- Artifact: `aksi-lattice-lab-1.2-verification-evidence`
- Artifact ID: `15628126575`
- GitHub artifact digest: `sha256:f504f78aded79417a91dd52fb32560e6827aa23bf966657a0bdeb988c47ab200`
- Downloaded ZIP SHA-256 independently recomputed with `sha256sum`: `f504f78aded79417a91dd52fb32560e6827aa23bf966657a0bdeb988c47ab200`
- ZIP contents: signed SHA-256 manifest, three experiment JSON files, sweep CSV, ML-DSA-65 public key, signature, and CI signature report.

## Independent checks

The downloaded artifact was unpacked locally. OpenSSL version: `OpenSSL 3.5.5 27 Jan 2026`.

1. The root checksum file points to the SHA-256 manifest at `/tmp/aksi-lattice-SHA256SUMS.txt`. After restoring that exact path, `sha256sum -c aksi-lattice-SHA256SUMS.root.txt` returned `OK`.
2. The signed manifest SHA-256 is `c7e000f9d470eb84b045cb4e90aed5b2159c19f7de3ecab3d50f613272c1308b`.
3. Independent verification using the artifact's public key and signature, with context `AKSI-LATTICE-EVIDENCE-v1`, returned `Signature Verified Successfully`:
   `openssl pkeyutl -verify -in aksi-lattice-SHA256SUMS.txt -pubin -inkey aksi-lattice-manifest.mldsa65.pub.pem -sigfile aksi-lattice-manifest.mldsa65.sig -pkeyopt context-string:AKSI-LATTICE-EVIDENCE-v1`
4. A copy of the manifest with an appended `TAMPER-CHECK` line was rejected by the same verification command.
5. Public-key SHA-256: `52f6491e6948feff6bf4d8441b877002a4f06f142a5e2f81b3d50cdfdd37629b`.
6. Signature SHA-256: `645cbeeaf4877ffe5cd43007d02001af48df781cdec3bd1ae81d95b97223945c`.

## Limits and interpretation

- This verifies the downloaded ZIP digest, root-manifest checksum, and ML-DSA-65 signature over the manifest independently of the workflow's own reported PASS.
- The artifact does not contain the 56 source files named by the signed manifest. Their individual SHA-256 values have therefore **not** yet been independently recomputed against the repository checkout in this check. A valid signature authenticates the manifest bytes; it does not by itself prove every listed source file currently matches its listed digest.
- The CI report explicitly says the ML-DSA-65 key is ephemeral and deleted by CI. This is a signature-mechanism smoke test, not a persistent AKSI identity or long-term signer key.
- The Sigstore/SLSA provenance attestation, certificate chain, Rekor inclusion proof, and source-to-build provenance have **not** been independently verified in this record.
- A successful Lean build verifies the committed Lean declarations compile under the configured CI environment. It does not prove correspondence to Python execution or prove claims outside the finite bounded model.
- No claim is made here about solving unrestricted CVP/SVP, breaking LWE/Module-LWE, quantum advantage, or physical GPU acceleration.

## Reproduction

Download the GitHub Actions artifact for run `46920563716`, unpack it, restore the manifest to the exact path `/tmp/aksi-lattice-SHA256SUMS.txt` referenced by the root checksum file, then run the checksum and OpenSSL commands above. For tamper rejection, append any byte sequence to a copy of the manifest and verify that the same signature fails.

