'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  discoverLinearInvariants, validateCandidate, discoverWithCounterexampleRefinement,
  undirectedGraphs, directedGraphs, setPartitions
} = require('./discovery.js');

test('discovers the undirected handshake relation and validates larger graphs', () => {
  const training = undirectedGraphs(3);
  const validation = undirectedGraphs(4);
  const learned = discoverLinearInvariants(training, ['degree_sum', 'edge_count']);
  assert.deepEqual(learned.candidates.map(x => x.coefficients), [['1', '-2']]);
  assert.equal(validateCandidate([1, -2], validation).valid, true);
  assert.equal(validation.length, 64);
});

test('discovers two independent directed incidence relations and validates all 4-vertex digraphs', () => {
  const training = directedGraphs(3).slice(0, 48);
  const validation = directedGraphs(4);
  const learned = discoverLinearInvariants(training, ['outdegree_sum', 'indegree_sum', 'arc_count']);
  assert.deepEqual(learned.candidates.map(x => x.coefficients), [['1', '-1', '0'], ['1', '0', '-1']]);
  assert.equal(validateCandidate([1, -1, 0], validation).valid, true);
  assert.equal(validateCandidate([1, 0, -1], validation).valid, true);
  assert.equal(validation.length, 4096);
});

test('discovers partition-size conservation across carrier sizes 1..4 and validates size 5', () => {
  const training = [1, 2, 3, 4].flatMap(n =>
    setPartitions(n).map(blocks => [blocks.reduce((a, b) => a + b, 0), n]));
  const validation = setPartitions(5).map(blocks => [blocks.reduce((a, b) => a + b, 0), 5]);
  const learned = discoverLinearInvariants(training, ['sum_block_sizes', 'carrier_size']);
  assert.deepEqual(learned.candidates.map(x => x.coefficients), [['1', '-1']]);
  assert.equal(validateCandidate([1, -1], validation).valid, true);
  assert.equal(training.length, 23);
  assert.equal(validation.length, 52);
});

test('rejects a false candidate with a concrete counterexample', () => {
  const check = validateCandidate([1, -1], undirectedGraphs(3));
  assert.equal(check.valid, false);
  assert.equal(check.residual, '1');
  assert.deepEqual(check.row, [2, 1]);
});

test('rejects malformed or inexact feature data', () => {
  assert.throws(() => discoverLinearInvariants([[1, 2.5]], ['x', 'y']), /safe integer/);
  assert.throws(() => discoverLinearInvariants([[1]], ['x', 'y']), /safe integer/);
});

test('counterexample-guided refinement adds a witness and removes an underconstrained candidate', () => {
  const validation = undirectedGraphs(3);
  const refined = discoverWithCounterexampleRefinement([[0, 0]], validation,
    ['degree_sum', 'edge_count']);
  assert.equal(refined.converged, true);
  assert.equal(refined.counterexamples.length, 1);
  assert.deepEqual(refined.counterexamples[0], [2, 1]);
  assert.deepEqual(refined.discovery.candidates.map(x => x.coefficients), [['1', '-2']]);
  assert.equal(validateCandidate([1, -2], validation).valid, true);
});

test('does not report success when the observations leave no nontrivial invariant candidate', () => {
  const result = discoverWithCounterexampleRefinement([[1, 0], [0, 1]], [[1, 0]], ['x', 'y']);
  assert.equal(result.converged, false);
  assert.equal(result.reason, 'no nontrivial candidate remains');
});
