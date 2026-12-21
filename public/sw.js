const CACHE_NAME = 'storyhub-app-v1';
const CORE_ASSETS = [
  './assets/css/style.css',
  './assets/js/app.js',
  './assets/img/logo.svg',
  './assets/img/favicon.svg',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Static assets: stale-while-revalidate
  if (url.pathname.includes('/assets/') || url.pathname.endsWith('.png') || url.pathname.endsWith('.svg')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const network = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        }).catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  // HTML / PHP navigation: network-first with clean offline fallback
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req).catch(() =>
        new Response(
          '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · StoryHub</title><style>body{font-family:system-ui,-apple-system,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;background:#f8fafc;color:#09090b;text-align:center}.card{max-width:360px;background:#fff;padding:28px;border-radius:16px;border:1px solid #e4e4e7;box-shadow:0 8px 24px rgba(0,0,0,.06)}button{margin-top:14px;background:#09090b;color:#fff;border:0;border-radius:10px;padding:10px 18px;font-weight:600;cursor:pointer}</style></head><body><div class="card"><h2>You are offline</h2><p>Check your internet connection and tap retry to continue reading on StoryHub.</p><button onclick="location.reload()">Retry</button></div></body></html>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        )
      )
    );
  }
});
