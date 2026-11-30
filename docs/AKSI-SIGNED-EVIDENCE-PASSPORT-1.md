# AKSI Signed Evidence Passport 1.0

This extension adds an explicit, user-triggered ECDSA P-256 signature to the existing SHA-256 Evidence Passport.

## What verification establishes

A successful verification establishes both:
- the passport's SHA-256 integrity digest matches its content (excluding the detached signature envelope);
- the ECDSA signature verifies over the canonical passport bytes using the public key embedded in the envelope.

The signature binds the bytes to the included public key. It does **not** prove the real-world identity of the key holder, the time of signing, the truth of the answer, or the correctness of the reasoning. The included key is not an independently trusted identity anchor. The signed_at field is signer/device asserted, not a trusted timestamp.

## Key handling

The browser uses the existing AKSI Crypto Provider. It creates a non-extractable P-256 private CryptoKey and stores it in IndexedDB. No private JWK or PKCS#8 private key is exported to the repository. This reduces exposure from casual storage inspection but does not protect against malicious same-origin JavaScript or a compromised browser.

Signing occurs only after the user presses the Evidence Passport action. If WebCrypto, IndexedDB or the key provider is unavailable, the original SHA-256 passport remains available and is explicitly unsigned.

## Canonical signed bytes

The signed message is:

`AKSI-EVIDENCE-PASSPORT-SIGNATURE/1\n` + canonical JSON of the passport, including its SHA-256 integrity record and excluding the signature envelope.

The signature envelope identifies schema, algorithm, key ID, public JWK, base64 signature and a device-asserted signing time.

## Tests

The tests cover valid signing and verification, answer tampering, signature tampering, digest tampering, unsigned passports and unsupported signature algorithms.

## Standalone verification

The public static route `/verify-passport/` accepts a JSON file or pasted JSON and verifies it entirely in the browser. The page caps input at 1 MiB, uses `textContent` for untrusted content, and does not send passport data to a server. It can verify signed passports on a different device without access to the private key. The included public key still needs an independent trust anchor if the verifier must establish a particular person's identity.
