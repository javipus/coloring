// Service worker: makes the game work offline.
//
// On install, the worker downloads every file in FILES into a cache.
// After that, each request goes to the network first. A fresh response
// replaces the cached copy, so players who are online always get the latest
// version. When the network fails, the worker answers from the cache.
//
// A file that is missing from FILES still ends up in the cache the first
// time the player loads it while online. Listing it here means it is
// available offline right after install.

const CACHE = 'tintwork-v1';
const FILES = [
  "./",
  "index.html",
  "css/style.css",
  "icon.svg",
  "manifest.webmanifest",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "js/analyze.js",
  "js/app.js",
  "js/game.js",
  "js/geom.js",
  "js/render.js",
  "js/store.js",
  "js/pictures/balloons.js",
  "js/pictures/butterfly.js",
  "js/pictures/cat.js",
  "js/pictures/index.js",
  "js/pictures/mandala.js",
  "js/pictures/quilt.js",
  "js/pictures/reef.js",
  "js/pictures/succulents.js",
  "js/pictures/sunset.js"
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true }).then((hit) => hit || Response.error())),
  );
});
