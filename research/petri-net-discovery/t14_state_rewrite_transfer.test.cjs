'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { runTransferPilot, applySpecMove, spec } = require('./t14_state_rewrite_transfer.cjs');

test('shared declarative move spec drives the JavaScript interpreter', () => {
  assert.deepEqual(applySpecMove('flip-x', [2, 3]), [-2, 3]);
  assert.deepEqual(applySpecMove('flip-y', [2, 3]), [2, -3]);
  assert.deepEqual(applySpecMove('swap', [2, 3]), [3, 2]);
  assert.throws(() => applySpecMove('unknown', [2, 3]), /unknown state-rewrite move/);
  assert.equal(spec.schema, 'aksi.t14-state-rewrite-spec.v1');
});

test('exact discovery transfers to quadratic invariant in integer rewrite semantics', () => {
  const report = runTransferPilot();
  assert.equal(report.training_rank, 4);
  assert.equal(report.training_nullity, 1);
  assert.deepEqual(report.coefficients, spec.reference_invariant_coefficients);
  assert.equal(report.holdout_transition_count, 48);
  assert.equal(report.runtime_examples.length, 48);
  assert.equal(report.holdout_zero_residuals, 48);
  assert.equal(report.holdout_passed, true);
  assert.equal(report.holdout_overlap_absent, true);
  assert.equal(report.mutation_rejected, true);
  assert.equal(report.mutation_residual, '23');
  assert.equal(report.linear_control_rejected, true);
  assert.match(report.spec_sha256, /^[0-9a-f]{64}$/);
  assert.match(report.certificate_sha256, /^[0-9a-f]{64}$/);
});

const { parseStrictJson } = require('./t14_strict_json.cjs');
const { validateSpec, features } = require('./t14_state_rewrite_transfer.cjs');
test('strict manifest parser rejects duplicate decoded keys and invalid UTF-8', () => {
  for (const source of ['{"x":1,"x":2}', '{"x":1,"\\u0078":2}', '{"a":[{"x":1,"x":2}]}']) {
    assert.throws(() => parseStrictJson(Buffer.from(source)), /duplicate JSON key/);
  }
  assert.throws(() => parseStrictJson(Buffer.from([0xff])));
  assert.deepEqual(parseStrictJson(Buffer.from('{"x":1,"nested":{"x":2}}')), {x:1,nested:{x:2}});
});
test('reject unsupported operations and repeated coordinates', () => {
  const bad = structuredClone(spec);
  bad.moves[0].outputs[0].sign = 2;
  assert.throws(() => validateSpec(bad), /signed coordinate/);
  bad.moves[0].outputs[0] = {source:1,sign:1};
  assert.throws(() => validateSpec(bad), /signed coordinate/);
});
test('feature products use exact integer arithmetic', () => {
  const n = Number.MAX_SAFE_INTEGER;
  assert.equal(features([n, n])[2], BigInt(n) ** 2n);
  assert.equal(features([n, n])[3], BigInt(n) ** 2n);
});
