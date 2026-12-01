/**
 * AKSI secure envelope v1
 * Classical P-256 ECDH/ECDSA; persistent local ML-KEM identity is disabled pending a protected key vault
 * © AKSI · aksilove@internet.ru · Proprietary
 */
(function (global) {
  "use strict";
  var VER = "1.1.0-pq-experimental";
  var DB = "aksi_pq_vault_v1";
  var STORE = "keys";
  var LS_PUB = "aksi:pq:pubpack:v1";
  var LS_LEDGER = "aksi_proof_ledger_v1";
  var noble = null;
  var pqSign = null;
  var pqReady = false;
  var identity = null;

  function b64(buf) {
    var u = buf instanceof ArrayBuffer ? new Uint8Array(buf) : buf;
    var s = "";
    for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return btoa(s);
  }
  function unb64(s) {
    var bin = atob(s);
    var u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  function concat() {
    var parts = [], n = 0, i;
    for (i = 0; i < arguments.length; i++) {
      var p = arguments[i] instanceof Uint8Array ? arguments[i] : new Uint8Array(arguments[i]);
      parts.push(p); n += p.length;
    }
    var out = new Uint8Array(n), o = 0;
    for (i = 0; i < parts.length; i++) { out.set(parts[i], o); o += parts[i].length; }
    return out;
  }
  function utf8(s) { return new TextEncoder().encode(String(s)); }
  function fromUtf8(u) { return new TextDecoder().decode(u); }
  async function sha256(data) {
    var buf = data instanceof Uint8Array ? data : utf8(data);
    return new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
  }
  function hex(u) {
    return Array.from(u).map(function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
  }
  async function fingerprint(pubRaw) {
    return hex((await sha256(pubRaw)).slice(0, 16));
  }

  function lastLedgerHash() {
    try {
      var a = JSON.parse(localStorage.getItem(LS_LEDGER) || "[]");
      if (a.length) return a[a.length - 1].hash || "GENESIS";
    } catch (e) {}
    return "GENESIS";
  }
  function appendLedger(kind, payload) {
    try {
      var chain = JSON.parse(localStorage.getItem(LS_LEDGER) || "[]");
      if (!Array.isArray(chain)) chain = [];
      var prev = chain.length ? chain[chain.length - 1].hash : "GENESIS";
      var body = { i: chain.length, ts: Date.now(), kind: kind, payload: String(payload).slice(0, 400), prev: prev };
      var h = 0x811c9dc5, s = JSON.stringify(body), i;
      for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
      body.hash = ("00000000" + (h >>> 0).toString(16)).slice(-8);
      chain.push(body);
      localStorage.setItem(LS_LEDGER, JSON.stringify(chain.slice(-200)));
      return body;
    } catch (e) { return null; }
  }

  async function resonanceSeal(eqs, hint) {
    var prev = lastLedgerHash();
    var material = "AKSI-RES|v1|" + String(eqs == null ? "0.55" : eqs) + "|" + String(hint || "").slice(0, 64) + "|" + prev;
    return sha256(material);
  }

  function idb() {
    return new Promise(function (resolve, reject) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
      r.onsuccess = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
    });
  }
  async function idbGet(key) {
    var db = await idb();
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, "readonly");
      var q = tx.objectStore(STORE).get(key);
      q.onsuccess = function () { resolve(q.result); };
      q.onerror = function () { reject(q.error); };
    });
  }
  async function idbSet(key, val) {
    var db = await idb();
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(val, key);
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error); };
    });
  }

  async function genClassical() {
    var kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    var signKp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    // Export only transiently to re-import private keys as non-extractable CryptoKeys.
    kp = { privateKey: await crypto.subtle.importKey("jwk", await crypto.subtle.exportKey("jwk", kp.privateKey), { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]), publicKey: kp.publicKey };
    signKp = { privateKey: await crypto.subtle.importKey("jwk", await crypto.subtle.exportKey("jwk", signKp.privateKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]), publicKey: signKp.publicKey };
    return { ecdh: kp, ecdsa: signKp };
  }
  async function exportPub(key, type) {
    var fmt = type === "ecdsa" ? "spki" : "raw";
    return new Uint8Array(await crypto.subtle.exportKey(fmt, key));
  }
  async function importEcdhPub(raw) {
    return crypto.subtle.importKey("raw", raw, { name: "ECDH", namedCurve: "P-256" }, true, []);
  }
  async function importEcdsaPub(spki) {
    return crypto.subtle.importKey("spki", spki, { name: "ECDSA", namedCurve: "P-256" }, true, ["verify"]);
  }
  async function ecdhShared(priv, pubRaw) {
    var pub = await importEcdhPub(pubRaw);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: pub }, priv, 256));
  }
  async function deriveAesKey(shared, salt, info) {
    var base = await crypto.subtle.importKey("raw", shared, "HKDF", false, ["deriveKey"]);
    return crypto.subtle.deriveKey(
      { name: "HKDF", hash: "SHA-256", salt: salt, info: utf8(info || "AKSI-HQ1") },
      base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]
    );
  }
  async function aesEncrypt(key, plain, aad) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: aad }, key, plain);
    return { iv: iv, ct: new Uint8Array(ct) };
  }
  async function aesDecrypt(key, iv, ct, aad) {
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv, additionalData: aad }, key, ct));
  }
  async function signBytes(ecdsaPriv, data) {
    return new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, ecdsaPriv, data));
  }
  async function verifyBytes(ecdsaPubSpki, data, sig) {
    var pub = await importEcdsaPub(ecdsaPubSpki);
    return crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub, sig, data);
  }

  async function loadNoble() {
    if (pqReady) return true;
    if (global.AKSI_PQ_DISABLE_NOBLE) return false;
    try {
      // Pin the reviewed API surface exactly; no floating "latest" dependency.
      var modules = await Promise.all([
        import("https://cdn.jsdelivr.net/npm/@noble/post-quantum@0.7.1/hybrid.js/+esm"),
        import("https://cdn.jsdelivr.net/npm/@noble/post-quantum@0.7.1/ml-dsa.js/+esm")
      ]);
      noble = modules[0];
      pqSign = modules[1];
      if (!noble.ml_kem768_p256 || !pqSign.ml_dsa65) throw new Error("Pinned PQ exports unavailable");
      pqReady = true; return true;
    } catch (e1) {
      noble = null; pqSign = null; pqReady = false; return false;
    }
  }
  function kemApi() {
    return noble && noble.ml_kem768_p256 ? noble.ml_kem768_p256 : null;
  }
  async function pqKeygen() {
    if (!(await loadNoble())) return null;
    try {
      var keys = kemApi().keygen();
      return { publicKey: keys.publicKey, secretKey: keys.secretKey };
    } catch (e) { return null; }
  }
  async function pqEncapsulate(pubKey) {
    if (!(await loadNoble())) return null;
    try {
      var r = kemApi().encapsulate(pubKey);
      return { cipherText: r.cipherText, sharedSecret: r.sharedSecret };
    } catch (e) { return null; }
  }
  async function pqDecapsulate(cipherText, secretKey) {
    if (!(await loadNoble())) return null;
    try { return kemApi().decapsulate(cipherText, secretKey); } catch (e) { return null; }
  }

  // Executable primitive self-test. This tests the actual loaded package, not just source strings.
  async function selfTestPrimitives() {
    if (!(await loadNoble())) return { ok: false, stage: "load", error: "Noble PQ modules unavailable" };
    try {
      var kemKeys = await pqKeygen();
      if (!kemKeys) throw new Error("hybrid KEM keygen failed");
      var enc = await pqEncapsulate(kemKeys.publicKey);
      if (!enc || !enc.cipherText || !enc.sharedSecret) throw new Error("hybrid KEM encapsulation failed");
      var dec = await pqDecapsulate(enc.cipherText, kemKeys.secretKey);
      if (!dec) throw new Error("hybrid KEM decapsulation failed");
      var a = enc.sharedSecret instanceof Uint8Array ? enc.sharedSecret : new Uint8Array(enc.sharedSecret);
      var b = dec instanceof Uint8Array ? dec : new Uint8Array(dec);
      if (a.length !== b.length || a.some(function (v, i) { return v !== b[i]; }))
        throw new Error("hybrid KEM shared secrets differ");
      var sigKeys = pqSign.ml_dsa65.keygen();
      var msg = utf8("AKSI-PQ-SELFTEST-v1");
      var sig = pqSign.ml_dsa65.sign(msg, sigKeys.secretKey);
      if (!pqSign.ml_dsa65.verify(sig, msg, sigKeys.publicKey))
        throw new Error("ML-DSA-65 valid signature rejected");
      var altered = utf8("AKSI-PQ-SELFTEST-v1-tampered");
      if (pqSign.ml_dsa65.verify(sig, altered, sigKeys.publicKey))
        throw new Error("ML-DSA-65 accepted altered message");
      return {
        ok: true, profile: "MLKEM768-P256 + ML-DSA-65",
        kemSecretMatch: true, signatureValid: true, tamperRejected: true
      };
    } catch (e) {
      return { ok: false, stage: "primitive-test", error: String(e && e.message || e) };
    }
  }

  // Session-only identity: private PQ seed remains in memory and is deliberately
  // not written to IndexedDB/localStorage until the encrypted vault is implemented.
  async function createPqSessionIdentity() {
    var me = await ensureIdentity();
    if (!(await loadNoble())) throw new Error("Pinned PQ library could not be loaded");
    var kemKeys = await pqKeygen();
    var sigKeys = pqSign.ml_dsa65.keygen();
    if (!kemKeys || !kemKeys.publicKey || !kemKeys.secretKey || !sigKeys || !sigKeys.publicKey || !sigKeys.secretKey)
      throw new Error("PQ key generation failed");
    me.pq = {
      kemPublicKey: kemKeys.publicKey,
      kemSecretKey: kemKeys.secretKey,
      signaturePublicKey: sigKeys.publicKey,
      signatureSecretKey: sigKeys.secretKey,
      createdAt: Date.now()
    };
    return {
      kemPublicKey: b64(kemKeys.publicKey),
      signaturePublicKey: b64(sigKeys.publicKey),
      profile: "AKSI-PQ-SESSION-0.1",
      persistent: false
    };
  }
  async function signPqSession(data) {
    var me = await ensureIdentity();
    if (!me.pq || !pqSign) throw new Error("PQ session identity is not initialized");
    return new Uint8Array(pqSign.ml_dsa65.sign(data instanceof Uint8Array ? data : utf8(data), me.pq.signatureSecretKey));
  }
  async function verifyPqSession(data, signature, publicKey) {
    if (!(await loadNoble())) throw new Error("Pinned PQ library could not be loaded");
    return pqSign.ml_dsa65.verify(signature, data instanceof Uint8Array ? data : utf8(data), publicKey);
  }

  async function ensureIdentity() {
    if (identity) return identity;
    var stored = await idbGet("identity");
    if (stored && stored.ecdhPrivateKey && stored.ecdsaPrivateKey) {
      identity = {
        ecdh: { privateKey: stored.ecdhPrivateKey, publicKey: stored.ecdhPublicKey },
        ecdsa: { privateKey: stored.ecdsaPrivateKey, publicKey: stored.ecdsaPublicKey },
        ecdhPubRaw: unb64(stored.ecdhPubRawB64),
        ecdsaPubSpki: unb64(stored.ecdsaPubSpkiB64),
        did: stored.did, pq: null, createdAt: stored.createdAt,
      };
      // Clear any stale legacy PQ advertisement from the public profile.
      try {
        localStorage.setItem(LS_PUB, JSON.stringify({
          did: stored.did, alg: "AKSI-HQ1",
          ecdhPub: stored.ecdhPubRawB64, ecdsaPub: stored.ecdsaPubSpkiB64,
          pqPub: null, pqAlg: null, createdAt: stored.createdAt,
        }));
      } catch (e) {}
      return identity;
    }
    var legacy = stored && stored.ecdhPrivJwk ? stored : null;
    var cl;
    if (legacy) {
      cl = {
        ecdh: {
          privateKey: await crypto.subtle.importKey("jwk", legacy.ecdhPrivJwk, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]),
          publicKey: await crypto.subtle.importKey("jwk", legacy.ecdhPubJwk, { name: "ECDH", namedCurve: "P-256" }, true, []),
        },
        ecdsa: {
          privateKey: await crypto.subtle.importKey("jwk", legacy.ecdsaPrivJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]),
          publicKey: await crypto.subtle.importKey("jwk", legacy.ecdsaPubJwk, { name: "ECDSA", namedCurve: "P-256" }, true, ["verify"]),
        },
      };
    } else {
      cl = await genClassical();
    }
    var ecdhPubRaw = legacy ? unb64(legacy.ecdhPubRawB64) : await exportPub(cl.ecdh.publicKey, "ecdh");
    var ecdsaPubSpki = legacy ? unb64(legacy.ecdsaPubSpkiB64) : await exportPub(cl.ecdsa.publicKey, "ecdsa");
    var fp = await fingerprint(ecdhPubRaw);
    var did = legacy && legacy.did ? legacy.did : "did:aksi:classical:" + fp;
    // PQ secret keys were previously stored as plaintext base64 in IndexedDB.
    // Disable persistence of that secret until an authenticated encrypted vault exists.
    var createdAt = legacy && legacy.createdAt ? legacy.createdAt : Date.now();
    var pack = {
      ecdhPrivateKey: cl.ecdh.privateKey,
      ecdhPublicKey: cl.ecdh.publicKey,
      ecdsaPrivateKey: cl.ecdsa.privateKey,
      ecdsaPublicKey: cl.ecdsa.publicKey,
      ecdhPubRawB64: b64(ecdhPubRaw),
      ecdsaPubSpkiB64: b64(ecdsaPubSpki),
      did: did, pq: null, createdAt: createdAt, ver: VER,
    };
    await idbSet("identity", pack);
    var pubPack = {
      did: did, alg: "AKSI-HQ1",
      ecdhPub: pack.ecdhPubRawB64, ecdsaPub: pack.ecdsaPubSpkiB64,
      pqPub: null, pqAlg: null, createdAt: createdAt,
    };
    try { localStorage.setItem(LS_PUB, JSON.stringify(pubPack)); } catch (e) {}
    identity = { ecdh: cl.ecdh, ecdsa: cl.ecdsa, ecdhPubRaw: ecdhPubRaw, ecdsaPubSpki: ecdsaPubSpki, did: did, pq: null, createdAt: createdAt };
    appendLedger("classical-identity", did);
    return identity;
  }

  function publicPack() {
    try { return JSON.parse(localStorage.getItem(LS_PUB) || "null"); } catch (e) { return null; }
  }

  async function seal(plaintext, recipientPubPack, opts) {
    opts = opts || {};
    var me = await ensureIdentity();
    var text = String(plaintext);
    var eqs = opts.eqs != null ? opts.eqs : 0.55;
    var hint = opts.hint || text.slice(0, 24);
    if (!recipientPubPack || !recipientPubPack.ecdhPub) throw new Error("Нужен public pack получателя");
    var theirEcdh = unb64(recipientPubPack.ecdhPub);
    var eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    var ephPubRaw = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
    var sharedCl = await ecdhShared(eph.privateKey, theirEcdh);
    var pqCtB64 = null, sharedPq = null;
    if (recipientPubPack.pqPub) {
      var enc = await pqEncapsulate(unb64(recipientPubPack.pqPub));
      if (!enc || !enc.cipherText || !enc.sharedSecret) throw new Error("Получатель объявляет ML-KEM, но PQ-инкапсуляция недоступна. Отказ от незаметного перехода на классическое шифрование.");
      var encapsulatedSecret = enc.sharedSecret instanceof Uint8Array ? enc.sharedSecret : new Uint8Array(enc.sharedSecret);
      if (!enc.cipherText.length || !encapsulatedSecret.length) throw new Error("ML-KEM вернул пустой ciphertext или shared secret; отказ от небезопасного продолжения.");
      pqCtB64 = b64(enc.cipherText);
      sharedPq = encapsulatedSecret;
    }
    var mixed = sharedPq ? concat(sharedCl, sharedPq) : sharedCl;
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var aesKey = await deriveAesKey(mixed, salt, "AKSI-HQ1-seal");
    var aad = await resonanceSeal(eqs, hint);
    var encR = await aesEncrypt(aesKey, utf8(text), aad);
    var header = { v: 1, alg: "AKSI-HQ1", pq: Boolean(pqCtB64), from: me.did, to: recipientPubPack.did || null, eqs: eqs, hint: hint, ts: Date.now() };
    var headerBytes = utf8(JSON.stringify(header));
    var sig = await signBytes(me.ecdsa.privateKey, concat(headerBytes, encR.ct));
    var envelope = {
      type: "aksi-envelope", header: header,
      ephPub: b64(ephPubRaw), salt: b64(salt), iv: b64(encR.iv), ct: b64(encR.ct),
      aad: b64(aad), pqCt: pqCtB64, sig: b64(sig), fromEcdsa: b64(me.ecdsaPubSpki),
    };
    appendLedger("envelope-seal", header.from + "→" + (header.to || "?") + "·" + hex(aad).slice(0, 12));
    return envelope;
  }

  async function open(envelope, opts) {
    opts = opts || {};
    var me = await ensureIdentity();
    if (!envelope || envelope.type !== "aksi-envelope") throw new Error("не AKSI envelope");
    var header = envelope.header;
    var aad = unb64(envelope.aad);
    if (opts.strictResonance) {
      var expect = await resonanceSeal(opts.eqs != null ? opts.eqs : header.eqs, header.hint);
      var ok = expect.length === aad.length;
      for (var i = 0; i < expect.length; i++) ok = ok && expect[i] === aad[i];
      if (!ok) throw new Error("Resonance Seal mismatch");
    }
    var headerBytes = utf8(JSON.stringify(header));
    var ct = unb64(envelope.ct);
    var sigOk = await verifyBytes(unb64(envelope.fromEcdsa), concat(headerBytes, ct), unb64(envelope.sig));
    if (!sigOk) throw new Error("Подпись ECDSA неверна");
    var sharedCl = await ecdhShared(me.ecdh.privateKey, unb64(envelope.ephPub));
    if (envelope.pqCt && (!me.pq || !me.pq.secretKeyB64)) {
      throw new Error("Это сообщение использует ML-KEM, но постоянный PQ-ключ в этой версии отключён. Расшифровка невозможна без защищённого хранилища PQ-ключей.");
    }
    var sharedPq = null;
    if (envelope.pqCt) {
      var ss = await pqDecapsulate(unb64(envelope.pqCt), unb64(me.pq.secretKeyB64));
      if (!ss) throw new Error("Не удалось восстановить ML-KEM shared secret; сообщение не будет расшифровано в классическом режиме.");
      sharedPq = ss instanceof Uint8Array ? ss : new Uint8Array(ss);
      if (!sharedPq.length) throw new Error("ML-KEM вернул пустой shared secret; расшифровка остановлена.");
    }
    var mixed = sharedPq ? concat(sharedCl, sharedPq) : sharedCl;
    var aesKey = await deriveAesKey(mixed, unb64(envelope.salt), "AKSI-HQ1-seal");
    var pt = await aesDecrypt(aesKey, unb64(envelope.iv), ct, aad);
    appendLedger("envelope-open", header.from + "·ok");
    return { text: fromUtf8(pt), header: header, hybrid: Boolean(envelope.pqCt && sharedPq), verified: true };
  }

  async function status() {
    var me = await ensureIdentity();
    var hasPq = Boolean(me.pq && me.pq.kemPublicKey && me.pq.signaturePublicKey);
    return {
      version: VER, did: me.did,
      classical: "P-256 ECDH + ECDSA + AES-256-GCM + HKDF",
      postQuantum: hasPq ? "session-only ML-KEM-768 + P-256 hybrid KEM and ML-DSA-65 identity" : "message PQ mode disabled pending encrypted persistent vault and authenticated key directory",
      pqKeys: hasPq, noble: Boolean(pqReady), pqPersistent: false, publicPack: publicPack(),
      mission: "E2E · Classical ECDH/ECDSA · server sees ciphertext only; PQ mode disabled",
    };
  }

  function mount(sel) {
    var root = typeof sel === "string" ? document.querySelector(sel) : sel;
    if (!root) return;
    root.innerHTML =
      '<div class="card"><h2>AKSI secure envelope · classical mode</h2>' +
      '<p class="muted">ECDH P-256 + ECDSA P-256 + AES-256-GCM. Persistent ML-KEM identity is disabled until a protected PQ key vault exists; this interface does not claim post-quantum security.</p>' +
      '<pre id="pqSt" class="out" style="max-height:160px">…</pre>' +
      '<div class="row"><button type="button" class="btn p" id="pqBoot">Идентичность</button>' +
      '<button type="button" class="btn" id="pqExport">Экспорт pub</button>' +
      '<button type="button" class="btn" id="pqImport">Импорт pub</button></div>' +
      '<textarea id="pqPeer" placeholder="public pack получателя JSON" style="margin-top:10px;min-height:72px"></textarea>' +
      '<textarea id="pqMsg" placeholder="Текст для seal…" style="margin-top:8px;min-height:56px"></textarea>' +
      '<div class="row"><button type="button" class="btn p" id="pqSeal">Seal (шифр)</button>' +
      '<button type="button" class="btn" id="pqOpen">Open</button></div>' +
      '<textarea id="pqEnv" placeholder="envelope JSON" style="margin-top:10px;min-height:100px"></textarea></div>';
    function show(x) {
      var el = document.getElementById("pqSt");
      if (el) el.textContent = typeof x === "string" ? x : JSON.stringify(x, null, 2);
    }
    document.getElementById("pqBoot").onclick = function () {
      show("…"); status().then(show).catch(function (e) { show(String(e.message || e)); });
    };
    document.getElementById("pqExport").onclick = function () {
      ensureIdentity().then(function () {
        var p = publicPack();
        document.getElementById("pqEnv").value = JSON.stringify(p, null, 2);
        show(p);
        try { if (navigator.clipboard) navigator.clipboard.writeText(JSON.stringify(p)); } catch (e) {}
      });
    };
    document.getElementById("pqImport").onclick = function () {
      try {
        var j = JSON.parse(document.getElementById("pqPeer").value || document.getElementById("pqEnv").value);
        document.getElementById("pqPeer").value = JSON.stringify(j, null, 2);
        show({ imported: j.did || "ok" });
      } catch (e) { show("JSON error: " + e.message); }
    };
    document.getElementById("pqSeal").onclick = function () {
      var peer;
      try { peer = JSON.parse(document.getElementById("pqPeer").value || "{}"); }
      catch (e) { return show("peer JSON invalid"); }
      seal(document.getElementById("pqMsg").value || "", peer, { eqs: 0.55 })
        .then(function (env) {
          document.getElementById("pqEnv").value = JSON.stringify(env, null, 2);
          show({ sealed: true, alg: env.header.alg, pq: env.header.pq });
        }).catch(function (e) { show(String(e.message || e)); });
    };
    document.getElementById("pqOpen").onclick = function () {
      var env;
      try { env = JSON.parse(document.getElementById("pqEnv").value || "{}"); }
      catch (e) { return show("envelope JSON invalid"); }
      open(env).then(function (r) {
        document.getElementById("pqMsg").value = r.text;
        show({ opened: true, hybrid: r.hybrid, from: r.header.from });
      }).catch(function (e) { show(String(e.message || e)); });
    };
    status().then(show).catch(function (e) { show(String(e.message || e)); });
  }

  global.AKSI_PQ = {
    version: VER, ensureIdentity: ensureIdentity, publicPack: publicPack,
    seal: seal, open: open, status: status, resonanceSeal: resonanceSeal,
    loadNoble: loadNoble, selfTestPrimitives: selfTestPrimitives, createPqSessionIdentity: createPqSessionIdentity,
    signPqSession: signPqSession, verifyPqSession: verifyPqSession, mount: mount,
  };
})(typeof window !== "undefined" ? window : this);
