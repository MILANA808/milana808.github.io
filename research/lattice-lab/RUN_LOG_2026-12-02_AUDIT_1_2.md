# AKSI Lattice Lab — verification audit 1.2

Date: 2026-12-02  
Workflow: [run 46917781697](https://github.com/MILANA808/milana808.github.io/actions/runs/46917781697)  
Branch: `aksi/bounded-enumeration-completeness-theorem`  
Commit under test: `59bb07c648bcf2abdf651c09cd69789c6753337f`

## CI result

Both workflow jobs completed successfully.

### Python / experiment job

- Job ID: `143590477479`
- Conclusion: `success`
- All 26 steps passed.
- Included unit tests; deterministic toy experiments; exact LLL/LWE and Kannan checks; dimension-3 and dimension-4 stress sweeps; secret-bound tests; SHA-256 manifest generation; ML-DSA-65 signature smoke test; SLSA build provenance attestation; evidence artifact upload.

### Lean formalization job

- Job ID: `143590478368`
- Conclusion: `success`
- Lean 4.34.1 / Mathlib v4.34.1 build completed successfully (8925 jobs).
- `leanchecker` completed successfully.
- `axiom-audit` audited 90 declarations under `AksiLatticeFormal`; all used axioms were within the allowlist: `propext`, `Classical.choice`, `Quot.sound`.

### Important qualification

The Lean action's auto-configuration reported:

- `lake check-test failed -> will not run lake test`
- `lake check-lint failed -> will not run lake lint`

Therefore `lake test` and `lake lint` were skipped. The Lean build, leanchecker, and axiom-audit did pass. Two unused-variable warnings remain at lines 12 and 35 of `AksiLatticeFormal.lean`. The overall workflow conclusion is success, but not every optional quality subcheck passed.

## Cryptographic evidence

Evidence artifact: `aksi-lattice-lab-1.2-verification-evidence`  
Artifact ID: `15623664622`  
Size: 12,797 bytes  
GitHub artifact digest: `sha256:8cf6b4663ecc2a2fd53e0dc351ac567aefd8c600231b710bc078f945bf39e546`

The artifact was downloaded and inspected. It contains the SHA-256 manifest, root checksum, experiment JSON/CSV files, ML-DSA public key, signature, and signature report.

### SHA-256

Manifest root digest:

```
e0d8e466f4b49a28213519762d8a05211d6c4bf52cafb38a4334b562e2719610
```

Independent `sha256sum -c` verification returned `OK` after restoring the exact manifest path recorded in the root checksum file.

### ML-DSA-65

- Standard: NIST FIPS 204.
- Context string: `AKSI-LATTICE-EVIDENCE-v1`.
- Public-key SHA-256: `ec1d755c170c9afb35867eefe85b4cb7895c400722bdab235468c98132482029`.
- Signature SHA-256: `b1a7bacfd50a4a5036ba3a0c32b4eaf67957a0bc5831296e8bdfe9fd86371eb5`.

Independent verification using OpenSSL 3.5.5 succeeded when the exact context string was supplied. A locally modified manifest was rejected by the same verification command.

The ML-DSA keypair is ephemeral CI material; the private key is deleted on exit. This is a primitive/signature wiring test, not a persistent AKSI identity or a long-term owner key.

### SLSA provenance and Sigstore

The workflow created a SLSA provenance v1 attestation for the manifest digest. The GitHub Actions log reports:

- Attestation signed using a certificate from the Sigstore Public Good instance.
- Signature uploaded to the Rekor transparency log, index `4218429314`.
- Attestation uploaded to the repository: https://github.com/MILANA808/milana808.github.io/attestations/75288936
- Rekor search link: https://search.sigstore.dev?logIndex=4218429314

The provenance predicate identifies the workflow path, repository, branch ref, commit `59bb07c648bcf2abdf651c09cd69789c6753337f`, and run attempt 1. This is build provenance, not proof that the mathematical claims are true.

## Remaining verification work

1. Recompute every individual source-file digest in the manifest from a clean checkout of the exact tested commit.
2. Independently verify the Sigstore certificate, Rekor inclusion proof, and attestation bundle rather than relying only on the workflow log and published links.
3. Resolve the `lake check-test` and `lake check-lint` auto-configuration failures, then run actual tests/lint checks.
4. Remove or explicitly underscore the two unused Lean variables if they are genuinely unnecessary.
5. Formalize the exact recursive enumerator output-set theorem and Python-to-Lean operational refinement.

## Claim boundaries

The current results establish successful CI execution, successful Lean compilation, successful leanchecker and axiom audit, tested Python behavior on the stated finite instances, and integrity/authenticity of this particular evidence manifest relative to its generated keys and CI provenance.

They do **not** establish a practical LWE break, global CVP/SVP solution, LLL optimality, quantum advantage, a general recursive completeness theorem not yet formalized, or post-quantum security of the whole AKSI system.
