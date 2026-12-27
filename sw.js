const scope = new URL(self.registration.scope);
const prefix = 'tangobravo-preview:' + scope.pathname + ':';
const cacheName = prefix + 'v13';
const shell = new URL('index.html', scope).href;
const assets = ['index.html', 'tb-calc-48.png', 'tb-calc-180.png', 'tb-calc-192.png', 'tb-calc-512.png', 'tb-calc-maskable.png', 'tb-shield.webp', 'bb-wellness.webp', 'manifest.json'].map(path => new URL(path, scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(assets.map(url => new Request(url, {cache: 'reload'})))
  ).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== cacheName)
    .map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isShell = request.mode === 'navigate' && url.origin === scope.origin
    && (url.pathname === scope.pathname || url.pathname === new URL(shell).pathname);
  if (!isShell && !assets.includes(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(request);
      if (response.ok) {
        const key = isShell ? shell : url.href;
        if (!url.search && response.type === 'basic') {
          await cache.put(key, response.clone()).catch(() => {});
        }
        return response;
      }
      if (response.status < 500) return response;
    } catch (error) {
      // Local assets are available after one successful online install.
    }
    return (await cache.match(isShell ? shell : url.href)) || Response.error();
  })());
});

