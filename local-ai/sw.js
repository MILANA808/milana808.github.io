/* AKSI local-ai service worker v3 — same-origin cache; loopback inference passes to page policy. */
const CACHE = "aksi-local-ai-v3";
const CORE = [
  "/local-ai/",
  "/local-ai/index.html",
  "/local-ai/engine.js",
  "/local-ai/manifest.json",
  "/aksi-webllm.js"
];

function isLocalInferenceEndpoint(url) {
  return url.protocol === "http:" &&
    (url.hostname === "127.0.0.1" || url.hostname === "localhost" || url.hostname === "[::1]") &&
    url.port === "8080" &&
    url.pathname.indexOf("/v1/") === 0;
}

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    // Local inference is deliberately left to the page-level AKSI capability guard.
    if (isLocalInferenceEndpoint(url)) return;
    event.respondWith(Promise.resolve(new Response(null, {
      status: 403,
      statusText: "AKSI_POLICY_DENIED"
    })));
    return;
  }
  event.respondWith(
    caches.match(event.request).then(hit => hit || fetch(event.request)
      .then(response => {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, copy)).catch(() => {});
        return response;
      })
      .catch(() => caches.match("/local-ai/index.html")))
  );
});
