#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const bm25 = require("../modules/aksi-bm25.js");
const dataPath = path.join(__dirname, "../research/retrieval-lab/dataset.v1.json");
const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

if (data.schema !== "AKSI-RETRIEVAL-BENCHMARK/1") throw new Error("Unsupported benchmark schema");
if (!Array.isArray(data.documents) || !Array.isArray(data.queries) || !data.queries.length) {
  throw new Error("Dataset must contain documents and queries");
}

const index = bm25.buildIndex(data.documents);
const K = 5;

function metrics(rankedIds, relevantIds, k) {
  const relevant = new Set(relevantIds);
  const top = rankedIds.slice(0, k);
  let hits = 0, reciprocalRank = 0, dcg = 0;
  for (let i = 0; i < top.length; i++) {
    if (relevant.has(top[i])) {
      hits++;
      if (!reciprocalRank) reciprocalRank = 1 / (i + 1);
      dcg += 1 / Math.log2(i + 2);
    }
  }
  let idcg = 0;
  for (let i = 0; i < Math.min(k, relevant.size); i++) idcg += 1 / Math.log2(i + 2);
  return {
    precisionAtK: hits / k,
    recallAtK: relevant.size ? hits / relevant.size : 0,
    reciprocalRank,
    ndcgAtK: idcg ? dcg / idcg : 0
  };
}

function evaluate(name, rankingForQuery) {
  const rows = data.queries.map(query => {
    const ids = rankingForQuery(query).slice(0, K);
    return { queryId: query.id, ...metrics(ids, query.relevant, K) };
  });
  const average = key => rows.reduce((sum, row) => sum + row[key], 0) / rows.length;
  return {
    system: name,
    queries: rows.length,
    precisionAt5: average("precisionAtK"),
    recallAt5: average("recallAtK"),
    mrr: average("reciprocalRank"),
    ndcgAt5: average("ndcgAtK"),
    perQuery: rows
  };
}

const results = [evaluate("BM25", query =>
  bm25.search(index, query.text, data.documents.length).map(hit => hit.id)
)];

if (data.embedding_rankings) {
  results.push(evaluate("PRECOMPUTED_EMBEDDINGS", query => {
    const ids = data.embedding_rankings[query.id];
    if (!Array.isArray(ids)) throw new Error("Missing embedding ranking for " + query.id);
    return ids;
  }));
}

const output = {
  schema: "AKSI-RETRIEVAL-RESULTS/1",
  dataset: data.schema,
  datasetNote: data.note || null,
  k: K,
  results
};
process.stdout.write(JSON.stringify(output, null, 2) + "\n");
