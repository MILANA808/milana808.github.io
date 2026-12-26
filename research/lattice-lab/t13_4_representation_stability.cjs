'use strict';

// T13.4 v2: the discovery engine receives each encoding in its NATIVE
// feature order. The decoder returns a reversible feature-origin map; it does
// not restore canonical column order before discovery.
const crypto = require('node:crypto');
const fs = require('node:fs');
const { discoverFromTraining, deriveObservedTransitions } = require('./t13_3_training_discovery.js');
const { discoverPolynomialInvariants } = require('../structure-discovery/discovery.js');

const SCHEMA = 'aksi.t13.4-native-order-report.v2';
const INPUT_SCHEMA = 'aksi.python-dfs-opaque-feature-groups.v1';

function digest(value) {
  return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
}
function clone(value) { return JSON.parse(JSON.stringify(value)); }
function sortedRows(rows) {
  return [...rows].sort((a, b) =>
    a.trace_sha256.localeCompare(b.trace_sha256) || a.event_seq - b.event_seq);
}
function validate(group) {
  if (!group || group.schema !== INPUT_SCHEMA || !Array.isArray(group.groups)) {
    throw new TypeError('unsupported T13.3 training group');
  }
  const matches = group.groups.filter(item => item && item.event_kind === 'loop_state');
  if (matches.length !== 1) throw new TypeError('exactly one loop_state group is required');
  const g = matches[0];
  if (!Array.isArray(g.feature_names) || !Array.isArray(g.rows) || g.rows.length < 2) {
    throw new TypeError('invalid feature group');
  }
  const width = g.feature_names.length;
  if (width < 2 || g.feature_names.some((n, i) => n !== 'f' + i)) {
    throw new TypeError('input features must be contiguous opaque IDs');
  }
  const refs = new Set((group.trace_refs || []).map(x => x.trace_sha256));
  if (!refs.size) throw new TypeError('trace references are required');
  for (const row of g.rows) {
    if (!refs.has(row.trace_sha256) || !Number.isSafeInteger(row.event_seq) ||
        !Array.isArray(row.values) || row.values.length !== width ||
        row.values.some(v => !Number.isSafeInteger(v))) {
      throw new TypeError('invalid abstract observation');
    }
  }
  return { group, selected: g, width };
}

function identity(width) { return Array.from({length: width}, (_, i) => i); }
function reverse(width) { return identity(width).reverse(); }
function permuted(width) {
  // Fixed, auditable nontrivial permutation: odd indices, then even indices.
  return [...identity(width).filter(i => i % 2 === 1), ...identity(width).filter(i => i % 2 === 0)];
}

// Encoding A: positional vectors in original feature order.
function encodePositional(input) {
  const order = identity(input.width);
  return {
    format: 'positional-v1',
    columns: order,
    rows: input.selected.rows.map(r => [r.trace_sha256, r.event_seq, [...r.values]])
  };
}
function decodePositional(encoded, input) {
  if (encoded.format !== 'positional-v1') throw new TypeError('wrong positional format');
  const rows = encoded.rows.map(([trace_sha256, event_seq, values]) => ({
    trace_sha256, event_seq, event_kind: 'loop_state', values: [...values]
  }));
  return rebuildNativeOrder(input, rows, encoded.columns);
}

// Encoding B: named records in reverse feature order; decoder preserves that order.
function encodeNamedRecords(input) {
  const order = reverse(input.width);
  const keys = order.map((original, i) => 'q' + String(i).padStart(3, '0'));
  return {
    format: 'record-v2',
    columns: keys,
    origin: order,
    observations: input.selected.rows.map(r => ({
      trace: r.trace_sha256,
      ordinal: r.event_seq,
      vector: Object.fromEntries(keys.map((key, i) => [key, r.values[order[i]]]))
    }))
  };
}
function decodeNamedRecords(encoded, input) {
  if (encoded.format !== 'record-v2' || !Array.isArray(encoded.columns) ||
      !Array.isArray(encoded.origin) || new Set(encoded.columns).size !== input.width ||
      encoded.columns.length !== input.width) throw new TypeError('wrong named-record format');
  const rows = encoded.observations.map(r => ({
    trace_sha256: r.trace,
    event_seq: r.ordinal,
    event_kind: 'loop_state',
    values: encoded.columns.map(key => r.vector[key])
  }));
  return rebuildNativeOrder(input, rows, encoded.origin);
}

