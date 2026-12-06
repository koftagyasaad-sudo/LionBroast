/* Broast El-Assad — offline shell service worker (PWA) */
// v3: pages are no longer answered from the cache when fetched by scripts (only when offline)
const CACHE = "broast-asad-v3";

// Never cache or serve from cache: admin area, loyalty cards, APIs.
const PRIVATE = /^\/(admin|pass|api)(\/|$)/;
const PRECACHE = ["/", "/menu", "/offline.html", "/manifest.webmanifest", "/img/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || PRIVATE.test(url.pathname)) return;

  // Navigations: network-first, fallback to cached shell / offline page
  if (request.mode === "navigate") {
    e.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() => caches.match(request).then((r) => r || caches.match("/offline.html"))),
    );
    return;
  }

  // Only static files (pictures, built JS/CSS) are answered from the cache; everything else goes to the network,
  // so a cached page is never handed to a script as if it were fresh.
  const isStatic = url.pathname.startsWith("/img/") || url.pathname.startsWith("/_next/static/");
  if (!isStatic) return;

  // Static assets: cache-first, populate on miss
  e.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ||
        fetch(request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        }),
    ),
  );
});
