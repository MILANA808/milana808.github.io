/**
 * AKSI Memory — durable conversation store (IndexedDB)
 * "Infinite" within browser quota; auto-prunes only if quota exceeded.
 */
(function (g) {
  "use strict";
  var DB_NAME = "aksi_memory_db";
  var DB_VER = 1;
  var STORE = "messages";
  var META = "meta";

  function openDB() {
    return new Promise(function (resolve, reject) {
      if (!g.indexedDB) {
        reject(new Error("no indexedDB"));
        return;
      }
      var req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          var os = db.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
          os.createIndex("ts", "ts", { unique: false });
          os.createIndex("role", "role", { unique: false });
        }
        if (!db.objectStoreNames.contains(META)) {
          db.createObjectStore(META, { keyPath: "key" });
        }
      };
      req.onsuccess = function () {
        resolve(req.result);
      };
      req.onerror = function () {
        reject(req.error);
      };
    });
  }

  function txDone(tx) {
    return new Promise(function (resolve, reject) {
      tx.oncomplete = function () {
        resolve();
      };
      tx.onerror = function () {
        reject(tx.error);
      };
      tx.onabort = function () {
        reject(tx.error || new Error("abort"));
      };
    });
  }

  async function addMessage(role, content, extra) {
    var db = await openDB();
    var tx = db.transaction(STORE, "readwrite");
    var os = tx.objectStore(STORE);
    var row = {
      role: role,
      content: String(content || "").slice(0, 50000),
      ts: Date.now(),
      extra: extra || null,
    };
    os.add(row);
    await txDone(tx);
    db.close();
    return row;
  }

  async function getAll(limit) {
    var db = await openDB();
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, "readonly");
      var os = tx.objectStore(STORE);
      var req = os.getAll();
      req.onsuccess = function () {
        var rows = req.result || [];
        rows.sort(function (a, b) {
          return a.ts - b.ts;
        });
        if (limit && rows.length > limit) rows = rows.slice(-limit);
        db.close();
        resolve(rows);
      };
      req.onerror = function () {
        db.close();
        reject(req.error);
      };
    });
  }

  async function count() {
    var db = await openDB();
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, "readonly");
      var req = tx.objectStore(STORE).count();
      req.onsuccess = function () {
        db.close();
        resolve(req.result || 0);
      };
      req.onerror = function () {
        db.close();
        reject(req.error);
      };
    });
  }

  async function clear() {
    var db = await openDB();
    var tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).clear();
    await txDone(tx);
    db.close();
  }

  /** Context string for the model / brain */
  async function contextBlock(maxMsgs, maxChars) {
    maxMsgs = maxMsgs || 40;
    maxChars = maxChars || 12000;
    var rows = await getAll(maxMsgs);
    var lines = [];
    var total = 0;
    for (var i = rows.length - 1; i >= 0; i--) {
      var line = (rows[i].role === "user" ? "User: " : "AKSI: ") + rows[i].content;
      if (total + line.length > maxChars) break;
      lines.unshift(line);
      total += line.length;
    }
    return lines.join("\n");
  }

  // Privacy boundary: conversation memory is never downgraded to plaintext localStorage.
  // If IndexedDB is unavailable, operations fail explicitly instead of silently storing content
  // in a less protected origin-wide key/value store.

  async function remember(role, content, extra) {
    try {
      return await addMessage(role, content, extra);
    } catch (e) {
      throw new Error("Локальная память недоступна: IndexedDB не поддерживается или заблокирован. Данные не записаны в localStorage.");
    }
  }

  async function history(limit) {
    try {
      return await getAll(limit || 200);
    } catch (e) {
      throw new Error("История памяти недоступна: IndexedDB не поддерживается или заблокирован.");
    }
  }

  g.AksiMemory = {
    remember: remember,
    history: history,
    count: async function () {
      try { return await count(); }
      catch (e) { throw new Error("Счётчик локальной памяти недоступен: IndexedDB не поддерживается или заблокирован."); }
    },
    clear: async function () {
      try { await clear(); }
      catch (e) { throw new Error("Очистка локальной памяти недоступна: IndexedDB не поддерживается или заблокирован."); }
    },
    contextBlock: async function (m, c) {
      try { return await contextBlock(m, c); }
      catch (e) { throw new Error("Контекст локальной памяти недоступен: IndexedDB не поддерживается или заблокирован."); }
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
