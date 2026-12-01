(function (root) {
  "use strict";
  var VERSION = "0.1.0";

  function canonical(value) {
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
    return "{" + Object.keys(value).sort().map(function (key) {
      return JSON.stringify(key) + ":" + canonical(value[key]);
    }).join(",") + "}";
  }
  function hex(buffer) {
    return Array.from(new Uint8Array(buffer)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }
  function createJournal(cryptoProvider) {
    var provider = cryptoProvider || (root.crypto && root.crypto.subtle ? root.crypto : null);
    if (!provider || !provider.subtle || typeof provider.subtle.digest !== "function") {
      throw new Error("Для SHA-256 журнала требуется Web Crypto API в безопасном контексте.");
    }
    var entries = [];
    async function digest(value) {
      var bytes = new TextEncoder().encode(canonical(value));
      return hex(await provider.subtle.digest("SHA-256", bytes));
    }
    return {
      version: VERSION,
      list: function () { return entries.map(function (entry) { return JSON.parse(JSON.stringify(entry)); }); },
      append: async function (payload) {
        var body = {
          sequence: entries.length + 1,
          previousHash: entries.length ? entries[entries.length - 1].hash : "GENESIS",
          payload: payload
        };
        var entry = { sequence: body.sequence, previousHash: body.previousHash, payload: payload, hash: await digest(body) };
        entries.push(entry);
        return JSON.parse(JSON.stringify(entry));
      },
      verify: async function (candidate) {
        var source = Array.isArray(candidate) ? candidate : entries;
        var previous = "GENESIS";
        for (var i = 0; i < source.length; i++) {
          var entry = source[i];
          if (!entry || entry.sequence !== i + 1 || entry.previousHash !== previous || typeof entry.hash !== "string") {
            return { valid: false, index: i, reason: "Нарушена последовательность или ссылка на предыдущую запись." };
          }
          var expected = await digest({ sequence: entry.sequence, previousHash: entry.previousHash, payload: entry.payload });
          if (expected !== entry.hash) return { valid: false, index: i, reason: "Хеш записи не совпадает с содержимым." };
          previous = entry.hash;
        }
        return { valid: true, entries: source.length, head: previous };
      },
      import: function (candidate) {
        if (!Array.isArray(candidate)) throw new Error("Журнал должен быть массивом записей.");
        entries = candidate.map(function (entry) { return JSON.parse(JSON.stringify(entry)); });
      }
    };
  }
  var api = { version: VERSION, createJournal: createJournal };
  root.AKSIMathJournal = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
