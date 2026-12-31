'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  discoverLinearInvariants,
  validateCandidate
} = require('../structure-discovery/discovery.js');

// Place names are deliberately opaque. The discovery call receives only
// transition-delta rows and opaque coordinate identifiers.
const FEATURES = ['p0', 'p1', 'p2', 'p3'];

// Network A: three independent transitions. Their common left-nullspace is
// one-dimensional, so the candidate is identifiable from the observations.
const NETWORK_A_TRAINING = [
  [2, -1, 0, 0],
  [3, 0, -1, 0],
  [5, 0, 0, -1]
];

// Network B is a separately specified transition system with a different
// transition set/topology. It is not used during candidate generation.
const NETWORK_B_HOLDOUT = [
  [5, -1, -1, 0],
  [7, -1, 0, -1],
  [-2, 0, -1, 1]
];

function dot(left, right) {
  return left.reduce((sum, value, index) => sum + BigInt(value) * BigInt(right[index]), 0n);
}

function requiredTokens(delta) {
  return delta.map(value => Math.max(0, -value));
}

function isEnabled(marking, delta) {
  const required = requiredTokens(delta);
  return marking.every((tokens, index) => tokens >= required[index]);
}

function apply(marking, delta) {
  return marking.map((tokens, index) => tokens + delta[index]);
}

function canonical(vector) {
  const values = vector.map(BigInt);
  const first = values.find(value => value !== 0n);
  return (first < 0n ? values.map(value => -value) : values).map(String);
}

test('recovers a weighted place-conservation candidate from opaque transition deltas', () => {
  const result = discoverLinearInvariants(NETWORK_A_TRAINING, FEATURES);

  assert.equal(result.rank, 3);
  assert.equal(result.nullity, 1);
  assert.deepEqual(canonical(result.candidates[0].coefficients), ['1', '2', '3', '5']);

  // Discovery is grounded in the observed transition rows, not a supplied
  // invariant or a hard-coded answer argument.
  for (const delta of NETWORK_A_TRAINING) {
    assert.equal(dot(result.candidates[0].coefficients, delta), 0n);
  }
});

test('transfers the recovered candidate to an independently specified network', () => {
  const result = discoverLinearInvariants(NETWORK_A_TRAINING, FEATURES);
  const candidate = result.candidates[0].coefficients;

  const checked = validateCandidate(candidate, NETWORK_B_HOLDOUT);
  assert.equal(checked.valid, true);
  assert.equal(checked.checked, NETWORK_B_HOLDOUT.length);
});

test('the transferred candidate preserves a concrete enabled firing sequence', () => {
  const result = discoverLinearInvariants(NETWORK_A_TRAINING, FEATURES);
  const weights = result.candidates[0].coefficients;
  let marking = [10, 10, 10, 10];
  const initialTotal = dot(weights, marking);

  for (const delta of NETWORK_B_HOLDOUT) {
    assert.equal(isEnabled(marking, delta), true, 'input-place token requirements must be met');
    const next = apply(marking, delta);
    assert.ok(next.every(tokens => tokens >= 0), 'firing must leave a nonnegative marking');
    assert.equal(dot(weights, next), initialTotal);
    marking = next;
  }
});

test('an independently introduced transition mutation is rejected with a residual', () => {
  const result = discoverLinearInvariants(NETWORK_A_TRAINING, FEATURES);
  const candidate = result.candidates[0].coefficients;
  const mutated = [...NETWORK_B_HOLDOUT, [0, 0, 1, 0]];
  const checked = validateCandidate(candidate, mutated);

  assert.equal(checked.valid, false);
  assert.equal(checked.counterexampleIndex, 3);
  assert.equal(checked.residual, '3');
});

test('a tempting unweighted token-count candidate is falsified', () => {
  const checked = validateCandidate(['1', '1', '1', '1'], NETWORK_A_TRAINING);
  assert.equal(checked.valid, false);
  assert.equal(checked.residual, '1');
});
