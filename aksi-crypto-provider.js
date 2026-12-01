/* AKSI shared browser key provider v1.
 * Private CryptoKeys are non-extractable and stored only in IndexedDB.
 * No plaintext private JWK/PKCS#8 fallback is permitted.
 * Browser-held keys protect against casual storage theft, not same-origin XSS.
 */
(function (G) {
  'use strict';
  if (G.AKSICryptoProvider) return;
  var DB_NAME = 'aksi-crypto-v1';
  var STORE = 'keys';
  var dbPromise = null;
  var pending = Object.create(null);
  var cache = Object.create(null);

  function openDb() {
    if (dbPromise) return dbPromise;
    if (!G.indexedDB) return Promise.reject(new Error('IndexedDB unavailable; refusing plaintext key fallback'));
    var opening = new Promise(function (resolve, reject) {
      var settled = false;
      var req = G.indexedDB.open(DB_NAME, 1);
      function fail(error) {
        if (settled) return;
        settled = true;
        reject(error);
      }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      };
      req.onsuccess = function () {
        // A blocked request may later succeed after its caller has already
        // received an error. Do not leak an unobserved database connection.
        if (settled) { req.result.close(); return; }
        settled = true;
        resolve(req.result);
      };
      req.onerror = function () { fail(req.error || new Error('Cannot open AKSI key database')); };
      req.onblocked = function () { fail(new Error('AKSI key database upgrade blocked')); };
    });
    dbPromise = opening;
    // A transient open failure must not poison all future provider calls.
    opening.catch(function () {
      if (dbPromise === opening) dbPromise = null;
    });
    return opening;
  }
  async function getEntry(id) {
    var db = await openDb();
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, 'readonly');
      var result = null;
      var req = tx.objectStore(STORE).get(id);
      req.onsuccess = function () { result = req.result || null; };
      req.onerror = function () {
        try { tx.abort(); } catch (_) {}
      };
      // Resolve only after the transaction commits. A successful request can
      // still be followed by a transaction abort.
      tx.oncomplete = function () { resolve(result); };
      tx.onerror = function () { reject(tx.error || req.error || new Error('Cannot read AKSI key')); };
      tx.onabort = function () { reject(tx.error || req.error || new Error('AKSI key read transaction aborted')); };
    });
  }
  async function putEntryIfAbsent(entry) {
    var db = await openDb();
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, 'readwrite');
      var store = tx.objectStore(STORE);
      var selected = null;
      var req = store.get(entry.id);
      req.onsuccess = function () {
        if (req.result) {
          selected = req.result;
          return;
        }
        selected = entry;
        store.add(entry);
      };
      req.onerror = function () { try { tx.abort(); } catch (_) {} };
      tx.oncomplete = function () { resolve(selected); };
      tx.onerror = function () { reject(tx.error || new Error('Cannot store AKSI key')); };
      tx.onabort = function () { reject(tx.error || new Error('AKSI key storage aborted')); };
    });
  }
  function cleanupLegacy(legacy, publicJwk) {
    if (!legacy) return;
    try {
      if (legacy.storageKey) {
        var raw = G.localStorage.getItem(legacy.storageKey);
        if (raw) {
          var obj = JSON.parse(raw);
          if (legacy.privateField) delete obj[legacy.privateField];
          if (legacy.publicField) obj[legacy.publicField] = publicJwk;
          if (legacy.kidField) obj[legacy.kidField] = null;
          if (Object.keys(obj).length) G.localStorage.setItem(legacy.storageKey, JSON.stringify(obj));
          else G.localStorage.removeItem(legacy.storageKey);
        }
      }
      if (legacy.privateStorageKey) G.localStorage.removeItem(legacy.privateStorageKey);
      if (legacy.publicStorageKey) G.localStorage.setItem(legacy.publicStorageKey, JSON.stringify(publicJwk));
      (legacy.removeKeys || []).forEach(function (key) { G.localStorage.removeItem(key); });
    } catch (e) {
      throw new Error('Cannot remove plaintext legacy key material: ' + String(e.message || e));
    }
  }
  function importPublic(publicJwk, algorithm) {
    return G.crypto.subtle.importKey('jwk', publicJwk, algorithm, true, ['verify']);
  }
  function algorithmFromJwk(jwk, opts) {
    if (opts && opts.algorithm) return opts.algorithm;
    if (jwk && jwk.kty === 'OKP' && jwk.crv === 'Ed25519') return { name: 'Ed25519' };
    if (jwk && jwk.kty === 'EC' && jwk.crv) return { name: 'ECDSA', namedCurve: jwk.crv };
    throw new Error('Unsupported AKSI public-key algorithm');
  }
  function signingAlgorithm(algorithm, opts) {
    if (opts && opts.signAlgorithm) return opts.signAlgorithm;
    if (algorithm && algorithm.name === 'Ed25519') return { name: 'Ed25519' };
    if (algorithm && algorithm.name === 'ECDSA') return { name: 'ECDSA', hash: 'SHA-256' };
    throw new Error('Unsupported AKSI signing algorithm');
  }
  async function assertMatchingKeyPair(privateKey, publicKey, algorithm, opts) {
    var challenge = new TextEncoder().encode('AKSI keypair consistency check v1');
    var signAlg = signingAlgorithm(algorithm, opts);
    var proof = await G.crypto.subtle.sign(signAlg, privateKey, challenge);
    var matches = await G.crypto.subtle.verify(signAlg, publicKey, proof, challenge);
    if (!matches) throw new Error('Imported AKSI public and private keys do not match');
  }
  function samePublicKeyMaterial(a, b) {
    if (!a || !b || a.kty !== b.kty || a.crv !== b.crv) return false;
    var fields = a.kty === 'EC' || a.kty === 'OKP' ? ['x', 'y'] : a.kty === 'RSA' ? ['n', 'e'] : [];
    if (!fields.length) return false;
    return fields.every(function (field) {
      return (a[field] || null) === (b[field] || null);
    });
  }
  async function validateImportMaterial(privateJwk, publicJwk, opts) {
    var algorithm = opts.algorithm || algorithmFromJwk(publicJwk, opts);
    var privateKey = await G.crypto.subtle.importKey('jwk', privateJwk, algorithm, false, opts.privateUsages || ['sign']);
    var publicKey = await importPublic(publicJwk, algorithm);
    await assertMatchingKeyPair(privateKey, publicKey, algorithm, opts);
    return { privateKey: privateKey, publicKey: publicKey, algorithm: algorithm };
  }
  async function assertRequestedImportMatches(existing, publicJwk) {
    if (!samePublicKeyMaterial(existing.publicJwk, publicJwk)) {
      throw new Error('AKSI key identifier already belongs to a different public key; refusing silent import');
    }
    return existing;
  }
  async function createPair(id, opts) {
    var algorithm = opts.algorithm || { name: 'ECDSA', namedCurve: 'P-256' };
    var usages = opts.privateUsages || ['sign'];
    // WebCrypto's pair-level extractability flag is shared. Export only transiently,
    // then immediately re-import the private key as non-extractable before persistence.
    var generated = await G.crypto.subtle.generateKey(algorithm, true, ['sign', 'verify']);
    var publicJwk = await G.crypto.subtle.exportKey('jwk', generated.publicKey);
    var privateJwk = await G.crypto.subtle.exportKey('jwk', generated.privateKey);
    var privateKey = await G.crypto.subtle.importKey('jwk', privateJwk, algorithm, false, usages);
    privateJwk = null;
    var entry = {
      id: id, algorithm: algorithm, privateKey: privateKey,
      publicJwk: publicJwk, createdAt: new Date().toISOString(),
      storage: 'indexeddb-nonextractable-v1'
    };
    var stored = await putEntryIfAbsent(entry);
    if (stored !== entry) {
      // Another tab may have committed the same id first. Never overwrite its key.
      var winner = await readStoredPair(id, opts);
      if (!winner) throw new Error('AKSI key creation race: winning key could not be read');
      return winner;
    }
    cleanupLegacy(opts.legacy, publicJwk);
    return { privateKey: privateKey, publicKey: generated.publicKey, publicJwk: publicJwk, id: id, createdAt: entry.createdAt, extractable: privateKey.extractable };
  }
  function isSafeSigningKey(key) {
    return !!key && key.type === 'private' && key.extractable === false &&
      !!key.algorithm && (key.algorithm.name === 'ECDSA' || key.algorithm.name === 'Ed25519') &&
      Array.isArray(key.usages) && key.usages.indexOf('sign') !== -1;
  }
  async function readStoredPair(id, opts) {
    var entry = await getEntry(id);
    if (!entry) return null;
    var pub = await importPublic(entry.publicJwk, entry.algorithm || opts.algorithm || { name: 'ECDSA', namedCurve: 'P-256' });
    var pair = { privateKey: entry.privateKey, publicKey: pub, publicJwk: entry.publicJwk, id: id, createdAt: entry.createdAt, extractable: !!entry.privateKey.extractable };
    if (!isSafeSigningKey(entry.privateKey)) throw new Error('Stored AKSI private key is invalid or unsafe; refusing to sign');
    cleanupLegacy(opts.legacy, pair.publicJwk);
    cache[id] = pair;
    return pair;
  }
  async function getKeyPair(id, opts) {
    opts = opts || {};
    id = String(id || '').trim();
    if (!id || id.length > 160) throw new Error('Invalid AKSI key identifier');
    if (cache[id]) {
      cleanupLegacy(opts.legacy, cache[id].publicJwk);
      return cache[id];
    }
    if (pending[id]) return pending[id];
    pending[id] = (async function () {
      var existing = await readStoredPair(id, opts);
      if (existing) return existing;
      var created = await createPair(id, opts);
      cache[id] = created;
      return created;
    })();
    try { return await pending[id]; } finally { delete pending[id]; }
  }
  async function importKeyPair(id, privateJwk, publicJwk, opts) {
    opts = opts || {};
    id = String(id || '').trim();
    if (!id || id.length > 160) throw new Error('Invalid AKSI key identifier');
    // Validate the supplied material even when this id is already cached or
    // another tab is creating it. Never report a different key as imported.
    var candidate = await validateImportMaterial(privateJwk, publicJwk, opts);
    if (cache[id]) return assertRequestedImportMatches(cache[id], publicJwk);
    if (pending[id]) return assertRequestedImportMatches(await pending[id], publicJwk);
    pending[id] = (async function () {
      var existing = await readStoredPair(id, opts);
      if (existing) return assertRequestedImportMatches(existing, publicJwk);
      var entry = {
        id: id, algorithm: candidate.algorithm, privateKey: candidate.privateKey,
        publicJwk: publicJwk, createdAt: new Date().toISOString(),
        storage: 'indexeddb-nonextractable-v1'
      };
      var stored = await putEntryIfAbsent(entry);
      if (stored !== entry) {
        // A different tab may have committed this id first. Confirm identity.
        var winner = await readStoredPair(id, opts);
        if (!winner) throw new Error('AKSI key import race: winning key could not be read');
        return assertRequestedImportMatches(winner, publicJwk);
      }
      cleanupLegacy(opts.legacy, publicJwk);
      var pair = { privateKey: candidate.privateKey, publicKey: candidate.publicKey, publicJwk: publicJwk, id: id, createdAt: entry.createdAt, extractable: false };
      cache[id] = pair;
      return pair;
    })();
    try { return await pending[id]; } finally { delete pending[id]; }
  }
  async function sign(id, data, opts) {
    opts = opts || {};
    var pair = await getKeyPair(id, opts);
    var bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
    var alg = signingAlgorithm(pair.privateKey.algorithm, opts);
    var signature = await G.crypto.subtle.sign(alg, pair.privateKey, bytes);
    return { signature: signature, publicJwk: pair.publicJwk, algorithm: alg, keyId: id };
  }
  async function verify(data, signature, publicJwk, opts) {
    opts = opts || {};
    try {
      var algorithm = algorithmFromJwk(publicJwk, opts);
      var key = await G.crypto.subtle.importKey('jwk', publicJwk, algorithm, true, ['verify']);
      var bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
      return await G.crypto.subtle.verify(signingAlgorithm(key.algorithm, opts), key, signature, bytes);
    } catch (_) { return false; }
  }
  async function status() {
    var db = await openDb();
    var entries = await new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, 'readonly');
      var result = [];
      var req = tx.objectStore(STORE).getAll();
      req.onsuccess = function () { result = req.result || []; };
      req.onerror = function () { try { tx.abort(); } catch (_) {} };
      tx.oncomplete = function () { resolve(result); };
      tx.onerror = function () { reject(tx.error || req.error || new Error('Cannot inspect AKSI key storage')); };
      tx.onabort = function () { reject(tx.error || req.error || new Error('AKSI key status transaction aborted')); };
    });
    var unsafe = entries.filter(function (entry) {
      return !entry || !isSafeSigningKey(entry.privateKey);
    }).length;
    return {
      ok: true, database: DB_NAME, storage: 'IndexedDB',
      cachedKeys: Object.keys(cache).length, storedKeys: entries.length,
      unsafeStoredKeys: unsafe, nonExtractable: entries.length > 0 && unsafe === 0,
      xssBoundary: 'same-origin script execution can still invoke signing'
    };
  }
  G.AKSICryptoProvider = { version: '1.1.0', getKeyPair: getKeyPair, importKeyPair: importKeyPair, sign: sign, verify: verify, status: status };
})(typeof window !== 'undefined' ? window : globalThis);
