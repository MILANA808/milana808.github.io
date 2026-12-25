'use strict';

// T13.3 training-only adapter. This module has no holdout parameter and does
// not import the trace generator, evaluator, solver, or semantic provenance.
const crypto = require('node:crypto');
const { discoverLinearInvariants, discoverPolynomialInvariants } = require('../structure-discovery/discovery.js');

const INPUT_SCHEMA = 'aksi.python-dfs-opaque-feature-groups.v1';
const REPORT_SCHEMA = 'aksi.t13.3-training-discovery-report.v1';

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


function gcdBigInt(left, right) {
  let a = left < 0n ? -left : left;
  let b = right < 0n ? -right : right;
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

function normalizePolynomialCandidates(candidates, featureNames) {
  const unique = new Map();
  candidates.forEach((candidate, sourceIndex) => {
    if (!candidate || !Array.isArray(candidate.terms) || candidate.terms.length === 0) return;
    const common = featureNames.map((_, index) =>
      Math.min(...candidate.terms.map(term => term.featurePowers[index])));
    const terms = candidate.terms.map(term => ({
      coefficient: BigInt(term.coefficient),
      featurePowers: term.featurePowers.map((power, index) => power - common[index])
    })).sort((a, b) => {
      for (let i = 0; i < a.featurePowers.length; i++) {
        if (a.featurePowers[i] !== b.featurePowers[i]) return a.featurePowers[i] - b.featurePowers[i];
      }
      return 0;
    });
    let divisor = terms.reduce((value, term) => gcdBigInt(value, term.coefficient), 0n);
    if (divisor === 0n) return;
    terms.forEach(term => { term.coefficient /= divisor; });
    if (terms[0].coefficient < 0n) terms.forEach(term => { term.coefficient = -term.coefficient; });
    const key = JSON.stringify(terms.map(term => [
      term.coefficient.toString(), term.featurePowers
    ]));
    const existing = unique.get(key);
    if (existing) {
      existing.source_basis_indices.push(sourceIndex);
      return;
    }
    const normalizedTerms = terms.map(term => ({
      coefficient: term.coefficient.toString(),
      featurePowers: term.featurePowers,
      monomial: term.featurePowers.every(power => power === 0)
        ? '1'
        : featureNames.map((name, index) => {
            const power = term.featurePowers[index];
            return power === 0 ? null : power === 1 ? name : name + '^' + power;
          }).filter(Boolean).join('*')
    }));
    unique.set(key, {
      terms: normalizedTerms,
      factored_common_monomial: common,
      source_basis_indices: [sourceIndex]
    });
  });
  const normalized = [...unique.values()];
  return {
    raw_candidate_count: candidates.length,
    candidate_count: normalized.length,
    removed_monomial_multiples: candidates.length - normalized.length,
    candidates: normalized
  };
}


function deriveObservedTransitions(rows, width) {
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
        throw new TypeError('loop-state event sequence is not strictly increasing');
      }
      const values = current.values.map((value, column) => value - previous.values[column]);
      if (values.length !== width || values.some(value => !Number.isSafeInteger(value))) {
        throw new TypeError('invalid observed loop-state transition');
      }
      transitions.push({
        trace_sha256,
        event_seq_from: previous.event_seq,
        event_seq_to: current.event_seq,
        values
      });
    }
  }
  return transitions;
}

