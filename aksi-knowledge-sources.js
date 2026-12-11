/* AKSI Knowledge Sources v1.0 — provenance-preserving multi-source retrieval.
 * Backend gateway is preferred for Internet + Wikipedia + Grokipedia.
 * Browser-only fallback uses the documented MediaWiki API; unofficial sources may fail closed.
 */
(function (root) {
  "use strict";
  var VERSION = "1.0.0";
  function apiBase() {
    try {
      if (root.AKSI_AGENT_RUNTIME && root.AKSI_AGENT_RUNTIME.api) return String(root.AKSI_AGENT_RUNTIME.api).replace(/\/$/, "");
      if (root.AKSI_UNIFIED && root.AKSI_UNIFIED.base) return String(root.AKSI_UNIFIED.base()).replace(/\/$/, "");
      if (root.localStorage) return String(root.localStorage.getItem("AKSI_API") || root.localStorage.getItem("aksi_api") || "").replace(/\/$/, "");
    } catch (_) {}
    return "";
  }
  function cleanQuery(q) {
    return String(q || "").replace(/^\s*(исследуй|изучи|найди|research|explore)\s*[:：]?\s*/i, "").trim().slice(0, 500);
  }
  async function getJSON(url, options) {
    var response = await fetch(url, Object.assign({ cache: "no-store" }, options || {}));
    if (!response.ok) throw new Error("HTTP_" + response.status);
    return response.json();
  }
  async function wikipedia(q, limit) {
    var lang = /[а-яё]/i.test(q) ? "ru" : "en";
    var base = "https://" + lang + ".wikipedia.org";
    var data = await getJSON(base + "/w/api.php?action=opensearch&search=" + encodeURIComponent(q) +
      "&limit=" + limit + "&namespace=0&format=json&origin=*");
    var titles = data && data[1] || [], urls = data && data[3] || [];
    var rows = await Promise.all(titles.slice(0, limit).map(async function (title, i) {
      try {
        var summary = await getJSON(base + "/api/rest_v1/page/summary/" + encodeURIComponent(title.replace(/ /g, "_")));
        var text = summary.extract || summary.description || "";
        if (!text) return null;
        return { provider: "Wikipedia", title: summary.title || title,
          url: ((summary.content_urls || {}).desktop || {}).page || urls[i] || "",
          text: text.slice(0, 3000), trust: "secondary-encyclopedia" };
      } catch (_) { return null; }
    }));
    return rows.filter(Boolean);
  }
  async function grokipedia(q, limit) {
    var data = await getJSON("https://grokipedia.com/api/full-text-search?query=" +
      encodeURIComponent(q) + "&limit=" + limit + "&offset=0");
    return (data && Array.isArray(data.results) ? data.results : []).slice(0, limit).filter(function (x) {
      return x && x.slug && x.title;
    }).map(function (x) {
      return { provider: "Grokipedia", title: String(x.title),
        url: "https://grokipedia.com/page/" + encodeURIComponent(String(x.slug)),
        text: String(x.snippet || "").slice(0, 3000), trust: "unverified-encyclopedia" };
    });
  }
  async function searchAll(query, options) {
    options = options || {};
    var q = cleanQuery(query), limit = Math.max(1, Math.min(10, Number(options.limit) || 5));
    if (!q) return { ok: false, query: q, providers: {}, sources: [], error: "EMPTY_QUERY" };
    var base = apiBase();
    if (base) {
      try {
        var remote = await getJSON(base + "/api/internet/sources", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ q: q, limit: limit }),
          signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined
        });
        if (remote && remote.providers && Array.isArray(remote.sources)) {
          return { ok: !!remote.ok, query: q, providers: remote.providers, sources: remote.sources,
            retrieved_at: remote.retrieved_at || null, claim_boundary: remote.claim_boundary || null,
            gateway: base, version: VERSION };
        }
        throw new Error("INVALID_GATEWAY_RESPONSE");
      } catch (error) {
        var gatewayError = String(error && error.message || error);
        var fallback = await browserFallback(q, limit);
        // Keep the failed Internet-search gateway visible alongside browser fallback results.
        fallback.providers = Object.assign({
          "DuckDuckGo": { ok: false, error: "GATEWAY_UNAVAILABLE", detail: gatewayError }
        }, fallback.providers);
        fallback.gateway_error = gatewayError;
        fallback.claim_boundary = "Backend gateway unavailable; browser fallback is partial. Search snippets are leads, not proof.";
        return fallback;
      }
    }
    var local = await browserFallback(q, limit);
    local.providers = Object.assign({ "DuckDuckGo": { ok: false, error: "BACKEND_NOT_CONFIGURED" } }, local.providers);
    local.claim_boundary = "Browser fallback: only providers marked ok returned data. Search snippets are leads, not proof.";
    return local;
  }
  async function browserFallback(q, limit) {
    var providers = {}, sources = [];
    var results = await Promise.all([
      wikipedia(q, limit).then(function (x) { return { name: "Wikipedia", rows: x }; })
        .catch(function (e) { return { name: "Wikipedia", error: String(e && e.message || e) }; }),
      grokipedia(q, limit).then(function (x) { return { name: "Grokipedia", rows: x }; })
        .catch(function (e) { return { name: "Grokipedia", error: String(e && e.message || e) }; })
    ]);
    results.forEach(function (item) {
      if (item.error) providers[item.name] = { ok: false, error: item.error };
      else {
        providers[item.name] = { ok: true, count: item.rows.length };
        sources = sources.concat(item.rows);
      }
    });
    return { ok: sources.length > 0, query: q, providers: providers, sources: sources,
      retrieved_at: new Date().toISOString(), version: VERSION };
  }
  root.AKSI_KNOWLEDGE_SOURCES = { version: VERSION, searchAll: searchAll,
    providers: function () { return ["DuckDuckGo", "Wikipedia", "Grokipedia"]; } };
  if (typeof module !== "undefined" && module.exports) module.exports = root.AKSI_KNOWLEDGE_SOURCES;
})(typeof globalThis !== "undefined" ? globalThis : this);
