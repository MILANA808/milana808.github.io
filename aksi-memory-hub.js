/* AKSI Unified Memory Hub v0.1.0
 * Typed, provenance-preserving facade over existing browser memory stores.
 * It does not merge unlike data into trusted facts and never silently clears data.
 */
(function (root) {
  "use strict";
  const VERSION = "0.1.0";
  let storeInstance = null;

  function clean(value, max) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, max || 5000);
  }
  function normalize(value) {
    return clean(value, 5000).toLocaleLowerCase("ru-RU").replace(/[ё]/g, "е")
      .replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim();
  }
  function keyIdentity(value) {
    return clean(value, 160).toLocaleLowerCase("ru-RU").replace(/[ё]/g, "е");
  }
  function tokens(value) {
    return Array.from(new Set(normalize(value).split(" ").filter(x => x.length > 1)));
  }
  function score(query, text) {
    const a = tokens(query), b = new Set(tokens(text));
    if (!a.length || !b.size) return 0;
    const common = a.filter(x => b.has(x)).length;
    return common / new Set(a.concat(Array.from(b))).size;
  }
  async function waitForMemoryBridge() {
    if (typeof document !== "undefined" && document.readyState === "loading") {
      await new Promise(resolve => document.addEventListener("DOMContentLoaded", resolve, { once: true }));
    }
    const bridge = root.AKSI_SITE_MEMORY;
    if (bridge && bridge.ready) await bridge.ready;
  }
  async function getStore() {
    await waitForMemoryBridge();
    if (!root.AKSI_Q_BROWSER || typeof root.AKSI_Q_BROWSER.MemoryStore !== "function") {
      throw new Error("AKSI IndexedDB MemoryStore is unavailable");
    }
    if (!storeInstance) storeInstance = new root.AKSI_Q_BROWSER.MemoryStore();
    return storeInstance;
  }
  function isTombstone(record) {
    return !!(record && Array.isArray(record.tags) && record.tags.includes("_memory_tombstone"));
  }
  function tombstoneKey(key) {
    const value = keyIdentity(key);
    let a = 2166136261, b = 2246822519;
    for (let i = 0; i < value.length; i++) {
      const code = value.charCodeAt(i);
      a = Math.imul(a ^ code, 16777619);
      b = Math.imul(b ^ code, 3266489917);
    }
    return "__aksi_memory_tombstone__:" + (a >>> 0).toString(16) + (b >>> 0).toString(16);
  }
  async function initialize() {
    try {
      const store = await getStore();
      const all = await store.all();
      const tombstones = all.filter(isTombstone);
      const deleted = new Set(tombstones.map(record => keyIdentity(record.value)));
      const core = root.AKSI_UNIFIED_CORE;
      let importedCoreNotes = 0, tombstonesApplied = 0;
      if (core && typeof core.forget === "function") {
        for (const record of tombstones) {
          const result = core.forget(record.value);
          if (result && result.removed) tombstonesApplied++;
        }
      }
      if (core && typeof core.listNotes === "function") {
        const notes = core.listNotes();
        const existing = new Set(all.filter(record => !isTombstone(record)).map(record => normalize(record.key)));
        for (const note of Array.isArray(notes) ? notes : []) {
          const key = clean(note.key, 160), value = clean(note.value, 5000);
          if (!key || !value || deleted.has(keyIdentity(key)) || existing.has(normalize(key))) continue;
          await store.put(key, value, ["legacy-core-mirror"]);
          existing.add(normalize(key));
          importedCoreNotes++;
        }
        if (importedCoreNotes && root.AKSI_SITE_MEMORY && typeof root.AKSI_SITE_MEMORY.refresh === "function") {
          await root.AKSI_SITE_MEMORY.refresh();
        }
      }
      return { ok: true, importedCoreNotes, tombstonesApplied };
    } catch (error) {
      return { ok: false, error: String(error && error.message || error) };
    }
  }
  const ready = initialize();
  async function verifyNoteRecord(record) {
    if (!record || !record.sha256) return { status: "unavailable", algorithm: "SHA-256" };
    if (!root.crypto || !root.crypto.subtle || typeof TextEncoder === "undefined") {
      return { status: "unavailable", algorithm: "SHA-256" };
    }
    try {
      // Preserve the exact field order used by MemoryStore.put before sha256 is attached.
      const payload = {
        id: record.id, key: record.key, value: record.value, tags: record.tags || [],
        createdAt: record.createdAt, updatedAt: record.updatedAt, schema: record.schema
      };
      const bytes = new TextEncoder().encode(JSON.stringify(payload));
      const digest = await root.crypto.subtle.digest("SHA-256", bytes);
      const actual = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
      return { status: actual === record.sha256 ? "verified_integrity" : "mismatch", algorithm: "SHA-256", expected: record.sha256, actual };
    } catch (_) {
      return { status: "unavailable", algorithm: "SHA-256" };
    }
  }
  function addSource(item, source) {
    item.sources = Array.isArray(item.sources) ? item.sources : [];
    if (!item.sources.includes(source)) item.sources.push(source);
  }
  function addNote(items, note, source, verification) {
    const key = clean(note && note.key, 120);
    const value = clean(note && note.value, 5000);
    if (!key || !value) return;
    const existing = items.find(x => x.kind === "note" && keyIdentity(x.key) === keyIdentity(key) && x.value === value);
    if (existing) {
      addSource(existing, source);
      if (verification && verification.status === "mismatch") existing.integrity = verification;
      return;
    }
    items.push({
      id: "note:" + normalize(key), kind: "note", key, value, text: key + ": " + value,
      source, sources: [source], provenance: "user_saved",
      trust: "user_authored_not_independently_verified",
      tags: Array.isArray(note.tags) ? note.tags.slice(0, 20) : [],
      updatedAt: note.updatedAt || "", integrity: verification || { status: "unavailable" }
    });
  }
  function sourceState(source, available, count, error) {
    return { source, available: !!available, count: Number(count || 0), error: error || null };
  }

  async function search(query, options) {
    await ready;
    options = options || {};
    const q = clean(query, 1200);
    const items = [], sources = [];
    let store;
    try {
      store = await getStore();
      const allNotes = await store.all();
      const tombstones = allNotes.filter(isTombstone);
      const deleted = new Set(tombstones.map(record => keyIdentity(record.value)));
      const notes = allNotes.filter(note => !isTombstone(note) && !deleted.has(normalize(note.key)));
      for (const note of notes) {
        const integrity = await verifyNoteRecord(note);
        addNote(items, note, "indexeddb.notes", integrity);
      }
      sources.push(sourceState("indexeddb.notes", true, notes.length));
    } catch (error) {
      sources.push(sourceState("indexeddb.notes", false, 0, String(error && error.message || error)));
    }

    try {
      const core = root.AKSI_UNIFIED_CORE;
      const notes = core && typeof core.listNotes === "function" ? core.listNotes() : [];
      const tombstoneKeys = new Set((store ? await store.all() : []).filter(isTombstone).map(record => keyIdentity(record.value)));
      let visibleCoreNotes = 0;
      (Array.isArray(notes) ? notes : []).forEach(note => {
        if (tombstoneKeys.has(keyIdentity(note.key))) {
          if (core && typeof core.forget === "function") core.forget(note.key);
          return;
        }
        visibleCoreNotes++;
        addNote(items, note, "unified-core.notes");
      });
      sources.push(sourceState("unified-core.notes", !!(core && core.listNotes), visibleCoreNotes));
    } catch (error) {
      sources.push(sourceState("unified-core.notes", false, 0, String(error && error.message || error)));
    }

    try {
      const kb = root.AKSIKnowledgeBase;
      const facts = kb && typeof kb.listFacts === "function" ? kb.listFacts() : [];
      (Array.isArray(facts) ? facts : []).forEach((fact, i) => {
        const text = clean(fact.subject, 240) + " --" + clean(fact.predicate, 40) + "--> " + clean(fact.object, 240);
        items.push({
          id: "fact:" + i + ":" + normalize(text), kind: "fact", text, fact,
          source: "knowledge-base", sources: ["knowledge-base"],
          provenance: fact.source || "user_asserted", trust: "user_assertion_not_independently_verified",
          updatedAt: fact.createdAt || ""
        });
      });
      sources.push(sourceState("knowledge-base", !!(kb && kb.listFacts), facts.length));
    } catch (error) {
      sources.push(sourceState("knowledge-base", false, 0, String(error && error.message || error)));
    }

    try {
      let runtime = root.AKSI_COGNITION_RUNTIME || null;
      if (!runtime && root.AKSIIntegratedCognition && typeof root.AKSIIntegratedCognition.create === "function") {
        runtime = root.AKSIIntegratedCognition.create();
      }
      const snapshot = runtime && typeof runtime.snapshot === "function" ? runtime.snapshot() : null;
      const claims = snapshot && Array.isArray(snapshot.claims) ? snapshot.claims : [];
      claims.forEach((claim, i) => {
        const text = clean(claim.subject, 240) + " --" + clean(claim.predicate, 40) + "--> " + clean(claim.object, 240);
        items.push({
          id: "claim:" + (claim.id || i), kind: "claim", text, claim,
          source: "integrated-cognition", sources: ["integrated-cognition"],
          provenance: claim.source || "user_asserted", trust: "claim_graph_not_independently_verified",
          updatedAt: claim.observedAt || ""
        });
      });
      sources.push(sourceState("integrated-cognition", !!runtime, claims.length));
    } catch (error) {
      sources.push(sourceState("integrated-cognition", false, 0, String(error && error.message || error)));
    }

    try {
      const dialogue = root.AKSIDialogueIntelligence;
      const turns = dialogue && typeof dialogue.getContext === "function" ? dialogue.getContext() : [];
      (Array.isArray(turns) ? turns : []).forEach((turn, i) => {
        const text = clean(turn.content || turn.text || turn.query || turn.answer, 1600);
        if (!text) return;
        items.push({
          id: "dialogue:" + i + ":" + (turn.at || ""), kind: "dialogue_turn", text, turn,
          source: "dialogue-context", sources: ["dialogue-context"],
          provenance: "conversation_context", trust: "context_not_a_verified_fact",
          updatedAt: turn.at || ""
        });
      });
      sources.push(sourceState("dialogue-context", !!(dialogue && dialogue.getContext), turns.length));
    } catch (error) {
      sources.push(sourceState("dialogue-context", false, 0, String(error && error.message || error)));
    }

    if (tokens(q).length) {
      try {
        const native = root.AKSI_DNA_TOPOLOGY;
        const ranked = native && typeof native.rank === "function" ? native.rank(q) : null;
        const candidates = ranked && Array.isArray(ranked.items) ? ranked.items : [];
        candidates.forEach((candidate, i) => {
          items.push({
            id: "native:" + (candidate.id || i), kind: "retrieval_candidate",
            text: clean(candidate.q, 1200) + "\n" + clean(candidate.a, 2400),
            candidate, source: "native-generator", sources: ["native-generator"],
            provenance: candidate.source === "user-feedback" ? "user_feedback" : "built_in_seed",
            trust: "retrieval_candidate_not_verified", score: Number(candidate.score || 0)
          });
        });
        sources.push(sourceState("native-generator", !!(native && native.rank), candidates.length));
      } catch (error) {
        sources.push(sourceState("native-generator", false, 0, String(error && error.message || error)));
      }
    } else {
      sources.push(sourceState("native-generator", !!root.AKSI_DNA_TOPOLOGY, 0, null));
    }

    const queryTokens = tokens(q);
    const ranked = items.map(item => {
      const relevance = queryTokens.length ? score(q, item.text + " " + (item.key || "")) : 0;
      return Object.assign({}, item, { relevance: Number(relevance.toFixed(4)) });
    }).filter(item => !queryTokens.length || item.relevance > 0 || item.kind === "retrieval_candidate" && item.score > 0.04);
    ranked.sort((a, b) => b.relevance - a.relevance || String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
    const limit = Math.max(1, Math.min(100, Number(options.limit) || 30));
    return {
      schema: "AKSI-MEMORY-SEARCH/1", version: VERSION, query: q,
      items: ranked.slice(0, limit), sources,
      limitations: [
        "Память объединена через типизированные адаптеры; исходные хранилища пока физически раздельны.",
        "Заметки, пользовательские факты и claims не становятся проверенными знаниями автоматически.",
        "SHA-256 проверяет целостность записи памяти, но не истинность её содержимого.",
        "Локальная память этого браузера не синхронизируется между устройствами без отдельного экспорта или backend."
      ]
    };
  }

  async function rememberNote(key, value, tags) {
    key = clean(key, 120);
    value = clean(value, 5000);
    if (!key || !value) return { ok: false, persisted: false, error: "memory key and value are required" };
    try {
      await ready;
      const store = await getStore();
      await store.remove(tombstoneKey(key));
      const record = await store.put(key, value, Array.isArray(tags) ? tags : []);
      let bridgeRefreshed = false, mirrorWarning = null;
      if (root.AKSI_SITE_MEMORY && typeof root.AKSI_SITE_MEMORY.refresh === "function") {
        try { await root.AKSI_SITE_MEMORY.refresh(); bridgeRefreshed = true; }
        catch (error) { mirrorWarning = String(error && error.message || error); }
      } else if (root.AKSI_UNIFIED_CORE && typeof root.AKSI_UNIFIED_CORE.remember === "function") {
        try { root.AKSI_UNIFIED_CORE.remember(key, value); }
        catch (error) { mirrorWarning = String(error && error.message || error); }
      }
      return {
        ok: true, persisted: true, schema: "AKSI-MEMORY/1", record,
        integrity: await verifyNoteRecord(record),
        mirror: {
          unifiedCore: !!(root.AKSI_UNIFIED_CORE && typeof root.AKSI_UNIFIED_CORE.listNotes === "function"),
          siteBridgeRefreshed: bridgeRefreshed,
          warning: mirrorWarning
        }
      };
    } catch (error) {
      return { ok: false, persisted: false, error: String(error && error.message || error), reason: "indexeddb_write_failed" };
    }
  }

  async function removeNotesByTag(tag) {
    tag = clean(tag, 80);
    if (!tag) return { ok: false, removed: 0, error: "tag is required" };
    try {
      await ready;
      const store = await getStore();
      const records = await store.all();
      const matches = records.filter(record => !isTombstone(record) && Array.isArray(record.tags) && record.tags.includes(tag));
      for (const record of matches) {
        await store.remove(record.key);
        await store.put(tombstoneKey(record.key), record.key, ["_memory_tombstone"]);
        if (root.AKSI_UNIFIED_CORE && typeof root.AKSI_UNIFIED_CORE.forget === "function") {
          root.AKSI_UNIFIED_CORE.forget(record.key);
        }
      }
      if (root.AKSI_SITE_MEMORY && typeof root.AKSI_SITE_MEMORY.refresh === "function") await root.AKSI_SITE_MEMORY.refresh();
      return { ok: true, removed: matches.length, remaining: records.filter(record => !isTombstone(record)).length - matches.length, scope: "tag:" + tag, tombstones: matches.length };
    } catch (error) {
      return { ok: false, removed: 0, error: String(error && error.message || error) };
    }
  }

  async function migrateLegacyNotes(storageKey, markerKey, tag) {
    storageKey = clean(storageKey, 160);
    markerKey = clean(markerKey, 160);
    if (!storageKey || !markerKey || !root.localStorage) return { ok: false, imported: 0, reason: "legacy_storage_unavailable" };
    try {
      if (root.localStorage.getItem(markerKey) === "1") return { ok: true, imported: 0, alreadyMigrated: true };
      const raw = root.localStorage.getItem(storageKey);
      const legacy = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(legacy)) return { ok: false, imported: 0, reason: "legacy_format_invalid" };
      let imported = 0;
      for (let i = 0; i < legacy.length; i++) {
        const item = legacy[i];
        const text = clean(item && (item.text || item.value), 1600);
        if (!text) continue;
        const suffix = clean(item && item.ts, 80) || String(i + 1);
        const result = await rememberNote("Math AI legacy " + suffix, text, [tag || "math-ai", "legacy-import"]);
        if (!result.ok) throw new Error(result.error || "legacy note import failed");
        imported++;
      }
      root.localStorage.setItem(markerKey, "1");
      root.localStorage.removeItem(storageKey);
      return { ok: true, imported, legacyRemoved: true };
    } catch (error) {
      return { ok: false, imported: 0, reason: "legacy_migration_failed", error: String(error && error.message || error) };
    }
  }

  async function status() {
    const result = await search("", { limit: 100 });
    const counts = {};
    result.items.forEach(item => { counts[item.kind] = (counts[item.kind] || 0) + 1; });
    return { schema: "AKSI-MEMORY-STATUS/1", version: VERSION, counts, sources: result.sources, limitations: result.limitations };
  }

  root.AKSIMemoryHub = Object.freeze({
    version: VERSION, ready, search, rememberNote, removeNotesByTag, migrateLegacyNotes,
    verifyNoteRecord, status
  });
  if (typeof module === "object" && module.exports) module.exports = root.AKSIMemoryHub;
})(typeof window !== "undefined" ? window : globalThis);
