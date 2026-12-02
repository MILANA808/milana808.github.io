/* Optional backend backup adapter. Credentials are used only for the current request
 * and are never persisted or serialized into the encrypted archive.
 */
(function (g) {
  "use strict";
  var FORMAT = "AKSI_SERVER_BACKUP";
  var VERSION = 1;
  function baseUrl(value) {
    var u;
    try { u = new URL(String(value || "").trim()); }
    catch (_) { throw new Error("Укажите корректный URL backend"); }
    var local = u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.hostname === "[::1]";
    if ((u.protocol !== "https:" && !(local && u.protocol === "http:")) || u.username || u.password || u.search || u.hash) {
      throw new Error("Backend должен использовать HTTPS (HTTP разрешён только для localhost)");
    }
    return u.href.replace(/\/$/, "");
  }
  function request(base, path, options) {
    options = options || {};
    return fetch(base + path, {
      method: options.method || "GET",
      headers: options.headers || { Accept: "application/json" },
      body: options.body,
      credentials: "omit",
      cache: "no-store",
      redirect: "error"
    }).then(function (response) {
      return response.text().then(function (raw) {
        var data;
        try { data = raw ? JSON.parse(raw) : {}; } catch (_) { throw new Error("Backend вернул некорректный JSON (HTTP " + response.status + ")"); }
        if (!response.ok) {
          var detail = data && (data.detail || data.error);
          throw new Error(String(detail || ("HTTP " + response.status)).slice(0, 300));
        }
        return data;
      });
    });
  }
  function login(base, username, password) {
    if (!String(username || "").trim() || !String(password || "")) return Promise.reject(new Error("Для серверных задач нужен backend handle и пароль"));
    return request(base, "/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ username: String(username).trim(), password: String(password) })
    }).then(function (data) {
      if (!data || !data.ok || typeof data.token !== "string" || data.token.length < 20) throw new Error("Backend не выдал действующую сессию");
      return data.token;
    });
  }
  function sensitiveKey(key) {
    return /^(owner_id|_started_epoch|session_id|.*token.*|.*secret.*|.*password.*|.*authorization.*|.*cookie.*|api_key|.*credential.*)$/i.test(key);
  }
  function sanitize(value) {
    if (Array.isArray(value)) return value.map(sanitize);
    if (!value || typeof value !== "object") return value;
    var out = {};
    Object.keys(value).forEach(function (key) {
      if (!sensitiveKey(key)) out[key] = sanitize(value[key]);
    });
    return out;
  }
  function containsSensitive(value) {
    if (Array.isArray(value)) return value.some(containsSensitive);
    if (!value || typeof value !== "object") return false;
    return Object.keys(value).some(function (key) { return sensitiveKey(key) || containsSensitive(value[key]); });
  }
  function validSessionId(value) {
    return typeof value === "string" && /^[A-Za-z0-9_.:-]{32,128}$/.test(value.trim());
  }
  function exportServer(options) {
    options = options || {};
    if (options.sessionId && !validSessionId(options.sessionId)) return Promise.reject(new Error("session_id должен содержать 32–128 допустимых символов"));
    var base;
    try { base = baseUrl(options.baseUrl); } catch (error) { return Promise.reject(error); }
    return login(base, options.username, options.password).then(function (token) {
      return request(base, "/api/core/tasks/backup/export", {
        headers: { Accept: "application/json", Authorization: "Bearer " + token }
      }).then(function (tasks) {
        if (!tasks || tasks.format !== "AKSI_TASK_BACKUP" || tasks.version !== 1 || !Array.isArray(tasks.tasks)) {
          throw new Error("Backend вернул неизвестный формат архива задач");
        }
        var result = { format: FORMAT, version: VERSION, tasks: { format: tasks.format, version: tasks.version, tasks: sanitize(tasks.tasks) } };
        if (options.sessionId) {
          if (!validSessionId(options.sessionId)) throw new Error("session_id должен содержать 32–128 допустимых символов");
          return request(base, "/api/chat/history/backup/export", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ session_id: options.sessionId.trim() })
          }).then(function (dialogue) {
            if (!dialogue || dialogue.format !== "AKSI_DIALOGUE_BACKUP" || dialogue.version !== 1 || !Array.isArray(dialogue.messages)) {
              throw new Error("Backend вернул неизвестный формат истории диалога");
            }
            // The session ID is a bearer secret. Keep only the messages in the archive.
            result.dialogue = { format: dialogue.format, version: dialogue.version, messages: dialogue.messages };
            return result;
          });
        }
        return result;
      }).finally(function () { token = ""; });
    });
  }
  function validate(data) {
    if (!data || data.format !== FORMAT || data.version !== VERSION ||
        !data.tasks || data.tasks.format !== "AKSI_TASK_BACKUP" || data.tasks.version !== 1 ||
        !Array.isArray(data.tasks.tasks) || data.tasks.tasks.length > 500) {
      throw new Error("Некорректный блок серверных задач");
    }
    if (containsSensitive(data)) throw new Error("Серверный архив содержит секрет или внутренний идентификатор; экспортируйте его заново");
    var ids = new Set();
    data.tasks.tasks.forEach(function (task) {
      if (!task || typeof task !== "object" || typeof task.id !== "string" || !/^aksi-task-[0-9a-f]{16}$/.test(task.id) || ids.has(task.id) ||
          typeof task.goal !== "string" || task.goal.length < 3 || task.goal.length > 10000 ||
          typeof task.created_at !== "string" || typeof task.updated_at !== "string" ||
          !["CREATED","PLANNING","RESEARCHING","ANALYZING","VERIFYING","RUNNING","COMPLETED","FAILED","STOPPED","NEEDS_PERMISSION","RECOVERABLE"].includes(task.status)) {
        throw new Error("В серверном архиве найдена некорректная или повторяющаяся задача");
      }
      ids.add(task.id);
      if (Object.prototype.hasOwnProperty.call(task, "owner_id") || Object.prototype.hasOwnProperty.call(task, "_started_epoch")) throw new Error("Серверный архив содержит внутренний идентификатор владельца или runtime-состояние");
    });
    if (data.dialogue !== undefined) {
      if (!data.dialogue || data.dialogue.format !== "AKSI_DIALOGUE_BACKUP" ||
          data.dialogue.version !== 1 || !Array.isArray(data.dialogue.messages) ||
          data.dialogue.messages.length > 200 || Object.prototype.hasOwnProperty.call(data.dialogue, "session_id")) {
        throw new Error("Некорректный блок серверной истории");
      }
      data.dialogue.messages.forEach(function (message) {
        if (!message || typeof message !== "object" || !["user","assistant"].includes(message.role) ||
            typeof message.content !== "string" || !message.content || message.content.length > 100000 ||
            typeof message.ts !== "string" || !Number.isFinite(Date.parse(message.ts))) {
          throw new Error("В серверном архиве найдена некорректная запись диалога");
        }
      });
    }
    return data;
  }
  function mergeMessages(existing, incoming) {
    var map = new Map();
    (existing || []).concat(incoming || []).forEach(function (item) {
      var key = JSON.stringify([item.role, item.content, item.ts]);
      if (!map.has(key)) map.set(key, item);
    });
    return Array.from(map.values()).sort(function (a, b) { return Date.parse(a.ts) - Date.parse(b.ts); }).slice(-200);
  }
  function restoreServer(data, options) {
    options = options || {};
    try { validate(data); } catch (error) { return Promise.reject(error); }
    if (data.dialogue && !validSessionId(options.sessionId)) return Promise.reject(new Error("Для восстановления истории диалога укажите целевой session_id (32–128 символов)"));
    var base;
    try { base = baseUrl(options.baseUrl); } catch (error) { return Promise.reject(error); }
    return login(base, options.username, options.password).then(function (token) {
      return request(base, "/api/core/tasks/backup/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token, Accept: "application/json" },
        body: JSON.stringify(data.tasks)
      }).then(function (taskResult) {
        token = "";
        if (!data.dialogue) return { tasks: taskResult, dialogue: null };
        var targetMessages = Promise.resolve([]);
        if (options.mode === "merge") {
          targetMessages = request(base, "/api/chat/history/backup/export", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ session_id: options.sessionId.trim() })
          }).then(function (current) {
            if (!current || current.format !== "AKSI_DIALOGUE_BACKUP" || current.version !== 1 || !Array.isArray(current.messages)) throw new Error("Backend вернул некорректную текущую историю");
            return current.messages;
          });
        }
        return targetMessages.then(function (currentMessages) {
          var messages = options.mode === "merge" ? mergeMessages(currentMessages, data.dialogue.messages) : data.dialogue.messages;
          return request(base, "/api/chat/history/backup/restore", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              format: data.dialogue.format, version: data.dialogue.version,
              session_id: options.sessionId.trim(), messages: messages
            })
          });
        }).then(function (dialogueResult) {
          return { tasks: taskResult, dialogue: dialogueResult };
        });
      }).finally(function () { token = ""; });
    });
  }
  g.AksiServerBackup = { exportServer: exportServer, restoreServer: restoreServer, validate: validate };
})(typeof window !== "undefined" ? window : globalThis);
