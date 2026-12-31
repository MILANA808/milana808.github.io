'use strict';
// T17 feasibility only: finite adjacent-swap observations, not a formal proof.
const { discoverLinearInvariants, validateCandidate } = require('../structure-discovery/discovery.js');
const names = Array.from({length: 6}, (_, i) => 'f0' + i);
const feature = x => [...x, ...x.map(v => v * v)];
const delta = (x, y) => feature(y).map((v, i) => v - feature(x)[i]);
function swap(x, i) {
  const y = [...x]; [y[i], y[i + 1]] = [y[i + 1], y[i]]; return y;
}
function run() {
  const training = [], used = new Set();
  let rank = 0;
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++)
    for (let c = -2; c <= 2; c++) for (let i = 0; i < 2; i++) {
      const x = [a,b,c], row = delta(x, swap(x,i));
      const key = JSON.stringify([x,i]);
      const result = discoverLinearInvariants([...training,row], names);
      if (result.rank > rank) { training.push(row); used.add(key); rank = result.rank; }
    }
  if (rank !== 4) throw Error('unexpected rank ' + rank);
  const certifiedRows = [[0,1,-1,0,-3,3],[0,2,-2,0,-4,4],
    [1,-1,0,-3,3,0],[2,-2,0,-4,4,0]];
  if (JSON.stringify(training) !== JSON.stringify(certifiedRows)) throw Error('certificate row mismatch');
  const found = discoverLinearInvariants(training,names);
  if (found.nullity !== 2 || found.candidates.length !== 2) throw Error('unexpected nullity');
  const holdout = [];
  for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++)
    for (let c = -4; c <= 4; c++) for (let i = 0; i < 2; i++) {
      const x = [a,b,c];
      if (!used.has(JSON.stringify([x,i]))) holdout.push(delta(x,swap(x,i)));
    }
  for (const candidate of found.candidates) {
    if (!validateCandidate(candidate.coefficients,training).valid ||
        !validateCandidate(candidate.coefficients,holdout).valid) throw Error('candidate failed');
  }
  const positionOnly = [1,0,0,0,0,0];
  if (validateCandidate(positionOnly,holdout).valid) throw Error('negative control accepted');
  const before = [0,1,2], after = swap(before,0), mutated = [...after];
  mutated[0] += 1;
  const mutation = delta(after,mutated);
  if (validateCandidate([1,1,1,0,0,0],[mutation]).valid ||
      validateCandidate([0,0,0,1,1,1],[mutation]).valid) throw Error('mutation accepted');
  return {schema:'aksi.t17-list-feasibility.v1',rank, nullity:found.nullity,
    trainingRows:training.length,trainingMatrix:training,featureNames:names,
    holdoutRows:holdout.length,
    candidates:found.candidates.map(c=>c.coefficients),negativeControls:'passed',
    scope:'deterministic feasibility; randomized post-discovery evaluation is a separate workflow step'};
}
if (require.main === module) console.log(JSON.stringify(run(),null,2));
module.exports = {run};
