const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

test('AKSI Link uses the shared non-extractable signing identity', async () => {
  const generated = await webcrypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']
  );
  const privateJwk = await webcrypto.subtle.exportKey('jwk', generated.privateKey);
  const publicJwk = await webcrypto.subtle.exportKey('jwk', generated.publicKey);
  const privateKey = await webcrypto.subtle.importKey(
    'jwk', privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']
  );
  let calls = 0;
  let requestedId = null;
  const values = new Map();
  const sandbox = {
    crypto: webcrypto, TextEncoder, Uint8Array, ArrayBuffer, Promise, Date, Math,
    JSON, Object, String, RegExp, Error, btoa, atob,
    localStorage: {
      getItem: (key) => values.has(key) ? values.get(key) : null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key)
    },
    AKSICryptoProvider: {
      async getKeyPair(id, options) {
        calls++;
        requestedId = id;
        assert.equal(options.algorithm.name, 'ECDSA');
        assert.equal(options.algorithm.namedCurve, 'P-256');
        assert.equal(options.privateUsages[0], 'sign');
        return { privateKey, publicKey: generated.publicKey, publicJwk, id, extractable: false };
      }
    }
  };
  sandbox.window = sandbox;
  vm.runInNewContext(fs.readFileSync('aksi-link.js', 'utf8'), sandbox, { filename: 'aksi-link.js' });

  const identity = await sandbox.AKSI_LINK.generateIdentity();
  assert.equal(requestedId, 'aksi-link-ecdsa-p256-v1');
  assert.equal(calls, 1);
  assert.equal(identity.privateKey.extractable, false);
  assert.equal(values.get('aksi:link:v1:did'), identity.did);
  assert.deepEqual(JSON.parse(values.get('aksi:link:v1:pub')), publicJwk);
  assert.equal(await sandbox.AKSI_LINK.getDid(), identity.did);
});

test('AKSI Link no longer generates its own extractable private signing key', () => {
  const source = fs.readFileSync('aksi-link.js', 'utf8');
  assert.match(source, /AKSICryptoProvider\.getKeyPair/);
  assert.match(source, /aksi-link-ecdsa-p256-v1/);
  assert.doesNotMatch(source, /crypto\.subtle\.generateKey/);
  assert.doesNotMatch(source, /exportKey\(["']jwk["'],\s*pair\.privateKey/);
});
