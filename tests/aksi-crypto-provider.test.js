const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto, createHash } = require('node:crypto');

const source = fs.readFileSync('aksi-crypto-provider.js', 'utf8');

const testStrictVerifier = {
  async verify(message, signature, publicKey) {
    try {
      if (!(message instanceof Uint8Array) || !(signature instanceof Uint8Array) || !(publicKey instanceof Uint8Array)) return false;
      if (signature.length !== 64 || publicKey.length !== 32) return false;
      const key = await webcrypto.subtle.importKey('raw', publicKey, { name: 'Ed25519' }, false, ['verify']);
      return await webcrypto.subtle.verify({ name: 'Ed25519' }, key, signature, message);
    } catch {
      return false;
    }
  }
};

function fakeIndexedDB() {
  const records = new Map();
  const names = new Set();
  const db = {
    objectStoreNames: { contains: (name) => names.has(name) },
    createObjectStore(name) { names.add(name); return {}; },
    transaction(_name, mode) {
      const tx = { mode, error: null };
      tx.objectStore = () => ({
        get(id) {
          const req = {};
          queueMicrotask(() => { req.result = records.get(id) || null; if (req.onsuccess) req.onsuccess(); });
          return req;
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

function loadProvider(storage, indexedDB) {
  const sandbox = {
    crypto: webcrypto, indexedDB, TextEncoder, Promise, Date, Object, Array, String, Error,
    JSON, Math, setTimeout, clearTimeout,
    localStorage: {
      getItem: (key) => storage.has(key) ? storage.get(key) : null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: (key) => storage.delete(key)
    }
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
  const files = ['aksi-link.js', 'aksi-seal.js', 'aksi-capsule.js', 'aksi-trust.js', 'permit/aksi-permit.js', 'mandate/aksi-mandate.js'];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    assert.match(text, /sharedKeyPair/, file + ' must use the shared provider');
    assert.doesNotMatch(text, /localStorage\.setItem\([^\n]*(?:privJwk|privateKey|privateKeyJwk|priv\s*:\s*privJ|privJwk)/i, file + ' must not persist private key material');
  }
  const seal = fs.readFileSync('aksi-seal.js', 'utf8');
  assert.doesNotMatch(seal, /PQ SEALED|Post-Quantum Hybrid/);
});


test('VAI receipts use the shared non-extractable signer and distinguish signature integrity from signer trust', () => {
  const vai = fs.readFileSync('aksi-vai-receipts.js', 'utf8');
  assert.match(vai, /AKSICryptoProvider\.getKeyPair/);
  assert.match(vai, /storage:'non-extractable IndexedDB CryptoKey'/);
  assert.match(vai, /const signerTrusted=!!expected&&!!signerFingerprint&&expected===signerFingerprint/);
  assert.match(vai, /const valid=hashValid&&signatureValid===true&&\(!expected\|\|signerTrusted\)/);
  assert.doesNotMatch(vai, /exportKey\(['"]jwk['"],\s*keyPair\.privateKey/);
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
  assert.match(pq, /classical mode/);
  assert.match(pq, /Persistent ML-KEM identity is disabled/);
  assert.match(pq, /Отказ от незаметного перехода на классическое шифрование/);
  assert.match(pq, /!enc\.cipherText\.length \|\| !encapsulatedSecret\.length/);
  assert.match(pq, /!sharedPq\.length/);
  assert.match(pq, /постоянный PQ-ключ в этой версии отключён/);

  const attestation = JSON.parse(fs.readFileSync('ATTESTATION-WORLD.json', 'utf8'));
  assert.match(attestation.pq.note, /NOT a post-quantum/i);
  assert.doesNotMatch(attestation.banner, /POST-QUANTUM HYBRID SEALED/i);

  const world = fs.readFileSync('product/WORLD.md', 'utf8');
  assert.match(world, /not post-quantum/i);
  assert.doesNotMatch(world, /Post-quantum \*\*hybrid\*\*/i);

  const cryptoPage = fs.readFileSync('crypto/index.html', 'utf8');
  assert.match(cryptoPage, /Persistent local PQ identity disabled/);
  assert.doesNotMatch(cryptoPage, /ML-KEM-768 hybrid|optional ML-KEM|optional PQ|Hybrid secrets/i);
  const legacyAiCopy = fs.readFileSync('aksi-ai.js', 'utf8');
  assert.match(legacyAiCopy, /ML-KEM is not implemented in the default runtime/);
  assert.doesNotMatch(legacyAiCopy, /опционально ML-KEM/i);

  const selfArch = fs.readFileSync('aksi-self-arch.js', 'utf8');
  assert.match(selfArch, /Постоянная локальная ML-KEM identity отключена/);
  assert.doesNotMatch(selfArch, /Optional ML-KEM-768/);

  const app = fs.readFileSync('lang/app.aksi', 'utf8');
  assert.match(app, /post_quantum: false/);
  assert.match(app, /non-standard hash commitment; not post-quantum cryptography/);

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

function loadReceipt(strictVerifier = testStrictVerifier) {
  const receiptSource = fs.readFileSync('aksi-receipt.js', 'utf8');
  const sandbox = { crypto: webcrypto, TextEncoder, Uint8Array, Array, Object, String, Number, Math, Date, JSON, Error, Promise };
  if (strictVerifier) sandbox.AKSIED25519Strict = strictVerifier;
  sandbox.self = sandbox;
  vm.runInNewContext(receiptSource, sandbox, { filename: 'aksi-receipt.js' });
  return sandbox.AKSI_RECEIPT;
}

test('Ed25519 RFC 8032 Test 1 known-answer vector verifies exactly', async () => {
  const publicHex = 'd75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a';
  const signatureHex = 'e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b';
  const publicKey = await webcrypto.subtle.importKey('raw', Buffer.from(publicHex, 'hex'), { name: 'Ed25519' }, false, ['verify']);
  assert.equal(await webcrypto.subtle.verify({ name: 'Ed25519' }, publicKey, Buffer.from(signatureHex, 'hex'), new Uint8Array()), true);
  const changed = Buffer.from(signatureHex, 'hex');
  changed[0] ^= 1;
  assert.equal(await webcrypto.subtle.verify({ name: 'Ed25519' }, publicKey, changed, new Uint8Array()), false);
});

test('Decision Receipt fails closed when strict verifier is unavailable', async () => {
  const receiptApi = loadReceipt(null);
  const pair = await receiptApi.generateKeyPair();
  const record = await receiptApi.seal({ query: 'strict verifier missing', final_answer: 'must fail closed' }, pair.privateKey, pair.pubHex);
  const result = await receiptApi.verify(record);
  assert.equal(result.ok, false);
  assert.equal(result.signature_valid, false);
  assert.equal(result.reason, 'strict verifier unavailable');
});

test('Decision Receipt keeps private key non-extractable and separates signature validity from signer trust', async () => {
  const receiptApi = loadReceipt();
  const pair = await receiptApi.generateKeyPair();
  assert.equal(pair.privateKey.extractable, false);
  assert.equal(Object.hasOwn(pair, 'privHex'), false);
  const record = await receiptApi.seal({ query: 'AKSI security test', final_answer: 'known answer', decision: 'ALLOWED' }, pair.privateKey, pair.pubHex);

  const selfContained = await receiptApi.verify(record);
  assert.equal(selfContained.ok, true);
  assert.equal(selfContained.signature_valid, true);
  assert.equal(selfContained.signer_trusted, false);
  assert.equal(selfContained.trust_status, 'untrusted');

  const pinned = await receiptApi.verify(record, null, selfContained.signer_fingerprint);
  assert.equal(pinned.ok, true);
  assert.equal(pinned.signer_trusted, true);
  assert.equal(pinned.trust_status, 'trusted');

  const wrongPin = await receiptApi.verify(record, null, '00'.repeat(32));
  assert.equal(wrongPin.ok, false);
  assert.equal(wrongPin.signature_valid, true);
  assert.equal(wrongPin.signer_trusted, false);
  assert.equal(wrongPin.reason, 'signer fingerprint mismatch');

  const altered = { ...record, final_answer: 'tampered answer' };
  const tampered = await receiptApi.verify(altered, null, selfContained.signer_fingerprint);
  assert.equal(tampered.ok, false);
});

test('Decision Receipt chain reports whether its signer is independently trusted', async () => {
  const receiptApi = loadReceipt();
  const pair = await receiptApi.generateKeyPair();
  const first = await receiptApi.seal({ query: 'first', final_answer: 'one' }, pair.privateKey, pair.pubHex);
  const second = await receiptApi.seal({
    query: 'second', final_answer: 'two',
    prev_receipt_hash: await receiptApi.receiptHash(first)
  }, pair.privateKey, pair.pubHex);
  const unpinned = await receiptApi.verifyChain([first, second]);
  assert.equal(unpinned.ok, true);
  assert.equal(unpinned.signer_trusted, false);
  const pinned = await receiptApi.verifyChain([first, second], unpinned.signer_fingerprints[0]);
  assert.equal(pinned.ok, true);
  assert.equal(pinned.signer_trusted, true);
});

function loadVai(storage, indexedDB, strictVerifier = testStrictVerifier) {
  const providerSource = fs.readFileSync('aksi-crypto-provider.js', 'utf8');
  const vaiSource = fs.readFileSync('aksi-vai-receipts.js', 'utf8');
  const sandbox = {
    crypto: webcrypto, indexedDB, TextEncoder, Uint8Array, Array, Object, String, Number,
    Math, Date, JSON, Error, Promise, btoa, atob,
    CustomEvent: class CustomEvent { constructor(type, init) { this.type = type; this.detail = init && init.detail; } },
    dispatchEvent: () => true,
    localStorage: {
      getItem: (key) => storage.has(key) ? storage.get(key) : null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: (key) => storage.delete(key)
    }
  };
  if (strictVerifier) sandbox.AKSIED25519Strict = strictVerifier;
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  vm.runInNewContext(providerSource, sandbox, { filename: 'aksi-crypto-provider.js' });
  vm.runInNewContext(vaiSource, sandbox, { filename: 'aksi-vai-receipts.js' });
  return { api: sandbox.AKSIVAI, sandbox };
}

test('AKSI-VAI uses a persistent non-extractable Ed25519 key and distinguishes signer trust', async () => {
  const db = fakeIndexedDB();
  const firstRuntime = loadVai(new Map(), db);
  const record = await firstRuntime.api.create({ intent: 'test intent', result: 'test result' });
  const signer = firstRuntime.api.signer();
  assert.equal(signer.status, 'ready');
  assert.match(signer.fingerprint, /^[0-9a-f]{64}$/);
  const pair = await firstRuntime.sandbox.AKSICryptoProvider.getKeyPair('aksi-vai-receipts-ed25519-v1', {
    algorithm: { name: 'Ed25519' }, privateUsages: ['sign']
  });
  assert.equal(pair.privateKey.extractable, false);

  const unpinned = await firstRuntime.api.verify(record);
  assert.equal(unpinned.valid, true);
  assert.equal(unpinned.signature_valid, true);
  assert.equal(unpinned.signer_trusted, false);

  const pinned = await firstRuntime.api.verify(record, undefined, signer.fingerprint);
  assert.equal(pinned.valid, true);
  assert.equal(pinned.signer_trusted, true);

  const wrongPin = await firstRuntime.api.verify(record, undefined, '00'.repeat(32));
  assert.equal(wrongPin.valid, false);
  assert.equal(wrongPin.signature_valid, true);
  assert.equal(wrongPin.signer_trusted, false);

  const tampered = { ...record, result_hash: '00'.repeat(32) };
  assert.equal((await firstRuntime.api.verify(tampered)).valid, false);

  const secondRuntime = loadVai(new Map(), db);
  await secondRuntime.api.create({ intent: 'reload test', result: 'stable key' });
  assert.equal(secondRuntime.api.signer().fingerprint, signer.fingerprint);
});

test('AKSI-VAI chain verifier reports trust separately from hash/signature validity', async () => {
  const runtime = loadVai(new Map(), fakeIndexedDB());
  await runtime.api.create({ intent: 'first', result: 'one' });
  await runtime.api.create({ intent: 'second', result: 'two' });
  const signer = runtime.api.signer();
  const unpinned = await runtime.api.verifyChain();
  assert.equal(unpinned.valid, true);
  assert.equal(unpinned.signer_trusted, false);
  const pinned = await runtime.api.verifyChain(signer.fingerprint);
  assert.equal(pinned.valid, true);
  assert.equal(pinned.signer_trusted, true);
});