// Encoding C: renamed nested envelope with a different permutation and row order.
function encodeReorderedEnvelope(input) {
  const order = permuted(input.width);
  return {
    envelope: 'opaque-envelope-v3',
    schema_tag: 'r3',
    payload: {
      dimensions: order.map((original, i) => ({ key: 'z' + i, origin: original })),
      samples: [...input.selected.rows].reverse().map(r => ({
        origin: { trace_key: r.trace_sha256, event_number: r.event_seq },
        state: order.map(i => r.values[i])
      }))
    }
  };
}
function decodeReorderedEnvelope(encoded, input) {
  if (encoded.envelope !== 'opaque-envelope-v3' ||
      !encoded.payload || !Array.isArray(encoded.payload.samples) ||
      !Array.isArray(encoded.payload.dimensions)) throw new TypeError('wrong reordered-envelope format');
  const order = encoded.payload.dimensions.map((item, i) => {
    if (!item || item.key !== 'z' + i || !Number.isSafeInteger(item.origin)) {
      throw new TypeError('invalid opaque dimension descriptor');
    }
    return item.origin;
  });
  const rows = encoded.payload.samples.map(r => ({
    trace_sha256: r.origin.trace_key,
    event_seq: r.origin.event_number,
    event_kind: 'loop_state',
    values: [...r.state]
  }));
  return rebuildNativeOrder(input, rows, order);
}

// Restore row order only. Keep the encoded column order for discovery.
function rebuildNativeOrder(input, rows, order) {
  if (!Array.isArray(order) || order.length !== input.width ||
      new Set(order).size !== input.width || order.some(i => !Number.isSafeInteger(i) || i < 0 || i >= input.width)) {
    throw new TypeError('invalid column permutation');
  }
  const sorted = sortedRows(rows);
  const original = sortedRows(input.selected.rows);
  if (sorted.length !== original.length) throw new Error('round-trip row count changed');
  const canonicalRows = [];
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].trace_sha256 !== original[i].trace_sha256 ||
        sorted[i].event_seq !== original[i].event_seq ||
        !Array.isArray(sorted[i].values) || sorted[i].values.length !== input.width) {
      throw new Error('round-trip identity mismatch at observation ' + i);
    }
    for (let j = 0; j < input.width; j++) {
      if (sorted[i].values[j] !== original[i].values[order[j]]) {
        throw new Error('decoder round-trip value mismatch at observation ' + i + ', column ' + j);
      }
    }
    const restored = Array(input.width);
    order.forEach((originalIndex, encodedIndex) => { restored[originalIndex] = sorted[i].values[encodedIndex]; });
    canonicalRows.push({
      trace_sha256: sorted[i].trace_sha256,
      event_seq: sorted[i].event_seq,
      event_kind: 'loop_state',
      values: restored
    });
  }
  const restoredGroup = clone(input.group);
  const target = restoredGroup.groups.find(g => g.event_kind === 'loop_state');
  target.rows = sorted;
  target.feature_names = Array.from({length: input.width}, (_, i) => 'f' + i);
  return {
    training: restoredGroup,
    feature_origin: order.map(i => input.selected.feature_names[i]),
    canonical_round_trip_sha256: digest(canonicalRows)
  };
}

