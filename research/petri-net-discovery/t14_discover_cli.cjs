'use strict';

// This file is intentionally tiny: the isolated discovery container receives
// only this CLI, the existing exact discovery engine, and training.json.
const fs = require('node:fs');
const crypto = require('node:crypto');
const { discoverLinearInvariants } = require('../structure-discovery/discovery.js');

const inputPath = process.argv[2];
const outputPath = process.argv[3];
if (!inputPath || !outputPath) {
  throw new Error('usage: t14_discover_cli.cjs TRAINING_JSON OUTPUT_JSON');
}
const trainingBytes = fs.readFileSync(inputPath);
const training = JSON.parse(trainingBytes.toString('utf8'));
if (training.schema !== 'aksi.t14-petri-training.v1') {
  throw new Error('unexpected T14 training schema');
}
if (!Array.isArray(training.feature_names) || !Array.isArray(training.transition_deltas)) {
  throw new Error('training artifact is missing feature names or transition deltas');
}

const result = discoverLinearInvariants(training.transition_deltas, training.feature_names);
if (result.nullity !== 1 || result.candidates.length !== 1) {
  throw new Error('expected exactly one identifiable linear invariant; got rank=' +
    result.rank + ', nullity=' + result.nullity + ', candidates=' + result.candidates.length);
}
const coefficients = result.candidates[0].coefficients.map(value => String(value));
const report = {
  schema: 'aksi.t14-petri-discovery-report.v1',
  feature_names: [...training.feature_names],
  coefficients,
  rank: result.rank,
  nullity: result.nullity,
  candidate_count: result.candidates.length,
  training_transition_count: training.transition_deltas.length,
  training_sha256: crypto.createHash('sha256').update(trainingBytes).digest('hex'),
  source_revision: training.source_revision,
  scope: 'candidate-from-training-observations-only'
};
fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
