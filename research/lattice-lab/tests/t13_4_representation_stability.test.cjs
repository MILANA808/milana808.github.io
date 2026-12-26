'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  runRepresentationStability,
  encodePositional, decodePositional,
  encodeNamedRecords, decodeNamedRecords,
  encodeReorderedEnvelope, decodeReorderedEnvelope
} = require('../t13_4_representation_stability.cjs');

function ordered(rows) {\n  return [...rows].sort((a,b) => a.trace_sha256.localeCompare(b.trace_sha256) || a.event_seq - b.event_seq);\n}\n\nfunction training() {
  const ids = ['trace-a', 'trace-b'];
  const values = [[1,2],[2,4],[3,6],[4,8],[5,10],[6,12]];
  return {
    schema: 'aksi.python-dfs-opaque-feature-groups.v1',
    trace_count: 2,
    trace_refs: ids.map(trace_sha256 => ({trace_sha256})),
    groups: [{
      event_kind: 'loop_state',
      feature_names: ['f0','f1'],
      provenance: [],
      rows: values.map((v,i) => ({
        trace_sha256: ids[i % 2],
        event_seq: Math.floor(i / 2),
        event_kind: 'loop_state',
        values: v
      }))
    }]
  };
}

test('all three incompatible wire formats decode to the same abstract observations', () => {
  const input = training();
  const g = {
    group: input,
    selected: input.groups[0],
    width: 2
  };
  const encoders = [
    [encodePositional, decodePositional],
    [encodeNamedRecords, decodeNamedRecords],
    [encodeReorderedEnvelope, decodeReorderedEnvelope]
  ];
  for (const [encode, decode] of encoders) {
    const restored = decode(encode(g), g);
    assert.deepEqual(restored.groups[0].rows, ordered(input.groups[0].rows));
    assert.deepEqual(restored.groups[0].feature_names, ['f0','f1']);
  }
});

test('same exact discovery engine returns equal translated candidate sets across encodings', () => {
  const result = runRepresentationStability(training());
  assert.equal(result.encoding_count, 3);
  assert.equal(result.same_decoded_matrix, true);
  assert.equal(result.same_round_trip, true);
  assert.equal(result.candidate_sets_equal, true);
  assert.equal(result.classification, 'representation-stable-finite');
  assert.match(result.claim_boundary, /Not a semantic invariant/);
});

test('reordered encoding really changes its wire representation', () => {
  const input = training();
  const g = {group: input, selected: input.groups[0], width: 2};
  const a = encodePositional(g);
  const b = encodeNamedRecords(g);
  const c = encodeReorderedEnvelope(g);
  assert.notDeepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.notDeepEqual(b, c);
  assert.deepEqual(decodeReorderedEnvelope(c, g).groups[0].rows, ordered(input.groups[0].rows));
});

test('decoder rejects a corrupted observation rather than silently accepting it', () => {
  const input = training();
  const g = {group: input, selected: input.groups[0], width: 2};
  const encoded = encodePositional(g);
  encoded.traces[0][2][0] += 1;
  assert.throws(() => decodePositional(encoded, g), /round-trip mismatch/);
});

test('named decoder rejects missing or duplicated field names', () => {
  const input = training();
  const g = {group: input, selected: input.groups[0], width: 2};
  const encoded = encodeNamedRecords(g);
  encoded.columns[1] = encoded.columns[0];
  assert.throws(() => decodeNamedRecords(encoded, g), /wrong named-record format/);
});
