const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

test("conversation memory never falls back to plaintext localStorage", async () => {
  let writes = 0;
  const localStorage = {
    getItem() { return null; },
    setItem() { writes += 1; },
    removeItem() { writes += 1; }
  };
  const context = { localStorage, Date, Promise, String, Error, Number, Array, Object };
  context.globalThis = context;
  vm.runInNewContext(fs.readFileSync("aksi-memory.js", "utf8"), context);
  const memory = context.AksiMemory;
  assert.ok(memory);
  await assert.rejects(memory.remember("user", "private text"), /IndexedDB/);
  await assert.rejects(memory.history(), /IndexedDB/);
  await assert.rejects(memory.count(), /IndexedDB/);
  await assert.rejects(memory.contextBlock(), /IndexedDB/);
  await assert.rejects(memory.clear(), /IndexedDB/);
  assert.equal(writes, 0, "private conversation data must not be written to localStorage");
});
