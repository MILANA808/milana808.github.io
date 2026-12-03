import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalizeJCS } from '../aksi-jcs.mjs';

test('JCS canonical object ordering and array preservation', () => {
  assert.equal(canonicalizeJCS({ z: 1, a: [2, 1] }), '{"a":[2,1],"z":1}');
});

test('JCS ECMAScript number serialization', () => {
  assert.equal(canonicalizeJCS(-0), '0');
  assert.equal(canonicalizeJCS(1e-6), '0.000001');
  assert.equal(canonicalizeJCS(1e-7), '1e-7');
  assert.equal(canonicalizeJCS(1e+21), '1e+21');
});

test('JCS sorts property names by UTF-16 code units', () => {
  const value = { '\uE000': 1, '\u{1F600}': 2, a: 3 };
  assert.equal(canonicalizeJCS(value), '{"a":3,"😀":2,"":1}');
});

test('JCS rejects non-JSON values and non-finite numbers', () => {
  for (const value of [undefined, NaN, Infinity, -Infinity, 1n, () => 1]) {
    assert.throws(() => canonicalizeJCS(value));
  }
});

test('JCS rejects lone surrogates, sparse arrays, custom prototypes and cycles', () => {
  assert.throws(() => canonicalizeJCS('\uD800'));
  const sparse = [];
  sparse.length = 1;
  assert.throws(() => canonicalizeJCS(sparse));
  assert.throws(() => canonicalizeJCS(new Date()));
  const cyclic = {};
  cyclic.self = cyclic;
  assert.throws(() => canonicalizeJCS(cyclic));
});
