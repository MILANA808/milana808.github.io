import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseJSONStrict } from '../aksi-jcs.mjs';
import { canonicalizeJCS } from '../aksi-jcs.mjs';

test('shared canonicalization vectors match', () => {
  const vectors = JSON.parse(readFileSync(new URL('./aksi-jcs-vectors.json', import.meta.url), 'utf8'));
  for (const vector of vectors) {
    assert.equal(canonicalizeJCS(vector.input), vector.canonical);
  }
});

test('strict JSON parser rejects duplicate decoded keys', () => {
  for (const source of ['{"a":1,"a":2}', '{"a":1,"\\u0061":2}', '{"nested":{"x":1,"x":2}}']) {
    assert.throws(() => parseJSONStrict(source), /Duplicate JSON object member/);
  }
});

test('strict JSON parser accepts valid JSON and blocks trailing input', () => {
  assert.equal(canonicalizeJCS(parseJSONStrict('{"__proto__":1,"a":[true,null]}')), '{"__proto__":1,"a":[true,null]}');
  assert.throws(() => parseJSONStrict('{"a":1} trailing'));
});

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
