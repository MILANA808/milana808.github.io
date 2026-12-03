/**
 * AKSI Decision Receipt Protocol v0.2
 * seal · verify · chain — offline, Ed25519, no server
 * Spec: DECISION-RECEIPT.md
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AKSI_RECEIPT = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const PROTOCOL = "aksi-decision-receipt";
  const VERSION = "0.2";

  function toHex(buf) {
    return [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  function fromHex(h) {
    if (typeof h !== "string" || !/^(?:[0-9a-f]{2})+$/i.test(h)) throw new Error("bad hex");
    const a = new Uint8Array(h.length / 2);
    for (let i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16);
    return a.buffer;
  }
  async function fingerprintHex(publicKeyHex) {
    return toHex(await crypto.subtle.digest("SHA-256", fromHex(publicKeyHex)));
  }
  async function sha256Hex(s) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return toHex(b);
  }

  function canonicalJSON(obj) {
    if (obj === null || typeof obj !== "object") return JSON.stringify(obj);
    if (Array.isArray(obj)) return "[" + obj.map((x) => canonicalJSON(x)).join(",") + "]";
    const keys = Object.keys(obj).filter((k) => obj[k] !== undefined).sort();
    return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonicalJSON(obj[k])).join(",") + "}";
  }

  function payloadForSign(body) {
    const o = Object.assign({}, body);
    delete o.signature;
    delete o.receipt_id;
    return o;
  }

  async function generateKeyPair() {
    const kp = await crypto.subtle.generateKey({ name: "Ed25519" }, false, ["sign", "verify"]);
    const pub = toHex(await crypto.subtle.exportKey("raw", kp.publicKey));
    return { publicKey: kp.publicKey, privateKey: kp.privateKey, pubHex: pub };
  }

  async function importKeys(pubHex, privHex) {
    const publicKey = await crypto.subtle.importKey(
      "raw",
      fromHex(pubHex),
      { name: "Ed25519" },
      true,
      ["verify"]
    );
    let privateKey = null;
    if (privHex) {
      privateKey = await crypto.subtle.importKey(
        "pkcs8",
        fromHex(privHex),
        { name: "Ed25519" },
        false,
        ["sign"]
      );
    }
    return { publicKey, privateKey, pubHex };
  }

  async function seal(fields, privateKey, pubHex) {
    if (!privateKey) throw new Error("no private key");
    const body = {
      protocol: PROTOCOL,
      version: VERSION,
      query: String(fields.query || ""),
      decision: fields.decision === "ALLOWED" ? "ALLOWED" : "DEFERRED",
      final_answer: String(fields.final_answer || ""),
      confidence: +(+fields.confidence || 0).toFixed(6),
      engine: String(fields.engine || "unknown"),
      eqs: +(+fields.eqs || 0).toFixed(4),
      mode: String(fields.mode || "local"),
      n: Math.max(0, parseInt(fields.n, 10) || 0),
      aksi_score: +(+fields.aksi_score || 0).toFixed(4),
      sources: Array.isArray(fields.sources) ? fields.sources.slice(0, 12) : [],
      policy: String(fields.policy || "companion"),
      gate_trace: fields.gate_trace && typeof fields.gate_trace === "object"
        ? {
            veto: !!fields.gate_trace.veto,
            reason: fields.gate_trace.reason || null,
            motif: fields.gate_trace.motif || "none",
          }
        : { veto: false, reason: null, motif: "none" },
      prev_receipt_hash: fields.prev_receipt_hash || null,
      public_key: pubHex,
      timestamp: fields.timestamp || new Date().toISOString(),
    };
    const canon = canonicalJSON(payloadForSign(body));
    body.receipt_id = await sha256Hex(canon);
    const sig = await crypto.subtle.sign(
      { name: "Ed25519" },
      privateKey,
      new TextEncoder().encode(canon)
    );
    body.signature = toHex(sig);
    return body;
  }

  async function verify(receipt, publicKeyOrHex, expectedFingerprint) {
    try {
      if (!receipt || receipt.protocol !== PROTOCOL)
        return { ok: false, signature_valid: false, signer_trusted: false, reason: "protocol mismatch" };
      if (!receipt.signature) return { ok: false, signature_valid: false, signer_trusted: false, reason: "no signature" };
      let publicKey = publicKeyOrHex;
      let verificationKeyHex = null;
      if (typeof publicKeyOrHex === "string") {
        verificationKeyHex = publicKeyOrHex;
        publicKey = await crypto.subtle.importKey(
          "raw",
          fromHex(publicKeyOrHex),
          { name: "Ed25519" },
          true,
          ["verify"]
        );
      } else if (!publicKey && receipt.public_key) {
        verificationKeyHex = receipt.public_key;
        publicKey = await crypto.subtle.importKey(
          "raw",
          fromHex(receipt.public_key),
          { name: "Ed25519" },
          true,
          ["verify"]
        );
      } else if (!publicKey) {
        return { ok: false, signature_valid: false, signer_trusted: false, reason: "no public key" };
      }
      if (!publicKey) return { ok: false, signature_valid: false, signer_trusted: false, reason: "no public key" };

      const canon = canonicalJSON(payloadForSign(receipt));
      const id = await sha256Hex(canon);
      if (receipt.receipt_id && receipt.receipt_id !== id)
        return { ok: false, signature_valid: false, signer_trusted: false, reason: "receipt_id mismatch" };

      const valid = await crypto.subtle.verify(
        { name: "Ed25519" },
        publicKey,
        fromHex(receipt.signature),
        new TextEncoder().encode(canon)
      );
      if (!valid) return { ok: false, signature_valid: false, signer_trusted: false, reason: "signature invalid" };

      const signerFingerprint = verificationKeyHex ? await fingerprintHex(verificationKeyHex) : null;
      const expected = String(expectedFingerprint || "").toLowerCase().replace(/^sha256:/, "");
      const signerTrusted = !!expected && !!signerFingerprint && signerFingerprint === expected;
      if (expected && !signerTrusted) {
        return {
          ok: false, signature_valid: true, signer_trusted: false,
          trust_status: "fingerprint_mismatch", signer_fingerprint: signerFingerprint,
          reason: "signer fingerprint mismatch", receipt_id: id
        };
      }
      return {
        ok: true, signature_valid: true, signer_trusted: signerTrusted,
        trust_status: signerTrusted ? "trusted" : "untrusted",
        signer_fingerprint: signerFingerprint, receipt_id: id
      };
    } catch (e) {
      return { ok: false, signature_valid: false, signer_trusted: false, reason: e.message || String(e) };
    }
  }

  async function receiptHash(receipt) {
    return sha256Hex(JSON.stringify(receipt));
  }

  async function verifyChain(receipts, expectedFingerprint) {
    if (!Array.isArray(receipts) || !receipts.length)
      return { ok: false, reason: "empty chain" };
    const results = [];
    for (let i = 0; i < receipts.length; i++) {
      const r = receipts[i];
      const v = await verify(r, null, expectedFingerprint);
      if (!v.ok) return { ok: false, reason: "receipt " + i + ": " + v.reason, index: i };
      results.push(v);
      if (i === 0) {
        if (r.prev_receipt_hash && r.prev_receipt_hash !== null)
          return { ok: false, reason: "first receipt should have null prev", index: 0 };
      } else {
        const prevHash = await receiptHash(receipts[i - 1]);
        if (r.prev_receipt_hash !== prevHash)
          return { ok: false, reason: "chain break at " + i, index: i };
      }
    }
    return {
      ok: true, length: receipts.length,
      signer_trusted: results.every((item) => item.signer_trusted === true),
      signer_fingerprints: [...new Set(results.map((item) => item.signer_fingerprint).filter(Boolean))]
    };
  }

  function download(receipt, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(receipt, null, 2)], { type: "application/json" })
    );
    a.download = filename || "aksi-decision-receipt.json";
    a.click();
  }

  return {
    PROTOCOL,
    VERSION,
    canonicalJSON,
    generateKeyPair,
    importKeys,
    seal,
    verify,
    receiptHash,
    verifyChain,
    download,
    toHex,
    fromHex,
    sha256Hex,
    fingerprintHex,
  };
});
