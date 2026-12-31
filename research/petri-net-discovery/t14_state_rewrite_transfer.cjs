'use strict';

// Cross-family transfer pilot: integer-pair reversible rewrites with quadratic energy.
const crypto = require('node:crypto');
const fs = require('node:fs');
const { discoverLinearInvariants } = require('../structure-discovery/discovery.js');

const featureNames = ['x', 'y', 'x^2', 'x*y', 'y^2'];
const moves = [
  { name: 'flip-x', apply: ([x, y]) => [-x, y] },
  { name: 'flip-y', apply: ([x, y]) => [x, -y] },
  { name: 'swap', apply: ([x, y]) => [y, x] },
];
const trainingStates = [
  [1, 2], [2, 3], [3, 5], [4, 7], [5, 8], [7, 11], [9, 13], [2, 9],
];
const holdoutStates = [
  [11, 23], [13, 29], [17, 31], [19, 37], [23, 41], [29, 43], [31, 47], [37, 53],
  [41, 59], [43, 61], [47, 67], [53, 71], [59, 73], [61, 79], [67, 83], [71, 89],
];

function features([x, y]) {
  return [x, y, x * x, x * y, y * y].map(BigInt);
}
function transitionDelta(before, after) {
  const left = features(before);
  const right = features(after);
  return right.map((value, index) => value - left[index]);
}
function residual(candidate, row) {
  return candidate.reduce((sum, coefficient, index) => sum + coefficient * row[index], 0n);
}
function stateKey(state) { return state.join(','); }

function runTransferPilot() {
  const trainingRows = trainingStates.flatMap(state => moves.map(move => transitionDelta(state, move.apply(state))));
  const discovery = discoverLinearInvariants(trainingRows, featureNames);
  if (discovery.nullity !== 1 || discovery.candidates.length !== 1) {
    throw new Error(\`expected a unique quadratic invariant; rank=\${discovery.rank}, nullity=\${discovery.nullity}\`);
  }
  const coefficients = discovery.candidates[0].coefficients;
  const candidate = coefficients.map(BigInt);
  const expected = ['0', '0', '1', '0', '1'];
  if (JSON.stringify(coefficients) !== JSON.stringify(expected)) {
    throw new Error(\`unexpected transfer certificate: \${JSON.stringify(coefficients)}\`);
  }

  const trainingKeys = new Set(trainingStates.map(stateKey));
  const holdoutOverlap = holdoutStates.filter(state => trainingKeys.has(stateKey(state)));
  if (holdoutOverlap.length !== 0) throw new Error('holdout state overlaps training states');
  const holdoutRows = holdoutStates.flatMap(state => moves.map(move => transitionDelta(state, move.apply(state))));
  const holdoutResiduals = holdoutRows.map(row => residual(candidate, row));
  const holdoutPassed = holdoutResiduals.every(value => value === 0n);
  if (!holdoutPassed) throw new Error('quadratic certificate failed on a held-out rewrite transition');

  const mutation = transitionDelta(holdoutStates[0], [holdoutStates[0][0] + 1, holdoutStates[0][1]]);
  const mutationResidual = residual(candidate, mutation);
  if (mutationResidual === 0n) throw new Error('mutated translation control was not rejected');

  const linearControl = [1n, 1n, 0n, 0n, 0n];
  const linearControlRejected = trainingRows.some(row => residual(linearControl, row) !== 0n);
  if (!linearControlRejected) throw new Error('linear trivial control unexpectedly accepted');

  const certificate = {
    schema: 'aksi.t14-state-rewrite-certificate.v1',
    semantic_family: 'integer-pair reversible rewrite system',
    feature_names: featureNames,
    coefficients,
    training_state_count: trainingStates.length,
    training_transition_count: trainingRows.length,
    training_rank: discovery.rank,
    training_nullity: discovery.nullity,
    holdout_state_count: holdoutStates.length,
    holdout_transition_count: holdoutRows.length,
    holdout_passed: holdoutPassed,
    holdout_zero_residuals: holdoutResiduals.filter(value => value === 0n).length,
    holdout_overlap_absent: holdoutOverlap.length === 0,
    mutation_rejected: true,
    mutation_residual: String(mutationResidual),
    linear_control_rejected: linearControlRejected,
    claim_scope: 'finite cross-family transfer pilot; public deterministic states; no novelty or sealed-holdout claim',
  };
  const canonical = JSON.stringify(certificate, Object.keys(certificate).sort());
  certificate.certificate_sha256 = crypto.createHash('sha256').update(canonical).digest('hex');
  return certificate;
}

if (require.main === module) {
  const report = runTransferPilot();
  const outputIndex = process.argv.indexOf('--output');
  if (outputIndex >= 0) {
    const outputPath = process.argv[outputIndex + 1];
    if (!outputPath) throw new Error('--output requires a path');
    fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + '\n');
  }
  process.stdout.write(JSON.stringify(report) + '\n');
}

module.exports = { runTransferPilot };