function discoverFromTraining(trainingGroup) {
  const { selected, traceRefs } = validateTrainingGroup(trainingGroup);
  // Only opaque IDs and training values cross into the existing exact-rational engine.
  const fullMatrix = selected.rows.map(row => [...row.values]);
  const baselineZeroColumns = selected.feature_names.filter((name, column) =>
    fullMatrix.every(row => row[column] === 0));
  const excludedFeatures = [];
  const selectedIndices = [];
  for (let column = 0; column < selected.feature_names.length; column++) {
    const values = fullMatrix.map(row => row[column]);
    if (values.every(value => value === values[0])) {
      excludedFeatures.push({ feature: selected.feature_names[column], reason: 'constant-on-training' });
      continue;
    }
    const signature = JSON.stringify(values);
    const duplicateOf = selectedIndices.find(index =>
      JSON.stringify(fullMatrix.map(row => row[index])) === signature);
    if (duplicateOf !== undefined) {
      excludedFeatures.push({ feature: selected.feature_names[column], reason: 'duplicate-training-column',
        duplicate_of: selected.feature_names[duplicateOf] });
      continue;
    }
    selectedIndices.push(column);
  }
  if (selectedIndices.length < 2) {
    throw new TypeError('fewer than two nonconstant distinct training features remain');
  }
  const featureNames = selectedIndices.map(index => selected.feature_names[index]);
  const matrix = fullMatrix.map(row => selectedIndices.map(index => row[index]));
  const result = discoverLinearInvariants(matrix, featureNames);
  const polynomialMonomialCount = 1 + featureNames.length +
    (featureNames.length * (featureNames.length + 1)) / 2;
  const polynomial = matrix.length >= polynomialMonomialCount
    ? (() => {
        const raw = discoverPolynomialInvariants(matrix, featureNames, 2);
        return {
          status: 'computed',
          maxDegree: raw.maxDegree,
          monomials: raw.monomials,
          rank: raw.rank,
          nullity: raw.nullity,
          ...normalizePolynomialCandidates(raw.candidates, featureNames)
        };
      })()
    : {
        status: 'insufficient-observations',
        maxDegree: 2,
        monomial_count: polynomialMonomialCount,
        observation_count: matrix.length,
        rank: null,
        nullity: null,
        candidates: []
      };
  const selectedRows = selected.rows.map(row => ({
    ...row,
    values: selectedIndices.map(index => row.values[index])
  }));
  const transitions = deriveObservedTransitions(selectedRows, featureNames.length);
  const transitionColumns = featureNames.map((name, column) => ({
    name,
    index: column
  })).filter(item => transitions.some(row => row.values[item.index] !== 0));
  const transitionMatrix = transitions.map(row =>
    transitionColumns.map(item => row.values[item.index]));
  const transitionFeatureNames = transitionColumns.map(item => item.name);
  const transitionDiscovery = transitionMatrix.length > 0 && transitionFeatureNames.length >= 2
    ? discoverLinearInvariants(transitionMatrix, transitionFeatureNames)
    : { rank: transitionFeatureNames.length, nullity: 0, candidates: [] };
  const transitionMatrixDigest = crypto.createHash('sha256')
    .update(JSON.stringify({ feature_names: transitionFeatureNames, rows: transitionMatrix }))
    .digest('hex');
  const inputDigest = crypto.createHash('sha256')
    .update(JSON.stringify({ feature_names: featureNames, rows: matrix }))
    .digest('hex');
  return {
    schema: REPORT_SCHEMA,
    method: 'existing-structure-discovery-exact-rational-nullspace',
    event_kind: 'loop_state',
    feature_names: featureNames,
    feature_provenance: (selected.provenance || [])
      .filter(item => featureNames.includes(item.feature))
      .map(item => ({ ...item })),
    excluded_features: excludedFeatures,
    training_trace_sha256: traceRefs,
    training_observation_count: matrix.length,
    training_matrix_sha256: inputDigest,
    rank: result.rank,
    nullity: result.nullity,
    candidates: result.candidates,
    polynomial,
    transition_discovery: {
      method: 'exact-linear-relations-over-adjacent-observed-loop-state-deltas',
      adjacency: 'successive-observed-loop_state-events-within-each-trace',
      transition_observation_count: transitionMatrix.length,
      source_trace_count: new Set(transitions.map(row => row.trace_sha256)).size,
      feature_names: transitionFeatureNames,
      rank: transitionDiscovery.rank,
      nullity: transitionDiscovery.nullity,
      candidates: transitionDiscovery.candidates,
      transition_matrix_sha256: transitionMatrixDigest,
      limitation: 'These are relations over differences of recorded snapshots, not a proof of the Python DFSStep semantics.'
    },
    baseline: {
      method: 'univariate-all-zero-column-scan',
      zero_feature_ids: baselineZeroColumns,
      cross_feature_relations_detected: 0
    },
    limitations: [
      'Candidates are homogeneous linear relations over observed opaque features.',
      'Training fit is not independent validation or a universal invariant proof.',
      'Feature provenance is intentionally not passed into the discovery function.',
      'A public repository cannot keep evaluator code or public holdout-generation logic secret.'
    ]
  };
}

module.exports = {
  discoverFromTraining,
  validateTrainingGroup,
  normalizePolynomialCandidates,
  deriveObservedTransitions,
  REPORT_SCHEMA
};
