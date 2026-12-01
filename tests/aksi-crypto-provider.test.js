const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto, createHash } = require('node:crypto');

const source = fs.readFileSync('aksi-crypto-provider.js', 'utf8');

function fakeIndexedDB(initialRecords) {
  const records = new Map(initialRecords || []);
  const names = new Set();
  const db = {
    objectStoreNames: { contains: (name) => names.has(name) },
    createObjectStore(name) { names.add(name); return {}; },
    transaction(_name, mode) {
      const tx = { mode, error: null };
      tx.objectStore = () => ({
        get(id) {
          const req = {};
          queueMicrotask(() => {
            req.result = records.get(id) || null;
            if (req.onsuccess) req.onsuccess();
            // A readonly transaction completes after its final request.
            // Readwrite completion is driven by add(), below.
            if (mode === 'readonly' && tx.oncomplete) tx.oncomplete();
          });
          return req;
        },
        getAll() {
          const req = {};
          queueMicrotask(() => {
            req.result = Array.from(records.values());
            if (req.onsuccess) req.onsuccess();
            if (mode === 'readonly' && tx.oncomplete) tx.oncomplete();
          });
          return req;
        },
        add(value) {
          queueMicrotask(() => {
            if (records.has(value.id)) {
              tx.error = new Error('ConstraintError');
              if (tx.onabort) tx.onabort();
              return;
            }
            records.set(value.id, value);
            if (tx.oncomplete) tx.oncomplete();
          });
          return {};
        },
        put(value) {
          queueMicrotask(() => { records.set(value.id, value); if (tx.oncomplete) tx.oncomplete(); });
          return {};
        }
      });
      return tx;
    }
  };
  return { open() {
    const req = {};
    queueMicrotask(() => {
      req.result = db;
      if (req.onupgradeneeded) req.onupgradeneeded();
      if (req.onsuccess) req.onsuccess();
    });
    return req;
  }};
}

function loadProvider(storage, indexedDB, storageOverrides) {
  const localStorage = Object.assign({
    getItem: (key) => storage.has(key) ? storage.get(key) : null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key)
  }, storageOverrides || {});
  const sandbox = {
    crypto: webcrypto, indexedDB, TextEncoder, Promise, Date, Object, Array, String, Error,
    JSON, Math, setTimeout, clearTimeout,
    localStorage
  };
  sandbox.window = sandbox;
  vm.runInNewContext(source, sandbox, { filename: 'aksi-crypto-provider.js' });
  return sandbox.AKSICryptoProvider;
}

test('stores a non-extractable private CryptoKey and removes plaintext legacy JWK', async () => {
  const oldPair = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const oldPrivate = await webcrypto.subtle.exportKey('jwk', oldPair.privateKey);
  const oldPublic = await webcrypto.subtle.exportKey('jwk', oldPair.publicKey);
  const storage = new Map([['aksi:seal:ecdsa:v1', JSON.stringify({ priv: oldPrivate, pub: oldPublic })]]);
  const provider = loadProvider(storage, fakeIndexedDB());
  const pair = await provider.getKeyPair('aksi:seal:ecdsa:v1', {
    algorithm: { name: 'ECDSA', namedCurve: 'P-256' },
    privateUsages: ['sign'],
    legacy: { storageKey: 'aksi:seal:ecdsa:v1', privateField: 'priv', publicField: 'pub' }
  });
  assert.equal(pair.privateKey.extractable, false);
  const legacy = JSON.parse(storage.get('aksi:seal:ecdsa:v1'));
  assert.equal(Object.hasOwn(legacy, 'priv'), false);
  assert.deepEqual(legacy.pub, pair.publicJwk);
  const payload = new TextEncoder().encode('AKSI key-storage contract');
  const signature = await webcrypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, payload);
  assert.equal(await webcrypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, signature, payload), true);
  const again = await provider.getKeyPair('aksi:seal:ecdsa:v1', {
    algorithm: { name: 'ECDSA', namedCurve: 'P-256' },
    privateUsages: ['sign'],
    legacy: { storageKey: 'aksi:seal:ecdsa:v1', privateField: 'priv', publicField: 'pub' }
  });
  assert.equal(again.publicJwk.x, pair.publicJwk.x);
});

test('fails closed when IndexedDB is unavailable', async () => {
  const storage = new Map();
  const provider = loadProvider(storage, null);
  await assert.rejects(provider.getKeyPair('no-storage', {}), /IndexedDB unavailable/);
  assert.equal(storage.size, 0);
});

