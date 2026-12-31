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
  assert.equal(report.holdout_zero_residuals, 48);
  assert.equal(report.holdout_passed, true);
  assert.equal(report.holdout_overlap_absent, true);
  assert.equal(report.mutation_rejected, true);
  assert.equal(report.mutation_residual, '23');
  assert.equal(report.linear_control_rejected, true);
  assert.match(report.spec_sha256, /^[0-9a-f]{64}$/);
  assert.match(report.certificate_sha256, /^[0-9a-f]{64}$/);
});
