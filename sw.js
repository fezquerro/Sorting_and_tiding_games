// Offline support. Online: always the newest files. Offline or very slow: the saved copy.
// Add any new file to FILES so it is also available offline.
const CACHE = 'all-sorted-v12';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/app.js', 'js/admin.js', 'js/core.js', 'js/art.js', 'js/things.js',
  'js/games/gems.js', 'js/games/pictures.js', 'js/games/rooms.js', 'js/games/tidy.js', 'js/games/scenes.js', 'js/games/bottles.js', 'js/games/shelves.js', 'js/games/blend.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  // Only touch this app's caches: other github.io projects share the same origin.
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('all-sorted-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function respond(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request, { ignoreSearch: true });
  const fresh = fetch(request.url, { cache: 'no-cache' }).then(res => {
    if (res.ok) cache.put(request.url, res.clone());
    return res;
  });
  if (!saved) return fresh;
  const slow = new Promise(resolve => setTimeout(resolve, 2500, saved));
  return Promise.race([fresh.then(res => (res.ok ? res : saved)).catch(() => saved), slow]);
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method === 'GET' && request.url.startsWith(self.registration.scope)) event.respondWith(respond(request));
});
