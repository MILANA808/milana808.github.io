(function (root) {
  "use strict";

  const PROFILE = "AKSI-Ed25519-Strict-v1";
  const LIBRARY = "/vendor/libsodium-0.8.4/sodium.js";
  const EXPECTED_LIBSODIUM_VERSION = "1.0.22";
  let readyPromise = null;

  function loadSodium() {
    if (readyPromise) return readyPromise;
    if (!root.document || !root.document.createElement) {
      return Promise.reject(new Error("strict Ed25519 verifier requires a browser document"));
    }

    readyPromise = new Promise(function (resolve, reject) {
      const existing = root.sodium && typeof root.sodium === "object" ? root.sodium : {};
      const previousOnload = typeof existing.onload === "function" ? existing.onload : null;
      existing.onload = function (instance) {
        if (previousOnload) {
          try { previousOnload(instance); } catch (_) {}
        }
        const version = instance && typeof instance.sodium_version_string === "function"
          ? instance.sodium_version_string()
          : null;
        if (version !== EXPECTED_LIBSODIUM_VERSION) {
          reject(new Error("unexpected libsodium version: " + String(version)));
          return;
        }
        resolve(instance);
      };
      root.sodium = existing;

      const script = root.document.createElement("script");
      script.src = LIBRARY;
      script.async = true;
      script.onerror = function () {
        reject(new Error("failed to load pinned libsodium browser bundle"));
      };
      root.document.head.appendChild(script);
    });
    return readyPromise;
  }

  function bytes(value, name) {
    if (value instanceof Uint8Array) return value;
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    throw new TypeError(name + " must be Uint8Array or ArrayBuffer");
  }

  function fromHex(value, name, allowEmpty) {
    if (typeof value !== "string" || !(allowEmpty ? /^(?:[0-9a-f]{2})*$/i : /^(?:[0-9a-f]{2})+$/i).test(value)) {
      throw new TypeError("invalid " + name + " hex");
    }
    const out = new Uint8Array(value.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(value.slice(i * 2, i * 2 + 2), 16);
    return out;
  }

  async function verify(message, signature, publicKey) {
    try {
      const msg = bytes(message, "message");
      const sig = bytes(signature, "signature");
      const pk = bytes(publicKey, "public key");
      if (sig.length !== 64 || pk.length !== 32) return false;
      const sodium = await loadSodium();
      return sodium.crypto_sign_verify_detached(sig, msg, pk) === true;
    } catch (_) {
      return false;
    }
  }

  async function verifyHex(messageHex, signatureHex, publicKeyHex) {
    try {
      return await verify(
        fromHex(messageHex, "message", true),
        fromHex(signatureHex, "signature", false),
        fromHex(publicKeyHex, "public key", false)
      );
    } catch (_) {
      return false;
    }
  }

  async function info() {
    const sodium = await loadSodium();
    return {
      profile: PROFILE,
      library: "libsodium.js",
      version: typeof sodium.sodium_version_string === "function"
        ? sodium.sodium_version_string()
        : "unknown"
    };
  }

  root.AKSIED25519Strict = Object.freeze({
    PROFILE: PROFILE,
    ready: loadSodium,
    verify: verify,
    verifyHex: verifyHex,
    info: info
  });
})(typeof window !== "undefined" ? window : globalThis);
