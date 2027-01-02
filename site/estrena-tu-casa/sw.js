// Move-In Kit service worker: makes the app installable and lets it open without a connection.
// It keeps only the app's own page, code, styles and pictures. Nothing from /api (your records, files
// or account) ever passes through it or is saved by it.
const CACHE = "estrena-tu-casa-app-v1";
const SCOPE = "/estrena-tu-casa/";
const KEEP = /\.(?:m?js|css|svg|png|webmanifest|woff2?)$/;
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.add(SCOPE)).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("estrena-tu-casa-app-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith(SCOPE)) return;
  const page = r.mode === "navigate";
  if (!page && !KEEP.test(u.pathname)) return;
  // Always the newest version when online; the saved copy only when offline.
  e.respondWith(
    fetch(r, { cache: "no-cache" }).then((res) => {
      if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(page ? SCOPE : r, copy)); }
      return res;
    }).catch(() => caches.match(page ? SCOPE : r, { ignoreSearch: true }).then((hit) => hit || Response.error()))
  );
});
