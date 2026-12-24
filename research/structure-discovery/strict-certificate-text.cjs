'use strict';
// Strict text entry point. v2 object verifier remains available unchanged.
const { verifyFinitePolynomialCertificate } = require('./verify-certificate.js');

function parseStrictCertificateText(input) {
  if (typeof input !== 'string') throw new Error('expected text');
  let i = 0;
  const fail = () => { throw new Error('invalid canonical certificate JSON'); };
  const ws = () => { while (i < input.length && /[ \t\r\n]/.test(input[i])) i++; };
  function string() {
    if (input[i] !== '"') return fail();
    const start = i++;
    while (i < input.length) {
      const c = input[i++];
      if (c === '"') return JSON.parse(input.slice(start, i));
      if (c === '\\') i++;
    }
    return fail();
  }
  function value() {
    ws();
    if (input[i] === '"') return string();
    if (input[i] === '{') {
      i++; ws();
      const obj = Object.create(null), keys = new Set();
      if (input[i] === '}') { i++; return obj; }
      for (;;) {
        ws(); const key = string();
        if (keys.has(key)) return fail();
        keys.add(key); ws();
        if (input[i++] !== ':') return fail();
        obj[key] = value(); ws();
        const c = input[i++];
        if (c === '}') return obj;
        if (c !== ',') return fail();
      }
    }
    if (input[i] === '[') {
      i++; ws(); const arr = [];
      if (input[i] === ']') { i++; return arr; }
      for (;;) {
        arr.push(value()); ws();
        const c = input[i++];
        if (c === ']') return arr;
        if (c !== ',') return fail();
      }
    }
    // The only numeric fields in v2 are bounded degrees and powers.
    // Large signed integers are encoded as strings, not JSON numbers.
    const m = /^[0-6](?![0-9.eE+\-])/.exec(input.slice(i));
    if (m) { i++; return Number(m[0]); }
    return fail();
  }
  const obj = value(); ws();
  if (i !== input.length) return fail();
  return obj;
}
function exactKeys(obj, keys) {
  return obj !== null && typeof obj === 'object' && !Array.isArray(obj) &&
    Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj, k));
}
function verifyCertificateText(input) {
  try {
    const obj = parseStrictCertificateText(input);
    if (!exactKeys(obj, ['schema','scope','featureNames','maxDegree','terms','observations']) ||
        !Array.isArray(obj.terms) ||
        !obj.terms.every(t => exactKeys(t, ['coefficient','featurePowers'])))
      return { valid: false, reason: 'unexpected or missing fields' };
    const canonical = s => typeof s === 'string' && /^(?:0|[1-9][0-9]*|-[1-9][0-9]*)$/.test(s) && BigInt(s).toString() === s;
    if (!obj.terms.every(t => canonical(t.coefficient)) ||
        !Array.isArray(obj.observations) ||
        !obj.observations.every(row => Array.isArray(row) && row.every(canonical)))
      return { valid: false, reason: 'noncanonical integer string' };
    return verifyFinitePolynomialCertificate(obj);
  } catch (_) {
    return { valid: false, reason: 'invalid JSON text' };
  }
}
module.exports = { parseStrictCertificateText, verifyCertificateText };
