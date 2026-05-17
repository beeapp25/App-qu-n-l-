// Dòng Tiền - Service Worker v7
// Cache ngoại tuyến cho font và Chart.js
const CACHE_NAME = 'dong-tien-v7';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js'
];

// Cài đặt: cache tất cả assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS_TO_CACHE).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

// Kích hoạt: xoá cache cũ
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch: cache-first cho assets, network-first cho trang chính
self.addEventListener('fetch', event => {
  const url = event.request.url;

  // Bỏ qua chrome-extension và non-http
  if (!url.startsWith('http')) return;

  // Cache-first cho font và thư viện JS
  if (url.includes('fonts.googleapis') || url.includes('fonts.gstatic') || url.includes('jsdelivr')) {
    event.respondWith(
      caches.match(event.request).then(cached => {
        if (cached) return cached;
        return fetch(event.request).then(res => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          return res;
        }).catch(() => new Response('', { status: 503 }));
      })
    );
    return;
  }

  // Network-first cho trang chính (luôn lấy bản mới nhất)
  if (url.includes('index.html') || url.endsWith('/')) {
    event.respondWith(
      fetch(event.request)
        .then(res => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
  }
});