test('crypto consumers no longer write private JWKs to localStorage', () => {
  const files = ['aksi-seal.js', 'aksi-capsule.js', 'aksi-trust.js', 'permit/aksi-permit.js', 'mandate/aksi-mandate.js'];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    assert.match(text, /sharedKeyPair/, file + ' must use the shared provider');
    assert.doesNotMatch(text, /localStorage\.setItem\([^\n]*(?:privJwk|privateKey|privateKeyJwk|priv\s*:\s*privJ|privJwk)/i, file + ' must not persist private key material');
  }
  const seal = fs.readFileSync('aksi-seal.js', 'utf8');
  assert.doesNotMatch(seal, /PQ SEALED|Post-Quantum Hybrid/);
});


test('experimental PQ identity does not persist exportable private JWK or raw PQ secret material', () => {
  const source = fs.readFileSync('aksi-pq.js', 'utf8');
  assert.match(source, /importKey\(['"]jwk['"][\s\S]*?false,\s*\[['"]deriveBits['"]\]\)/);
  assert.match(source, /importKey\(['"]jwk['"][\s\S]*?false,\s*\[['"]sign['"]\]\)/);
  assert.doesNotMatch(source, /ecdhPrivJwk\s*:/);
  assert.doesNotMatch(source, /ecdsaPrivJwk\s*:/);
  assert.doesNotMatch(source, /secretKeyB64\s*:/);
  assert.match(source, /pq:\s*null/);
});

test('PQ envelope and public product copy fail closed and do not claim post-quantum security', () => {
  const pq = fs.readFileSync('aksi-pq.js', 'utf8');
  assert.match(pq, /Persistent local ML-KEM identity is disabled/i);
  assert.match(pq, /Гибридный PQ-конверт пока отключён/);
  assert.match(pq, /PQ-конверт этой экспериментальной версии отклонён/);
  assert.match(pq, /pqPub: null/);
  assert.doesNotMatch(pq, /var mixed = sharedPq \? concat\(sharedCl, sharedPq\) : sharedCl/);

  const attestation = JSON.parse(fs.readFileSync('ATTESTATION-WORLD.json', 'utf8'));
  assert.match(attestation.pq.note, /NOT a post-quantum/i);
  assert.match(attestation.banner, /NOT POST-QUANTUM/i);

  const world = fs.readFileSync('product/WORLD.md', 'utf8');
  assert.match(world, /not post-quantum/i);
  assert.match(world, /Persistent ML-KEM identity.*disabled/i);

  const cryptoPage = fs.readFileSync('crypto/index.html', 'utf8');
  assert.match(cryptoPage, /persistent ML-KEM identity disabled/i);
  assert.match(cryptoPage, /not available in the default runtime/i);

  const selfArch = fs.readFileSync('aksi-self-arch.js', 'utf8');
  assert.match(selfArch, /Постоянная локальная ML-KEM identity отключена/);

  const app = fs.readFileSync('lang/app.aksi', 'utf8');
  assert.match(app, /post_quantum: false/);
  assert.match(app, /not post-quantum cryptography/);

  const precedent = JSON.parse(fs.readFileSync('PRECEDENT.json', 'utf8'));
  const expected = precedent.content_sha256;
  delete precedent.content_sha256;
  const canonical = JSON.stringify(sortKeys(precedent));
  assert.equal(createHash('sha256').update(canonical, 'utf8').digest('hex'), expected);
  assert.match(precedent.sealed_with, /not post-quantum/i);
});

function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    return Object.keys(value).sort().reduce((out, key) => {
      out[key] = sortKeys(value[key]);
      return out;
    }, {});
  }
  return value;
}

test('crypto lab does not mislabel ECDSA as Ed25519 or present its export as a production DID', () => {
  const lab = fs.readFileSync('lab/index.html', 'utf8');
  assert.match(lab, /ECDSA P-256 \+ AES-GCM · Demo ID: demo:aksi:lab:ecdsa-p256/);
  assert.doesNotMatch(lab, /DID: did:aksi:ed25519:sovereign-2026/);
  assert.match(lab, /не настоящий DID и не production identity/);
  assert.match(lab, /window\.confirm\("ВНИМАНИЕ: JSON-файл содержит приватный ключ PKCS#8/);
  assert.match(lab, /demo_id:DEMO_ID/);
  assert.doesNotMatch(lab, /did:DID/);
});


test('imports a legacy Ed25519 keypair as a non-extractable CryptoKey', async () => {
  const legacy = await webcrypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  const privateJwk = await webcrypto.subtle.exportKey('jwk', legacy.privateKey);
  const publicJwk = await webcrypto.subtle.exportKey('jwk', legacy.publicKey);
  const provider = loadProvider(new Map(), fakeIndexedDB());
  const pair = await provider.importKeyPair('aksi-rec-core-ed25519-v1', privateJwk, publicJwk, {
    algorithm: { name: 'Ed25519' }, privateUsages: ['sign']
  });
  assert.equal(pair.privateKey.extractable, false);
  assert.equal(pair.publicJwk.x, publicJwk.x);
  const payload = new TextEncoder().encode('legacy Ed25519 migration');
  const signature = await webcrypto.subtle.sign({ name: 'Ed25519' }, pair.privateKey, payload);
  assert.equal(await webcrypto.subtle.verify({ name: 'Ed25519' }, pair.publicKey, signature, payload), true);
});

test('AKSI recursive core no longer persists PKCS8 private key material', () => {
  const source = fs.readFileSync('aksi-rec-core.js', 'utf8');
  assert.match(source, /provider\.importKeyPair/);
  assert.match(source, /aksi-rec-core-ed25519-v1/);
  assert.doesNotMatch(source, /exportKey\(["']pkcs8["']/);
  assert.doesNotMatch(source, /storeSet\(["']ed["'],\s*\{[^}]*s\s*:/);
});

test('rejects imported private and public keys that do not form a pair', async () => {
  const first = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const second = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const privateJwk = await webcrypto.subtle.exportKey('jwk', first.privateKey);
  const unrelatedPublicJwk = await webcrypto.subtle.exportKey('jwk', second.publicKey);
  const provider = loadProvider(new Map(), fakeIndexedDB());
  await assert.rejects(provider.importKeyPair('mismatched-pair', privateJwk, unrelatedPublicJwk, {
    algorithm: { name: 'ECDSA', namedCurve: 'P-256' }, privateUsages: ['sign']
  }), /do not match/);
});

test('key persistence uses an atomic read-before-add transaction and never overwrites an existing id', () => {
  const providerSource = fs.readFileSync('aksi-crypto-provider.js', 'utf8');
  assert.match(providerSource, /function putEntryIfAbsent\(entry\)/);
  assert.match(providerSource, /db\.transaction\(STORE, 'readwrite'\)/);
  assert.match(providerSource, /store\.get\(entry\.id\)/);
  assert.match(providerSource, /store\.add\(entry\)/);
  assert.doesNotMatch(providerSource, /async function putEntry\(entry\)/);
});

test('concurrent import cannot silently accept a different key than the winning first-use key', async () => {
  const imported = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const privateJwk = await webcrypto.subtle.exportKey('jwk', imported.privateKey);
  const publicJwk = await webcrypto.subtle.exportKey('jwk', imported.publicKey);

  const provider = loadProvider(new Map(), fakeIndexedDB());
  const [createdResult, importResult] = await Promise.allSettled([
    provider.getKeyPair('race-create-first', {
      algorithm: { name: 'ECDSA', namedCurve: 'P-256' }, privateUsages: ['sign']
    }),
    provider.importKeyPair('race-create-first', privateJwk, publicJwk, {
      algorithm: { name: 'ECDSA', namedCurve: 'P-256' }, privateUsages: ['sign']
    })
  ]);
  assert.equal(createdResult.status, 'fulfilled');
  assert.equal(createdResult.value.privateKey.extractable, false);
  if (importResult.status === 'fulfilled') {
    assert.equal(importResult.value.publicJwk.x, publicJwk.x);
    assert.equal(importResult.value.publicJwk.y, publicJwk.y);
  } else {
    assert.match(importResult.reason.message, /already belongs to a different public key/);
    assert.notEqual(createdResult.value.publicJwk.x, publicJwk.x);
  }
  const reloaded = await provider.getKeyPair('race-create-first', {
    algorithm: { name: 'ECDSA', namedCurve: 'P-256' }, privateUsages: ['sign']
  });
  assert.equal(reloaded.publicJwk.x, createdResult.value.publicJwk.x);
});

test('import is idempotent for the same key and rejects a different key for an occupied id', async () => {
  const first = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const second = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const firstPrivate = await webcrypto.subtle.exportKey('jwk', first.privateKey);
  const firstPublic = await webcrypto.subtle.exportKey('jwk', first.publicKey);
  const secondPrivate = await webcrypto.subtle.exportKey('jwk', second.privateKey);
  const secondPublic = await webcrypto.subtle.exportKey('jwk', second.publicKey);
  const provider = loadProvider(new Map(), fakeIndexedDB());
  const opts = { algorithm: { name: 'ECDSA', namedCurve: 'P-256' }, privateUsages: ['sign'] };
  const initial = await provider.importKeyPair('stable-import-id', firstPrivate, firstPublic, opts);
  const same = await provider.importKeyPair('stable-import-id', firstPrivate, firstPublic, opts);
  assert.equal(same.publicJwk.x, initial.publicJwk.x);
  await assert.rejects(
    provider.importKeyPair('stable-import-id', secondPrivate, secondPublic, opts),
    /already belongs to a different public key/
  );
  const stillInitial = await provider.getKeyPair('stable-import-id', opts);
  assert.equal(stillInitial.publicJwk.x, initial.publicJwk.x);
});


test('retries IndexedDB open after a transient open error', async () => {
  const base = fakeIndexedDB();
  let opens = 0;
  const flaky = {
    open() {
      opens += 1;
      if (opens === 1) {
        const request = {};
        queueMicrotask(() => {
          request.error = new Error('temporary IndexedDB open failure');
          if (request.onerror) request.onerror();
        });
        return request;
      }
      return base.open();
    }
  };
  const provider = loadProvider(new Map(), flaky);
  await assert.rejects(provider.getKeyPair('retry-open', {}), /temporary IndexedDB open failure/);
  const pair = await provider.getKeyPair('retry-open', {
    algorithm: { name: 'ECDSA', namedCurve: 'P-256' }, privateUsages: ['sign']
  });
  assert.equal(pair.privateKey.extractable, false);
  assert.equal(opens, 2);
});

test('does not accept a key read when its IndexedDB transaction aborts after request success', async () => {
  const generated = await webcrypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']
  );
  const publicJwk = await webcrypto.subtle.exportKey('jwk', generated.publicKey);
  const entry = {
    id: 'aborted-read', algorithm: { name: 'ECDSA', namedCurve: 'P-256' },
    privateKey: generated.privateKey, publicJwk, createdAt: new Date().toISOString()
  };
  const names = new Set([ 'keys' ]);
  const db = {
    objectStoreNames: { contains: (name) => names.has(name) },
    createObjectStore(name) { names.add(name); return {}; },
    transaction(_store, mode) {
      assert.equal(mode, 'readonly');
      const tx = { error: new Error('simulated transaction abort') };
      tx.objectStore = () => ({
        get() {
          const request = {};
          queueMicrotask(() => {
            request.result = entry;
            if (request.onsuccess) request.onsuccess();
            setTimeout(() => { if (tx.onabort) tx.onabort(); }, 0);
          });
          return request;
        }
      });
      return tx;
    }
  };
  const indexedDB = {
    open() {
      const request = {};
      queueMicrotask(() => {
        request.result = db;
        if (request.onupgradeneeded) request.onupgradeneeded();
        if (request.onsuccess) request.onsuccess();
      });
      return request;
    }
  };
  const provider = loadProvider(new Map(), indexedDB);
  await assert.rejects(provider.getKeyPair('aborted-read', {
    algorithm: { name: 'ECDSA', namedCurve: 'P-256' }, privateUsages: ['sign']
  }), /simulated transaction abort|transaction aborted/);
});


test('status does not claim non-extractability when no keys are stored', async () => {
  const provider = loadProvider(new Map(), fakeIndexedDB());
  const status = await provider.status();
  assert.equal(status.storedKeys, 0);
  assert.equal(status.unsafeStoredKeys, 0);
  assert.equal(status.nonExtractable, false);
});

test('status inspects persisted keys instead of unconditionally claiming non-extractability', async () => {
  const generated = await webcrypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']
  );
  const entry = {
    id: 'legacy-extractable-key',
    algorithm: { name: 'ECDSA', namedCurve: 'P-256' },
    privateKey: generated.privateKey,
    publicJwk: await webcrypto.subtle.exportKey('jwk', generated.publicKey),
    createdAt: new Date().toISOString()
  };
  const provider = loadProvider(new Map(), fakeIndexedDB(new Map([[entry.id, entry]])));
  const status = await provider.status();
  assert.equal(status.storedKeys, 1);
  assert.equal(status.unsafeStoredKeys, 1);
  assert.equal(status.nonExtractable, false);
});


test('status and retrieval reject a non-extractable key that is not a private signing key', async () => {
  const generated = await webcrypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']
  );
  const entry = {
    id: 'wrong-key-type',
    algorithm: { name: 'ECDSA', namedCurve: 'P-256' },
    privateKey: generated.publicKey,
    publicJwk: await webcrypto.subtle.exportKey('jwk', generated.publicKey),
    createdAt: new Date().toISOString()
  };
  const provider = loadProvider(new Map(), fakeIndexedDB(new Map([[entry.id, entry]])));
  const status = await provider.status();
  assert.equal(status.unsafeStoredKeys, 1);
  assert.equal(status.nonExtractable, false);
  await assert.rejects(provider.getKeyPair(entry.id, {
    algorithm: { name: 'ECDSA', namedCurve: 'P-256' }, privateUsages: ['sign']
  }), /invalid or unsafe/);
});

test('legacy migration fails closed on cleanup error and succeeds on retry without losing the new key', async () => {
  const oldPair = await webcrypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']
  );
  const oldPrivate = await webcrypto.subtle.exportKey('jwk', oldPair.privateKey);
  const oldPublic = await webcrypto.subtle.exportKey('jwk', oldPair.publicKey);
  const storage = new Map([
    ['legacy-main', JSON.stringify({ privateJwk: oldPrivate, publicJwk: oldPublic, note: 'preserve-me' })],
    ['legacy-private', JSON.stringify(oldPrivate)]
  ]);
  let failOnce = true;
  const localStorageOverrides = {
    removeItem(key) {
      if (key === 'legacy-private' && failOnce) {
        failOnce = false;
        throw new Error('simulated storage write failure');
      }
      storage.delete(key);
    }
  };
  const idb = fakeIndexedDB();
  const provider = loadProvider(storage, idb, localStorageOverrides);
  const opts = {
    algorithm: { name: 'ECDSA', namedCurve: 'P-256' },
    privateUsages: ['sign'],
    legacy: {
      storageKey: 'legacy-main',
      privateField: 'privateJwk',
      publicField: 'publicJwk',
      privateStorageKey: 'legacy-private'
    }
  };
  await assert.rejects(provider.getKeyPair('migration-retry', opts), /Cannot remove plaintext legacy key material/);
  const persisted = await provider.status();
  assert.equal(persisted.storedKeys, 1);
  assert.equal(storage.has('legacy-private'), true);
  assert.equal(Object.hasOwn(JSON.parse(storage.get('legacy-main')), 'privateJwk'), false);

  const pair = await provider.getKeyPair('migration-retry', opts);
  assert.equal(pair.privateKey.extractable, false);
  assert.equal(storage.has('legacy-private'), false);
  assert.equal(Object.hasOwn(JSON.parse(storage.get('legacy-main')), 'privateJwk'), false);
  assert.equal(JSON.parse(storage.get('legacy-main')).note, 'preserve-me');
  const again = await provider.getKeyPair('migration-retry', opts);
  assert.equal(again.publicJwk.x, pair.publicJwk.x);
  assert.equal((await provider.status()).storedKeys, 1);
});

test('sign and verify select Ed25519 from the actual key instead of defaulting to ECDSA', async () => {
  const provider = loadProvider(new Map(), fakeIndexedDB());
  const pair = await provider.getKeyPair('ed25519-auto-algorithm', {
    algorithm: { name: 'Ed25519' },
    privateUsages: ['sign']
  });
  const payload = 'AKSI Ed25519 algorithm selection';
  const signed = await provider.sign(pair.id, payload);
  assert.equal(signed.algorithm.name, 'Ed25519');
  assert.equal(await provider.verify(payload, signed.signature, signed.publicJwk), true);
  assert.equal(await provider.verify(payload + ' altered', signed.signature, signed.publicJwk), false);
});

test('sign and verify retain ECDSA-P256 defaults when the stored key is ECDSA', async () => {
  const provider = loadProvider(new Map(), fakeIndexedDB());
  const pair = await provider.getKeyPair('ecdsa-auto-algorithm', {
    algorithm: { name: 'ECDSA', namedCurve: 'P-256' },
    privateUsages: ['sign']
  });
  const payload = 'AKSI ECDSA algorithm selection';
  const signed = await provider.sign(pair.id, payload);
  assert.equal(signed.algorithm.name, 'ECDSA');
  assert.equal(signed.algorithm.hash, 'SHA-256');
  assert.equal(await provider.verify(payload, signed.signature, signed.publicJwk), true);
});
