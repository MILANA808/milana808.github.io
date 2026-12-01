/* AKSI offline service worker v2 — same-origin assets only. */
const CACHE = "aksi-offline-v2";
const ASSETS = [
  "/offline/",
  "/offline/index.html",
  "/aksi-neuro.js?v=10",
  "/aksi-knowledge.js?v=3",
  "/aksi-decision-receipt.js?v=11",
  "/aksi-webllm.js?v=3",
  "/aksi-offline-full.js?v=1"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    event.respondWith(Promise.resolve(new Response(null, {
      status: 403,
      statusText: "AKSI_POLICY_DENIED"
    })));
    return;
  }
  event.respondWith(
    caches.match(event.request)
      .then(hit => hit || fetch(event.request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy)).catch(() => {});
          return response;
        })
        .catch(() => caches.match("/offline/index.html")))
  );
});
