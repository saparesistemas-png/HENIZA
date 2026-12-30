/* HENIZA - service worker PWA v5
   Página (HTML) sempre da rede primeiro: cache-first prendia o
   aparelho numa versão velha pedindo pedaços que já não existem,
   e recarregar devolvia a mesma tela de erro. Só os arquivos com
   nome versionado (/assets/) ficam em cache. */
const CACHE = 'heniza-v5';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  const isAsset = url.pathname.startsWith('/assets/');
  if (!isAsset) {
    // Navegação e HTML: rede primeiro, cache só sem sinal.
    event.respondWith(fetch(request).catch(() => caches.match(request)));
    return;
  }
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, clone)).catch(() => {});
        }
        return response;
      });
    })
  );
});
