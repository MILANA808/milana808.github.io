'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { verifyCertificateText } = require('./strict-certificate-text.cjs');
const raw = name => fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8');
test('strict text entry point on shared fixtures', () => {
  for (const [name, expected] of [
    ['valid.json',true],
    ['escaped-duplicate.json',false], ['nested-duplicate.json',false],
    ['extra-field.json',false], ['exponent-degree.json',false], ['noncanonical-integer.json',false],
    ['dimension-mismatch.json',false], ['nonzero-residual.json',false],
    ['duplicate-key.json',false], ['decimal-degree.json',false],
    ['tampered-coefficient.json',false], ['invalid-coefficient-string.json',false],
    ['max-degree-six.json',true], ['degree-seven.json',false]
  ]) assert.equal(verifyCertificateText(raw(name)).valid, expected, name);
});
test('reject escaped duplicate keys, unknown fields and exponent tokens', () => {
  const valid = raw('valid.json');
  const escaped = valid.replace('"schema":', '"\\u0073chema":"ignored","schema":');
  assert.notEqual(escaped, valid);
  assert.equal(verifyCertificateText(escaped).valid, false);
  const extra = valid.replace('"schema":', '"extra":0,"schema":');
  assert.equal(verifyCertificateText(extra).valid, false);
  const obj = JSON.parse(valid);
  const exponent = valid.replace(/("maxDegree"\s*:\s*)\d+/, '$1' + obj.maxDegree + 'e0');
  assert.notEqual(exponent, valid);
  assert.equal(verifyCertificateText(exponent).valid, false);
});
