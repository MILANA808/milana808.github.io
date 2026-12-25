'use strict';

// Independent finite evaluator. Does not import discovery.js or the Python solver.
const crypto = require('node:crypto');

const REPORT_SCHEMA = 'aksi.t13.3-training-discovery-report.v1';
const EVALUATION_SCHEMA = 'aksi.t13.3-holdout-evaluation.v1';

function evaluateCandidate(coefficients, row) {
  if (!Array.isArray(coefficients) || !Array.isArray(row) ||
      coefficients.length !== row.length) throw new TypeError('candidate dimension mismatch');
  return coefficients.reduce((sum, coefficient, index) =>
    sum + BigInt(coefficient) * BigInt(row[index]), 0n);
}

function evaluatePolynomialCandidate(candidate, row) {
  if (!candidate || !Array.isArray(candidate.terms) || !Array.isArray(row)) {
    throw new TypeError('invalid polynomial candidate');
  }
  let residual = 0n;
  for (const term of candidate.terms) {
    if (!Array.isArray(term.featurePowers) || term.featurePowers.length !== row.length ||
        term.featurePowers.some(power => !Number.isSafeInteger(power) || power < 0) ||
        term.featurePowers.reduce((sum, power) => sum + power, 0) > 6 ||
        !/^(?:0|[1-9][0-9]*|-[1-9][0-9]*)$/.test(String(term.coefficient)) ||
        BigInt(term.coefficient) === 0n) {
      throw new TypeError('invalid polynomial term');
    }
    const monomial = row.reduce((product, value, index) =>
      product * (BigInt(value) ** BigInt(term.featurePowers[index])), 1n);
    residual += BigInt(term.coefficient) * monomial;
  }
  return residual;
}

function evaluateCandidateSet(candidates, candidateType, rows, projection, holdoutNames, holdoutTraceRefs, outputType = candidateType) {
  return candidates.map((candidate, candidateIndex) => {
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
      const residual = candidateType === 'linear'
        ? evaluateCandidate(candidate.coefficients, projected)
        : evaluatePolynomialCandidate(candidate, projected);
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
      candidate_type: outputType,
      candidate_index: candidateIndex,
      checked_rows: rows.length,
      passing_rows: rows.length - failures,
      failing_rows: failures,
      accepted_on_finite_holdout: failures === 0,
      first_counterexample: firstCounterexample
    };
  });
}


function deriveHoldoutTransitions(rows, width) {
  const byTrace = new Map();
  for (const row of rows) {
    if (!byTrace.has(row.trace_sha256)) byTrace.set(row.trace_sha256, []);
    byTrace.get(row.trace_sha256).push(row);
  }
  const transitions = [];
  for (const [trace_sha256, traceRows] of byTrace) {
    traceRows.sort((left, right) => left.event_seq - right.event_seq);
    for (let index = 1; index < traceRows.length; index++) {
      const previous = traceRows[index - 1];
      const current = traceRows[index];
      if (current.event_seq <= previous.event_seq) {
        throw new TypeError('holdout loop-state event sequence is not strictly increasing');
      }
      const values = current.values.map((value, column) => value - previous.values[column]);
      if (values.length !== width || values.some(value => !Number.isSafeInteger(value))) {
        throw new TypeError('invalid holdout transition');
      }
      transitions.push({
        trace_sha256,
        event_seq: current.event_seq,
        values
      });
    }
  }
  return transitions;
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
  for (const row of rows) {
    if (!row || !holdoutTraceRefs.includes(row.trace_sha256) ||
        !Number.isSafeInteger(row.event_seq) || row.event_seq < 0 ||
        !Array.isArray(row.values) || row.values.length !== holdoutNames.length ||
        row.values.some(value => !Number.isSafeInteger(value))) {
      throw new TypeError('invalid holdout row');
    }
  }
  const outcomes = [
    ...evaluateCandidateSet(report.candidates, 'linear', rows, projection, holdoutNames, holdoutTraceRefs),
    ...evaluateCandidateSet(
      Array.isArray(report.polynomial?.candidates) ? report.polynomial.candidates : [],
      'polynomial', rows, projection, holdoutNames, holdoutTraceRefs
    )
  ];
  const transition = report.transition_discovery;
  let transitionStatus = 'no-transition-candidates';
  if (transition && Array.isArray(transition.candidates) && transition.candidates.length > 0) {
    transitionStatus = 'insufficient-holdout-transitions';
    const stateRows = rows.map(row => ({
      trace_sha256: row.trace_sha256,
      event_seq: row.event_seq,
      values: projection.map(index => row.values[index])
    }));
    const transitions = deriveHoldoutTransitions(stateRows, report.feature_names.length);
    const transitionProjection = transition.feature_names.map(name =>
      report.feature_names.indexOf(name));
    if (transitionProjection.some(index => index < 0)) {
      throw new TypeError('transition feature schema differs from state feature schema');
    }
    const projectedTransitions = transitions.map(row => ({
      trace_sha256: row.trace_sha256,
      event_seq: row.event_seq,
      values: transitionProjection.map(index => row.values[index])
    }));
    if (projectedTransitions.length > 0) {
      transitionStatus = 'evaluated';
      outcomes.push(...evaluateCandidateSet(
      transition.candidates,
      'linear',
      projectedTransitions,
      projectedTransitions[0].values.map((_, index) => index),
      transition.feature_names,
      holdoutTraceRefs,
        'transition-linear'
      ));
    }
  }
  const payload = {
    schema: EVALUATION_SCHEMA,
    training_matrix_sha256: report.training_matrix_sha256,
    holdout_trace_sha256: holdoutGroup.trace_refs.map(ref => ref.trace_sha256).sort(),
    holdout_observation_count: rows.length,
    transition_status: transitionStatus,
    arithmetic: 'exact-bigint-integer-and-polynomial-evaluation',
    outcomes
  };
  payload.evaluation_sha256 = crypto.createHash('sha256')
    .update(JSON.stringify(payload)).digest('hex');
  return payload;
}

module.exports = {
  evaluateHoldout,
  evaluateCandidate,
  evaluatePolynomialCandidate,
  EVALUATION_SCHEMA
};
