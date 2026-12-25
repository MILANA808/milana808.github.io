'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { verifyFinitePolynomialCertificate } = require('./verify-certificate.js');
const { discoverPolynomialInvariants, createFinitePolynomialCertificate } = require('./discovery.js');

function validCertificate() {
  const observations = Array.from({ length: 6 }, (_, x) => [x, x * x]);
  const candidate = discoverPolynomialInvariants(observations, ['x', 'y'], 2).candidates[0];
  return createFinitePolynomialCertificate(candidate, ['x', 'y'], observations);
}

test('separate verifier accepts a valid finite certificate', () => {
  const certificate = validCertificate();
  assert.equal(certificate.schema, 'aksi.finite-polynomial-invariant/v2');
  assert.equal(certificate.maxDegree, 2);
  assert.deepEqual(verifyFinitePolynomialCertificate(certificate), {
    valid: true, checked: 6, scope: 'finite-observations-only'
  });
});

test('rejects coefficient tampering with an exact residual', () => {
  const certificate = validCertificate();
  certificate.terms[0].coefficient = '999';
  const result = verifyFinitePolynomialCertificate(certificate);
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'nonzero residual');
  assert.equal(typeof result.residual, 'string');
});

test('rejects noncanonical integer encodings in observations', () => {
  const certificate = validCertificate();
  certificate.observations[0][0] = '00';
  assert.deepEqual(verifyFinitePolynomialCertificate(certificate),
    { valid: false, reason: 'invalid observation encoding' });
});

test('rejects negative zero and leading-zero coefficients', () => {
  for (const coefficient of ['-0', '01', '-01']) {
    const certificate = validCertificate();
    certificate.terms[0].coefficient = coefficient;
    assert.equal(verifyFinitePolynomialCertificate(certificate).reason, 'invalid polynomial term');
  }
});

test('rejects zero coefficients and duplicate monomials', () => {
  const zero = validCertificate();
  zero.terms[0].coefficient = '0';
  assert.equal(verifyFinitePolynomialCertificate(zero).reason, 'invalid polynomial term');

  const duplicate = validCertificate();
  duplicate.terms.push({ ...duplicate.terms[0], coefficient: '2' });
  assert.equal(verifyFinitePolynomialCertificate(duplicate).reason, 'duplicate monomial');
});

test('rejects duplicate or blank feature names', () => {
  for (const featureNames of [['x', 'x'], ['x', '  ']]) {
    const certificate = validCertificate();
    certificate.featureNames = featureNames;
    assert.equal(verifyFinitePolynomialCertificate(certificate).reason, 'invalid feature names');
  }
});

test('rejects malformed or excessive polynomial degree', () => {
  const certificate = validCertificate();
  certificate.maxDegree = 7;
  assert.equal(verifyFinitePolynomialCertificate(certificate).reason, 'invalid certificate schema');

  const excessive = validCertificate();
  excessive.terms[0].featurePowers = [7, 0];
  excessive.maxDegree = 7;
  assert.equal(verifyFinitePolynomialCertificate(excessive).reason, 'invalid certificate schema');
});

test('rejects a declared degree inconsistent with the polynomial', () => {
  const certificate = validCertificate();
  certificate.maxDegree = 1;
  assert.equal(verifyFinitePolynomialCertificate(certificate).reason, 'term exceeds declared degree');
});

test('rejects a certificate with no nonzero polynomial terms', () => {
  const certificate = validCertificate();
  certificate.terms = [];
  assert.equal(verifyFinitePolynomialCertificate(certificate).reason, 'invalid certificate schema');
});


test('rejects sparse top-level arrays supplied through the object API', () => {
  for (const field of ['featureNames', 'terms', 'observations']) {
    const certificate = validCertificate();
    certificate[field] = new Array(1);
    assert.deepEqual(verifyFinitePolynomialCertificate(certificate),
      { valid: false, reason: 'sparse array' });
  }
});

test('rejects sparse observation rows and monomial powers', () => {
  const sparseRow = validCertificate();
  sparseRow.observations = [new Array(2)];
  assert.deepEqual(verifyFinitePolynomialCertificate(sparseRow),
    { valid: false, reason: 'invalid observation encoding' });

  const sparsePowers = validCertificate();
  sparsePowers.terms[0].featurePowers = new Array(2);
  assert.deepEqual(verifyFinitePolynomialCertificate(sparsePowers),
    { valid: false, reason: 'invalid polynomial term' });
});
