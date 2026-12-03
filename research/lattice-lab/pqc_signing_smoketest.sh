#!/usr/bin/env bash
set -euo pipefail

manifest="${1:?usage: pqc_signing_smoketest.sh MANIFEST OUTPUT_DIR}"
outdir="${2:?usage: pqc_signing_smoketest.sh MANIFEST OUTPUT_DIR}"
mkdir -p "$outdir"

if [[ ! -s "$manifest" ]]; then
  echo "Manifest is missing or empty: $manifest" >&2
  exit 2
fi

openssl_version="$(openssl version)"
private_key="$outdir/.ephemeral-mldsa65-private.pem"
public_key="$outdir/aksi-lattice-manifest.mldsa65.pub.pem"
signature="$outdir/aksi-lattice-manifest.mldsa65.sig"
tampered="$outdir/.tampered-manifest.tmp"
report="$outdir/aksi-pqc-signature-report.txt"

cleanup() { rm -f "$private_key" "$tampered"; }
trap cleanup EXIT

# Ephemeral CI-only key: this is a primitive smoke test, not a persistent signer identity.
openssl genpkey -algorithm ML-DSA-65 -out "$private_key"
openssl pkey -in "$private_key" -pubout -out "$public_key"
openssl pkeyutl -sign -in "$manifest" -inkey "$private_key" -out "$signature" -pkeyopt context-string:AKSI-LATTICE-EVIDENCE-v1
openssl pkeyutl -verify -in "$manifest" -pubin -inkey "$public_key" -sigfile "$signature" -pkeyopt context-string:AKSI-LATTICE-EVIDENCE-v1

# Negative control: a changed message must not verify under the same signature.
cp "$manifest" "$tampered"
printf '\nTAMPER-CHECK\n' >> "$tampered"
if openssl pkeyutl -verify -in "$tampered" -pubin -inkey "$public_key" -sigfile "$signature" -pkeyopt context-string:AKSI-LATTICE-EVIDENCE-v1 >/dev/null 2>&1; then
  echo "ERROR: tampered manifest unexpectedly verified" >&2
  exit 1
fi

{
  echo "AKSI post-quantum signature smoke test: PASS"
  echo "Algorithm: ML-DSA-65 (NIST FIPS 204)"
  echo "Context: AKSI-LATTICE-EVIDENCE-v1"
  echo "OpenSSL: $openssl_version"
  echo "Manifest SHA-256:"
  sha256sum "$manifest"
  echo "Public key SHA-256:"
  sha256sum "$public_key"
  echo "Signature SHA-256:"
  sha256sum "$signature"
  echo "Positive verification: PASS"
  echo "Tamper rejection: PASS"
  echo "Key lifecycle: ephemeral CI key; no durable identity is asserted"
} > "$report"

cat "$report"
