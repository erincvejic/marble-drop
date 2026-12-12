// Marble drop offline helper.
// First visit: saves the game on the device. After that the game always opens from the saved copy,
// and when there is internet it quietly fetches any new version, which shows on the next launch.
// If you change the list of files below, also change the version number.
const CACHE = 'marble-drop-v1';
const FILES = ['./', './index.html', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const key = req.mode === 'navigate' ? './index.html' : req;
    const saved = await cache.match(key, {ignoreSearch: true});
    const fresh = fetch(req, {cache: 'no-cache'}).then(res => {
      if (res.ok) cache.put(key, res.clone());
      return res;
    }).catch(() => null);
    if (saved) { e.waitUntil(fresh); return saved; }
    return (await fresh) || new Response('Marble drop needs internet the first time it opens.', {status: 503, headers: {'Content-Type': 'text/plain'}});
  }));
});