// Exact rational row-space canonicalization removes dependence on the RREF
// basis selected by input column order.
function gcd(a, b) {
  a = a < 0n ? -a : a; b = b < 0n ? -b : b;
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}
function frac(n, d = 1n) {
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d);
  return {n: n / g, d: d / g};
}
function sub(a, b) { return frac(a.n*b.d - b.n*a.d, a.d*b.d); }
function mul(a, b) { return frac(a.n*b.n, a.d*b.d); }
function div(a, b) {
  if (b.n === 0n) throw new RangeError('division by zero');
  return frac(a.n*b.d, a.d*b.n);
}
function canonicalSpan(vectors) {
  const keys = [...new Set(vectors.flatMap(v => Object.keys(v)))].sort();
  if (!keys.length || !vectors.length) return {keys, basis: []};
  const matrix = vectors.map(v => keys.map(k => frac(BigInt(v[k] || '0'))));
  let pivotRow = 0;
  for (let col = 0; col < keys.length && pivotRow < matrix.length; col++) {
    let found = pivotRow;
    while (found < matrix.length && matrix[found][col].n === 0n) found++;
    if (found === matrix.length) continue;
    [matrix[pivotRow], matrix[found]] = [matrix[found], matrix[pivotRow]];
    const pivot = matrix[pivotRow][col];
    matrix[pivotRow] = matrix[pivotRow].map(x => div(x, pivot));
    for (let row = 0; row < matrix.length; row++) {
      if (row === pivotRow || matrix[row][col].n === 0n) continue;
      const factor = matrix[row][col];
      matrix[row] = matrix[row].map((x, j) => sub(x, mul(factor, matrix[pivotRow][j])));
    }
    pivotRow++;
  }
  const basis = matrix.slice(0, pivotRow).map(row =>
    row.map(x => x.n.toString() + '/' + x.d.toString()));
  return {keys, basis};
}
function featureIndex(name) {
  const match = /^f(\d+)$/.exec(name);
  if (!match) throw new TypeError('discovery returned a non-opaque feature id');
  return Number(match[1]);
}
function canonicalFeatureRepresentatives(input) {
  const rows = sortedRows(input.selected.rows);
  const representativeBySignature = new Map();
  const byFeature = {};
  for (let index = 0; index < input.width; index++) {
    const name = input.selected.feature_names[index];
    const signature = JSON.stringify(rows.map(row => row.values[index]));
    const previous = representativeBySignature.get(signature);
    if (previous === undefined || index < previous.index) {
      representativeBySignature.set(signature, {index, name});
    }
  }
  for (let index = 0; index < input.width; index++) {
    const name = input.selected.feature_names[index];
    const signature = JSON.stringify(rows.map(row => row.values[index]));
    byFeature[name] = representativeBySignature.get(signature).name;
  }
  return byFeature;
}

function translateCandidates(report, featureOrigin, rawPolynomialCandidates, canonicalByFeature) {
  const mapName = name => {
    const index = featureIndex(name);
    if (index >= featureOrigin.length) throw new RangeError('feature origin map is incomplete');
    return canonicalByFeature[featureOrigin[index]] || featureOrigin[index];
  };
  const linearVectors = report.candidates.map(c => {
    const v = {};
    report.feature_names.forEach((name, i) => {
      const key = mapName(name);
      v[key] = String(BigInt(v[key] || '0') + BigInt(c.coefficients[i]));
    });
    return v;
  });
  const polynomialVectors = rawPolynomialCandidates.map(candidate => {
    const v = {};
    for (const term of candidate.terms) {
      const powers = {};
      report.feature_names.forEach((name, i) => {
        const power = term.featurePowers[i];
        if (power) {
          const key = mapName(name);
          powers[key] = (powers[key] || 0) + power;
        }
      });
      const monomial = Object.entries(powers).filter(([, power]) => power !== 0)
        .sort((a,b) => a[0].localeCompare(b[0]));
      const key = JSON.stringify(monomial);
      v[key] = String(BigInt(v[key] || '0') + BigInt(term.coefficient));
    }
    return v;
  });
  const transitionNames = report.transition_discovery.feature_names;
  const transitionVectors = report.transition_discovery.candidates.map(c => {
    const v = {};
    transitionNames.forEach((name, i) => {
      const key = mapName(name);
      v[key] = String(BigInt(v[key] || '0') + BigInt(c.coefficients[i]));
    });
    return v;
  });
  return {
    linear_span: canonicalSpan(linearVectors),
    polynomial_span: canonicalSpan(polynomialVectors),
    transition_span: canonicalSpan(transitionVectors),
    counts: {
      linear_basis: report.candidates.length,
      polynomial_candidates: report.polynomial.candidates.length,
      transition_basis: report.transition_discovery.candidates.length
    }
  };
}

