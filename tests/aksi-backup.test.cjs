const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");
const { TextEncoder, TextDecoder } = require("node:util");

function createHarness(initial = {}) {
  const values = new Map(Object.entries(initial));
  const localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
  const context = {
    window: { AksiIDBBackup: { exportAll: async () => ({ databases: [], records: 0 }), restoreAll: async () => {}, validate: data => data } }, globalThis: null, localStorage, crypto: webcrypto,
    TextEncoder, TextDecoder, Uint8Array, Set, Date, JSON, Promise,
    btoa: value => Buffer.from(value, "binary").toString("base64"),
    atob: value => Buffer.from(value, "base64").toString("binary")
  };
  context.globalThis = context;
  vm.runInNewContext(fs.readFileSync("aksi-backup.js", "utf8"), context);
  return { api: context.window.AksiBackup, values };
}

test("encrypted backup round-trips local content but never exports authentication session", async () => {
  const source = createHarness({
    AKSI_NET_V1: JSON.stringify([{ id: "n1", title: "node" }]),
    AKSI_DREAMS_V1: JSON.stringify([{ id: "d1", text: "dream" }]),
    AKSI_AWAKE_V1: JSON.stringify({ state: "awake" }),
    AKSI_SESSION_V1: JSON.stringify({ token: "must-not-leak" })
  });
  const collected = source.api.collect();
  assert.equal(Object.hasOwn(collected, "session"), false);\n  assert.deepEqual(collected.memory_fallback, []);
  const archive = await source.api.exportEncrypted("correct horse battery");
  assert.equal(archive.includes("must-not-leak"), false);
  const target = createHarness({ AKSI_SESSION_V1: JSON.stringify({ token: "existing-local-session" }) });
  await target.api.importEncrypted(archive, "correct horse battery", "replace");
  assert.deepEqual(JSON.parse(target.values.get("AKSI_NET_V1")), [{ id: "n1", title: "node" }]);
  assert.deepEqual(JSON.parse(target.values.get("AKSI_DREAMS_V1")), [{ id: "d1", text: "dream" }]);
  assert.deepEqual(JSON.parse(target.values.get("AKSI_AWAKE_V1")), { state: "awake" });
  assert.equal(JSON.parse(target.values.get("AKSI_SESSION_V1")).token, "existing-local-session");
});

test("wrong password leaves current browser data unchanged", async () => {
  const source = createHarness({ AKSI_NET_V1: JSON.stringify([{ id: "backup" }]), AKSI_DREAMS_V1: "[]" });
  const archive = await source.api.exportEncrypted("correct horse battery");
  const target = createHarness({ AKSI_NET_V1: JSON.stringify([{ id: "keep" }]), AKSI_DREAMS_V1: "[]" });
  await assert.rejects(target.api.importEncrypted(archive, "wrong password here", "replace"));
  assert.deepEqual(JSON.parse(target.values.get("AKSI_NET_V1")), [{ id: "keep" }]);
});

test("merge keeps existing entries and appends only unseen ids", async () => {
  const source = createHarness({ AKSI_NET_V1: JSON.stringify([{ id: "same" }, { id: "new" }]), AKSI_DREAMS_V1: "[]" });
  const archive = await source.api.exportEncrypted("correct horse battery");
  const target = createHarness({ AKSI_NET_V1: JSON.stringify([{ id: "same", local: true }]), AKSI_DREAMS_V1: "[]" });
  await target.api.importEncrypted(archive, "correct horse battery", "merge");
  assert.deepEqual(JSON.parse(target.values.get("AKSI_NET_V1")), [{ id: "same", local: true }, { id: "new" }]);
});

test("legacy archive session fields are ignored during restore", () => {
  const target = createHarness({ AKSI_SESSION_V1: JSON.stringify({ token: "do-not-touch" }) });
  target.api.apply({
    format: "AKSI_LOCAL_BACKUP", version: 1, net: [], dreams: [],
    session: { token: "attacker-controlled" }
  }, "replace");
  assert.equal(JSON.parse(target.values.get("AKSI_SESSION_V1")).token, "do-not-touch");
});
