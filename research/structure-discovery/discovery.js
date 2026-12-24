'use strict';

// Exact, dependency-free discovery of homogeneous integer linear invariants.
// A candidate c is an invariant when every observed feature row x satisfies c·x = 0.

function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

function lcm(a, b) {
  if (a === 0n || b === 0n) return 0n;
  return (a / gcd(a, b)) * b;
}

function frac(n, d = 1n) {
  if (d === 0n) throw new RangeError('zero denominator');
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

function sub(a, b) { return frac(a.n * b.d - b.n * a.d, a.d * b.d); }
function mul(a, b) { return frac(a.n * b.n, a.d * b.d); }
function div(a, b) { if (b.n === 0n) throw new RangeError('division by zero'); return frac(a.n * b.d, a.d * b.n); }

function rref(input, width) {
  const a = input.map(row => row.map(v => frac(BigInt(v))));
  let pivotRow = 0;
  const pivots = [];
  for (let col = 0; col < width && pivotRow < a.length; col++) {
    let found = pivotRow;
    while (found < a.length && a[found][col].n === 0n) found++;
    if (found === a.length) continue;
    [a[pivotRow], a[found]] = [a[found], a[pivotRow]];
    const pivot = a[pivotRow][col];
    a[pivotRow] = a[pivotRow].map(v => div(v, pivot));
    for (let row = 0; row < a.length; row++) {
      if (row === pivotRow || a[row][col].n === 0n) continue;
      const factor = a[row][col];
      a[row] = a[row].map((v, j) => sub(v, mul(factor, a[pivotRow][j])));
    }
    pivots.push(col);
    pivotRow++;
  }
  return { matrix: a, pivots };
}

function primitiveIntegerVector(values) {
  let denominator = 1n;
  for (const v of values) denominator = lcm(denominator, v.d);
  let ints = values.map(v => v.n * (denominator / v.d));
  let common = 0n;
  for (const v of ints) common = gcd(common, v);
  if (common !== 0n) ints = ints.map(v => v / common);
  const first = ints.find(v => v !== 0n);
  if (first < 0n) ints = ints.map(v => -v);
  return ints;
}

function discoverLinearInvariants(rows, featureNames) {
  if (!Array.isArray(rows) || rows.length === 0) throw new TypeError('at least one sample row is required');
  if (!Array.isArray(featureNames) || featureNames.length < 2) throw new TypeError('at least two feature names are required');
  const width = featureNames.length;
  if (rows.some(row => !Array.isArray(row) || row.length !== width ||
      row.some(value => !(typeof value === 'bigint' || (typeof value === 'number' && Number.isSafeInteger(value)))))) {
    throw new TypeError('each sample must contain exactly one safe integer per named feature');
  }
  const { matrix, pivots } = rref(rows, width);
  const free = Array.from({ length: width }, (_, i) => i).filter(i => !pivots.includes(i));
  const basis = free.map(freeCol => {
    const vector = Array.from({ length: width }, () => frac(0n));
    vector[freeCol] = frac(1n);
    pivots.forEach((pivotCol, row) => { vector[pivotCol] = frac(-matrix[row][freeCol].n, matrix[row][freeCol].d); });
    return primitiveIntegerVector(vector);
  });
  return {
    rank: pivots.length,
    nullity: basis.length,
    candidates: basis.map(coefficients => ({
      coefficients: coefficients.map(String),
      terms: coefficients.map((coefficient, i) => ({ feature: featureNames[i], coefficient: String(coefficient) })).filter(x => x.coefficient !== '0')
    }))
  };
}

function evaluateCandidate(candidate, row) {
  if (candidate.length !== row.length) throw new TypeError('candidate and feature row dimensions differ');
  return candidate.reduce((sum, coefficient, i) => sum + BigInt(coefficient) * BigInt(row[i]), 0n);
}

function validateCandidate(candidate, rows) {
  for (let i = 0; i < rows.length; i++) {
    const value = evaluateCandidate(candidate, rows[i]);
    if (value !== 0n) return { valid: false, counterexampleIndex: i, residual: String(value), row: rows[i] };
  }
  return { valid: true, checked: rows.length };
}

function discoverWithCounterexampleRefinement(trainingRows, validationRows, featureNames, maxIterations = 100) {
  const observations = trainingRows.map(row => [...row]);
  const counterexamples = [];
  for (let iteration = 0; iteration < maxIterations; iteration++) {
    const discovery = discoverLinearInvariants(observations, featureNames);
    if (discovery.candidates.length === 0) {
      return { converged: false, reason: 'no nontrivial candidate remains', iterations: iteration + 1,
        observations: observations.length, counterexamples, discovery };
    }
    let witness = null;
    for (const candidate of discovery.candidates) {
      const checked = validateCandidate(candidate.coefficients, validationRows);
      if (!checked.valid) { witness = checked.row; break; }
    }
    if (witness === null) {
      return { converged: true, iterations: iteration + 1, observations: observations.length,
        counterexamples, discovery };
    }
    const key = JSON.stringify(witness.map(String));
    if (observations.some(row => JSON.stringify(row.map(String)) === key)) {
      return { converged: false, reason: 'validation witness already belongs to training set',
        iterations: iteration + 1, observations: observations.length, counterexamples, discovery };
    }
    observations.push([...witness]);
    counterexamples.push(witness);
  }
  return { converged: false, reason: 'iteration limit reached', iterations: maxIterations,
    observations: observations.length, counterexamples,
    discovery: discoverLinearInvariants(observations, featureNames) };
}


function exponentVectors(variableCount, degree, position = 0, remaining = degree, prefix = [], out = []) {
  if (position === variableCount - 1) {
    out.push([...prefix, remaining]);
    return out;
  }
  for (let exponent = remaining; exponent >= 0; exponent--) {
    exponentVectors(variableCount, degree, position + 1, remaining - exponent, [...prefix, exponent], out);
  }
  return out;
}

function polynomialMonomials(variableCount, maxDegree) {
  if (!Number.isInteger(maxDegree) || maxDegree < 0 || maxDegree > 6) {
    throw new RangeError('maxDegree must be an integer between 0 and 6');
  }
  const monomials = [];
  for (let degree = 0; degree <= maxDegree; degree++) {
    monomials.push(...exponentVectors(variableCount, degree));
  }
  return monomials;
}

function evaluateMonomial(row, powers) {
  return powers.reduce((product, exponent, i) => product * (BigInt(row[i]) ** BigInt(exponent)), 1n);
}

function discoverPolynomialInvariants(rows, featureNames, maxDegree = 2) {
  if (!Array.isArray(featureNames) || featureNames.length < 1) {
    throw new TypeError('at least one feature name is required');
  }
  const monomials = polynomialMonomials(featureNames.length, maxDegree);
  const expandedRows = rows.map(row => {
    if (!Array.isArray(row) || row.length !== featureNames.length ||
        row.some(value => !(typeof value === 'bigint' || (typeof value === 'number' && Number.isSafeInteger(value))))) {
      throw new TypeError('each sample must contain exactly one safe integer per named feature');
    }
    return monomials.map(powers => evaluateMonomial(row, powers));
  });
  const labels = monomials.map(powers => powers.every(power => power === 0)
    ? '1'
    : featureNames.map((name, i) => powers[i] === 0 ? null : powers[i] === 1 ? name : name + '^' + powers[i])
      .filter(Boolean).join('*'));
  const linear = discoverLinearInvariants(expandedRows, labels);
  return {
    maxDegree,
    monomials: monomials.map((powers, i) => ({ label: labels[i], powers })),
    rank: linear.rank,
    nullity: linear.nullity,
    candidates: linear.candidates.map(candidate => ({
      coefficients: candidate.coefficients,
      terms: candidate.coefficients.map((coefficient, i) => ({
        coefficient,
        featurePowers: monomials[i],
        monomial: labels[i]
      })).filter(term => term.coefficient !== '0')
    }))
  };
}

function validatePolynomialCandidate(candidate, row) {
  let residual = 0n;
  for (const term of candidate.terms) {
    residual += BigInt(term.coefficient) * evaluateMonomial(row, term.featurePowers);
  }
  return residual;
}


function discoverPolynomialWithCounterexampleRefinement(trainingRows, validationRows, featureNames, maxDegree = 2, maxIterations = 100) {
  const observations = trainingRows.map(row => [...row]);
  const counterexamples = [];
  for (let iteration = 0; iteration < maxIterations; iteration++) {
    const discovery = discoverPolynomialInvariants(observations, featureNames, maxDegree);
    if (discovery.candidates.length === 0) {
      return { converged: false, reason: 'no nontrivial polynomial candidate remains',
        iterations: iteration + 1, observations: observations.length, counterexamples, discovery };
    }
    let witness = null;
    for (const candidate of discovery.candidates) {
      const row = validationRows.find(sample => validatePolynomialCandidate(candidate, sample) !== 0n);
      if (row !== undefined) { witness = row; break; }
    }
    if (witness === null) {
      return { converged: true, iterations: iteration + 1, observations: observations.length,
        counterexamples, discovery };
    }
    const key = JSON.stringify(witness.map(String));
    if (observations.some(row => JSON.stringify(row.map(String)) === key)) {
      return { converged: false, reason: 'validation witness already belongs to training set',
        iterations: iteration + 1, observations: observations.length, counterexamples, discovery };
    }
    observations.push([...witness]);
    counterexamples.push([...witness]);
  }
  return { converged: false, reason: 'iteration limit reached', iterations: maxIterations,
    observations: observations.length, counterexamples,
    discovery: discoverPolynomialInvariants(observations, featureNames, maxDegree) };
}


function createFinitePolynomialCertificate(candidate, featureNames, observations) {
  if (!candidate || !Array.isArray(candidate.terms) || !Array.isArray(featureNames) ||
      !Array.isArray(observations) || observations.length === 0) {
    throw new TypeError('candidate, feature names, and nonempty observations are required');
  }
  for (const row of observations) {
    if (validatePolynomialCandidate(candidate, row) !== 0n) {
      throw new Error('cannot certify a candidate that fails on a supplied observation');
    }
  }
  return {
    schema: 'aksi.finite-polynomial-invariant/v1',
    featureNames: [...featureNames],
    terms: candidate.terms.map(term => ({
      coefficient: String(term.coefficient),
      featurePowers: [...term.featurePowers]
    })),
    observations: observations.map(row => row.map(value => String(value))),
    scope: 'finite-observations-only'
  };
}

// Deliberately standalone verifier: it does not call the discovery or
// candidate-validation routines that produced the certificate.
function verifyFinitePolynomialCertificate(certificate) {
  if (!certificate || certificate.schema !== 'aksi.finite-polynomial-invariant/v1' ||
      certificate.scope !== 'finite-observations-only' ||
      !Array.isArray(certificate.featureNames) || certificate.featureNames.length === 0 ||
      !Array.isArray(certificate.terms) || certificate.terms.length === 0 ||
      !Array.isArray(certificate.observations) || certificate.observations.length === 0) {
    return { valid: false, reason: 'invalid certificate schema' };
  }
  const width = certificate.featureNames.length;
  for (const row of certificate.observations) {
    if (!Array.isArray(row) || row.length !== width ||
        row.some(value => typeof value !== 'string' || !/^-?\\d+$/.test(value))) {
      return { valid: false, reason: 'invalid observation encoding' };
    }
  }
  for (const term of certificate.terms) {
    if (!term || typeof term.coefficient !== 'string' || !/^-?\\d+$/.test(term.coefficient) ||
        !Array.isArray(term.featurePowers) || term.featurePowers.length !== width ||
        term.featurePowers.some(power => !Number.isSafeInteger(power) || power < 0)) {
      return { valid: false, reason: 'invalid polynomial term' };
    }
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
      return { valid: false, reason: 'nonzero residual', rowIndex, residual: String(residual) };
    }
  }
  return { valid: true, checked: certificate.observations.length, scope: 'finite-observations-only' };
}

