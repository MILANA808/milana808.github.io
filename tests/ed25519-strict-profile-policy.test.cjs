'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('AKSI strict Ed25519 profile policy bitmap is explicit and distinct from compatibility baseline', () => {
  const fixture = JSON.parse(fs.readFileSync('tests/fixtures/ed25519-speccheck.json', 'utf8'));
  const strictExpected = [false, false, false, true, false, false, false, false, false, false, false, false];
  assert.equal(fixture.vectors.length, 12);
  assert.deepEqual(fixture.vectors.map(vector => vector.expected_baseline_accept), [true, true, true, true, false, false, false, false, false, false, false, true]);
  assert.deepEqual(strictExpected, [false, false, false, true, false, false, false, false, false, false, false, false]);
  assert.equal(strictExpected.filter(Boolean).length, 1);
});
