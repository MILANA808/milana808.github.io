'use strict';

// T13.4: encode the same opaque training observations in three incompatible
// wire layouts, decode each to one abstract matrix, then run the same exact
// discovery implementation independently. This is finite representation
// stability evidence only; it is not a semantic or universal proof.
const crypto = require('node:crypto');
const fs = require('node:fs');
const { discoverFromTraining } = require('./t13_3_training_discovery.js');

const SCHEMA = 'aksi.t13.4-representation-stability-report.v1';
const INPUT_SCHEMA = 'aksi.python-dfs-opaque-feature-groups.v1';

function digest(value) {
  return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
}
function clone(value) { return JSON.parse(JSON.stringify(value)); }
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

// Encoding A: legacy positional vectors.
function encodePositional(input) {
  return {
    format: 'positional-v1',
    cols: input.selected.feature_names.map((_, i) => i),
    traces: input.selected.rows.map(r => [r.trace_sha256, r.event_seq, [...r.values]])
  };
}
function decodePositional(encoded, input) {
  if (encoded.format !== 'positional-v1') throw new TypeError('wrong positional format');
  const rows = encoded.traces.map(([trace_sha256, event_seq, values]) => ({
    trace_sha256, event_seq, event_kind: 'loop_state', values: [...values]
  }));
  return rebuild(input, rows, encoded.cols);
}

// Encoding B: named record fields with opaque, non-semantic names.
function encodeNamedRecords(input) {
  const keys = input.selected.feature_names.map((_, i) => 'q' + String(i).padStart(3, '0'));
  return {
    format: 'record-v2',
    columns: keys,
    observations: input.selected.rows.map(r => ({
      trace: r.trace_sha256,
      ordinal: r.event_seq,
      vector: Object.fromEntries(keys.map((key, i) => [key, r.values[i]]))
    }))
  };
}
function decodeNamedRecords(encoded, input) {
  if (encoded.format !== 'record-v2' || new Set(encoded.columns).size !== input.width) {
    throw new TypeError('wrong named-record format');
  }
  const rows = encoded.observations.map(r => ({
    trace_sha256: r.trace,
    event_seq: r.ordinal,
    event_kind: 'loop_state',
    values: encoded.columns.map(key => r.vector[key])
  }));
  return rebuild(input, rows, encoded.columns.map((_, i) => i));
}

// Encoding C: renamed nested envelope, reversed row order and reversed columns.
function encodeReorderedEnvelope(input) {
  const order = Array.from({ length: input.width }, (_, i) => input.width - 1 - i);
  return {
    envelope: 'opaque-envelope-v3',
    schema_tag: 'r3',
    payload: {
      dimensions: order.map(i => 'z' + i),
      samples: [...input.selected.rows].reverse().map(r => ({
        origin: { trace_key: r.trace_sha256, event_number: r.event_seq },
        state: order.map(i => r.values[i])
      }))
    }
  };
}
function decodeReorderedEnvelope(encoded, input) {
  if (encoded.envelope !== 'opaque-envelope-v3' ||
      !encoded.payload || !Array.isArray(encoded.payload.samples)) {
    throw new TypeError('wrong reordered-envelope format');
  }
  const order = encoded.payload.dimensions.map(label => {
    const match = /^z(\\d+)$/.exec(label);
    if (!match) throw new TypeError('invalid opaque dimension label');
    return Number(match[1]);
  });
  if (order.length !== input.width || new Set(order).size !== input.width ||
      order.some(i => i < 0 || i >= input.width)) throw new TypeError('invalid column permutation');
  const rows = encoded.payload.samples.map(r => {
    const values = Array(input.width);
    order.forEach((originalIndex, encodedIndex) => { values[originalIndex] = r.state[encodedIndex]; });
    return {
      trace_sha256: r.origin.trace_key,
      event_seq: r.origin.event_number,
      event_kind: 'loop_state',
      values
    };
  });
  return rebuild(input, rows, Array.from({ length: input.width }, (_, i) => i));
}

