// Offline-Cache: Antwort sofort aus dem Cache, im Hintergrund aktualisieren.
const CACHE = 'marathon-prep-v2';
const FILES = [
  './', 'index.html', 'style.css', 'app.js', 'plan.js', 'paces.js', 'store.js',
  'catalog.js', 'tally.js', 'suggest.js', 'migrate.js',
  'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-512.png',
];

self.addEventListener('install', e => {
  // cache: 'reload' umgeht den HTTP-Cache, damit nie alte und neue Dateien gemischt werden.
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      const fresh = fetch(e.request)
        .then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; })
        .catch(() => cached);
      if (cached) e.waitUntil(fresh);
      return cached || fresh;
    })
  );
});
