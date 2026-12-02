const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function loadAdapter(fetchImpl) {
  const context = { URL, Promise, Set, Map, Date, Number, Object, String, Error, RegExp, JSON, fetch: fetchImpl };
  context.globalThis = context;
  context.window = context;
  vm.runInNewContext(fs.readFileSync("aksi-server-backup.js", "utf8"), context);
  return context.AksiServerBackup;
}
const task = {
  id: "aksi-task-0123456789abcdef",
  goal: "Проверить задачу AKSI",
  created_at: "2026-12-01T10:00:00+00:00",
  updated_at: "2026-12-01T10:05:00+00:00",
  status: "COMPLETED",
  owner_id: "private-owner",
  approval_token: "do-not-export"
};
const message = { role: "user", content: "Привет", ts: "2026-12-01T10:00:00+00:00" };

test("server archive validation rejects owner IDs and session bearer secrets", () => {
  const api = loadAdapter(async () => { throw new Error("network should not be called"); });
  assert.throws(() => api.validate({
    format: "AKSI_SERVER_BACKUP", version: 1,
    tasks: { format: "AKSI_TASK_BACKUP", version: 1, tasks: [task] }
  }));
  assert.throws(() => api.validate({
    format: "AKSI_SERVER_BACKUP", version: 1,
    tasks: { format: "AKSI_TASK_BACKUP", version: 1, tasks: [{ ...task, owner_id: undefined }] },
    dialogue: { format: "AKSI_DIALOGUE_BACKUP", version: 1, session_id: "x".repeat(32), messages: [message] }
  }));
  const { owner_id, approval_token, ...safeTask } = task;
  assert.doesNotThrow(() => api.validate({
    format: "AKSI_SERVER_BACKUP", version: 1,
    tasks: { format: "AKSI_TASK_BACKUP", version: 1, tasks: [safeTask] },
    dialogue: { format: "AKSI_DIALOGUE_BACKUP", version: 1, messages: [message] }
  }));
});

test("server export strips owner, approval and conversation session secrets", async () => {
  const calls = [];
  const api = loadAdapter(async (url, options) => {
    calls.push({ url, options });
    let payload;
    if (url.endsWith("/api/login")) payload = { ok: true, token: "bearer-token-never-archive" };
    else if (url.endsWith("/api/core/tasks/backup/export")) payload = { format: "AKSI_TASK_BACKUP", version: 1, tasks: [task] };
    else if (url.endsWith("/api/chat/history/backup/export")) payload = { format: "AKSI_DIALOGUE_BACKUP", version: 1, session_id: "source-session-secret", messages: [message] };
    else throw new Error("unexpected URL");
    return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
  });
  const result = await api.exportServer({
    baseUrl: "https://backend.example",
    username: "test-user", password: "temporary-password",
    sessionId: "s".repeat(32)
  });
  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes("bearer-token-never-archive"), false);
  assert.equal(serialized.includes("source-session-secret"), false);
  assert.equal(serialized.includes("private-owner"), false);
  assert.equal(serialized.includes("do-not-export"), false);
  assert.equal(result.dialogue.messages.length, 1);
  assert.equal(calls.every(x => x.options.credentials === "omit" && x.options.redirect === "error"), true);
  assert.equal(calls[1].options.headers.Authorization, "Bearer bearer-token-never-archive");
});

test("dialogue restore validates target session before making any request", async () => {
  let calls = 0;
  const api = loadAdapter(async () => { calls++; throw new Error("unexpected request"); });
  const archive = {
    format: "AKSI_SERVER_BACKUP", version: 1,
    tasks: { format: "AKSI_TASK_BACKUP", version: 1, tasks: [] },
    dialogue: { format: "AKSI_DIALOGUE_BACKUP", version: 1, messages: [message] }
  };
  await assert.rejects(api.restoreServer(archive, {
    baseUrl: "https://backend.example", username: "test-user", password: "temporary-password", sessionId: ""
  }), /session_id/);
  assert.equal(calls, 0);
});

test("server dialogue merge preserves target messages and deduplicates archive entries", async () => {
  const calls = [];
  const api = loadAdapter(async (url, options) => {
    calls.push({ url, options });
    let payload;
    if (url.endsWith("/api/login")) payload = { ok: true, token: "temporary-bearer-token-123456789" };
    else if (url.endsWith("/api/core/tasks/backup/restore")) payload = { ok: true, restored: 0, skipped_existing: 0 };
    else if (url.endsWith("/api/chat/history/backup/export")) payload = {
      format: "AKSI_DIALOGUE_BACKUP", version: 1, session_id: "not-archived",
      messages: [message, { role: "assistant", content: "Ответ", ts: "2026-12-01T10:01:00+00:00" }]
    };
    else if (url.endsWith("/api/chat/history/backup/restore")) payload = { ok: true, restored_messages: JSON.parse(options.body).messages.length };
    else throw new Error("unexpected URL");
    return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
  });
  const { owner_id, approval_token, ...safeTask } = task;
  const archive = {
    format: "AKSI_SERVER_BACKUP", version: 1,
    tasks: { format: "AKSI_TASK_BACKUP", version: 1, tasks: [safeTask] },
    dialogue: { format: "AKSI_DIALOGUE_BACKUP", version: 1, messages: [message, { role: "assistant", content: "Новый ответ", ts: "2026-12-01T10:02:00+00:00" }] }
  };
  const result = await api.restoreServer(archive, {
    baseUrl: "https://backend.example", username: "test-user",
    password: "temporary-password", sessionId: "t".repeat(32), mode: "merge"
  });
  assert.equal(result.dialogue.restored_messages, 3);
  assert.equal(calls.some(x => x.url.endsWith("/api/chat/history/backup/export")), true);
});
