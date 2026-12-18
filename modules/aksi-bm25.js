/**
 * AKSI BM25 retrieval baseline.
 * Pure, dependency-free Okapi BM25 index for deterministic lexical retrieval.
 * Scores are relevance scores, never probabilities or evidence of truth.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.AKSI_BM25 = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DEFAULT_K1 = 1.2;
  const DEFAULT_B = 0.75;

  function tokenize(value) {
    return String(value == null ? "" : value)
      .slice(0, 20000)
      .toLocaleLowerCase()
      .replace(/ё/g, "е")
      .match(/[\p{L}\p{N}]+/gu) || [];
  }

  function termFrequencies(tokens) {
    const frequencies = new Map();
    for (const token of tokens) frequencies.set(token, (frequencies.get(token) || 0) + 1);
    return frequencies;
  }

  function buildIndex(input, options) {
    if (!Array.isArray(input)) throw new TypeError("documents must be an array");
    const opts = options || {};
    const k1 = opts.k1 == null ? DEFAULT_K1 : Number(opts.k1);
    const b = opts.b == null ? DEFAULT_B : Number(opts.b);
    if (!Number.isFinite(k1) || k1 <= 0) throw new RangeError("k1 must be a positive finite number");
    if (!Number.isFinite(b) || b < 0 || b > 1) throw new RangeError("b must be between 0 and 1");

    const documents = input.map((item, position) => {
      if (!item || typeof item !== "object") throw new TypeError("each document must be an object");
      const text = String(item.text == null ? "" : item.text);
      const tokens = tokenize(text);
      return {
        id: item.id == null ? String(position) : String(item.id),
        text,
        position,
        length: tokens.length,
        frequencies: termFrequencies(tokens)
      };
    });

    const documentFrequency = new Map();
    for (const doc of documents) {
      for (const term of doc.frequencies.keys()) {
        documentFrequency.set(term, (documentFrequency.get(term) || 0) + 1);
      }
    }
    const totalLength = documents.reduce((sum, doc) => sum + doc.length, 0);
    return Object.freeze({
      version: "aksi-bm25/1.0",
      k1,
      b,
      count: documents.length,
      averageLength: documents.length ? totalLength / documents.length : 0,
      documents,
      documentFrequency
    });
  }

  function search(index, query, limit) {
    if (!index || index.version !== "aksi-bm25/1.0" || !Array.isArray(index.documents)) {
      throw new TypeError("a valid AKSI BM25 index is required");
    }
    const terms = [...new Set(tokenize(query))];
    const requested = limit == null ? 5 : Number(limit);
    if (!Number.isInteger(requested) || requested < 0) throw new RangeError("limit must be a non-negative integer");
    if (!terms.length || !index.count || !requested) return [];

    const scored = index.documents.map(doc => {
      let score = 0;
      const matched = [];
      for (const term of terms) {
        const tf = doc.frequencies.get(term) || 0;
        if (!tf) continue;
        matched.push(term);
        const df = index.documentFrequency.get(term) || 0;
        const idf = Math.log(1 + (index.count - df + 0.5) / (df + 0.5));
        const denominator = tf + index.k1 * (1 - index.b + index.b * (index.averageLength ? doc.length / index.averageLength : 0));
        score += idf * (tf * (index.k1 + 1)) / denominator;
      }
      return { id: doc.id, text: doc.text, score, matched_terms: matched, position: doc.position };
    });

    return scored
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score || a.position - b.position)
      .slice(0, requested)
      .map(({ position, ...item }) => item);
  }

  return { version: "1.0.0", tokenize, buildIndex, search };
});
