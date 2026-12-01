const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../aksi-pq.js'), 'utf8');

test('AKSI pins the named Noble hybrid KEM and ML-DSA-65 modules', () => {
  assert.match(source, /@noble\/post-quantum@0\.7\.1\/hybrid\.js/);
  assert.match(source, /@noble\/post-quantum@0\.7\.1\/ml-dsa\.js/);
  assert.match(source, /ml_kem768_p256/);
  assert.match(source, /ml_dsa65/);
  assert.doesNotMatch(source, /@noble\/post-quantum@0\.4\.1/);
});

test('PQ identity is explicitly session-only and not persisted', () => {
  const start = source.indexOf('async function createPqSessionIdentity');
  const end = source.indexOf('async function signPqSession', start);
  assert.ok(start >= 0 && end > start);
  const body = source.slice(start, end);
  assert.match(body, /persistent: false/);
  assert.doesNotMatch(body, /idbSet|localStorage\.setItem/);
  assert.match(source, /pqPersistent: false/);
});

test('ML-DSA session signatures use the pinned FIPS 204 API', () => {
  assert.match(source, /pqSign\.ml_dsa65\.sign/);
  assert.match(source, /pqSign\.ml_dsa65\.verify/);
});

test('runtime self-test checks both hybrid KEM parties and ML-DSA tamper rejection', () => {
  assert.match(source, /async function selfTestPrimitives\(\)/);
  assert.match(source, /kemApi\(\)\.encapsulate\(pubKey\)/);
  assert.match(source, /kemApi\(\)\.decapsulate\(cipherText, secretKey\)/);
  assert.match(source, /hybrid KEM shared secrets differ/);
  assert.match(source, /ML-DSA-65 accepted altered message/);
  assert.match(source, /selfTestPrimitives: selfTestPrimitives/);
});
