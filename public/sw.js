/* Past Graph service worker: static cache-first, pages network-first with a
   retrying navigation fallback. Bump VERSION whenever caching rules change so
   old page caches are dropped on activate. */
const VERSION = "pg-v2";
const STATIC_CACHE = `${VERSION}-static`;
const PAGES_CACHE = `${VERSION}-pages`;

const PRECACHE = ["/", "/offline", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* Navigations are network-first with two quick retries. A transient Worker or
   carrier blip must not paint "You're offline"; only after both attempts fail
   do we fall back to an exact cached page, then the offline slip. Server
   errors are returned as-is so a 404/500 is never disguised as offline. */
async function navigateWithRetry(req) {
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(req);
      if (res && res.status < 500) return res;
      lastError = new Error(`navigation status ${res ? res.status : "unknown"}`);
    } catch (err) {
      lastError = err;
    }
    if (attempt === 0) await wait(350);
  }
  const cached = await caches.match(req);
  if (cached) return cached;
  const offline = await caches.match("/offline");
  if (offline) return offline;
  return new Response("Offline. Reconnect to load Past Graph.", {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  /* navigations: network first, fall back to cache, then the offline page */
  if (req.mode === "navigate") {
    const nav = navigateWithRetry(req);
    event.waitUntil(
      nav
        .then((res) => {
          if (res && res.ok && res.type === "basic") {
            const copy = res.clone();
            return caches.open(PAGES_CACHE).then((c) => c.put(req, copy));
          }
          return null;
        })
        .catch(() => null)
    );
    event.respondWith(nav);
    return;
  }

  /* Supabase & APIs: never cache auth/data */
  if (url.origin !== self.location.origin) return;

  /* hashed build assets + icons: cache-first (they are content-addressed) */
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(STATIC_CACHE).then((c) => c.put(req, copy)).catch(() => null);
            }
            return res;
          })
      )
    );
  }
  /* everything else (fonts, images): stale-while-revalidate */
  else if (url.pathname.startsWith("/fonts") || /\.(?:png|jpg|jpeg|svg|webp|woff2?|css|js)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then((hit) => {
        const fetching = fetch(req)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(STATIC_CACHE).then((c) => c.put(req, copy)).catch(() => null);
            }
            return res;
          })
          .catch(() => hit);
        return hit || fetching;
      })
    );
  }
});
