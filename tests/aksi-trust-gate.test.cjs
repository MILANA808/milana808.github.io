"use strict";
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { canonicalJSON, sha256Hex, verifyChain } = require("../scripts/aksi-trust-gate.cjs");

function makeSigner() {
  const pair = crypto.generateKeyPairSync("ed25519");
  const der = pair.publicKey.export({ format: "der", type: "spki" });
  const publicKey = der.subarray(der.length - 32).toString("hex");
  return { privateKey: pair.privateKey, publicKey, fingerprint: sha256Hex(Buffer.from(publicKey, "hex")) };
}
function seal(fields, signer) {
  const receipt = {
    protocol: "aksi-decision-receipt", version: "0.2",
    query: fields.query || "test task", decision: fields.decision || "ALLOWED",
    final_answer: fields.final_answer || "test result", confidence: 1,
    engine: "test", eqs: 1, mode: "local", n: 1, aksi_score: 1,
    sources: [], policy: "strict", gate_trace: { veto: false, reason: null, motif: "none" },
    prev_receipt_hash: fields.prev_receipt_hash ?? null,
    public_key: signer.publicKey, timestamp: "2026-12-25T00:00:00.000Z"
  };
  const canonical = canonicalJSON(receipt);
  receipt.receipt_id = sha256Hex(canonical);
  receipt.signature = crypto.sign(null, Buffer.from(canonical), signer.privateKey).toString("hex");
  return receipt;
}

const signer = makeSigner();
const first = seal({}, signer);
const second = seal({ query: "second event", prev_receipt_hash: sha256Hex(JSON.stringify(first)) }, signer);
const good = verifyChain([first, second], signer.fingerprint, false);
assert.equal(good.ok, true, JSON.stringify(good.errors));
assert.equal(good.count, 2);
assert.equal(good.signer_trusted, true);
const changed = { ...first, final_answer: "tampered" };
assert.equal(verifyChain([changed], signer.fingerprint, false).ok, false);
const wrongSigner = makeSigner();
assert.equal(verifyChain([first], wrongSigner.fingerprint, false).ok, false);
const brokenLink = { ...second, prev_receipt_hash: "0".repeat(64) };
assert.equal(verifyChain([first, brokenLink], signer.fingerprint, false).ok, false);
const deferred = seal({ decision: "DEFERRED" }, signer);
const strictGate = verifyChain([deferred], signer.fingerprint, true);
assert.equal(strictGate.ok, false);
assert.ok(strictGate.errors.some((item) => item.includes("expected ALLOWED")));
const untrusted = verifyChain([first], "", false);
assert.equal(untrusted.ok, false);

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "aksi-trust-gate-"));
try {
  const receiptPath = path.join(tempDir, "receipt.json");
  fs.writeFileSync(receiptPath, JSON.stringify(first));
  const cliPath = path.resolve(__dirname, "../scripts/aksi-trust-gate.cjs");
  const cli = spawnSync(process.execPath, [
    cliPath, "--input", receiptPath, "--trusted-fingerprint", signer.fingerprint, "--require-allowed"
  ], { encoding: "utf8" });
  assert.equal(cli.status, 0, cli.stderr + cli.stdout);
  assert.match(cli.stdout, /PASS — AKSI Trust Gate/);

  fs.writeFileSync(receiptPath, JSON.stringify(deferred));
  const blocked = spawnSync(process.execPath, [
    cliPath, "--input", receiptPath, "--trusted-fingerprint", signer.fingerprint, "--require-allowed"
  ], { encoding: "utf8" });
  assert.equal(blocked.status, 1, blocked.stderr + blocked.stdout);
  assert.match(blocked.stdout, /expected ALLOWED/);
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
console.log("AKSI Trust Gate tests: OK");
