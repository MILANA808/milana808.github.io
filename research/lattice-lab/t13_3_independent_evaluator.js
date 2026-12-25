'use strict';

// Independent finite evaluator. Does not import discovery.js or the solver.
const crypto = require('node:crypto');

const REPORT_SCHEMA = 'aksi.t13.3-training-discovery-report.v1';
const EVALUATION_SCHEMA = 'aksi.t13.3-holdout-evaluation.v1';

function evaluateCandidate(coefficients, row) {
  if (!Array.isArray(coefficients) || !Array.isArray(row) ||
      coefficients.length !== row.length) throw new TypeError('candidate dimension mismatch');
  return coefficients.reduce((sum, coefficient, index) =>
    sum + BigInt(coefficient) * BigInt(row[index]), 0n);
}

function evaluateHoldout(report, holdoutGroup) {
  if (!report || report.schema !== REPORT_SCHEMA ||
      !Array.isArray(report.candidates) || !Array.isArray(report.feature_names)) {
    throw new TypeError('invalid discovery report');
  }
  if (!holdoutGroup || holdoutGroup.schema !== 'aksi.python-dfs-opaque-feature-groups.v1' ||
      !Array.isArray(holdoutGroup.trace_refs) || !Array.isArray(holdoutGroup.groups)) {
    throw new TypeError('invalid holdout feature group');
  }
  if (!Array.isArray(report.training_trace_sha256) ||
      new Set(report.training_trace_sha256).size !== report.training_trace_sha256.length) {
    throw new TypeError('invalid training trace references');
  }
  const holdoutTraceRefs = holdoutGroup.trace_refs.map(ref => ref && ref.trace_sha256);
  if (holdoutTraceRefs.some(value => typeof value !== 'string' || !value) ||
      new Set(holdoutTraceRefs).size !== holdoutTraceRefs.length) {
    throw new TypeError('invalid or duplicate holdout trace references');
  }
  if (!Array.isArray(report.training_trace_sha256) ||
      new Set(report.training_trace_sha256).size !== report.training_trace_sha256.length) {
    throw new TypeError('invalid training trace references');
  }
  const holdoutTraceRefs = holdoutGroup.trace_refs.map(ref => ref && ref.trace_sha256);
  if (holdoutTraceRefs.some(value => typeof value !== 'string' || !value) ||
      new Set(holdoutTraceRefs).size !== holdoutTraceRefs.length) {
    throw new TypeError('invalid or duplicate holdout trace references');
  }
  const overlap = holdoutTraceRefs.some(value => report.training_trace_sha256.includes(value));
  if (overlap) throw new Error('holdout contains a training trace');
  const groups = holdoutGroup.groups.filter(item => item && item.event_kind === report.event_kind);
  if (groups.length !== 1 || !Array.isArray(groups[0].rows) || groups[0].rows.length === 0) {
    throw new TypeError('exactly one nonempty matching holdout group is required');
  }
  const rows = groups[0].rows;
  const holdoutNames = groups[0].feature_names;
  if (!Array.isArray(holdoutNames) || new Set(holdoutNames).size !== holdoutNames.length) {
    throw new TypeError('invalid holdout feature names');
  }
  const projection = report.feature_names.map(name => holdoutNames.indexOf(name));
  if (projection.some(index => index < 0)) {
    throw new TypeError('holdout feature schema does not contain every discovered feature');
  }
  const outcomes = report.candidates.map((candidate, candidateIndex) => {
    const coefficients = candidate.coefficients.map(value => BigInt(value));
    let failures = 0;
    let firstCounterexample = null;
    for (const row of rows) {
      if (!row || !holdoutTraceRefs.includes(row.trace_sha256) ||
          !Number.isSafeInteger(row.event_seq) || row.event_seq < 0 ||
          !Array.isArray(row.values) || row.values.length !== holdoutNames.length ||
          row.values.some(value => !Number.isSafeInteger(value))) {
        throw new TypeError('invalid holdout row');
      }
      const projected = projection.map(index => row.values[index]);
      const residual = evaluateCandidate(coefficients, projected);
      if (residual !== 0n) {
        failures++;
        if (firstCounterexample === null) {
          firstCounterexample = {
            trace_sha256: row.trace_sha256,
            event_seq: row.event_seq,
            residual: residual.toString()
          };
        }
      }
    }
    return {
      candidate_index: candidateIndex,
      checked_rows: rows.length,
      passing_rows: rows.length - failures,
      failing_rows: failures,
      accepted_on_finite_holdout: failures === 0,
      first_counterexample: firstCounterexample
    };
  });
  const payload = {
    schema: EVALUATION_SCHEMA,
    training_matrix_sha256: report.training_matrix_sha256,
    holdout_trace_sha256: holdoutGroup.trace_refs.map(ref => ref.trace_sha256).sort(),
    holdout_observation_count: rows.length,
    arithmetic: 'exact-bigint-integer-evaluation',
    outcomes
  };
  payload.evaluation_sha256 = crypto.createHash('sha256')
    .update(JSON.stringify(payload)).digest('hex');
  return payload;
}

module.exports = { evaluateHoldout, evaluateCandidate, EVALUATION_SCHEMA };
