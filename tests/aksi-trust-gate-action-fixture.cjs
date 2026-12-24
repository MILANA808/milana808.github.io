"use strict";
const fs = require("node:fs");
const crypto = require("node:crypto");
const { canonicalJSON, sha256Hex } = require("../../scripts/aksi-trust-gate.cjs");

const pair = crypto.generateKeyPairSync("ed25519");
const der = pair.publicKey.export({ format: "der", type: "spki" });
const publicKey = der.subarray(der.length - 32);
const receipt = {
  protocol: "aksi-decision-receipt",
  version: "0.2",
  query: "CI action smoke test",
  decision: "ALLOWED",
  final_answer: "fixture only",
  confidence: 1,
  engine: "trust-gate-test",
  eqs: 1,
  mode: "local",
  n: 1,
  aksi_score: 1,
  sources: [],
  policy: "strict",
  gate_trace: { veto: false, reason: null, motif: "none" },
  prev_receipt_hash: null,
  public_key: publicKey.toString("hex"),
  timestamp: "2026-12-25T00:00:00.000Z"
};
const canonical = canonicalJSON(receipt);
receipt.receipt_id = sha256Hex(canonical);
receipt.signature = crypto.sign(null, Buffer.from(canonical), pair.privateKey).toString("hex");
fs.writeFileSync(".tmp-aksi-trust-gate-receipt.json", JSON.stringify(receipt));
const fingerprint = sha256Hex(publicKey);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, "fingerprint=" + fingerprint + "\n");
else process.stdout.write("fingerprint=" + fingerprint + "\n");
