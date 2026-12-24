'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { verifyFinitePolynomialCertificate } = require('./verify-certificate.js');

const fixture = name => JSON.parse(fs.readFileSync(
  path.join(__dirname, 'fixtures', name), 'utf8'));

test('shared valid JSON fixture is accepted by the independent JavaScript verifier', () => {
  const result = verifyFinitePolynomialCertificate(fixture('valid.json'));
  assert.deepEqual(result, {
    valid: true,
    checked: 4,
    scope: 'finite-observations-only'
  });
});

test('shared malformed canonical integer fixture is rejected', () => {
  assert.equal(
    verifyFinitePolynomialCertificate(fixture('noncanonical-integer.json')).valid,
    false
  );
});

test('shared dimension mismatch fixture is rejected', () => {
  assert.equal(
    verifyFinitePolynomialCertificate(fixture('dimension-mismatch.json')).valid,
    false
  );
});

test('shared nonzero residual fixture is rejected', () => {
  const result = verifyFinitePolynomialCertificate(fixture('nonzero-residual.json'));
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'nonzero residual');
  assert.equal(result.residual, '1');
});

test('JavaScript JSON.parse accepts duplicate keys using the final value (Lean intentionally rejects this encoding)', () => {
  const result = verifyFinitePolynomialCertificate(fixture('duplicate-key.json'));
  assert.equal(result.valid, true);
});

test('JavaScript Number.isSafeInteger accepts decimal-form degree tokens (Lean currently requires integer-form tokens)', () => {
  const result = verifyFinitePolynomialCertificate(fixture('decimal-degree.json'));
  assert.equal(result.valid, true);
});

test('shared tampered coefficient fixture is rejected with a residual', () => {
  const result = verifyFinitePolynomialCertificate(fixture('tampered-coefficient.json'));
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'nonzero residual');
});

test('shared noncanonical coefficient string is rejected', () => {
  const result = verifyFinitePolynomialCertificate(fixture('invalid-coefficient-string.json'));
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'invalid polynomial term');
});

test('maximum supported degree six is accepted', () => {
  const result = verifyFinitePolynomialCertificate(fixture('max-degree-six.json'));
  assert.equal(result.valid, true);
});

test('degree seven is rejected', () => {
  const result = verifyFinitePolynomialCertificate(fixture('degree-seven.json'));
  assert.equal(result.valid, false);
});
