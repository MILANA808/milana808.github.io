/* AKSI Real Source Evidence — separates search snippets from fetched page snapshots. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.AKSIRealSourceEvidence = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function validHttpUrl(value) {
    try {
      const url = new URL(String(value || ""));
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return false;
      let host = url.hostname.toLowerCase().replace(/^\\[|\\]$/g, "");
      if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return false;
      if (host.includes(":")) return !(/^::1$|^fc|^fd|^fe80|^::ffff:127\\./i.test(host));
      if (/^\\d+\\.\\d+\\.\\d+\\.\\d+$/.test(host)) {
        const parts = host.split(".").map(Number), [a,b] = parts;
        if (a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) ||
            (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
            (a === 100 && b >= 64 && b <= 127) || a >= 224) return false;
      }
      return true;
    } catch (_) { return false; }
  }

  async function readBoundedBody(response, maxBytes) {
    const limit = maxBytes || 2 * 1024 * 1024;
    const length = Number(response.headers && response.headers.get && response.headers.get("content-length"));
    if (Number.isFinite(length) && length > limit) {
      const error = new Error("Source response exceeds the 2 MiB limit"); error.code = "body_too_large"; throw error;
    }
    if (response.body && typeof response.body.getReader === "function") {
      const reader = response.body.getReader(), chunks = []; let total = 0;
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        total += part.value.byteLength;
        if (total > limit) {
          try { await reader.cancel(); } catch (_) {}
          const error = new Error("Source response exceeds the 2 MiB limit"); error.code = "body_too_large"; throw error;
        }
        chunks.push(part.value);
      }
      const joined = new Uint8Array(total); let offset = 0;
      chunks.forEach(chunk => { joined.set(chunk, offset); offset += chunk.byteLength; });
      return new TextDecoder().decode(joined);
    }
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > limit) {
      const error = new Error("Source response exceeds the 2 MiB limit"); error.code = "body_too_large"; throw error;
    }
    return text;
  }

  function stripMarkup(value) {
    let text = String(value || "");
    if (typeof DOMParser !== "undefined") {
      const doc = new DOMParser().parseFromString(text, "text/html");
      doc.querySelectorAll("script,style,noscript,svg,template,nav,footer,header").forEach(node => node.remove());
      text = doc.body ? doc.body.textContent : doc.documentElement.textContent;
    } else {
      text = text.replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, " ")
        .replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&#39;/gi, "'").replace(/&quot;/gi, '"');
    }
    return text.replace(/\s+/g, " ").trim();
  }

  function hex(buffer) {
    return Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, "0")).join("");
  }

  async function digestText(value) {
    if (!globalThis.crypto || !globalThis.crypto.subtle) throw new Error("WebCrypto SHA-256 unavailable");
    return hex(await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value))));
  }

  async function fetchPage(item, options) {
    const requestedUrl = String(item.url || "");
    const retrievedAt = new Date().toISOString();
    const provider = String(item.provider || item.source || "unknown");
    const searchExcerpt = String(item.text || item.snippet || item.summary || "").slice(0, 1200);
    const base = {
      title: String(item.title || "").slice(0, 300),
      url: requestedUrl,
      requested_url: requestedUrl,
      final_url: null,
      provider,
      retrieved_at: retrievedAt,
      retrieval_status: "not_attempted",
      source_available: false,
      http_status: null,
      retrieval_method: "direct-browser-fetch",
      search_result_excerpt: searchExcerpt,
      text: "",
      page_excerpt: "",
      excerpt_sha256: null
    };
    if (!validHttpUrl(requestedUrl)) return { ...base, retrieval_status: "invalid_url" };
    if (typeof fetch !== "function") return { ...base, retrieval_status: "fetch_unavailable" };

    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeout = setTimeout(() => { try { controller && controller.abort(); } catch (_) {} }, options.timeoutMs || 10000);
    try {
      const response = await fetch(requestedUrl, {
        method: "GET",
        mode: "cors",
        redirect: "follow",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: controller ? controller.signal : undefined,
        headers: { Accept: "text/html,text/plain,application/xhtml+xml,application/json;q=0.8,*/*;q=0.2" }
      });
      const finalUrl = response.url || requestedUrl;
      if (!response.ok) return { ...base, final_url: finalUrl, http_status: response.status, retrieval_status: "http_error" };
      const contentType = String(response.headers && response.headers.get && response.headers.get("content-type") || "");
      const raw = await readBoundedBody(response, options.maxResponseBytes);
      const pageText = stripMarkup(raw).slice(0, options.maxPageChars || 12000);
      if (!pageText) return { ...base, final_url: finalUrl, http_status: response.status, retrieval_status: "fetched_empty", source_available: true, content_type: contentType };
      const excerpt = pageText.slice(0, options.excerptChars || 1200);
      return {
        ...base,
        final_url: finalUrl,
        http_status: response.status,
        content_type: contentType,
        retrieval_status: "fetched",
        source_available: true,
        retrieval_method: "direct-browser-fetch-cors",
        text: excerpt,
        page_excerpt: excerpt,
        excerpt_sha256: await digestText(excerpt)
      };
    } catch (error) {
      return {
        ...base,
        retrieval_status: error && error.code === "body_too_large" ? "body_too_large" : error && error.name === "AbortError" ? "timeout" : "unavailable",
        retrieval_error: String(error && error.message || error).slice(0, 240)
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  async function gather(query, options) {
    options = options || {};
    const searchApi = options.searchApi || globalThis.AKSI_INTERNET;
    if (!searchApi || typeof searchApi.gather !== "function") {
      return { ok: false, query: String(query || ""), search_status: "provider_unavailable", provider: "AKSI_INTERNET", evidence: [], errors: ["AKSI_INTERNET.gather unavailable"] };
    }
    let pack;
    try {
      pack = await searchApi.gather(String(query || ""), { mode: options.mode || "full" });
    } catch (error) {
      return { ok: false, query: String(query || ""), search_status: "failed", provider: "AKSI_INTERNET", evidence: [], errors: [String(error && error.message || error)] };
    }
    const hits = Array.isArray(pack && pack.evidence) ? pack.evidence.slice(0, options.limit || 6) : [];
    const snapshots = await Promise.all(hits.map(item => fetchPage(item, options)));
    const evidence = snapshots.map(snapshot => ({
      ...snapshot,
      text: snapshot.page_excerpt || snapshot.search_result_excerpt,
      snippet: snapshot.search_result_excerpt,
      source_status: snapshot.retrieval_status === "fetched" ? "page_fetched" : "search_result_only"
    }));
    return {
      ok: Boolean(pack && pack.ok),
      query: String(query || ""),
      provider: String(pack && pack.version || "AKSI_INTERNET"),
      search_status: hits.length ? "results_returned" : (pack && pack.errors && pack.errors.length ? "failed" : "no_results"),
      search_errors: Array.isArray(pack && pack.errors) ? pack.errors : [],
      fetched_count: snapshots.filter(item => item.retrieval_status === "fetched").length,
      evidence
    };
  }

  function extractClaimCandidates(answer) {
    const sentences = String(answer || "").replace(/\s+/g, " ").split(/(?<=[.!?…])\s+/).map(x => x.trim()).filter(x => x.length > 12).slice(0, 30);
    return sentences.map((text, index) => ({
      id: "claim-" + (index + 1),
      text,
      extraction_method: "sentence-boundary-heuristic-v1",
      extraction_status: "candidate_not_verified",
      verification_status: "unreviewed",
      note: "Sentence segmentation is not semantic atomicity or factual verification."
    }));
  }

  return { version: "1.0.0", validHttpUrl, stripMarkup, digestText, fetchPage, gather, extractClaimCandidates };
});
