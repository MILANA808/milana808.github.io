'use strict';

// The same declarative move manifest feeds the JS interpreter and Lean code generator.
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { discoverLinearInvariants } = require('../structure-discovery/discovery.js');

const specPath = path.join(__dirname, 't14_state_rewrite_spec.json');
const specBytes = fs.readFileSync(specPath);
const { parseStrictJson } = require('./t14_strict_json.cjs');
const spec = parseStrictJson(specBytes);

function validateSpec(value) {
  if (!value || value.schema !== 'aksi.t14-state-rewrite-spec.v1') throw new Error('unexpected state-rewrite spec schema');
  if (value.state_arity !== 2) throw new Error('state-rewrite spec must describe pairs');
  if (!Array.isArray(value.feature_names) ||
      JSON.stringify(value.feature_names) !== JSON.stringify(['x', 'y', 'x^2', 'x*y', 'y^2'])) {
    throw new Error('unsupported state-rewrite feature basis');
  }
  if (!Array.isArray(value.reference_invariant_coefficients) ||
      value.reference_invariant_coefficients.length !== value.feature_names.length ||
      value.reference_invariant_coefficients.some(x => typeof x !== 'string' || !/^(?:0|-[1-9][0-9]*|[1-9][0-9]*)$/.test(x))) {
    throw new Error('invalid reference invariant coefficients');
  }
  if (!Array.isArray(value.moves) || value.moves.length < 1) throw new Error('state-rewrite spec has no moves');
  const names = new Set();
  const constructors = new Set();
  for (const move of value.moves) {
    if (!move || typeof move.name !== 'string' || !/^[a-z][a-z0-9-]*$/.test(move.name)) throw new Error('invalid move name');
    if (names.has(move.name)) throw new Error('duplicate move name');
    names.add(move.name);
    if (typeof move.lean_constructor !== 'string' || !/^[a-z][A-Za-z0-9]*$/.test(move.lean_constructor)) throw new Error('invalid Lean move constructor');
    if (constructors.has(move.lean_constructor)) throw new Error('duplicate Lean move constructor');
    constructors.add(move.lean_constructor);
    if (!Array.isArray(move.outputs) || move.outputs.length !== 2) throw new Error('each move must output two coordinates');
    const sources = move.outputs.map(x => x?.source);
    if (sources.some(x => !Number.isInteger(x) || x < 0 || x >= 2) ||
        sources[0] === sources[1] ||
        move.outputs.some(x => x.sign !== 1 && x.sign !== -1)) {
      throw new Error('moves must be signed coordinate permutations');
    }
  }
}
validateSpec(spec);
const specSha256 = crypto.createHash('sha256').update(specBytes).digest('hex');

const featureFunctions = {
  x: ([x]) => BigInt(x),
  y: ([, y]) => BigInt(y),
  'x^2': ([x]) => BigInt(x) ** 2n,
  'x*y': ([x, y]) => BigInt(x) * BigInt(y),
  'y^2': ([, y]) => BigInt(y) ** 2n,
};
const moves = spec.moves.map(move => ({
  name: move.name,
  leanConstructor: move.lean_constructor,
  apply: state => move.outputs.map(output => output.sign * state[output.source]),
}));
function applySpecMove(name, state) {
  const move = moves.find(candidate => candidate.name === name);
  if (!move) throw new Error('unknown state-rewrite move: ' + name);
  if (!Array.isArray(state) || state.length !== 2 || state.some(x => !Number.isSafeInteger(x))) {
    throw new Error('state must be a pair of safe integers');
  }
  return move.apply(state);
}
function features(state) {
  return spec.feature_names.map(name => BigInt(featureFunctions[name](state)));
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

const trainingStates = [
  [1, 2], [2, 3], [3, 5], [4, 7], [5, 8], [7, 11], [9, 13], [2, 9],
];
const holdoutStates = [
  [11, 23], [13, 29], [17, 31], [19, 37], [23, 41], [29, 43], [31, 47], [37, 53],
  [41, 59], [43, 61], [47, 67], [53, 71], [59, 73], [61, 79], [67, 83], [71, 89],
];

function canonicalJson(value) {
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonicalJson(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}

function runTransferPilot() {
  const trainingRows = trainingStates.flatMap(state => moves.map(move => transitionDelta(state, move.apply(state))));
  const discovery = discoverLinearInvariants(trainingRows, spec.feature_names);
  if (discovery.nullity !== 1 || discovery.candidates.length !== 1) {
    throw new Error('expected a unique quadratic invariant; rank=' + discovery.rank + ', nullity=' + discovery.nullity);
  }
  const coefficients = discovery.candidates[0].coefficients;
  const candidate = coefficients.map(BigInt);
  const expected = spec.reference_invariant_coefficients;
  if (JSON.stringify(coefficients) !== JSON.stringify(expected)) {
    throw new Error('discovered certificate does not match the declared reference invariant');
  }

  const trainingKeys = new Set(trainingStates.map(stateKey));
  const holdoutOverlap = holdoutStates.filter(state => trainingKeys.has(stateKey(state)));
  if (holdoutOverlap.length !== 0) throw new Error('holdout state overlaps training states');
  const runtimeExamples = holdoutStates.flatMap(state => moves.map(move => ({
    move: move.name,
    before: [...state],
    after: move.apply(state),
  })));
  const holdoutRows = runtimeExamples.map(example => transitionDelta(example.before, example.after));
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
    semantic_family: spec.semantic_family,
    spec_sha256: specSha256,
    feature_names: [...spec.feature_names],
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
    runtime_examples: runtimeExamples,
    mutation_rejected: true,
    mutation_residual: String(mutationResidual),
    linear_control_rejected: linearControlRejected,
    claim_scope: 'finite public deterministic transfer pilot; no novelty or sealed-holdout claim',
  };
  certificate.certificate_sha256 = crypto.createHash('sha256').update(canonicalJson(certificate)).digest('hex');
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

module.exports = { runTransferPilot, applySpecMove, spec, validateSpec, features };
