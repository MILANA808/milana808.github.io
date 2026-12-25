'use strict';

// Independent finite-certificate checker. This module imports no discovery code.
// It verifies only the exact finite observations carried by the certificate.

const SCHEMA = 'aksi.finite-polynomial-invariant/v2';
const MAX_TOTAL_DEGREE = 6;
const INTEGER = /^(?:0|[1-9][0-9]*|-[1-9][0-9]*)$/;

function invalid(reason, details = {}) {
  return { valid: false, reason, ...details };
}

function verifyFinitePolynomialCertificate(certificate) {
  if (!certificate || typeof certificate !== 'object' || Array.isArray(certificate) ||
      certificate.schema !== SCHEMA ||
      certificate.scope !== 'finite-observations-only' ||
      !Array.isArray(certificate.featureNames) || certificate.featureNames.length === 0 ||
      !Array.isArray(certificate.terms) || certificate.terms.length === 0 ||
      !Array.isArray(certificate.observations) || certificate.observations.length === 0 ||
      !Number.isSafeInteger(certificate.maxDegree) ||
      certificate.maxDegree < 0 || certificate.maxDegree > MAX_TOTAL_DEGREE) {
    return invalid('invalid certificate schema');
  }

  // Object API may receive sparse arrays, unlike parsed JSON.
  const dense = a => {
    for (let i = 0; i < a.length; i++) {
      if (!Object.prototype.hasOwnProperty.call(a, i)) return false;
    }
    return true;
  };
  if (!dense(certificate.featureNames) || !dense(certificate.terms) ||
      !dense(certificate.observations)) return invalid('sparse array');
  const width = certificate.featureNames.length;
  if (certificate.featureNames.some(name =>
      typeof name !== 'string' || name.trim().length === 0) ||
      new Set(certificate.featureNames).size !== width) {
    return invalid('invalid feature names');
  }

  for (const row of certificate.observations) {
    if (!Array.isArray(row) || row.length !== width || !dense(row) ||
        row.some(value => typeof value !== 'string' || !INTEGER.test(value))) {
      return invalid('invalid observation encoding');
    }
  }

  const seenMonomials = new Set();
  for (const term of certificate.terms) {
    if (!term || typeof term !== 'object' || Array.isArray(term) ||
        typeof term.coefficient !== 'string' || !INTEGER.test(term.coefficient) ||
        term.coefficient === '0' ||
        !Array.isArray(term.featurePowers) || term.featurePowers.length !== width || !dense(term.featurePowers) ||
        term.featurePowers.some(power => !Number.isSafeInteger(power) || power < 0)) {
      return invalid('invalid polynomial term');
    }
    const degree = term.featurePowers.reduce((sum, power) => sum + power, 0);
    if (degree > certificate.maxDegree || degree > MAX_TOTAL_DEGREE) {
      return invalid('term exceeds declared degree');
    }
    const key = term.featurePowers.join(',');
    if (seenMonomials.has(key)) return invalid('duplicate monomial');
    seenMonomials.add(key);
  }

  let actualDegree = 0;
  for (const term of certificate.terms) {
    const degree = term.featurePowers.reduce((sum, power) => sum + power, 0);
    if (degree > actualDegree) actualDegree = degree;
  }
  if (actualDegree !== certificate.maxDegree) {
    return invalid('declared degree does not match polynomial');
  }

  for (let rowIndex = 0; rowIndex < certificate.observations.length; rowIndex++) {
    const row = certificate.observations[rowIndex].map(value => BigInt(value));
    let residual = 0n;
    for (const term of certificate.terms) {
      let monomial = BigInt(term.coefficient);
      for (let i = 0; i < width; i++) {
        monomial *= row[i] ** BigInt(term.featurePowers[i]);
      }
      residual += monomial;
    }
    if (residual !== 0n) {
      return invalid('nonzero residual', { rowIndex, residual: String(residual) });
    }
  }

  return {
    valid: true,
    checked: certificate.observations.length,
    scope: 'finite-observations-only'
  };
}

module.exports = { verifyFinitePolynomialCertificate };
