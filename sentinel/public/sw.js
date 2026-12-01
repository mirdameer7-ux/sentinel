// Sentinel service worker: caches the app shell so it opens like an app.
// API calls (/api/...) are never cached: every result must come live from ScamShield.
//
// Bump CACHE whenever this file changes, so old shells are dropped on activate.
const CACHE = "sentinel-shell-v2";
const SHELL = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

// The built bundle is content-hashed (/assets/index-ABC123.js), so its names are only
// known at build time. Read them out of index.html at install, or the first offline
// load serves the shell with no JavaScript behind it: a blank screen.
async function shellAssets(cache) {
  try {
    const res = await fetch("/", { cache: "reload" });
    if (!res.ok) return [];
    const html = await res.text();
    await cache.put("/", new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
    return [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  } catch {
    return [];
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const assets = await shellAssets(cache);
      // addAll is all-or-nothing; add one by one so a single miss cannot fail the install.
      await Promise.all(
        [...SHELL, ...assets].map((url) => cache.add(url).catch(() => {})),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;

  // Hashed build assets never change under the same name: serve from cache, fetch once.
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              void caches.open(CACHE).then((c) => c.put(request, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  // Pages: network first, so a new build shows at once; the cached shell is the offline fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            void caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match("/"))),
    );
    return;
  }

  // Everything else (icons, manifest): cache as a fallback only.
  // Never fall back to the shell here - returning HTML for a script or style
  // is what produced the blank screen, as the browser rejects it on MIME type.
  event.respondWith(fetch(request).catch(() => caches.match(request)));
});