function semanticMutationCounterexample(training) {
  const input = validate(training);
  const report = discoverFromTraining(training);
  const transition = report.transition_discovery;
  if (!transition.candidates.length) return {status: 'no-transition-candidate'};
  const selected = input.selected;
  const selectedColumns = transition.feature_names.map(name => selected.feature_names.indexOf(name));
  if (selectedColumns.some(index => index < 0)) throw new Error('transition feature projection is not aligned');
  const projectedRows = selected.rows.map(row => ({...row, values: selectedColumns.map(index => row.values[index])}));
  const baselineTransitions = deriveObservedTransitions(projectedRows, selectedColumns.length);
  const candidate = transition.candidates[0];
  const residual = row => candidate.coefficients.reduce(
    (sum, coefficient, index) => sum + BigInt(coefficient) * BigInt(row.values[index]), 0n);
  if (baselineTransitions.some(row => residual(row) !== 0n)) {
    throw new Error('discovered transition candidate does not fit its own training observations');
  }
  for (let rowIndex = 0; rowIndex < selected.rows.length; rowIndex++) {
    for (let projectedColumn = 0; projectedColumn < selectedColumns.length; projectedColumn++) {
      if (candidate.coefficients[projectedColumn] === '0') continue;
      const mutated = clone(training);
      const mutatedGroup = mutated.groups.find(g => g.event_kind === 'loop_state');
      const originalFeatureIndex = selectedColumns[projectedColumn];
      mutatedGroup.rows[rowIndex].values[originalFeatureIndex] += 1;
      const mutatedProjectedRows = mutatedGroup.rows.map(row => ({
        ...row,
        values: selectedColumns.map(index => row.values[index])
      }));
      const mutatedTransitions = deriveObservedTransitions(mutatedProjectedRows, selectedColumns.length);
      const witness = mutatedTransitions.find(row => residual(row) !== 0n);
      if (witness) {
        return {
          status: 'counterexample-found',
          mutation: {
            trace_sha256: mutatedGroup.rows[rowIndex].trace_sha256,
            event_seq: mutatedGroup.rows[rowIndex].event_seq,
            feature: selected.feature_names[originalFeatureIndex],
            delta: 1
          },
          candidate: {
            feature_names: transition.feature_names,
            coefficients: candidate.coefficients
          },
          counterexample: {
            trace_sha256: witness.trace_sha256,
            event_seq_from: witness.event_seq_from,
            event_seq_to: witness.event_seq_to,
            delta_values: witness.values,
            residual: residual(witness).toString()
          },
          baseline_transition_count: baselineTransitions.length,
          mutated_transition_count: mutatedTransitions.length,
          baseline_rows_sha256: digest(selected.rows),
          mutated_rows_sha256: digest(mutatedGroup.rows)
        };
      }
    }
  }
  return {status: 'no-counterexample-found'};
}

