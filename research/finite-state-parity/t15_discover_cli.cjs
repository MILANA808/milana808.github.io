'use strict';
const fs = require('node:fs');
const crypto = require('node:crypto');
const { discoverLinearInvariants } = require('../structure-discovery/discovery.js');
const trainingPath = process.argv[2], outputPath = process.argv[3];
if (!trainingPath || !outputPath) throw new Error('usage: node t15_discover_cli.cjs training.json candidate.json');
const bytes = fs.readFileSync(trainingPath);
const training = JSON.parse(bytes.toString('utf8'));
if (training.schema !== 'aksi.t15-finite-state-training.v1' ||
    !Array.isArray(training.feature_names) || training.feature_names.length !== 16 ||
    !Array.isArray(training.transition_delta_rows) || training.transition_delta_rows.length !== 15) {
  throw new Error('invalid T15 training artifact');
}
const expectedNames = Array.from({ length: 16 }, (_, i) => 'f' + String(i).padStart(2, '0'));
if (JSON.stringify(training.feature_names) !== JSON.stringify(expectedNames)) throw new Error('T15 opaque feature order mismatch');
const result = discoverLinearInvariants(training.transition_delta_rows, training.feature_names);
if (result.rank !== 15 || result.nullity !== 1 || result.candidates.length !== 1) {
  throw new Error('T15 discovery did not return one unique candidate: ' +
    JSON.stringify({ rank: result.rank, nullity: result.nullity, candidates: result.candidates.length }));
}
const report = {
  schema: 'aksi.t15-finite-state-discovery.v1',
  feature_names: training.feature_names,
  coefficients: result.candidates[0].coefficients,
  rank: result.rank,
  nullity: result.nullity,
  training_sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
  training_transition_count: training.transition_delta_rows.length,
  discovery_engine: 'research/structure-discovery/discovery.js',
  scope: 'training-observations-only'
};
fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ schema: report.schema, rank: report.rank, nullity: report.nullity,
  coefficients: report.coefficients, training_sha256: report.training_sha256 }));
