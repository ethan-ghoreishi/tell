// Tell 8's offline worker, written by hand because Tell 6's worker covers this address too and, when
// it updates, deletes every cache named the way Workbox names them. The build puts BUILD and FILES
// ([path, integrity]) above this line.
const OURS = 'tell-decide@';
const CACHE = OURS + BUILD;
const at = (path) => new URL(path, self.registration.scope).href;

self.addEventListener('install', (event) => {
  // Every file must be exactly the one this build made, so a half-updated host can't mix two versions.
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FILES.map(([path, integrity]) => new Request(at(path), { integrity, cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => Promise.all(names.filter((name) => name.startsWith(OURS) && name !== CACHE).map((name) => caches.delete(name)))),
  );
});

// A new version waits until its owner asks for it, or until every tab of Tell Decide has been closed.
self.addEventListener('message', (event) => {
  if (event.data === 'update') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const wanted = request.mode === 'navigate' ? at('index.html') : request.url;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(wanted))
      .then((hit) => hit ?? fetch(request)),
  );
});
