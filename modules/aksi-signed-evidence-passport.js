/* AKSI Signed Evidence Passport v1.
 * Adds an explicit, user-triggered ECDSA P-256 signature to a SHA-256 passport.
 * A valid signature binds bytes to the included public key; it does not prove
 * who controls that key or that the passport's claims are true.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.AKSISignedEvidencePassport = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  const SCHEMA = "aksi-evidence-passport-signature/1";
  const ALGORITHM = "ECDSA-P256-SHA256";
  const KEY_ID = "aksi-evidence-passport-v1";
  const DOMAIN = "AKSI-EVIDENCE-PASSPORT-SIGNATURE/1\n";

  function bytesToBase64(input) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    if (typeof root.btoa === "function") {
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      }
      return root.btoa(binary);
    }
    if (root.Buffer && typeof root.Buffer.from === "function") return root.Buffer.from(bytes).toString("base64");
    throw new Error("Base64 encoding is unavailable in this environment.");
  }

  function base64ToBytes(value) {
    if (typeof value !== "string" || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
      throw new TypeError("Malformed base64 signature.");
    }
    if (typeof root.atob === "function") {
      const binary = root.atob(value);
      return Uint8Array.from(binary, char => char.charCodeAt(0));
    }
    if (root.Buffer && typeof root.Buffer.from === "function") return new Uint8Array(root.Buffer.from(value, "base64"));
    throw new Error("Base64 decoding is unavailable in this environment.");
  }

  function canonical(passport) {
    const codec = root.AKSIEvidencePassport;
    if (!codec || typeof codec.canonical !== "function") throw new Error("AKSI Evidence Passport codec is unavailable.");
    return codec.canonical(passport);
  }

  function signingMessage(passport) {
    return DOMAIN + canonical(passport);
  }

  function withoutSignature(passport) {
    const copy = Object.assign({}, passport);
    delete copy.signature;
    return copy;
  }

  function validatePassport(passport) {
    if (!passport || typeof passport !== "object" || passport.schema !== "aksi-evidence-passport/1.0") {
      throw new TypeError("Unsupported AKSI Evidence Passport.");
    }
  }

  async function sign(passport, options) {
    validatePassport(passport);
    const codec = root.AKSIEvidencePassport;
    const provider = root.AKSICryptoProvider;
    if (!codec || typeof codec.verify !== "function") throw new Error("AKSI Evidence Passport verifier is unavailable.");
    if (!provider || typeof provider.sign !== "function") throw new Error("AKSI secure key provider is unavailable.");
    const original = withoutSignature(passport);
    const integrity = await codec.verify(original);
    if (!integrity.valid) throw new Error("Cannot sign a passport with an invalid SHA-256 integrity digest.");
    const opts = options || {};
    const keyId = String(opts.keyId || KEY_ID);
    if (!keyId || keyId.length > 160) throw new TypeError("Invalid signing key identifier.");
    const result = await provider.sign(keyId, signingMessage(original), {
      algorithm: { name: "ECDSA", namedCurve: "P-256" },
      signAlgorithm: { name: "ECDSA", hash: "SHA-256" }
    });
    if (!result || !result.signature || !result.publicJwk) throw new Error("Secure key provider returned an incomplete signature.");
    return Object.assign({}, original, {
      signature: {
        schema: SCHEMA,
        algorithm: ALGORITHM,
        key_id: keyId,
        public_key_jwk: result.publicJwk,
        signature_base64: bytesToBase64(result.signature),
        signed_at: new Date().toISOString(),
        trust_boundary: "The signature verifies against this included public key; key identity is not independently trusted."
      }
    });
  }

  async function verify(passport) {
    try {
      validatePassport(passport);
      const codec = root.AKSIEvidencePassport;
      if (!codec || typeof codec.verify !== "function") throw new Error("AKSI Evidence Passport verifier is unavailable.");
      const unsigned = withoutSignature(passport);
      const integrity = await codec.verify(unsigned);
      const signature = passport.signature;
      if (!signature) {
        return {
          valid: false, status: "unsigned", integrity_valid: integrity.valid,
          signature_valid: false, integrity,
          trust_note: "SHA-256 integrity can be checked, but this passport has no digital signature."
        };
      }
      if (signature.schema !== SCHEMA || signature.algorithm !== ALGORITHM ||
          typeof signature.key_id !== "string" || !signature.key_id ||
          !signature.public_key_jwk || typeof signature.public_key_jwk !== "object") {
        return {
          valid: false, status: "malformed_signature", integrity_valid: integrity.valid,
          signature_valid: false, integrity,
          trust_note: "The signature envelope is malformed or uses an unsupported algorithm."
        };
      }
      const provider = root.AKSICryptoProvider;
      if (!provider || typeof provider.verify !== "function") throw new Error("AKSI secure key verifier is unavailable.");
      const signatureBytes = base64ToBytes(signature.signature_base64);
      const signatureBuffer = signatureBytes.slice().buffer;
      const signatureValid = await provider.verify(
        signingMessage(unsigned), signatureBuffer, signature.public_key_jwk,
        {
          algorithm: { name: "ECDSA", namedCurve: "P-256" },
          signAlgorithm: { name: "ECDSA", hash: "SHA-256" }
        }
      );
      return {
        valid: integrity.valid === true && signatureValid === true,
        status: integrity.valid !== true ? "integrity_failed" : signatureValid ? "verified" : "signature_failed",
        integrity_valid: integrity.valid === true,
        signature_valid: signatureValid === true,
        integrity,
        key_id: signature.key_id,
        algorithm: signature.algorithm,
        trust_note: "A valid signature binds the passport bytes to the included public key. It does not establish the real-world identity of the key holder or truth of the answer."
      };
    } catch (error) {
      return {
        valid: false, status: "verification_error", integrity_valid: false,
        signature_valid: false, error: String(error && error.message || error),
        trust_note: "Verification could not be completed."
      };
    }
  }

  return Object.freeze({ version: "1.0.0", schema: SCHEMA, algorithm: ALGORITHM, defaultKeyId: KEY_ID, sign, verify });
});
