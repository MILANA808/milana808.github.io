'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { runTransferPilot } = require('./t14_state_rewrite_transfer.cjs');

test('exact discovery transfers to quadratic invariant in integer rewrite semantics', () => {
  const report = runTransferPilot();
  assert.equal(report.training_rank, 4);
  assert.equal(report.training_nullity, 1);
  assert.deepEqual(report.coefficients, ['0', '0', '1', '0', '1']);
  assert.equal(report.holdout_transition_count, 48);
  assert.equal(report.holdout_zero_residuals, 48);
  assert.equal(report.holdout_passed, true);
  assert.equal(report.holdout_overlap_absent, true);
  assert.equal(report.mutation_rejected, true);
  assert.notEqual(report.mutation_residual, '0');
  assert.equal(report.linear_control_rejected, true);
  assert.match(report.certificate_sha256, /^[0-9a-f]{64}$/);
});
