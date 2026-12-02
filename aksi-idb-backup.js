/* Safe export/restore for the two documented AKSI IndexedDB databases.
 * Never opens a database unless it is already present: this avoids creating empty DBs.
 * IndexedDB databases are restored one transaction per database (not globally atomic).
 */
(function (g) {
  "use strict";
  var DEFINITIONS = [
    { name: "aksi_chats_v1", stores: ["chats", "messages"] },
    { name: "aksi_memory_db", stores: ["messages", "meta"] }
  ];
  var MAX_RECORDS = 50000;
  function listExisting() {
    if (!g.indexedDB || typeof g.indexedDB.databases !== "function") {
      throw new Error("Браузер не позволяет безопасно перечислить существующие IndexedDB. Экспорт истории остановлен без создания баз.");
    }
    return g.indexedDB.databases().then(function (rows) {
      var names = new Set((rows || []).map(function (x) { return x && x.name; }));
      return DEFINITIONS.filter(function (d) { return names.has(d.name); });
    });
  }
  function readDatabase(definition) {
    return new Promise(function (resolve, reject) {
      var request = g.indexedDB.open(definition.name);
      request.onerror = function () { reject(request.error || new Error("Не удалось открыть " + definition.name)); };
      request.onsuccess = function () {
        var db = request.result;
        try {
          var present = definition.stores.filter(function (s) { return db.objectStoreNames.contains(s); });
          var result = { name: definition.name, stores: {} };
          if (!present.length) { db.close(); resolve(result); return; }
          var tx = db.transaction(present, "readonly"), pending = present.length, failed = false;
          present.forEach(function (store) {
            var req = tx.objectStore(store).getAll();
            req.onsuccess = function () {
              result.stores[store] = req.result || [];
              if (--pending === 0 && !failed) { db.close(); resolve(result); }
            };
            req.onerror = function () {
              if (!failed) { failed = true; db.close(); reject(req.error || new Error("Ошибка чтения " + store)); }
            };
          });
          tx.onerror = function () { if (!failed) { failed = true; db.close(); reject(tx.error || new Error("Ошибка транзакции")); } };
        } catch (error) { db.close(); reject(error); }
      };
    });
  }
  function exportAll() {
    return listExisting().then(function (defs) {
      return Promise.all(defs.map(readDatabase));
    }).then(function (databases) {
      var total = 0;
      databases.forEach(function (db) {
        Object.keys(db.stores).forEach(function (name) { total += db.stores[name].length; });
      });
      if (total > MAX_RECORDS) throw new Error("В IndexedDB слишком много записей для одного архива (лимит 50 000).");
      return { databases: databases, records: total };
    });
  }
  function validate(data) {
    if (!data || !Array.isArray(data.databases)) throw new Error("Некорректный блок IndexedDB в архиве");
    var total = 0, seenDatabases = new Set(), allowed = new Map(DEFINITIONS.map(function (d) { return [d.name, new Set(d.stores)]; }));
    data.databases.forEach(function (db) {
      if (!db || !allowed.has(db.name) || seenDatabases.has(db.name) || !db.stores || typeof db.stores !== "object" || Array.isArray(db.stores)) {
        throw new Error("В архиве обнаружена неизвестная или повторяющаяся база данных");
      }
      seenDatabases.add(db.name);
      Object.keys(db.stores).forEach(function (store) {
        if (!allowed.get(db.name).has(store) || !Array.isArray(db.stores[store])) throw new Error("Недопустимое хранилище IndexedDB");
        total += db.stores[store].length;
        if (db.stores[store].length > MAX_RECORDS) throw new Error("Слишком много записей в IndexedDB");
        db.stores[store].forEach(function (row) {
          if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("Некорректная запись IndexedDB");
          if (db.name === "aksi_chats_v1" && store === "chats" && (typeof row.id !== "string" || !row.id)) throw new Error("У диалога отсутствует идентификатор");
          if (db.name === "aksi_chats_v1" && store === "messages" && (typeof row.chatId !== "string" || !row.chatId)) throw new Error("У сообщения отсутствует идентификатор диалога");
          if (db.name === "aksi_memory_db" && store === "meta" && (typeof row.key !== "string" || !row.key)) throw new Error("У метаданных отсутствует ключ");
          if (db.name === "aksi_memory_db" && store === "messages" && (typeof row.role !== "string" || typeof row.content !== "string")) throw new Error("Некорректная запись истории памяти");
          JSON.stringify(row);
        });
      });
    });
    if (total > MAX_RECORDS) throw new Error("Архив превышает лимит 50 000 записей IndexedDB");
    return data;
  }
  function restoreDatabase(payload, mode) {
    return new Promise(function (resolve, reject) {
      var request = g.indexedDB.open(payload.name);
      request.onupgradeneeded = function () {
        var db = request.result;
        if (payload.name === "aksi_chats_v1") {
          if (!db.objectStoreNames.contains("chats")) {
            var chats = db.createObjectStore("chats", { keyPath: "id" });
            chats.createIndex("updated", "updated", { unique: false });
          }
          if (!db.objectStoreNames.contains("messages")) {
            var chatMessages = db.createObjectStore("messages", { keyPath: "id", autoIncrement: true });
            chatMessages.createIndex("chatId", "chatId", { unique: false });
          }
        } else if (payload.name === "aksi_memory_db") {
          if (!db.objectStoreNames.contains("messages")) {
            var memoryMessages = db.createObjectStore("messages", { keyPath: "id", autoIncrement: true });
            memoryMessages.createIndex("ts", "ts", { unique: false });
            memoryMessages.createIndex("role", "role", { unique: false });
          }
          if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
        }
      };
      request.onerror = function () { reject(request.error || new Error("Не удалось открыть " + payload.name)); };
      request.onsuccess = function () {
        var db = request.result, stores = Object.keys(payload.stores);
        if (!stores.length) { db.close(); resolve(); return; }
        try {
          stores = stores.filter(function (s) { return db.objectStoreNames.contains(s); });
          if (!stores.length) { db.close(); resolve(); return; }
          var tx = db.transaction(stores, "readwrite");
          stores.forEach(function (name) {
            var os = tx.objectStore(name), incoming = payload.stores[name];
            if (mode === "replace") os.clear();
            if (mode === "merge") {
              var keyPath = os.keyPath;
              if (typeof keyPath !== "string") throw new Error("Неподдерживаемый ключ хранилища " + name);
              var existingReq = os.getAll();
              existingReq.onsuccess = function () {
                var seen = new Set((existingReq.result || []).map(function (r) { return String(r[keyPath]); }));
                incoming.forEach(function (row) {
                  var key = row[keyPath];
                  if (key === undefined || !seen.has(String(key))) { os.put(row); if (key !== undefined) seen.add(String(key)); }
                });
              };
            } else {
              incoming.forEach(function (row) { os.put(row); });
            }
          });
          tx.oncomplete = function () { db.close(); resolve(); };
          tx.onerror = function () { db.close(); reject(tx.error || new Error("Ошибка восстановления " + payload.name)); };
          tx.onabort = function () { db.close(); reject(tx.error || new Error("Восстановление отменено")); };
        } catch (error) { try { db.close(); } catch (_) {} reject(error); }
      };
    });
  }
  function restoreAll(data, mode) {
    validate(data);
    if (mode !== "replace" && mode !== "merge") return Promise.reject(new Error("Неизвестный режим восстановления"));
    return data.databases.reduce(function (chain, db) {
      return chain.then(function () { return restoreDatabase(db, mode); });
    }, Promise.resolve());
  }
  g.AksiIDBBackup = { exportAll: exportAll, restoreAll: restoreAll, validate: validate };
})(typeof window !== "undefined" ? window : globalThis);
