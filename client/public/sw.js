// RDx Civil QM service worker — network-first for the app shell so
// deployed updates reach installed users immediately, cache-first only
// for content-hashed assets, network-first for API. Offline test
// entries are queued in IndexedDB by the app and synced on reconnect.
// (v2 was cache-first for "/" and "/index.html" with a cache name that
// never changed, so updates stayed invisible until a hard refresh.)
const CACHE = "rdx-qm-v3";
const SHELL = ["/", "/index.html", "/manifest.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  // API: network only (offline queueing is handled by the app itself)
  if (url.pathname.startsWith("/api/")) return;

  // Page navigations and the shell: network first so a new deploy is
  // picked up on the next open; cached shell only as offline fallback.
  if (
    e.request.mode === "navigate" ||
    url.pathname === "/" ||
    url.pathname === "/index.html" ||
    url.pathname === "/manifest.json" ||
    url.pathname === "/sw.js"
  ) {
    const isShell =
      e.request.mode === "navigate" ||
      url.pathname === "/" ||
      url.pathname === "/index.html";
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (isShell && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put("/index.html", copy));
          }
          return res;
        })
        .catch(() => (isShell ? caches.match("/index.html") : caches.match(e.request)))
    );
    return;
  }

  // Content-hashed build assets (/assets/index-<hash>.js etc.) never
  // change under the same URL: cache first is safe and fast.
  if (url.pathname.startsWith("/assets/")) {
    e.respondWith(
      caches.match(e.request).then(
        (hit) =>
          hit ||
          fetch(e.request).then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
            return res;
          })
      )
    );
    return;
  }

  // Everything else (icons etc.): stale-while-revalidate.
  e.respondWith(
    caches.match(e.request).then((hit) => {
      const network = fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
