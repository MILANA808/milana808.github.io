/* AKSI encrypted local backup — browser-only, no server storage. */
window.AksiBackup = (function () {
  var KEYS = {
    net: "AKSI_NET_V1",
    dreams: "AKSI_DREAMS_V1",
    awake: "AKSI_AWAKE_V1",
    last: "AKSI_BACKUP_LAST"
  };
  var FORMAT = "AKSI_LOCAL_BACKUP";
  var VERSION = 1;
  var ITERATIONS = 310000;
  var MAX_FILE_BYTES = 8 * 1024 * 1024;

  function parse(key, fallback) {
    try {
      var value = JSON.parse(localStorage.getItem(key) || "null");
      return value == null ? fallback : value;
    } catch (_) { return fallback; }
  }
  function collect() {
    return {
      format: FORMAT, version: VERSION, app: "AKSI",
      exported_at: new Date().toISOString(),
      net: parse(KEYS.net, []), dreams: parse(KEYS.dreams, []),
      awake: parse(KEYS.awake, null),
      memory_fallback: parse("AKSI_MEM_FALLBACK", [])
    };
  }
  function collectAsync(extra) {
    var base = collect();
    if (!window.AksiIDBBackup) return Promise.reject(new Error("Модуль резервного копирования IndexedDB не загружен"));
    return window.AksiIDBBackup.exportAll().then(function (idb) {
      base.indexeddb = idb;
      if (extra && extra.server) {
        if (!window.AksiServerBackup) throw new Error("Модуль серверного архива не загружен");
        base.server = window.AksiServerBackup.validate(extra.server);
      }
      return base;
    });
  }
  function stats() {
    var data = collect();
    return {
      net: Array.isArray(data.net) ? data.net.length : 0,
      dreams: Array.isArray(data.dreams) ? data.dreams.length : 0,
      awake: !!data.awake, last: localStorage.getItem(KEYS.last) || null
    };
  }
  function cryptoAPI() {
    if (!globalThis.crypto || !crypto.subtle || !crypto.getRandomValues) {
      throw new Error("Web Crypto недоступен. Откройте AKSI через HTTPS в современном браузере.");
    }
    return crypto;
  }
  function b64(bytes) {
    var binary = "";
    bytes.forEach(function (byte) { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }
  function unb64(value, maxLength) {
    if (typeof value !== "string" || value.length > maxLength) throw new Error("Повреждённое поле резервной копии");
    var binary;
    try { binary = atob(value); } catch (_) { throw new Error("Некорректный Base64"); }
    return Uint8Array.from(binary, function (ch) { return ch.charCodeAt(0); });
  }
  function deriveKey(passphrase, salt) {
    if (typeof passphrase !== "string" || passphrase.length < 12) {
      throw new Error("Пароль должен содержать не менее 12 символов");
    }
    var api = cryptoAPI();
    return api.subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"])
      .then(function (material) {
        return api.subtle.deriveKey(
          { name: "PBKDF2", salt: salt, iterations: ITERATIONS, hash: "SHA-256" },
          material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]
        );
      });
  }
  function exportEncrypted(passphrase, extra) {
    if (typeof passphrase !== "string" || passphrase.length < 12) throw new Error("Пароль должен содержать не менее 12 символов");
    var api = cryptoAPI();
    var salt = api.getRandomValues(new Uint8Array(16));
    var iv = api.getRandomValues(new Uint8Array(12));
    return collectAsync(extra).then(function (data) {
      var payload = JSON.stringify(data);
      return deriveKey(passphrase, salt).then(function (key) {
        return api.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, new TextEncoder().encode(payload));
      });
    }).then(function (ciphertext) {
      var serialized = JSON.stringify({
        format: FORMAT, version: VERSION, kdf: "PBKDF2-SHA256",
        iterations: ITERATIONS, cipher: "AES-256-GCM",
        salt: b64(salt), iv: b64(iv), ciphertext: b64(new Uint8Array(ciphertext))
      }, null, 2);
      if (new TextEncoder().encode(serialized).length > MAX_FILE_BYTES) throw new Error("Зашифрованный архив превышает лимит 8 МБ");
      return serialized;
    });
  }
  function validatePayload(data) {
    if (!data || typeof data !== "object" || data.format !== FORMAT || data.version !== VERSION ||
        !Array.isArray(data.net) || !Array.isArray(data.dreams)) {
      throw new Error("Формат содержимого резервной копии не поддерживается");
    }
    if (data.net.length > 10000 || data.dreams.length > 10000 || (data.memory_fallback !== undefined && (!Array.isArray(data.memory_fallback) || data.memory_fallback.length > 500))) throw new Error("Слишком много записей или некорректная резервная история");
    if (data.exported_at && (typeof data.exported_at !== "string" || isNaN(Date.parse(data.exported_at)))) {
      throw new Error("Некорректная дата резервной копии");
    }
    if (data.indexeddb !== undefined) {
      if (!window.AksiIDBBackup) throw new Error("Модуль IndexedDB не загружен");
      window.AksiIDBBackup.validate(data.indexeddb);
    }
    if (data.server !== undefined) {
      if (!window.AksiServerBackup) throw new Error("Модуль серверного архива не загружен");
      window.AksiServerBackup.validate(data.server);
    }
    return data;
  }
  function importEncrypted(serialized, passphrase, mode, serverOptions) {
    if (typeof serialized !== "string" || new TextEncoder().encode(serialized).length > MAX_FILE_BYTES) {
      return Promise.reject(new Error("Файл пуст или превышает лимит 8 МБ"));
    }
    var envelope;
    try { envelope = JSON.parse(serialized); } catch (_) {
      return Promise.reject(new Error("Файл не является корректным JSON"));
    }
    if (!envelope || envelope.format !== FORMAT || envelope.version !== VERSION ||
        envelope.kdf !== "PBKDF2-SHA256" || envelope.iterations !== ITERATIONS ||
        envelope.cipher !== "AES-256-GCM") {
      return Promise.reject(new Error("Неизвестный формат или версия шифрования"));
    }
    var salt, iv, ciphertext;
    try {
      salt = unb64(envelope.salt, 128); iv = unb64(envelope.iv, 128);
      ciphertext = unb64(envelope.ciphertext, MAX_FILE_BYTES * 2);
      if (salt.length !== 16 || iv.length !== 12 || ciphertext.length < 16) throw new Error("Некорректные размеры");
    } catch (error) { return Promise.reject(error); }
    return deriveKey(passphrase, salt).then(function (key) {
      return cryptoAPI().subtle.decrypt({ name: "AES-GCM", iv: iv }, key, ciphertext);
    }).catch(function () {
      throw new Error("Не удалось расшифровать файл: неверный пароль или повреждение");
    }).then(function (plain) {
      var data;
      try { data = validatePayload(JSON.parse(new TextDecoder().decode(plain))); }
      catch (error) { throw error instanceof Error ? error : new Error("Некорректные данные"); }
      var selectedMode = mode || "replace";
      var restore = data.indexeddb && window.AksiIDBBackup
        ? window.AksiIDBBackup.restoreAll(data.indexeddb, selectedMode)
        : Promise.resolve();
      return restore.then(function () { apply(data, selectedMode); return stats(); }).then(function (result) {
        if (!data.server) return result;
        if (!serverOptions || !window.AksiServerBackup) {
          result.server_restore = { ok: false, skipped: true, reason: "Для серверных данных нужны backend URL и учётные данные" };
          return result;
        }
        return window.AksiServerBackup.restoreServer(data.server, Object.assign({}, serverOptions, { mode: selectedMode })).then(function (serverResult) {
          result.server_restore = { ok: true, result: serverResult }; return result;
        }).catch(function (error) {
          result.server_restore = { ok: false, error: String(error && error.message || error) }; return result;
        });
      });
    });
  }
  function apply(data, mode) {
    data = validatePayload(data);
    var nextNet = data.net, nextDreams = data.dreams;
    if (mode === "merge") {
      var net = parse(KEYS.net, []), dreams = parse(KEYS.dreams, []);
      var netIds = new Set(net.filter(function (x) { return x && x.id; }).map(function (x) { return String(x.id); }));
      var dreamIds = new Set(dreams.filter(function (x) { return x && x.id; }).map(function (x) { return String(x.id); }));
      nextNet = net.concat(data.net.filter(function (x) { if (!x || !x.id || netIds.has(String(x.id))) return false; netIds.add(String(x.id)); return true; }));
      nextDreams = dreams.concat(data.dreams.filter(function (x) { if (!x || !x.id || dreamIds.has(String(x.id))) return false; dreamIds.add(String(x.id)); return true; }));
    } else if (mode !== "replace") {
      throw new Error("Неизвестный режим восстановления");
    }
    // Validate and prepare all values before mutating storage.
    var writes = [
      [KEYS.net, JSON.stringify(nextNet)],
      [KEYS.dreams, JSON.stringify(nextDreams)]
    ];
    if (data.awake !== null && data.awake !== undefined) writes.push([KEYS.awake, JSON.stringify(data.awake)]);
    if (Array.isArray(data.memory_fallback)) {
      var fallback = data.memory_fallback;
      if (mode === "merge") {
        var existingFallback = parse("AKSI_MEM_FALLBACK", []);
        var seenFallback = new Set(existingFallback.map(function (x) { return JSON.stringify([x && x.role, x && x.content, x && x.ts]); }));
        fallback = existingFallback.concat(fallback.filter(function (x) { var key = JSON.stringify([x && x.role, x && x.content, x && x.ts]); if (seenFallback.has(key)) return false; seenFallback.add(key); return true; }));
      }
      writes.push(["AKSI_MEM_FALLBACK", JSON.stringify(fallback)]);
    }
    // Authentication tokens are deliberately never exported or restored.
    // Ignore any legacy "session" field in older archives.
    var previous = writes.map(function (entry) { return [entry[0], localStorage.getItem(entry[0])]; });
    try { writes.forEach(function (entry) { localStorage.setItem(entry[0], entry[1]); }); }
    catch (error) {
      previous.forEach(function (entry) {
        try { if (entry[1] === null) localStorage.removeItem(entry[0]); else localStorage.setItem(entry[0], entry[1]); } catch (_) {}
      });
      throw new Error("Не удалось записать данные. Изменения отменены.");
    }
    return stats();
  }
  function download(passphrase, extra) {
    return exportEncrypted(passphrase, extra).then(function (serialized) {
      var blob = new Blob([serialized], { type: "application/json" });
      var url = URL.createObjectURL(blob), link = document.createElement("a");
      link.href = url;
      link.download = "aksi-encrypted-backup-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      localStorage.setItem(KEYS.last, new Date().toISOString());
      return stats();
    });
  }
  return { KEYS: KEYS, collect: collect, collectAsync: collectAsync, stats: stats, download: download, exportEncrypted: exportEncrypted, importEncrypted: importEncrypted, apply: apply };
})();