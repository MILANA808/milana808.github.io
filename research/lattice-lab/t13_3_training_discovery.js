'use strict';

// T13.3 training-only adapter. This module has no holdout parameter and does
// not import the trace generator, evaluator, solver, or semantic provenance.
const crypto = require('node:crypto');
const { discoverLinearInvariants } = require('../structure-discovery/discovery.js');

const INPUT_SCHEMA = 'aksi.python-dfs-opaque-feature-groups.v1';
const REPORT_SCHEMA = 'aksi.t13.3-training-discovery-report.v1';

function canonical(value) {
  return JSON.stringify(value, Object.keys(value).sort());
}

function validateTrainingGroup(group) {
  if (!group || group.schema !== INPUT_SCHEMA || !Array.isArray(group.groups)) {
    throw new TypeError('unsupported opaque feature-group input');
  }
  const groups = group.groups.filter(item => item && item.event_kind === 'loop_state');
  if (groups.length !== 1) throw new TypeError('exactly one loop_state feature group is required');
  const selected = groups[0];
  if (!Array.isArray(selected.feature_names) || selected.feature_names.length < 2 ||
      selected.feature_names.some((name, i) => name !== 'f' + i)) {
    throw new TypeError('feature names must be contiguous opaque IDs f0...fn');
  }
  if (!Array.isArray(selected.rows) || selected.rows.length < 2) {
    throw new TypeError('at least two training observations are required');
  }
  const traceRefs = new Set((group.trace_refs || []).map(ref => ref.trace_sha256));
  if (traceRefs.size < 1) throw new TypeError('training trace references are required');
  for (const row of selected.rows) {
    if (!row || row.event_kind !== 'loop_state' ||
        typeof row.trace_sha256 !== 'string' || !traceRefs.has(row.trace_sha256) ||
        !Number.isSafeInteger(row.event_seq) ||
        !Array.isArray(row.values) || row.values.length !== selected.feature_names.length ||
        row.values.some(value => !Number.isSafeInteger(value))) {
      throw new TypeError('invalid training observation');
    }
  }
  return { selected, traceRefs: [...traceRefs].sort() };
}

function discoverFromTraining(trainingGroup) {
  const { selected, traceRefs } = validateTrainingGroup(trainingGroup);
  // Only opaque IDs and training values cross into the existing exact-rational engine.
  const matrix = selected.rows.map(row => [...row.values]);
  const result = discoverLinearInvariants(matrix, [...selected.feature_names]);
  const inputDigest = crypto.createHash('sha256')
    .update(JSON.stringify({ feature_names: selected.feature_names, rows: matrix }))
    .digest('hex');
  return {
    schema: REPORT_SCHEMA,
    method: 'existing-structure-discovery-exact-rational-nullspace',
    event_kind: 'loop_state',
    feature_names: [...selected.feature_names],
    training_trace_sha256: traceRefs,
    training_observation_count: matrix.length,
    training_matrix_sha256: inputDigest,
    rank: result.rank,
    nullity: result.nullity,
    candidates: result.candidates,
    limitations: [
      'Candidates are homogeneous linear relations over observed opaque features.',
      'Training fit is not independent validation or a universal invariant proof.',
      'Feature provenance is intentionally not passed into the discovery function.',
      'A public repository cannot keep evaluator code or public holdout-generation logic secret.'
    ]
  };
}

module.exports = { discoverFromTraining, validateTrainingGroup, REPORT_SCHEMA };
