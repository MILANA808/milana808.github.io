/**
 * AKSI Universal LLM Router v1.2
 * Local-first; cloud inference is routed through the AKSI backend.
 * Browser-side provider API keys are not accepted or persisted.
 */
(function (global) {
  "use strict";

  var VER = "1.2.0";
  var CFG_KEY = "aksi:llm:cfg:v1";
  var HIST_KEY = "aksi:llm:hist:v1";
  var _sessionId = "";
  var RETIRED_SECRETS_KEY = "aksi:llm:secrets:v1";
  var DEFAULT_ORDER = ["ollama", "custom", "aksi_backend"];
  var BACKEND_URL = String(
    global.AKSI_BACKEND_URL || "https://aksi-backend-4v6n.onrender.com"
  ).replace(/\/$/, "");
  var DEFAULT_SYSTEM =
    "Ты АКСИ — суверенный local-first цифровой напарник. " +
    "Отвечай по делу, на языке пользователя. Не выдумывай факты. " +
    "Разделяй проверенные факты, выводы и гипотезы.";

  function clearRetiredSecrets() {
    try {
      localStorage.removeItem(RETIRED_SECRETS_KEY);
      sessionStorage.removeItem(RETIRED_SECRETS_KEY);
      localStorage.removeItem("aksi_llm_secrets_v1");
      sessionStorage.removeItem("aksi_llm_secrets_v1");
    } catch (e) {}
  }
  clearRetiredSecrets();

  function loadJSON(k, fb) {
    try {
      var v = JSON.parse(localStorage.getItem(k) || "null");
      return v == null ? fb : v;
    } catch (e) {
      return fb;
    }
  }
  function saveJSON(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  }

  function sessionId() {
    if (_sessionId) return _sessionId;
    if (global.crypto && typeof global.crypto.randomUUID === "function") {
      _sessionId = global.crypto.randomUUID();
      return _sessionId;
    }
    if (global.crypto && typeof global.crypto.getRandomValues === "function") {
      var bytes = new Uint8Array(16);
      global.crypto.getRandomValues(bytes);
      _sessionId = Array.from(bytes).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
      return _sessionId;
    }
    throw new Error("Secure random generator unavailable; cannot create a private chat session.");
  }

  function getSecret() {
    return null;
  }
  function setSecret(id, key) {
    clearRetiredSecrets();
    if (key) {
      throw new Error(
        "Browser API keys are disabled. Configure cloud provider keys in the AKSI backend secret manager."
      );
    }
    return false;
  }
  function listSecrets() {
    return [];
  }

  function cfg() {
    var stored = loadJSON(CFG_KEY, {});
    var order = Array.isArray(stored.order)
      ? stored.order.filter(function (id) {
          return DEFAULT_ORDER.indexOf(id) !== -1;
        })
      : DEFAULT_ORDER.slice();
    DEFAULT_ORDER.forEach(function (id) {
      if (order.indexOf(id) === -1) order.push(id);
    });
    return Object.assign(
      {
        order: order,
        system: DEFAULT_SYSTEM,
        temperature: 0.7,
        maxTokens: 1024,
        history: true,
        historyMax: 12,
        enabled: true,
      },
      stored,
      { order: order }
    );
  }
  function saveCfg(patch) {
    var c = Object.assign(cfg(), patch || {});
    c.order = (Array.isArray(c.order) ? c.order : DEFAULT_ORDER)
      .filter(function (id) { return DEFAULT_ORDER.indexOf(id) !== -1; });
    DEFAULT_ORDER.forEach(function (id) {
      if (c.order.indexOf(id) === -1) c.order.push(id);
    });
    saveJSON(CFG_KEY, c);
    return c;
  }

  function hist() {
    return loadJSON(HIST_KEY, []);
  }
  function pushHist(role, content) {
    var h = hist();
    h.push({ role: role, content: String(content || "").slice(0, 8000) });
    var max = cfg().historyMax || 12;
    if (h.length > max * 2) h = h.slice(-max * 2);
    saveJSON(HIST_KEY, h);
  }
  function clearHist() {
    saveJSON(HIST_KEY, []);
  }

  function catalog() {
    var c = cfg();
    var legacy = loadJSON("aksi_llm_cfg_v1", {});
    return [
      {
        id: "ollama",
        label: "Ollama (local)",
        kind: "local",
        baseURL: String(legacy.base || "http://127.0.0.1:11434").replace(/\/$/, "") + "/v1",
        model: legacy.model || "llama3.2",
        needsKey: false,
      },
      {
        id: "custom",
        label: "Custom OpenAI-compatible (local)",
        kind: "local",
        baseURL: c.customBase || "http://127.0.0.1:8080/v1",
        model: c.customModel || "local-model",
        needsKey: false,
      },
      {
        id: "aksi_backend",
        label: "AKSI Backend (cloud keys server-side)",
        kind: "gateway",
        baseURL: BACKEND_URL,
        model: "server-managed",
        needsKey: false,
      },
    ];
  }

  function findProv(id) {
    return catalog().find(function (p) {
      return p.id === id;
    });
  }

  async function fetchJSON(url, opts) {
    var res = await fetch(url, opts);
    var text = await res.text();
    var data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (e) {
      data = { raw: text };
    }
    if (!res.ok) {
      var err = new Error(
        (data && data.error && data.error.message) || (data && data.message) || res.status + " " + url
      );
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function completeLocal(p, messages, opts) {
    opts = opts || {};
    var body = {
      model: opts.model || p.model,
      messages: messages,
      temperature: opts.temperature != null ? opts.temperature : cfg().temperature,
      max_tokens: opts.maxTokens || cfg().maxTokens,
      stream: false,
    };
    var data = await fetchJSON(p.baseURL.replace(/\/$/, "") + "/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: opts.signal,
    });
    var choice = data.choices && data.choices[0];
    var msg = choice && choice.message;
    return {
      text: (msg && msg.content) || "",
      providerId: p.id,
      model: body.model,
      usage: data.usage || null,
      done: true,
    };
  }

  async function completeBackend(p, messages, opts) {
    opts = opts || {};
    var userMessage = "";
    var history = [];
    messages.forEach(function (m, index) {
      if (index === messages.length - 1 && m.role === "user") {
        userMessage = String(m.content || "");
      } else if (m.role === "user" || m.role === "assistant") {
        history.push({ role: m.role, content: String(m.content || "").slice(0, 8000) });
      }
    });
    if (!userMessage) throw new Error("Backend gateway: missing user message");
    var data = await fetchJSON(BACKEND_URL + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: userMessage,
        history: history.slice(-20),
        session_id: sessionId(),
        mode: "aksi",
      }),
      signal: opts.signal,
    });
    return {
      text: String(data.answer || ""),
      providerId: p.id,
      model: data.model || "server-managed",
      did: data.did || null,
      signature: data.signature || null,
      usage: data.usage || null,
      done: true,
    };
  }

  async function completeProvider(p, messages, opts) {
    if (p.id === "aksi_backend") return completeBackend(p, messages, opts);
    return completeLocal(p, messages, opts);
  }

  async function isAvailable(p) {
    if (p.kind === "gateway") {
      try {
        var health = await fetch(BACKEND_URL + "/health", {
          signal: AbortSignal.timeout(5000),
        });
        return health.ok;
      } catch (e) {
        return false;
      }
    }
    if (p.kind === "local") {
      try {
        var url = p.baseURL.replace(/\/$/, "") + "/models";
        var res = await fetch(url, { signal: AbortSignal.timeout(2000) });
        return res.ok || res.status === 401;
      } catch (e) {
        return false;
      }
    }
    return false;
  }

  async function complete(userText, opts) {
    opts = opts || {};
    var c = cfg();
    if (c.enabled === false && !opts.force) throw new Error("LLM выключен в настройках");
    var system = opts.system || c.system || DEFAULT_SYSTEM;
    var messages = [{ role: "system", content: system }];
    if (c.history !== false && !opts.noHistory) {
      hist().forEach(function (m) { messages.push(m); });
    }
    messages.push({ role: "user", content: String(userText) });

    var order = opts.order || c.order || DEFAULT_ORDER;
    var prefer = opts.provider;
    if (prefer && DEFAULT_ORDER.indexOf(prefer) !== -1) {
      order = [prefer].concat(order.filter(function (x) { return x !== prefer; }));
    }

    var errors = [];
    for (var i = 0; i < order.length; i++) {
      var p = findProv(order[i]);
      if (!p) continue;
      try {
        if (!(await isAvailable(p))) {
          errors.push(p.id + ": offline");
          continue;
        }
        var result = await completeProvider(p, messages, {
          model: opts.model,
          temperature: opts.temperature,
          maxTokens: opts.maxTokens,
          signal: opts.signal,
        });
        if (result && result.text) {
          if (c.history !== false && !opts.noHistory) {
            pushHist("user", userText);
            pushHist("assistant", result.text);
          }
          result.providerLabel = p.label;
          return result;
        }
        errors.push(p.id + ": empty");
      } catch (e) {
        errors.push(p.id + ": " + (e.message || e));
      }
    }
    var err = new Error("LLM: " + (errors.join(" · ") || "нет провайдеров"));
    err.errors = errors;
    throw err;
  }

  async function health() {
    var list = catalog();
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var ok = false;
      var detail = "";
      try {
        ok = await isAvailable(p);
        detail = ok ? "ready" : "unreachable";
      } catch (e) {
        detail = String(e.message || e);
      }
      out.push({
        id: p.id,
        label: p.label,
        kind: p.kind,
        ok: ok,
        detail: detail,
        hasKey: false,
      });
    }
    return out;
  }

  function mount(sel) {
    var root = typeof sel === "string" ? document.querySelector(sel) : sel;
    if (!root) return;
    var c = cfg();

    root.innerHTML =
      '<div class="card">' +
      "<h2>LLM Router · v" + VER + "</h2>" +
      '<p class="muted">Local-first. Облачные модели вызываются только через AKSI backend; ключи хранятся в секретах сервера и не попадают в браузер.</p>' +
      '<label class="muted" style="display:flex;gap:8px;align-items:center;margin:12px 0">' +
      '<input type="checkbox" id="llmROn"' + (c.enabled !== false ? " checked" : "") +
      '> Включить router</label>' +
      '<p class="muted" style="margin-bottom:6px">Провайдер</p>' +
      '<select id="llmPrefer" style="margin-bottom:8px"></select>' +
      '<p class="muted">Ollama и Custom работают локально. Для облачных xAI/OpenAI используются только серверные ключи Render. Ввод API-ключей в браузере отключён.</p>' +
      '<p class="muted" style="margin:12px 0 6px">Ollama base · model</p>' +
      '<input id="llmBase" value="" style="margin-bottom:8px">' +
      '<input id="llmModel" value="" style="margin-bottom:8px">' +
      '<p class="muted" style="margin:12px 0 6px">Custom OpenAI-compatible base · model</p>' +
      '<input id="llmCustomBase" placeholder="http://127.0.0.1:8080/v1" style="margin-bottom:8px">' +
      '<input id="llmCustomModel" placeholder="model-id" style="margin-bottom:8px">' +
      '<p class="muted" style="margin:12px 0 6px">System prompt (local providers)</p>' +
      '<textarea id="llmSystem" style="min-height:72px"></textarea>' +
      '<div class="row">' +
      '<button type="button" class="btn p" id="llmSaveCfg">Сохранить</button>' +
      '<button type="button" class="btn" id="llmTest">Тест chat</button>' +
      '<button type="button" class="btn" id="llmHealth">Health</button>' +
      '<button type="button" class="btn" id="llmClearHist">Очистить history</button>' +
      '</div>' +
      '<pre id="llmOut" class="out" style="margin-top:12px;max-height:220px">—</pre>' +
      '</div>';

    var prefer = document.getElementById("llmPrefer");
    catalog().forEach(function (p) {
      var o = document.createElement("option");
      o.value = p.id;
      o.textContent = p.label + (p.kind === "local" ? " · local" : " · gateway");
      prefer.appendChild(o);
    });
    prefer.value = (c.order && c.order[0]) || "ollama";

    var legacy = loadJSON("aksi_llm_cfg_v1", {});
    document.getElementById("llmBase").value = legacy.base || "http://127.0.0.1:11434";
    document.getElementById("llmModel").value = legacy.model || "llama3.2";
    document.getElementById("llmCustomBase").value = c.customBase || "";
    document.getElementById("llmCustomModel").value = c.customModel || "";
    document.getElementById("llmSystem").value = c.system || DEFAULT_SYSTEM;

    function show(x) {
      var el = document.getElementById("llmOut");
      if (el) el.textContent = typeof x === "string" ? x : JSON.stringify(x, null, 2);
    }

    document.getElementById("llmHealth").onclick = function () {
      show("probe…");
      health().then(show).catch(function (e) { show(String(e.message || e)); });
    };
    document.getElementById("llmSaveCfg").onclick = function () {
      var base = document.getElementById("llmBase").value.trim();
      var model = document.getElementById("llmModel").value.trim();
      saveJSON("aksi_llm_cfg_v1", { on: true, base: base, model: model });
      var order = [prefer.value].concat(DEFAULT_ORDER.filter(function (x) { return x !== prefer.value; }));
      saveCfg({
        enabled: document.getElementById("llmROn").checked,
        order: order,
        system: document.getElementById("llmSystem").value,
        customBase: document.getElementById("llmCustomBase").value.trim(),
        customModel: document.getElementById("llmCustomModel").value.trim(),
      });
      show("Конфиг сохранён · prefer=" + prefer.value);
    };
    document.getElementById("llmTest").onclick = function () {
      show("test…");
      complete("Ответь одним словом: ок", { provider: prefer.value, noHistory: true })
        .then(function (r) { show({ ok: true, provider: r.providerId, text: r.text }); })
        .catch(function (e) { show({ ok: false, error: e.message, errors: e.errors }); });
    };
    document.getElementById("llmClearHist").onclick = function () {
      clearHist();
      show("history cleared");
    };
  }

  global.AKSI_LLM = {
    version: VER,
    complete: complete,
    health: health,
    catalog: catalog,
    getSecret: getSecret,
    setSecret: setSecret,
    listSecrets: listSecrets,
    cfg: cfg,
    saveCfg: saveCfg,
    clearHist: clearHist,
    hist: hist,
    mount: mount,
    DEFAULT_SYSTEM: DEFAULT_SYSTEM,
  };
})(typeof window !== "undefined" ? window : this);
