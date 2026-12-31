'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { discoverFromTraining, normalizePolynomialCandidates } = require('../t13_3_training_discovery.js');
const { evaluateHoldout } = require('../t13_3_independent_evaluator.js');

function makeGroup(traceIds, rows) {
  return {
    schema: 'aksi.python-dfs-opaque-feature-groups.v1',
    trace_count: traceIds.length,
    trace_refs: traceIds.map(trace_sha256 => ({ trace_sha256 })),
    groups: [{
      event_kind: 'loop_state',
      feature_names: ['f0', 'f1'],
      provenance: [
        { feature: 'f0', json_pointer: '/payload/a', reducer: 'scalar_sum' },
        { feature: 'f1', json_pointer: '/payload/b', reducer: 'scalar_sum' }
      ],
      rows: rows.map((values, i) => ({
        trace_sha256: traceIds[i % traceIds.length],
        event_seq: i,
        event_kind: 'loop_state',
        values
      }))
    }]
  };
}

function candidate(report) {
  return report.candidates.find(item => item.coefficients.some(value => value !== '0'));
}

test('training discovery uses existing exact engine and only opaque feature IDs', () => {
  const training = makeGroup(['train-a', 'train-b'], [[1, 2], [2, 4], [3, 6], [4, 8]]);
  const report = discoverFromTraining(training);
  assert.equal(report.method, 'existing-structure-discovery-exact-rational-nullspace');
  assert.equal(report.rank, 1);
  assert.equal(report.nullity, 1);
  assert.deepEqual(report.feature_names, ['f0', 'f1']);
  assert.deepEqual(report.baseline, {
    method: 'univariate-all-zero-column-scan',
    zero_feature_ids: [],
    cross_feature_relations_detected: 0
  });
  assert.ok(candidate(report));
  assert.equal(JSON.stringify(report.candidates).includes('/payload/a'), false);
  assert.equal(JSON.stringify(report.candidates).includes('scalar_sum'), false);
  assert.ok(report.feature_provenance.some(item => item.json_pointer === '/payload/a'));
  assert.ok(report.feature_provenance.some(item => item.reducer === 'scalar_sum'));
});

test('independent evaluator accepts an exact candidate on disjoint holdout traces', () => {
  const report = discoverFromTraining(makeGroup(['train-a', 'train-b'], [[1, 2], [2, 4], [3, 6]]));
  const result = evaluateHoldout(report, makeGroup(['holdout-x'], [[5, 10], [9, 18]]));
  assert.equal(result.arithmetic, 'exact-bigint-integer-and-polynomial-evaluation');
  assert.equal(result.holdout_observation_count, 2);
  const linearOutcome = result.outcomes.find(item => item.candidate_type === 'linear');
  assert.ok(linearOutcome);
  assert.equal(linearOutcome.accepted_on_finite_holdout, true);
});

test('independent evaluator rejects a training-only coincidence', () => {
  const report = discoverFromTraining(makeGroup(['train-a', 'train-b'], [[1, 2], [2, 4], [3, 6]]));
  const result = evaluateHoldout(report, makeGroup(['holdout-y'], [[5, 10], [9, 19]]));
  const linearOutcome = result.outcomes.find(item => item.candidate_type === 'linear');
  assert.ok(linearOutcome);
  assert.equal(linearOutcome.accepted_on_finite_holdout, false);
  assert.equal(linearOutcome.failing_rows, 1);
  assert.ok(linearOutcome.first_counterexample);
});

test('holdout trace overlap with training is rejected', () => {
  const report = discoverFromTraining(makeGroup(['train-a', 'train-b'], [[1, 2], [2, 4]]));
  assert.throws(() => evaluateHoldout(report, makeGroup(['train-a'], [[5, 10]])),
    /holdout contains a training trace/);
});

test('insufficient training observations are rejected', () => {
  assert.throws(() => discoverFromTraining(makeGroup(['train-a'], [[1, 2]])),
    /at least two training observations/);
});