function combinations(n, k, start = 0, prefix = [], out = []) {
  if (prefix.length === k) { out.push(prefix); return out; }
  for (let i = start; i <= n - (k - prefix.length); i++) combinations(n, k, i + 1, [...prefix, i], out);
  return out;
}

function undirectedGraphs(n) {
  const possible = combinations(n, 2);
  const total = 1 << possible.length;
  const graphs = [];
  for (let mask = 0; mask < total; mask++) {
    const edges = possible.filter((_, i) => (mask & (1 << i)) !== 0);
    const degrees = Array(n).fill(0);
    for (const [u, v] of edges) { degrees[u]++; degrees[v]++; }
    const degreeSum = degrees.reduce((sum, degree) => sum + degree, 0);
    graphs.push([degreeSum, edges.length]);
  }
  return graphs;
}

function directedGraphs(n) {
  const arcs = [];
  for (let from = 0; from < n; from++) for (let to = 0; to < n; to++) if (from !== to) arcs.push([from, to]);
  const total = 1 << arcs.length;
  const graphs = [];
  for (let mask = 0; mask < total; mask++) {
    const outdegree = Array(n).fill(0);
    const indegree = Array(n).fill(0);
    let edgeCount = 0;
    for (let i = 0; i < arcs.length; i++) if ((mask & (1 << i)) !== 0) {
      const [from, to] = arcs[i]; outdegree[from]++; indegree[to]++; edgeCount++;
    }
    graphs.push([outdegree.reduce((a, b) => a + b, 0), indegree.reduce((a, b) => a + b, 0), edgeCount]);
  }
  return graphs;
}

function setPartitions(n) {
  const result = [];
  function visit(next, blocks) {
    if (next === n) { result.push(blocks.map(block => block.length).sort((a, b) => a - b)); return; }
    for (let i = 0; i < blocks.length; i++) { blocks[i].push(next); visit(next + 1, blocks); blocks[i].pop(); }
    blocks.push([next]); visit(next + 1, blocks); blocks.pop();
  }
  visit(0, []);
  return result;
}

module.exports = {
  discoverLinearInvariants, validateCandidate, discoverWithCounterexampleRefinement,
  discoverPolynomialInvariants, validatePolynomialCandidate, discoverPolynomialWithCounterexampleRefinement,\n  createFinitePolynomialCertificate, verifyFinitePolynomialCertificate,
  undirectedGraphs, directedGraphs, setPartitions
};