function rebuild(input, rows, columnOrder) {
  const sorted = [...rows].sort((a, b) =>
    a.trace_sha256.localeCompare(b.trace_sha256) || a.event_seq - b.event_seq);
  const original = [...input.selected.rows].sort((a, b) =>
    a.trace_sha256.localeCompare(b.trace_sha256) || a.event_seq - b.event_seq);
  if (sorted.length !== original.length) throw new Error('round-trip row count changed');
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].trace_sha256 !== original[i].trace_sha256 ||
        sorted[i].event_seq !== original[i].event_seq ||
        JSON.stringify(sorted[i].values) !== JSON.stringify(original[i].values)) {
      throw new Error('decoder round-trip mismatch at observation ' + i);
    }
  }
  if (columnOrder.length !== input.width) throw new Error('column count changed');
  const restored = clone(input.group);
  const target = restored.groups.find(g => g.event_kind === 'loop_state');
  target.rows = sorted;
  target.feature_names = Array.from({ length: input.width }, (_, i) => 'f' + i);
  return restored;
}

function canonicalCandidates(report) {
  const names = report.feature_names;
  const linear = report.candidates.map(c => ({
    coefficients: c.coefficients.map(String)
  })).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  const polynomial = report.polynomial.candidates.map(c => ({
    terms: c.terms.map(t => ({
      coefficient: String(t.coefficient),
      featurePowers: [...t.featurePowers]
    })).sort((a, b) => JSON.stringify(a.featurePowers).localeCompare(JSON.stringify(b.featurePowers)))
  })).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  const transition = report.transition_discovery.candidates.map(c => ({
    coefficients: c.coefficients.map(String)
  })).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  return { feature_names: names, linear, polynomial, transition };
}

function runRepresentationStability(training) {
  const input = validate(training);
  const encodings = [
    { id: 'positional-array', encode: encodePositional, decode: decodePositional },
    { id: 'named-record-fields', encode: encodeNamedRecords, decode: decodeNamedRecords },
    { id: 'reordered-renamed-envelope', encode: encodeReorderedEnvelope, decode: decodeReorderedEnvelope }
  ];
  const runs = encodings.map(item => {
    const wire = item.encode(input);
    const decoded = item.decode(wire, input);
    const roundTrip = digest(decoded.groups.find(g => g.event_kind === 'loop_state').rows);
    const report = discoverFromTraining(decoded);
    const candidates = canonicalCandidates(report);
    return {
      encoding: item.id,
      encoded_sha256: digest(wire),
      decoded_observation_count: report.training_observation_count,
      decoded_matrix_sha256: report.training_matrix_sha256,
      round_trip_sha256: roundTrip,
      candidates
    };
  });
  const reference = JSON.stringify(runs[0].candidates);
  const stable = runs.every(run => JSON.stringify(run.candidates) === reference);
  return {
    schema: SCHEMA,
    method: 'three-encoding-round-trip-plus-independent-exact-discovery',
    encoding_count: runs.length,
    same_decoded_matrix: runs.every(run => run.decoded_matrix_sha256 === runs[0].decoded_matrix_sha256),
    same_round_trip: runs.every(run => run.round_trip_sha256 === runs[0].round_trip_sha256),
    candidate_sets_equal: stable,
    classification: stable ? 'representation-stable-finite' : 'representation-dependent',
    runs,
    claim_boundary: 'Finite stability over this frozen training dataset and these three implemented encodings only. Not a semantic invariant, universal theorem, sealed holdout, or proof of implementation refinement.'
  };
}

if (require.main === module) {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !outputPath) throw new Error('usage: node t13_4_representation_stability.cjs TRAIN.json REPORT.json');
  const report = runRepresentationStability(JSON.parse(fs.readFileSync(inputPath, 'utf8')));
  fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + '\\n');
}

module.exports = {
  runRepresentationStability,
  encodePositional,
  decodePositional,
  encodeNamedRecords,
  decodeNamedRecords,
  encodeReorderedEnvelope,
  decodeReorderedEnvelope
};
