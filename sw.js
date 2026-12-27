// Increment the shell version when deploying new assets.
const prefix = 'coursereg-shell-';
const cacheName = prefix + '1';
const files = [
  './',
  'index.html',
  'style.css',
  'app.js',
  'details.js',
  'manifest.webmanifest',
  'assets/mark.svg',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/gsap.min.js',
  'assets/chart.umd.js',
  'assets/jetbrains-mono.woff2',
  'assets/plus-jakarta-sans.woff2',
  'data/metadata.json',
  'data/coursereg_data.json',
];
const urls = new Set(files.map((file) => new URL(file, self.registration.scope).href));
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(files.map((file) => new Request(file, { cache: 'reload' })));
    })(),
  ),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !urls.has(req.url)) return;
  // Refresh reports and the shell online, fall back to the last successful response.
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      try {
        const res = await fetch(req);
        if (res.ok) {
          try {
            await cache.put(req, res.clone());
          } catch {}
          return res;
        }
        return (await cache.match(req)) || res;
      } catch (err) {
        return (await cache.match(req)) || Response.error();
      }
    })(),
  );
});