test('non-opaque or non-contiguous feature labels are rejected', () => {
  const training = makeGroup(['train-a'], [[1, 2], [2, 4]]);
  training.groups[0].feature_names = ['stack_depth', 'f1'];
  assert.throws(() => discoverFromTraining(training), /contiguous opaque IDs/);
});

test('malformed holdout dimensions are rejected', () => {
  const report = discoverFromTraining(makeGroup(['train-a', 'train-b'], [[1, 2], [2, 4]]));
  const holdout = makeGroup(['holdout-z'], [[5, 10]]);
  holdout.groups[0].rows[0].values = [5];
  assert.throws(() => evaluateHoldout(report, holdout), /invalid holdout row/);
});

test('discovery result is invariant to training row order', () => {
  const a = discoverFromTraining(makeGroup(['train-a', 'train-b'], [[1, 2], [2, 4], [3, 6]]));
  const b = discoverFromTraining(makeGroup(['train-a', 'train-b'], [[3, 6], [1, 2], [2, 4]]));
  assert.deepEqual(a.candidates, b.candidates);
});

test('constant features are excluded and holdout projection remains aligned', () => {
  const training = makeGroup(['train-a', 'train-b'], [[1, 2, 99], [2, 4, 99], [3, 6, 99]]);
  training.groups[0].feature_names = ['f0', 'f1', 'f2'];
  training.groups[0].provenance.push({ feature: 'f2', json_pointer: '/payload/constant' });
  const report = discoverFromTraining(training);
  assert.deepEqual(report.feature_names, ['f0', 'f1']);
  assert.deepEqual(report.excluded_features, [{ feature: 'f2', reason: 'constant-on-training' }]);
  const holdout = makeGroup(['holdout-c'], [[5, 10, 99]]);
  holdout.groups[0].feature_names = ['f0', 'f1', 'f2'];
  const result = evaluateHoldout(report, holdout);
  assert.ok(result.outcomes.some(item => item.accepted_on_finite_holdout === true));
  assert.equal(result.transition_status, 'insufficient-holdout-transitions');
});

test('duplicate columns are excluded as representation redundancy', () => {
  const training = makeGroup(['train-a', 'train-b'], [[1, 2, 1], [2, 4, 2], [3, 6, 3]]);
  training.groups[0].feature_names = ['f0', 'f1', 'f2'];
  const report = discoverFromTraining(training);
  assert.deepEqual(report.feature_names, ['f0', 'f1']);
  assert.deepEqual(report.excluded_features, [
    { feature: 'f2', reason: 'duplicate-training-column', duplicate_of: 'f0' }
  ]);
});

test('independent random-like rows do not force a nontrivial relation', () => {
  const report = discoverFromTraining(makeGroup(['train-random-a', 'train-random-b'],
    [[1, 1], [2, 3], [4, 7]]));
  assert.equal(report.nullity, 0);
  assert.deepEqual(report.candidates, []);
});

test('discovery sandbox forbids the holdout generator, cases, and seed', () => {
  const launcherPath = path.resolve(__dirname, '../t13_3_run_isolated_discovery.py');
  const launcher = fs.readFileSync(launcherPath, 'utf8');
  assert.match(launcher, /t13_3_generate_holdout_cases\.py/);
  assert.match(launcher, /holdout-cases\.json/);
  assert.match(launcher, /holdout-seed\.txt/);
  assert.match(launcher, /visible_files/);
});

