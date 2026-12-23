// Service worker — cachea la app (HTML autocontenido) para uso offline.
// La app es un único HTML con todo embebido, así que cachear index.html
// y los recursos de la PWA alcanza para funcionar sin conexión.
const CACHE = "columna-20261223131024";
const CORE = [
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())
  );
});

// El origen (github.io) lo comparten otras PWA: solo se borran las cachés viejas de
// ESTA app. Las teselas del 3D viven en "colest-teselas-v1" y sobreviven a la actualización.
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("columna-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // relieve e imágenes de otros servidores: los maneja la app (src/3d/dem.js)
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => {
      if (hit) return hit;
      return fetch(e.request).then(resp => {
        if (resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        }
        return resp;
      }).catch(() => e.request.mode === "navigate"
        ? caches.open(CACHE).then(c => c.match("./index.html")) : Response.error());
    })
  );
});
