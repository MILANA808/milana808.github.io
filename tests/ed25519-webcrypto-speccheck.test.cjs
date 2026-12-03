'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { webcrypto } = require('node:crypto');

const fixture = JSON.parse(fs.readFileSync('tests/fixtures/ed25519-speccheck.json', 'utf8'));

async function verifyVector(vector) {
  const publicKey = await webcrypto.subtle.importKey(
    'raw',
    Buffer.from(vector.public_key, 'hex'),
    { name: 'Ed25519' },
    false,
    ['verify']
  );
  return webcrypto.subtle.verify(
    { name: 'Ed25519' },
    publicKey,
    Buffer.from(vector.signature, 'hex'),
    Buffer.from(vector.message, 'hex')
  );
}

test('WebCrypto Ed25519 matches recorded PyCA/OpenSSL-3.0 SpecCheck baseline', async (t) => {
  t.diagnostic('Node ' + process.version + '; OpenSSL ' + (process.versions.openssl || 'unknown'));
  t.diagnostic('WebCrypto Ed25519 availability is tested here through Node WebCrypto, not a real browser.');
  const observed = [];
  for (const vector of fixture.vectors) observed.push(await verifyVector(vector));
  const expected = fixture.vectors.map(vector => vector.expected_baseline_accept);
  assert.deepEqual(
    observed,
    expected,
    'WebCrypto acceptance bitmap differs from upstream PyCA/OpenSSL-3.0 characterization; investigate before changing any baseline'
  );
  t.diagnostic('WebCrypto acceptance bitmap 0..11: ' + observed.map(value => value ? 'V' : 'X').join(' '));
});

test('WebCrypto RFC 8032 Test 1 passes and one-bit signature mutation fails', async () => {
  const publicKeyHex = 'd75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a';
  const signatureHex = 'e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b';
  const publicKey = await webcrypto.subtle.importKey('raw', Buffer.from(publicKeyHex, 'hex'), { name: 'Ed25519' }, false, ['verify']);
  assert.equal(await webcrypto.subtle.verify({ name: 'Ed25519' }, publicKey, Buffer.from(signatureHex, 'hex'), new Uint8Array()), true);
  const altered = Buffer.from(signatureHex, 'hex');
  altered[0] ^= 1;
  assert.equal(await webcrypto.subtle.verify({ name: 'Ed25519' }, publicKey, altered, new Uint8Array()), false);
});
