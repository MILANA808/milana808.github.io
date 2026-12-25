'use strict';

// This process receives only the training matrix. It has no path or mount to
// the host-side generator, hidden coefficients, seed, holdout, or evaluator.
const fs = require('node:fs');
const { discoverLinearInvariants } = require('/usr/src/app/discovery.js');

const input = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (input.schema !== 'aksi.blind-linear-transition-input/v1' ||
    !Array.isArray(input.featureNames) ||
    !Array.isArray(input.tasks) ||
    input.tasks.length !== 5) {
  throw new TypeError('invalid blind discovery input');
}
const results = input.tasks.map((task) => {
  if (!task || !Array.isArray(task.trainingRows)) {
    throw new TypeError('invalid training task');
  }
  const found = discoverLinearInvariants(task.trainingRows, input.featureNames);
  return {
    rank: found.rank,
    nullity: found.nullity,
    candidates: found.candidates.map((candidate) => candidate.coefficients)
  };
});
process.stdout.write(JSON.stringify({
  schema: 'aksi.blind-linear-transition-output/v1',
  nodeVersion: process.version,
  results
}));
