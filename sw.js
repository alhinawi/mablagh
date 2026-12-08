// sw.js — تخزين مؤقت عشان الأداة تشتغل من غير نت بعد أول تحميل
// بنقدّم النسخة المخزّنة فورًا، وبنحدّثها في الخلفية (stale-while-revalidate)
const CACHE = 'tafqeet-v2';
const SHELL = [
  './',
  './index.html',
  './404.html',
  './assets/style.css',
  './assets/app.js',
  './assets/tafqeet.js',
  './assets/fonts/plex-arabic-400.woff2',
  './assets/fonts/plex-latin-400.woff2',
  './assets/fonts/plex-arabic-600.woff2',
  './assets/fonts/plex-latin-600.woff2',
  './assets/fonts/plex-arabic-700.woff2',
  './assets/fonts/plex-latin-700.woff2',
  './favicon.svg',
  './apple-touch-icon.png',
  './og.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const fresh = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => {
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return Response.error();
        });
      return cached || fresh;
    })
  );
});