function runRepresentationStability(training) {
  const input = validate(training);
  const encodings = [
    {id: 'positional-array', encode: encodePositional, decode: decodePositional},
    {id: 'named-record-fields-reversed-columns', encode: encodeNamedRecords, decode: decodeNamedRecords},
    {id: 'reordered-renamed-envelope-permuted-columns', encode: encodeReorderedEnvelope, decode: decodeReorderedEnvelope}
  ];
  const canonicalByFeature = canonicalFeatureRepresentatives(input);
  const runs = encodings.map(item => {
    const wire = item.encode(input);
    const decoded = item.decode(wire, input);
    const report = discoverFromTraining(decoded.training);
    const selectedGroup = decoded.training.groups.find(g => g.event_kind === 'loop_state');
    const selectedColumns = report.feature_names.map(name => selectedGroup.feature_names.indexOf(name));
    if (selectedColumns.some(index => index < 0)) throw new Error('discovery feature projection is not aligned');
    const selectedMatrix = selectedGroup.rows.map(row => selectedColumns.map(index => row.values[index]));
    const rawPolynomial = report.polynomial.status === 'computed'
      ? discoverPolynomialInvariants(selectedMatrix, report.feature_names, 2)
      : { candidates: [] };
    const candidates = translateCandidates(report, decoded.feature_origin, rawPolynomial.candidates, canonicalByFeature);
    return {
      encoding: item.id,
      encoded_sha256: digest(wire),
      native_feature_order: decoded.feature_origin,
      canonical_feature_order: decoded.feature_origin.map(name => canonicalByFeature[name]),
      decoded_observation_count: report.training_observation_count,
      discovery_matrix_sha256: report.training_matrix_sha256,
      canonical_round_trip_sha256: decoded.canonical_round_trip_sha256,
      candidates
    };
  });
  const candidateReference = JSON.stringify(runs[0].candidates.linear_span) + '|' +
    JSON.stringify(runs[0].candidates.polynomial_span) + '|' +
    JSON.stringify(runs[0].candidates.transition_span);
  const candidatesEqual = runs.every(run =>
    JSON.stringify(run.candidates.linear_span) + '|' +
    JSON.stringify(run.candidates.polynomial_span) + '|' +
    JSON.stringify(run.candidates.transition_span) === candidateReference);
  const mutation = semanticMutationCounterexample(training);\n  const roundTripsEqual = runs.every(run =>
    run.canonical_round_trip_sha256 === runs[0].canonical_round_trip_sha256);
  const nativeOrdersDistinct = new Set(runs.map(run => JSON.stringify(run.native_feature_order))).size === runs.length;
  return {
    schema: SCHEMA,
    method: 'native-column-order-discovery-with-exact-rational-subspace-translation',
    encoding_count: runs.length,
    native_orders_distinct: nativeOrdersDistinct,
    canonical_round_trips_equal: roundTripsEqual,
    canonical_candidate_subspaces_equal: candidatesEqual,\n    semantic_mutation: mutation,
    classification: roundTripsEqual && nativeOrdersDistinct && candidatesEqual
      ? 'representation-stable-finite'
      : 'representation-dependent-or-roundtrip-failure',
    runs,
    claim_boundary: 'Finite stability of exact candidate subspaces across three native feature orders for this frozen training dataset only. Not a semantic invariant, universal theorem, sealed holdout, or proof of implementation refinement.'
  };
}

function transitionMutationWitness(training, featureName, rowIndex, delta) {
  const input = validate(training);
  const column = input.selected.feature_names.indexOf(featureName);
  if (column < 0 || !Number.isSafeInteger(rowIndex) || rowIndex < 0 ||
      rowIndex >= input.selected.rows.length || !Number.isSafeInteger(delta) || delta === 0) {
    throw new TypeError('invalid semantic mutation request');
  }
  const mutated = clone(training);
  mutated.groups.find(g => g.event_kind === 'loop_state').rows[rowIndex].values[column] += delta;
  const before = input.selected.rows;
  const after = mutated.groups.find(g => g.event_kind === 'loop_state').rows;
  return {mutated, before_sha256: digest(before), after_sha256: digest(after)};
}

if (require.main === module) {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !outputPath) throw new Error('usage: node t13_4_representation_stability.cjs TRAIN.json REPORT.json');
  const report = runRepresentationStability(JSON.parse(fs.readFileSync(inputPath, 'utf8')));
  fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + '\n');
}
module.exports = {
  runRepresentationStability,
  encodePositional, decodePositional,
  encodeNamedRecords, decodeNamedRecords,
  encodeReorderedEnvelope, decodeReorderedEnvelope,
  canonicalSpan, translateCandidates, canonicalFeatureRepresentatives, transitionMutationWitness, semanticMutationCounterexample
};
