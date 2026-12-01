const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function loadRag() {
  const values = new Map();
  const localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
  const context = { localStorage, Date, Math, Number, String, Array, Object, Float32Array, JSON, Promise, Error, Uint8Array, setTimeout, clearTimeout };
  context.window = context;
  context.globalThis = context;
  vm.runInNewContext(fs.readFileSync("aksi-rag.js", "utf8"), context);
  return context.AKSI_RAG;
}

test("RAG import accepts bounded well-formed documents", () => {
  const rag = loadRag();
  const count = rag.importPlain({ docs: [{ id: "doc-1", text: "Evidence", vec: [0.25, 0.75], ts: 1, meta: { source: "test" } }] });
  assert.equal(count, 1);
  assert.equal(rag.list()[0].text, "Evidence");
});

test("RAG import rejects oversized document collections", () => {
  const rag = loadRag();
  assert.throws(() => rag.importPlain({ docs: Array.from({ length: 501 }, (_, i) => ({ id: String(i), text: "x", vec: [1], ts: 1 })) }), /не более чем/);
});

test("RAG import rejects invalid, non-finite and oversized vectors", () => {
  const rag = loadRag();
  for (const vec of [[NaN], [Infinity], Array(1025).fill(0), []]) {
    assert.throws(() => rag.importPlain({ docs: [{ id: "doc", text: "x", vec, ts: 1 }] }), /запись RAG/);
  }
});

test("RAG import rejects malformed text and timestamps", () => {
  const rag = loadRag();
  assert.throws(() => rag.importPlain({ docs: [{ id: "doc", text: "x".repeat(8001), vec: [1], ts: 1 }] }), /запись RAG/);
  assert.throws(() => rag.importPlain({ docs: [{ id: "doc", text: "x", vec: [1], ts: NaN }] }), /запись RAG/);
});
