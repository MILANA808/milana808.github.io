"use strict";

const assert = require("node:assert/strict");

const records = new Map();
const coreNotes = new Map();
class MemoryStore {
  async all() { return Array.from(records.values()); }
  async put(key, value, tags) {
    const id = String(key).toLocaleLowerCase("ru");
    const previous = records.get(id);
    const now = new Date().toISOString();
    const record = {
      id, key: String(key), value: String(value), tags: Array.isArray(tags) ? tags.slice() : [],
      createdAt: previous ? previous.createdAt : now, updatedAt: now, schema: "AKSI-MEMORY/1", sha256: null
    };
    records.set(id, record);
    return record;
  }
  async remove(key) { records.delete(String(key).toLocaleLowerCase("ru")); }
}

globalThis.AKSI_Q_BROWSER = { MemoryStore };
globalThis.AKSI_SITE_MEMORY = {
  ready: Promise.resolve(),
  refresh: async () => {
    coreNotes.clear();
    for (const record of records.values()) {
      if (Array.isArray(record.tags) && record.tags.includes("_memory_tombstone")) continue;
      coreNotes.set(record.key, { value: record.value, updatedAt: record.updatedAt });
    }
  },
  all: async () => Array.from(records.values())
};
globalThis.AKSI_UNIFIED_CORE = {
  remember: (key, value) => { coreNotes.set(key, { value, updatedAt: new Date().toISOString() }); return { ok: true, persisted: true }; },
  forget: key => ({ ok: true, removed: coreNotes.delete(key), persisted: true }),
  listNotes: () => Array.from(coreNotes, ([key, note]) => ({ key, value: note.value, updatedAt: note.updatedAt }))
};
coreNotes.set("core-only-note", { value: "legacy core memory marker", updatedAt: "2026-01-04T00:00:00.000Z" });
globalThis.AKSIKnowledgeBase = {
  listFacts: () => [{ subject: "cat", predicate: "is-a", object: "animal", source: "user_asserted", createdAt: "2026-01-01T00:00:00.000Z" }]
};
globalThis.AKSIIntegratedCognition = {
  create: () => ({ snapshot: () => ({ claims: [{ id: "claim-1", subject: "cat", predicate: "is-a", object: "mammal", source: "user_asserted" }] }) })
};
globalThis.AKSIDialogueIntelligence = {
  getContext: () => [{ role: "user", content: "cat is my example", at: "2026-01-02T00:00:00.000Z" }]
};
globalThis.AKSI_DNA_TOPOLOGY = {
  rank: query => ({ items: query.includes("cat") ? [{ id: "seed-1", q: "cat", a: "A cat is a mammal.", source: "built-in", score: 0.7 }] : [] })
};
const legacy = new Map([["legacy-memory-v1", JSON.stringify([{ text: "legacy note marker", ts: "2026-01-03T00:00:00.000Z" }])]]);
globalThis.localStorage = {
  getItem: key => legacy.has(key) ? legacy.get(key) : null,
  setItem: (key, value) => legacy.set(key, String(value)),
  removeItem: key => legacy.delete(key)
};

const hub = require("../aksi-memory-hub.js");

(async () => {
  const saved = await hub.rememberNote("homepage-note", "cross page marker alpha", ["homepage"]);
  assert.equal(saved.ok, true);
  assert.equal(saved.persisted, true);
  assert.equal(saved.schema, "AKSI-MEMORY/1");

  const coreMigrated = await hub.search("legacy core memory marker");
  assert.ok(coreMigrated.items.some(item => item.kind === "note" && item.key === "core-only-note"),
    "legacy core-only notes must be imported into the canonical IndexedDB store");

  const result = await hub.search("cross page marker");
  const note = result.items.find(item => item.kind === "note" && item.key === "homepage-note");
  assert.ok(note, "IndexedDB note should be searchable");
  assert.ok(note.sources.includes("indexeddb.notes"));
  assert.ok(note.sources.includes("unified-core.notes"), "mirrored core note should be deduplicated, not duplicated");
  assert.equal(note.provenance, "user_saved");
  assert.equal(note.trust, "user_authored_not_independently_verified");

  const typed = await hub.search("cat", { limit: 20 });
  assert.ok(typed.items.some(item => item.kind === "fact" && item.provenance === "user_asserted"));
  assert.ok(typed.items.some(item => item.kind === "claim" && item.provenance === "user_asserted"));
  assert.ok(typed.items.some(item => item.kind === "dialogue_turn" && item.provenance === "conversation_context"));
  assert.ok(typed.items.some(item => item.kind === "retrieval_candidate" && item.provenance === "built_in_seed"));
  assert.ok(typed.limitations.some(item => item.includes("не становятся проверенными знаниями")));

  const migrated = await hub.migrateLegacyNotes("legacy-memory-v1", "legacy-memory-migrated-v1", "math-ai");
  assert.equal(migrated.ok, true);
  assert.equal(migrated.imported, 1);
  assert.equal(legacy.has("legacy-memory-v1"), false);
  assert.equal(legacy.get("legacy-memory-migrated-v1"), "1");
  const legacyResult = await hub.search("legacy note marker");
  assert.ok(legacyResult.items.some(item => item.kind === "note" && item.tags.includes("math-ai")));

  const removed = await hub.removeNotesByTag("math-ai");
  assert.equal(removed.ok, true);
  assert.equal(removed.removed, 1);
  const deletedKey = Array.from(records.values()).find(record => Array.isArray(record.tags) && record.tags.includes("_memory_tombstone") && record.value.includes("Math AI legacy"));
  assert.ok(deletedKey, "scoped deletion must persist a tombstone");
  coreNotes.set(deletedKey.value, { value: "legacy note marker", updatedAt: new Date().toISOString() });
  const afterReload = await hub.search("legacy note marker");
  assert.ok(!afterReload.items.some(item => item.kind === "note" && item.key === deletedKey.value), "deleted core mirror must not reappear after page reload");
  assert.ok(!coreNotes.has(deletedKey.value), "stale unified-core mirror must be forgotten");
  const remaining = await hub.search("cross page marker");
  assert.ok(remaining.items.some(item => item.kind === "note" && item.key === "homepage-note"), "scoped deletion must preserve homepage notes");
  assert.ok(!remaining.items.some(item => item.tags && item.tags.includes("math-ai")));

  const status = await hub.status();
  assert.equal(status.schema, "AKSI-MEMORY-STATUS/1");
  assert.ok(status.sources.some(source => source.source === "indexeddb.notes"));

  globalThis.AKSI_Q_BROWSER = null;
  const unavailable = await hub.rememberNote("no-store", "must not claim persistence", []);
  assert.equal(unavailable.ok, false);
  assert.equal(unavailable.persisted, false);

  console.log("AKSI unified memory hub tests: OK (typed sources, provenance, note mirror, migration, scoped deletion, unavailable storage)");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
