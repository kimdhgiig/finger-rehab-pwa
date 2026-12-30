// 离线优先 + 代码即时更新 Service Worker（v3）

const CACHE_NAME = 'finger-rehab-pwa-v3';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/protocol.js',
  './js/storage.js',
  './js/audio.js',
  './js/timer.js',
  './js/app.js',
  './public/images/icon-512.png',
  './public/images/icon-192.png',
  './public/images/step-1a-warm-soak.svg',
  './public/images/step-1-massage.svg',
  './public/images/step-2a-dip-stretch.svg',
  './public/images/step-2b-wrap.svg',
  './public/images/step-3a-pip-block.svg',
  './public/images/step-3b-dip-block.svg',
  './public/images/step-4a-place-hold.svg',
  './public/images/step-4b-pen-grip.svg',
  './public/images/step-5a-extension.svg',
  './public/images/step-5b-ice-elevate.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(PRECACHE_ASSETS.map((url) => cache.add(url)))
    )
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
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isCodeOrDoc = /\.(html|css|js|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');

  // HTML/CSS/JS 走 Network-First（在线立刻获取最新版，断网秒回退本地缓存）
  if (isCodeOrDoc) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // 图片/矢量图走 Cache-First + 后台静默更新
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
