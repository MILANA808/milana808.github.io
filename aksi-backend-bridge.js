/* AKSI Backend Bridge v1.1 — explicit opt-in, no paid-provider escalation. */
(function (root) {
  "use strict";
  var VERSION = "1.1.0", DEFAULT_BASE = "https://aksi-backend-ym4b.onrender.com", _sessionId = "";
  function base() {
    var stored = "";
    try { stored = localStorage.getItem("AKSI_API") || localStorage.getItem("AKSI_BACKEND_URL") || ""; } catch (_) {}
    var raw = String(root.AKSI_BACKEND_URL || stored || DEFAULT_BASE).trim();
    if (!raw) throw new Error("AKSI backend URL is empty");
    var parsed = new URL(raw, root.location && root.location.href || "https://milana808.github.io/");
    var local = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1" || parsed.hostname === "[::1]";
    if (parsed.username || parsed.password || parsed.search || parsed.hash || (parsed.pathname && parsed.pathname !== "/")) throw new Error("AKSI backend URL must be an origin without credentials, path, query, or fragment");
    if (parsed.protocol !== "https:" && !(local && parsed.protocol === "http:")) throw new Error("AKSI backend requires HTTPS (HTTP is allowed only for localhost)");
    return parsed.origin;
  }
  async function request(path, options) {
    if (!/^\/(health|api\/chat\/status|api\/chat)$/.test(path)) throw new Error("AKSI backend path is not allowlisted");
    options = options || {};
    var controller = new AbortController(), timeout = setTimeout(function () { controller.abort(); }, 20000);
    var headers = Object.assign({}, options.headers || {});
    if (options.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
    try {
      var response = await root.fetch(base() + path, { method: options.method || "GET", headers: headers, body: options.body, cache: "no-store", credentials: "omit", redirect: "error", signal: controller.signal });
      var raw = await response.text(), data;
      try { data = raw ? JSON.parse(raw) : {}; } catch (_) { throw new Error("AKSI backend returned invalid JSON"); }
      if (!response.ok) throw new Error("AKSI backend HTTP " + response.status + (data && data.detail ? ": " + String(data.detail).slice(0, 120) : ""));
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("AKSI backend returned an invalid response");
      return data;
    } finally { clearTimeout(timeout); }
  }
  function sessionId() {
    if (_sessionId) return _sessionId;
    if (!root.crypto || typeof root.crypto.getRandomValues !== "function") throw new Error("Secure random generator unavailable; backend memory session was not created");
    var bytes = new Uint8Array(24);
    root.crypto.getRandomValues(bytes);
    _sessionId = Array.from(bytes).map(function (value) { return value.toString(16).padStart(2, "0"); }).join("");
    return _sessionId;
  }
  async function status() {
    var results = await Promise.all([request("/health"), request("/api/chat/status")]), generation = results[1];
    return { ok: results[0].status === "healthy" && ["offline", "ollama", "auto"].includes(generation.mode), base: base(), health: results[0], generation: generation };
  }
  async function chat(message, memory) {
    var backendStatus = await status(), generation = backendStatus.generation;
    if (!backendStatus.ok) return { used: false, reason: "backend_unhealthy", generation: generation };
    if (generation.mode !== "ollama" || generation.local_ollama_enabled !== true || generation.paid_api_providers_enabled === true) return { used: false, reason: "server_ollama_not_enabled", generation: generation };
    var result = await request("/api/chat", { method: "POST", body: JSON.stringify({ message: String(message || "").slice(0, 12000), mode: "aksi", memory: String(memory || "").slice(0, 8000), session_id: sessionId() }) });
    var answer = String(result.answer || "").trim();
    if (!answer || /без доступной генеративной модели|это не свободная генерация нейросети/i.test(answer)) return { used: false, reason: "ollama_not_available", generation: generation };
    return { used: true, answer: answer, model: "Ollama", did: result.did || null, signature: result.signature || null, generation: generation };
  }
  root.AKSIBackendBridge = { version: VERSION, defaultBase: DEFAULT_BASE, base: base, request: request, status: status, chat: chat };
  if (typeof module === "object" && module.exports) module.exports = root.AKSIBackendBridge;
})(typeof window !== "undefined" ? window : globalThis);
