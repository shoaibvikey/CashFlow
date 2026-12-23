// The build replaces these values with the current static app files and hash.
const files = __CASHFLOW_FILES__;
const prefix = 'cashflow-shell-' + encodeURIComponent(self.registration.scope) + '-';
const cacheName = prefix + '__CASHFLOW_VERSION__';
const urls = files.map(file => new URL(file, self.registration.scope).href);
const allowed = new Set(urls);
const shell = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(urls)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.open(cacheName).then(cache => cache.match(shell))));
  } else if (allowed.has(request.url)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(request).then(hit => hit || fetch(request))));
  }
  // Auth, API responses and user financial data are never cached here.
});
