"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
function createBridge(mode = "offline", answer = "Ответ от локальной модели.", healthStatus = "healthy") {
  const local = new Map(), calls = [];
  const sandbox = { URL, Uint8Array, Array, String, Object, JSON, Error, AbortController, setTimeout, clearTimeout,
    crypto: { getRandomValues(bytes) { bytes.fill(7); return bytes; } }, location: { href: "https://milana808.github.io/" },
    localStorage: { getItem: key => local.get(key) || null, setItem: (key, value) => local.set(key, String(value)) },
    fetch: async (url, options = {}) => {
      calls.push({ url: String(url), options });
      let data;
      if (String(url).endsWith("/health")) data = { status: healthStatus };
      else if (String(url).endsWith("/api/chat/status")) data = { mode, paid_api_providers_enabled: mode === "auto", local_ollama_enabled: mode === "ollama", free_of_paid_api_dependencies: mode !== "auto", model_generation_configured: mode !== "offline" };
      else data = { answer, did: "did:aksi:test", signature: "test-signature" };
      return { ok: true, status: 200, text: async () => JSON.stringify(data) };
    }
  };
  sandbox.window = sandbox;
  vm.runInNewContext(fs.readFileSync("aksi-backend-bridge.js", "utf8"), sandbox, { filename: "aksi-backend-bridge.js" });
  return { bridge: sandbox.AKSIBackendBridge, calls, local };
}
test("defaults to the canonical AKSI backend", () => { const { bridge } = createBridge(); assert.equal(bridge.base(), "https://aksi-backend-ym4b.onrender.com"); });
test("rejects insecure and credential-bearing backend origins", () => {
  const { bridge, local } = createBridge(); local.set("AKSI_API", "http://example.com");
  assert.throws(() => bridge.base(), /HTTPS/); local.set("AKSI_API", "https://user:pass@example.com");
  assert.throws(() => bridge.base(), /without credentials/);
});
test("backend status reports health and inference configuration without secrets", async () => {
  const { bridge, calls } = createBridge("offline"); const status = await bridge.status();
  assert.equal(status.ok, true); assert.equal(status.health.status, "healthy"); assert.equal(status.generation.mode, "offline");
  assert.equal(status.generation.paid_api_providers_enabled, false);
  assert.deepEqual(calls.map(x => new URL(x.url).pathname), ["/health", "/api/chat/status"]);
});
test("unhealthy backend is not used for chat", async () => {
  const { bridge, calls } = createBridge("ollama", "Ответ", "degraded"); const result = await bridge.chat("private query", "");
  assert.equal(result.used, false); assert.equal(result.reason, "backend_unhealthy");
  assert.equal(calls.some(x => new URL(x.url).pathname === "/api/chat"), false);
});
test("offline mode never sends chat content to the backend", async () => {
  const { bridge, calls } = createBridge("offline"); const result = await bridge.chat("private user query", "private memory");
  assert.equal(result.used, false); assert.equal(result.reason, "server_ollama_not_enabled");
  assert.equal(calls.some(x => new URL(x.url).pathname === "/api/chat"), false);
});
test("paid auto mode is rejected even when configured", async () => {
  const { bridge, calls } = createBridge("auto"); const result = await bridge.chat("private user query", "");
  assert.equal(result.used, false); assert.equal(result.generation.paid_api_providers_enabled, true);
  assert.equal(calls.some(x => new URL(x.url).pathname === "/api/chat"), false);
});
test("explicit local Ollama mode sends a bounded, isolated session request", async () => {
  const { bridge, calls } = createBridge("ollama"); const result = await bridge.chat("hello", "user notes");
  assert.equal(result.used, true); assert.equal(result.answer, "Ответ от локальной модели."); assert.equal(result.did, "did:aksi:test"); assert.equal(result.signature, "test-signature");
  const post = calls.find(x => new URL(x.url).pathname === "/api/chat"); assert.ok(post);
  assert.equal(post.options.credentials, "omit"); const body = JSON.parse(post.options.body);
  assert.equal(body.message, "hello"); assert.equal(body.memory, "user notes"); assert.match(body.session_id, /^[0-9a-f]{48}$/);
  assert.equal(post.options.method, "POST");
});
test("local Ollama fallback is not misrepresented as a generated answer", async () => {
  const { bridge } = createBridge("ollama", "Сейчас AKSI работает без доступной генеративной модели.");
  const result = await bridge.chat("hello", ""); assert.equal(result.used, false); assert.equal(result.reason, "ollama_not_available");
});
