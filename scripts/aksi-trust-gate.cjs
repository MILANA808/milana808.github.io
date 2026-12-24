#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const PROTOCOL = "aksi-decision-receipt";
const VERSION = "0.2";
const ED25519_SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");
const MAX_INPUT_BYTES = 5 * 1024 * 1024;

function canonicalJSON(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonicalJSON).join(",") + "]";
  const keys = Object.keys(value).filter((key) => value[key] !== undefined).sort();
  return "{" + keys.map((key) => JSON.stringify(key) + ":" + canonicalJSON(value[key])).join(",") + "}";
}
function sha256Hex(value) { return crypto.createHash("sha256").update(value).digest("hex"); }
function normalizeFingerprint(value) { return String(value || "").trim().toLowerCase().replace(/^sha256:/, ""); }

function verifyReceipt(receipt, expectedFingerprint, index) {
  const prefix = "receipt[" + index + "]";
  const errors = [];
  if (!receipt || typeof receipt !== "object" || Array.isArray(receipt)) return { ok: false, errors: [prefix + ": expected an object"] };
  if (receipt.protocol !== PROTOCOL) errors.push(prefix + ": unsupported protocol");
  if (receipt.version !== VERSION) errors.push(prefix + ": unsupported protocol version");
  if (!["ALLOWED", "DEFERRED"].includes(receipt.decision)) errors.push(prefix + ": invalid decision");
  if (typeof receipt.public_key !== "string" || !/^(?:[0-9a-f]{2}){32}$/i.test(receipt.public_key)) errors.push(prefix + ": public_key must be 32-byte hex");
  if (typeof receipt.signature !== "string" || !/^(?:[0-9a-f]{2}){64}$/i.test(receipt.signature)) errors.push(prefix + ": signature must be 64-byte hex");
  if (typeof receipt.receipt_id !== "string" || !/^[0-9a-f]{64}$/.test(receipt.receipt_id)) errors.push(prefix + ": receipt_id must be a SHA-256 hex digest");
  if (errors.length) return { ok: false, errors };

  const payload = { ...receipt };
  delete payload.signature;
  delete payload.receipt_id;
  const canonical = canonicalJSON(payload);
  const digest = sha256Hex(canonical);
  if (digest !== receipt.receipt_id) errors.push(prefix + ": receipt_id mismatch");

  const publicKeyBytes = Buffer.from(receipt.public_key, "hex");
  const fingerprint = sha256Hex(publicKeyBytes);
  const expected = normalizeFingerprint(expectedFingerprint);
  if (!/^[0-9a-f]{64}$/.test(expected)) errors.push("trusted fingerprint is required (64 hex chars, optionally prefixed sha256:)");
  else if (fingerprint !== expected) errors.push(prefix + ": signer fingerprint mismatch");

  let signatureValid = false;
  try {
    const key = crypto.createPublicKey({ key: Buffer.concat([ED25519_SPKI_PREFIX, publicKeyBytes]), format: "der", type: "spki" });
    signatureValid = crypto.verify(null, Buffer.from(canonical, "utf8"), key, Buffer.from(receipt.signature, "hex"));
  } catch (error) { errors.push(prefix + ": Ed25519 verification error: " + error.message); }
  if (!signatureValid) errors.push(prefix + ": Ed25519 signature invalid");
  return {
    ok: errors.length === 0, errors, receipt_id: digest, signer_fingerprint: fingerprint,
    decision: receipt.decision, timestamp: receipt.timestamp || null,
    signature_valid: signatureValid,
    signer_trusted: fingerprint === expected && /^[0-9a-f]{64}$/.test(expected)
  };
}

function verifyChain(receipts, expectedFingerprint, requireAllowed) {
  if (!Array.isArray(receipts) || receipts.length === 0) return { ok: false, errors: ["input must be a non-empty receipt object or array"], receipts: [] };
  const results = [], errors = [];
  for (let i = 0; i < receipts.length; i++) {
    const result = verifyReceipt(receipts[i], expectedFingerprint, i);
    results.push(result); errors.push(...result.errors);
    if (i === 0) {
      if (receipts[i] && receipts[i].prev_receipt_hash != null) errors.push("receipt[0]: first receipt must have null prev_receipt_hash");
    } else {
      const expectedPreviousHash = sha256Hex(JSON.stringify(receipts[i - 1]));
      if (!receipts[i] || receipts[i].prev_receipt_hash !== expectedPreviousHash) errors.push("receipt[" + i + "]: previous-receipt hash mismatch");
    }
    if (requireAllowed && receipts[i] && receipts[i].decision !== "ALLOWED") errors.push("receipt[" + i + "]: decision is " + String(receipts[i].decision) + ", expected ALLOWED");
  }
  return { ok: errors.length === 0, errors, count: receipts.length, receipts: results, signer_trusted: results.length > 0 && results.every((item) => item.signer_trusted) };
}

function parseArgs(argv) {
  const args = { input: null, fingerprint: null, requireAllowed: false, json: false };
  for (let i = 0; i < argv.length; i++) {
    const value = argv[i + 1];
    if (argv[i] === "--input" && value) { args.input = value; i++; }
    else if (argv[i] === "--trusted-fingerprint" && value) { args.fingerprint = value; i++; }
    else if (argv[i] === "--require-allowed") args.requireAllowed = true;
    else if (argv[i] === "--json") args.json = true;
    else if (argv[i] === "--help" || argv[i] === "-h") args.help = true;
    else throw new Error("unknown or incomplete argument: " + argv[i]);
  }
  return args;
}
function main(argv) {
  let args;
  try { args = parseArgs(argv); } catch (error) { process.stderr.write(error.message + "\n"); process.exitCode = 2; return; }
  if (args.help || !args.input || !args.fingerprint) {
    process.stdout.write("AKSI Trust Gate — offline Ed25519 receipt verification\n\nUsage: node scripts/aksi-trust-gate.cjs --input <receipt.json> --trusted-fingerprint <sha256-hex> [--require-allowed] [--json]\n\nThe trusted fingerprint must be obtained out-of-band from the signer. A valid self-signature alone does not establish identity.\n");
    if (!args.help) process.exitCode = 2;
    return;
  }
  try {
    const file = path.resolve(process.cwd(), args.input), stat = fs.statSync(file);
    if (!stat.isFile() || stat.size > MAX_INPUT_BYTES) throw new Error("input must be a file no larger than 5 MiB");
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    const result = verifyChain(Array.isArray(parsed) ? parsed : [parsed], args.fingerprint, args.requireAllowed);
    if (args.json) process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    else {
      process.stdout.write((result.ok ? "PASS" : "FAIL") + " — AKSI Trust Gate\nReceipts: " + result.count + "\n");
      for (let i = 0; i < result.receipts.length; i++) {
        const item = result.receipts[i];
        process.stdout.write("  [" + i + "] signature=" + (item.signature_valid ? "valid" : "invalid") + " signer=" + (item.signer_trusted ? "trusted" : "untrusted") + " decision=" + String(item.decision || "unknown") + "\n");
      }
      for (const error of result.errors) process.stdout.write("ERROR: " + error + "\n");
      process.stdout.write("Scope: integrity, signature, pinned signer identity and optional decision gate; not factual truth.\n");
    }
    if (!result.ok) process.exitCode = 1;
  } catch (error) { process.stderr.write("AKSI Trust Gate error: " + error.message + "\n"); process.exitCode = 2; }
}
if (require.main === module) main(process.argv.slice(2));
module.exports = { canonicalJSON, sha256Hex, verifyReceipt, verifyChain };
