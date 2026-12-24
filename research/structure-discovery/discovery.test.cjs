'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  discoverLinearInvariants, validateCandidate, discoverWithCounterexampleRefinement,
  discoverPolynomialInvariants, validatePolynomialCandidate, discoverPolynomialWithCounterexampleRefinement,
  createFinitePolynomialCertificate,
  undirectedGraphs, directedGraphs, setPartitions
} = require('./discovery.js');
const { verifyFinitePolynomialCertificate } = require('./verify-certificate.js');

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

test('discovers a nonlinear polynomial invariant x^2 - y = 0 and validates unseen values', () => {
  const training = Array.from({ length: 6 }, (_, x) => [x, x * x]);
  const validation = Array.from({ length: 5 }, (_, i) => [i + 6, (i + 6) ** 2]);
  const learned = discoverPolynomialInvariants(training, ['x', 'y'], 2);
  assert.equal(learned.nullity, 1);
  const candidate = learned.candidates[0];
  assert.deepEqual(candidate.terms.map(term => [term.coefficient, term.monomial]), [
    ['1', 'y'], ['-1', 'x^2']
  ]);
  assert.equal(validation.every(row => validatePolynomialCandidate(candidate, row) === 0n), true);
});

test('rejects a false polynomial relation with a nonzero exact residual', () => {
  const learned = discoverPolynomialInvariants(
    Array.from({ length: 6 }, (_, x) => [x, x * x]), ['x', 'y'], 2);
  const candidate = learned.candidates[0];
  const shifted = { ...candidate, terms: [...candidate.terms, {
    coefficient: '1', featurePowers: [0, 0], monomial: '1'
  }] };
  assert.equal(validatePolynomialCandidate(shifted, [0, 0]), 1n);
});

test('bounds polynomial search degree to keep the candidate language explicit', () => {
  assert.throws(() => discoverPolynomialInvariants([[1]], ['x'], 7), /maxDegree/);
});

test('polynomial refinement accepts a candidate only after finite validation succeeds', () => {
  const training = Array.from({ length: 6 }, (_, x) => [x, x * x]);
  const validation = [[6, 36], [7, 49], [8, 64]];
  const result = discoverPolynomialWithCounterexampleRefinement(training, validation, ['x', 'y'], 2);
  assert.equal(result.converged, true);
  assert.equal(result.counterexamples.length, 0);
});

test('polynomial refinement adds a concrete failing observation and refuses false convergence', () => {
  const training = Array.from({ length: 5 }, (_, x) => [x, x * x]);
  const validation = [[6, 36], [7, 49], [8, 65]];
  const result = discoverPolynomialWithCounterexampleRefinement(training, validation, ['x', 'y'], 2);
  assert.equal(result.converged, false);
  assert.deepEqual(result.counterexamples, [[8, 65]]);
  assert.equal(result.reason, 'no nontrivial polynomial candidate remains');
});


test('refinement refuses to claim convergence without validation observations', () => {
  assert.throws(() => discoverWithCounterexampleRefinement([[0, 0]], [], ['x', 'y']),
    /at least one validation row/);
  assert.throws(() => discoverPolynomialWithCounterexampleRefinement(
    [[0, 0], [1, 1]], [], ['x', 'y'], 2), /at least one validation row/);
});

test('certificate creator rejects duplicate monomial terms', () => {
  const observations = Array.from({ length: 6 }, (_, x) => [x, x * x]);
  const candidate = discoverPolynomialInvariants(observations, ['x', 'y'], 2).candidates[0];
  const duplicate = { ...candidate, terms: [...candidate.terms, { ...candidate.terms[0] }] };
  assert.throws(() => createFinitePolynomialCertificate(duplicate, ['x', 'y'], observations),
    /duplicate monomials/);
});

test('exports a finite polynomial certificate independently verifiable with exact BigInt arithmetic', () => {
  const observations = Array.from({ length: 6 }, (_, x) => [x, x * x]);
  const candidate = discoverPolynomialInvariants(observations, ['x', 'y'], 2).candidates[0];
  const certificate = createFinitePolynomialCertificate(candidate, ['x', 'y'], observations);
  assert.deepEqual(verifyFinitePolynomialCertificate(certificate), {
    valid: true, checked: 6, scope: 'finite-observations-only'
  });
});

test('independent certificate verifier rejects a tampered coefficient', () => {
  const observations = Array.from({ length: 6 }, (_, x) => [x, x * x]);
  const candidate = discoverPolynomialInvariants(observations, ['x', 'y'], 2).candidates[0];
  const certificate = createFinitePolynomialCertificate(candidate, ['x', 'y'], observations);
  certificate.terms[0].coefficient = '999';
  const result = verifyFinitePolynomialCertificate(certificate);
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'nonzero residual');
});

test('certificate creator refuses to certify a candidate failing a supplied observation', () => {
  const observations = [[0, 0], [1, 1], [2, 5]];
  const candidate = discoverPolynomialInvariants([[0, 0], [1, 1]], ['x', 'y'], 2).candidates[0];
  assert.throws(() => createFinitePolynomialCertificate(candidate, ['x', 'y'], observations),
    /fails on a supplied observation/);
});

test('certificate creator rejects an empty polynomial candidate', () => {
  assert.throws(() => createFinitePolynomialCertificate({ terms: [] }, ['x'], [[0]]),
    /candidate terms/);
});
