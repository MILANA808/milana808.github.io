const assert = require("node:assert/strict");
const bm25 = require("../modules/aksi-bm25.js");

assert.deepEqual(bm25.tokenize("Ёлка, вода! 2026"), ["елка", "вода", "2026"]);
assert.deepEqual(bm25.search(bm25.buildIndex([]), "вода"), []);
assert.deepEqual(bm25.search(bm25.buildIndex([{ id: "a", text: "вода" }]), "   "), []);

const docs = [
  { id: "exact", text: "вода замерзает при нуле градусов" },
  { id: "partial", text: "вода и лед" },
  { id: "unrelated", text: "история архитектуры и музей" },
  { id: "long", text: "вода " + "слово ".repeat(80) }
];
const index = bm25.buildIndex(docs);
const hits = bm25.search(index, "вода замерзает", 10);
assert.equal(hits[0].id, "exact", "the document matching both query terms should rank first");
assert.ok(hits.every(hit => hit.score > 0));
assert.ok(!hits.some(hit => hit.id === "unrelated"));
assert.deepEqual(bm25.search(index, "несуществующийтермин"), []);
assert.deepEqual(bm25.search(index, "вода", 0), []);
assert.throws(() => bm25.buildIndex("not-an-array"), /array/);
assert.throws(() => bm25.buildIndex([null]), /object/);
assert.throws(() => bm25.buildIndex([], { k1: 0 }), /k1/);
assert.throws(() => bm25.buildIndex([], { b: 1.1 }), /b/);
assert.throws(() => bm25.search(index, "вода", -1), /limit/);
assert.throws(() => bm25.search({}, "вода"), /index/);

const ties = bm25.buildIndex([{ id: "first", text: "alpha" }, { id: "second", text: "alpha" }]);
assert.deepEqual(bm25.search(ties, "alpha").map(hit => hit.id), ["first", "second"], "ties preserve input order");

console.log("AKSI BM25 retrieval tests: OK");
