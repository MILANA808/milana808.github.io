'use strict';

// Independent post-discovery evaluator. It intentionally does not import the
// discovery engine or reuse its feature-delta / candidate-validation helpers.
const fs = require('node:fs');
const crypto = require('node:crypto');

const inputPath = process.argv[2];
if (!inputPath) throw new Error('usage: node t17_evaluator.cjs candidate.json');
const raw = fs.readFileSync(inputPath, 'utf8');
const payload = JSON.parse(raw);
if (payload.schema !== 'aksi.t17-list-feasibility.v1' ||
    !Array.isArray(payload.candidates) || payload.candidates.length !== 2 ||
    payload.candidates.some(c => !Array.isArray(c) || c.length !== 6 ||
      c.some(v => !/^(?:0|[1-9][0-9]*|-[1-9][0-9]*)$/.test(String(v))))) {
  throw new Error('candidate artifact schema or coefficient shape is invalid');
}
const candidates = payload.candidates.map(c => c.map(BigInt));
const suppliedSeed = process.argv[3];
const seedHex = suppliedSeed ?? crypto.randomBytes(32).toString('hex');
if (!/^[0-9a-f]{64}$/.test(seedHex)) throw new Error('seed must be exactly 32 bytes encoded as lowercase hex');
const seed = Buffer.from(seedHex, 'hex');
const seedCommitment = crypto.createHash('sha256').update(seed).digest('hex');
const mask = (1n << 64n) - 1n;
let state = seed.readBigUInt64BE(0) || 1n;
function next64() {
  state ^= (state << 13n) & mask;
  state ^= state >> 7n;
  state ^= (state << 17n) & mask;
  state &= mask;
  return state;
}
function randomValue() {
  return Number(next64() % 2000001n) - 1000000;
}
function invariantValue(coefficients, xs) {
  return coefficients[0] * BigInt(xs[0]) +
    coefficients[1] * BigInt(xs[1]) +
    coefficients[2] * BigInt(xs[2]) +
    coefficients[3] * BigInt(xs[0]) * BigInt(xs[0]) +
    coefficients[4] * BigInt(xs[1]) * BigInt(xs[1]) +
    coefficients[5] * BigInt(xs[2]) * BigInt(xs[2]);
}
function swap(xs, index) {
  const ys = [...xs];
  [ys[index], ys[index + 1]] = [ys[index + 1], ys[index]];
  return ys;
}
const trialsPerPosition = 2048;
let checked = 0;
for (const candidate of candidates) {
  for (let index = 0; index < 2; index++) {
    for (let trial = 0; trial < trialsPerPosition; trial++) {
      const before = [randomValue(), randomValue(), randomValue()];
      const after = swap(before, index);
      if (invariantValue(candidate, before) !== invariantValue(candidate, after)) {
        throw new Error('candidate failed independent randomized holdout');
      }
      checked++;
    }
  }
}
// Deterministic negative controls ensure the evaluator rejects position-sensitive
// and one-coordinate-only functions independently of the random sample.
const witnessBefore = [0, 1, 2];
const witnessAfter = swap(witnessBefore, 0);
const badCandidates = [
  [1n, 0n, 0n, 0n, 0n, 0n],
  [0n, 0n, 0n, 1n, 0n, 0n]
];
for (const bad of badCandidates) {
  if (invariantValue(bad, witnessBefore) === invariantValue(bad, witnessAfter)) {
    throw new Error('negative control was not rejected');
  }
}
const mutated = [witnessAfter[0] + 1, witnessAfter[1], witnessAfter[2]];
for (const candidate of candidates) {
  if (invariantValue(candidate, witnessAfter) === invariantValue(candidate, mutated)) {
    throw new Error('mutation control was not rejected');
  }
}
console.log(JSON.stringify({
  schema: 'aksi.t17-independent-evaluation.v1',
  candidateCount: candidates.length,
  randomizedTransitionsChecked: checked,
  trialsPerPosition: trialsPerPosition,
  negativeControls: 'passed',
  seedCommitmentSha256: seedCommitment,
  seedHex,
  seedDisclosedAfterEvaluation: true,
  scope: 'post-discovery randomized holdout in a separate evaluator process; not an external or trusted third-party audit'
}, null, 2));