test('sealed workflow generates a fresh holdout only after isolated discovery', () => {
  const workflowPath = path.resolve(__dirname, '../../../.github/workflows/aksi-t13-3-sealed-blind.yml');
  const workflow = fs.readFileSync(workflowPath, 'utf8');
  const training = workflow.split('  training:')[1].split('  discovery:')[0];
  const discovery = workflow.split('  discovery:')[1].split('  independent-evaluator:')[0];
  const evaluator = workflow.split('  independent-evaluator:')[1];
  assert.equal(training.includes('secrets.'), false);
  assert.equal(discovery.includes('secrets.'), false);
  assert.doesNotMatch(workflow, /secrets\.AKSI_T13_HOLDOUT_CASES_JSON/);
  assert.match(evaluator, /needs: discovery/);
  assert.match(evaluator, /t13_3_generate_holdout_cases\.py/);
  assert.match(evaluator, /--seed-output/);
  assert.match(evaluator, /name: aksi-t13-3-evaluation/);
  assert.match(evaluator, /name: Release reproduction seed after evaluation/);
  assert.equal(evaluator.includes('path: /tmp/aksi-t13-3-holdout.json'), false);
});

test('bounded-degree polynomial candidate is evaluated with exact BigInt arithmetic', () => {
  const trainingRows = Array.from({ length: 8 }, (_, index) => {
    const x = index + 1;
    return [x, x * x];
  });
  const report = discoverFromTraining(makeGroup(['train-polynomial'], trainingRows));
  assert.equal(report.polynomial.status, 'computed');
  assert.ok(report.polynomial.candidates.length > 0);
  const accepted = evaluateHoldout(report, makeGroup(['holdout-polynomial'], [[9, 81]]));
  const polynomialOutcome = accepted.outcomes.find(item => item.candidate_type === 'polynomial');
  assert.ok(polynomialOutcome);
  assert.equal(polynomialOutcome.accepted_on_finite_holdout, true);

  const rejected = evaluateHoldout(report, makeGroup(['holdout-polynomial-mutated'], [[9, 82]]));
  const rejectedPolynomial = rejected.outcomes.find(item => item.candidate_type === 'polynomial');
  assert.equal(rejectedPolynomial.accepted_on_finite_holdout, false);
  assert.ok(rejectedPolynomial.first_counterexample);
});

test('polynomial candidates that differ only by a monomial factor are deduplicated', () => {
  const base = {
    terms: [
      { coefficient: '1', featurePowers: [0, 0] },
      { coefficient: '1', featurePowers: [1, 0] },
      { coefficient: '-1', featurePowers: [0, 1] }
    ]
  };
  const multiple = {
    terms: [
      { coefficient: '1', featurePowers: [1, 0] },
      { coefficient: '1', featurePowers: [2, 0] },
      { coefficient: '-1', featurePowers: [1, 1] }
    ]
  };
  const normalized = normalizePolynomialCandidates([base, multiple], ['f0', 'f1']);
  assert.equal(normalized.raw_candidate_count, 2);
  assert.equal(normalized.candidate_count, 1);
  assert.equal(normalized.removed_monomial_multiples, 1);
  assert.deepEqual(normalized.candidates[0].source_basis_indices, [0, 1]);
});

test('adjacent observed-state deltas are discovered and independently checked', () => {
  const training = makeGroup(
    ['train-transition-a', 'train-transition-b', 'train-transition-c'],
    [[0, 0], [1, 2], [2, 4], [5, 10], [6, 12], [7, 14], [10, 20], [11, 22], [12, 24]]
  );
  const report = discoverFromTraining(training);
  assert.equal(report.transition_discovery.transition_observation_count, 6);
  assert.ok(report.transition_discovery.candidates.length > 0);

  const accepted = evaluateHoldout(report, makeGroup(
    ['holdout-transition'], [[20, 40], [21, 42], [22, 44]]
  ));
  assert.equal(accepted.transition_status, 'evaluated');
  const transitionOutcome = accepted.outcomes.find(item => item.candidate_type === 'transition-linear');
  assert.ok(transitionOutcome);
  assert.equal(transitionOutcome.accepted_on_finite_holdout, true);

  const rejected = evaluateHoldout(report, makeGroup(
    ['holdout-transition-mutated'], [[20, 40], [21, 43], [22, 45]]
  ));
  const rejectedTransition = rejected.outcomes.find(item => item.candidate_type === 'transition-linear');
  assert.equal(rejectedTransition.accepted_on_finite_holdout, false);
});
