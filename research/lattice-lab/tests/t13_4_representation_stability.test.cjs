'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  runRepresentationStability,
  encodePositional, decodePositional,
  encodeNamedRecords, decodeNamedRecords,
  encodeReorderedEnvelope, decodeReorderedEnvelope,
  transitionMutationWitness
} = require('../t13_4_representation_stability.cjs');

function ordered(rows) {
  return [...rows].sort((a,b) => a.trace_sha256.localeCompare(b.trace_sha256) || a.event_seq - b.event_seq);
}
function training() {
  const ids = ['trace-a', 'trace-b'];
  const values = Array.from({length:10},(_,i)=>{const x=i+1;return [x,2*x,x+2,x*x];});
  return {
    schema: 'aksi.python-dfs-opaque-feature-groups.v1',
    trace_count: 2,
    trace_refs: ids.map(trace_sha256 => ({trace_sha256})),
    groups: [{
      event_kind: 'loop_state',
      feature_names: ['f0','f1','f2','f3'],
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
function wrapper(input) {
  return {group:input, selected:input.groups[0], width:input.groups[0].feature_names.length};
}

test('decoders preserve exact observations while retaining each native feature order', () => {
  const input = training(), g = wrapper(input);
  const a = decodePositional(encodePositional(g), g);
  const b = decodeNamedRecords(encodeNamedRecords(g), g);
  const c = decodeReorderedEnvelope(encodeReorderedEnvelope(g), g);
  assert.deepEqual(ordered(a.training.groups[0].rows), ordered(input.groups[0].rows));
  assert.deepEqual(ordered(b.training.groups[0].rows).map(r=>r.values), ordered(input.groups[0].rows).map(r=>r.values).map(v=>[...v].reverse()));
  assert.deepEqual(ordered(c.training.groups[0].rows).map(r=>r.values), ordered(input.groups[0].rows).map(r=>r.values).map(v=>[v[1],v[3],v[0],v[2]]));
  assert.deepEqual(a.feature_origin, ['f0','f1','f2','f3']);
  assert.deepEqual(b.feature_origin, ['f3','f2','f1','f0']);
  assert.deepEqual(c.feature_origin, ['f1','f3','f0','f2']);
  assert.equal(a.canonical_round_trip_sha256, b.canonical_round_trip_sha256);
  assert.equal(b.canonical_round_trip_sha256, c.canonical_round_trip_sha256);
});

test('same discovery engine runs on distinct native feature orders and translated subspaces agree', () => {
  const result = runRepresentationStability(training());
  assert.equal(result.encoding_count, 3);
  assert.equal(result.native_orders_distinct, true);
  assert.equal(result.canonical_round_trips_equal, true);
  assert.equal(result.canonical_candidate_subspaces_equal, true);
  assert.equal(result.classification, 'representation-stable-finite');
  assert.equal(result.semantic_mutation.status, 'counterexample-found');
  assert.notEqual(result.semantic_mutation.counterexample.residual, '0');
  assert.equal(new Set(result.runs.map(r=>r.discovery_matrix_sha256)).size, 3);
  assert.match(result.claim_boundary, /Not a semantic invariant/);
});

test('duplicate columns selected in different orders map to one canonical feature class', () => {
  const ids = ['dup-a','dup-b'];
  const values = Array.from({length:10},(_,i)=>{const x=i+1;return [x,2*x,x,99];});
  const input = {
    schema: 'aksi.python-dfs-opaque-feature-groups.v1',
    trace_count: 2,
    trace_refs: ids.map(trace_sha256 => ({trace_sha256})),
    groups: [{
      event_kind: 'loop_state',
      feature_names: ['f0','f1','f2','f3'],
      provenance: [],
      rows: values.map((v,i)=>({
        trace_sha256: ids[i%2],
        event_seq: Math.floor(i/2),
        event_kind: 'loop_state',
        values: v
      }))
    }]
  };
  const result = runRepresentationStability(input);
  assert.equal(result.native_orders_distinct,true);
  assert.equal(result.canonical_round_trips_equal,true);
  assert.equal(result.canonical_candidate_subspaces_equal,true);
  assert.equal(result.classification,'representation-stable-finite');
});

test('wire encodings are materially distinct', () => {
  const g = wrapper(training());
  const a = encodePositional(g), b = encodeNamedRecords(g), c = encodeReorderedEnvelope(g);
  assert.notDeepEqual(a,b);
  assert.notDeepEqual(a,c);
  assert.notDeepEqual(b,c);
});

test('decoder rejects corrupted values and invalid feature permutations', () => {
  const g = wrapper(training());
  const encoded = encodePositional(g);
  encoded.rows[0][2][0] += 1;
  assert.throws(() => decodePositional(encoded,g), /round-trip value mismatch/);
  const bad = encodeNamedRecords(g);
  bad.origin[1] = bad.origin[0];
  assert.throws(() => decodeNamedRecords(bad,g), /invalid column permutation/);
});

test('semantic mutation changes the trace and breaks the finite transition relation', () => {
  const original = training();
  const baseline = runRepresentationStability(original);
  const changed = transitionMutationWitness(original,'f0',2,1);
  assert.notEqual(changed.before_sha256, changed.after_sha256);
  const mutated = runRepresentationStability(changed.mutated);
  assert.notDeepEqual(
    baseline.runs[0].candidates.transition_span,
    mutated.runs[0].candidates.transition_span
  );
});
