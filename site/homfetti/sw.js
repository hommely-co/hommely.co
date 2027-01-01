// Homfetti service worker: makes the app installable and opens fast. Group data is never cached.
const CACHE = "homfetti-v38";
const SHELL = ["./", "app.js", "app.css", "games.js", "games.css", "letters.js", "books.js", "books.css", "say.js", "say.css", "media.js", "home.js", "home.css", "memory-words.js", "memory.js", "memory.css", "together.js", "together-art.js", "together.css", "invites.js", "invites.css", "invite-scenes.js", "own.js", "own.css", "cards.js", "cards.css", "letters.css", "qrcode.js", "img/pip.svg", "img/flit.svg", "img/spark.svg", "img/nook.svg", "img/icon-192.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith("/homfetti/")) return;
  // Network first, fall back to the saved copy when offline.
  e.respondWith(
    fetch(e.request, { cache: "no-cache" }).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("./")))
  );
});
