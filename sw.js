const CACHE_NAME = '21-15-9-v1.14.10';
const urlsToCache = [
  '/',
  '/index.html',
  '/weightlifting/',
  '/weightlifting/index.html',
  '/nsca/',
  '/nsca/index.html',
  '/convert/',
  '/convert/index.html',
  '/plates/',
  '/plates/index.html',
  '/crossfit-wod/',
  '/crossfit-wod/index.html',
  '/timer/',
  '/timer/index.html',
  '/weightlifting-record/',
  '/weightlifting-record/index.html',
  '/hero-wod/',
  '/hero-wod/index.html',
  '/search-wod/',
  '/search-wod/index.html',
  '/css/common.css',
  '/css/nav.css',
  '/css/index.css',
  '/css/404.css',
  '/css/lift-controls.css',
  '/js/i18n.js',
  '/i18n/en.js',
  '/i18n/ja.js',
  '/i18n/zh.js',
  '/js/nav.js',
  '/js/fx.js',
  '/js/script.js',
  '/js/landing.js',
  '/js/barbell3d.js',
  '/js/input-validation.js',
  '/js/pwa.js',
  '/js/pr-history.js',
  '/manifest.json',
  '/weightlifting/weightlifting.js',
  '/weightlifting/weightlifting.css',
  '/nsca/1rm.js',
  '/nsca/1rm.css',
  '/convert/convert.js',
  '/convert/convert.css',
  '/crossfit-wod/open.js',
  '/crossfit-wod/open.css',
  '/timer/timer.js',
  '/timer/timer-fx.js',
  '/timer/timer.css',
  '/weightlifting-record/records-data.js',
  '/weightlifting-record/records.js',
  '/weightlifting-record/records.css',
  '/plates/plates.js',
  '/plates/plates.css',
  '/hero-wod/hero-wod.js',
  '/hero-wod/hero-wod.css',
  '/hero-wod/hero_data.js',
  '/search-wod/search-wod.css',
  '/search-wod/search-wod.js',
  '/search-wod/wod-data.js',
  '/random-wod/',
  '/random-wod/index.html',
  '/random-wod/random-wod.css',
  '/random-wod/random-wod.js',
  '/erg/',
  '/erg/index.html',
  '/erg/erg.js',
  '/erg/erg.css',
  '/the-girls/',
  '/the-girls/index.html',
  '/the-girls/the-girls.js',
  '/the-girls/the-girls.css',
  '/open-percentile/',
  '/open-percentile/index.html',
  '/open-percentile/percentile.js',
  '/open-percentile/percentile-fx.js',
  '/open-percentile/percentile.css',
  '/my/',
  '/my/index.html',
  '/my/my.js',
  '/my/my.css',
  '/log/',
  '/log/index.html',
  '/log/log.js',
  '/log/log.css',
  '/warmup/',
  '/warmup/index.html',
  '/warmup/warmup.js',
  '/js/share-card.js',
  '/js/transfer.js',
  '/sinclair/',
  '/sinclair/index.html',
  '/sinclair/sinclair.js',
  '/percent/',
  '/percent/index.html',
  '/percent/percent.js',
  '/pace/',
  '/pace/index.html',
  '/pace/pace.js',
  '/hyrox/',
  '/hyrox/index.html',
  '/hyrox/hyrox.js',
  '/css/tools.css',
  '/js/lifting-points.js',
  '/benchmark/',
  '/benchmark/index.html',
  '/benchmark/benchmark.js',
  '/benchmark/wod-extra.js',
  '/benchmark/benchmark.css',
  '/assets/fonts/barlow-condensed-500.woff2',
  '/assets/fonts/barlow-condensed-600.woff2',
  '/assets/fonts/barlow-condensed-700.woff2',
  '/assets/fonts/roboto-mono-700.woff2',
  '/assets/favicon.svg',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
  '/assets/apple-touch-icon.png',
  '/404.html'
];

// Service Worker 설치
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
      .then(() => self.skipWaiting())
      .catch(err => console.error('SW: 캐시 실패', err))
  );
});

// Service Worker 활성화 - 이전 버전 캐시 삭제
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(
        names.filter(name => name !== CACHE_NAME).map(name => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

// 요청 가로채기
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // 외부 요청은 무시 (GA, AdSense 등)
  if (url.origin !== self.location.origin) return;

  // HTML 네비게이션 → Network First (배포 즉시 반영)
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
            return response;
          }
          // 404 등 에러 응답 → 캐시된 404 페이지 반환
          return caches.match('/404.html').then(r => r || response);
        })
        .catch(() => caches.match(event.request).then(r => r || caches.match('/')))
    );
    return;
  }

  // 정적 자산(CSS, JS, 이미지) → Cache First, 네트워크 폴백
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true })
      .then(cached => {
        if (cached) return cached;
        return fetch(event.request).then(response => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        });
      })
      .catch(() => caches.match('/'))
  );
});
