// 사람이 읽는 버전. tools/bump-version.js 가 올린다.
const VERSION = 'v1.14.40';
// 배포 표시: HTML 이 CSS/JS 에 붙이는 ?v= 값과 같다. 페이지가 "내가 최신인가"를 확인할 때도 쓴다.
const BUILD = '1797830540';
// 배포마다 달라야 이전 배포의 저장본이 지워진다 (서버에서 빌드하면 VERSION 은 같을 수 있다)
const CACHE_NAME = '21-15-9-' + VERSION + '-' + BUILD;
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
  '/weightlifting-record/ranking.js',
  '/weightlifting-record/ranking-data.js',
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
  '/privacy/',
  '/privacy/index.html',
  '/my/',
  '/my/index.html',
  '/my/my.js',
  '/my/my.css',
  '/plan/',
  '/plan/index.html',
  '/plan/plan.js',
  '/plan/plan.css',
  '/log/',
  '/log/index.html',
  '/log/log.js',
  '/log/log.css',
  '/warmup/',
  '/warmup/index.html',
  '/warmup/warmup.js',
  '/benchmark/items.js',
  '/js/wod-page.js',
  '/js/record-sync.js',
  '/js/wod-links.js',
  '/css/wod.css',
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
//
// HTML   : 항상 서버에 새로 확인한다(브라우저 HTTP 캐시도 건너뜀). 오프라인일 때만 저장본을 쓴다.
// CSS/JS : HTML 이 ?v=<배포 시각> 을 붙여 부른다. 주소가 버전까지 똑같은 저장본이 있을 때만 그것을 쓰고,
//          없으면 서버에서 받아 저장한다. 그래서 새 HTML 에는 언제나 새 CSS/JS 가 붙는다.
//          (예전에는 ?v= 를 무시하고 찾아서, 새 HTML 에 이전 CSS/JS 가 섞여 나왔다.)
// 그 밖  : 이미지·글꼴·데이터는 저장본 우선.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // 외부 요청은 무시 (GA, AdSense 등)
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigate(request));
    return;
  }
  event.respondWith(handleAsset(request));
});

async function handleNavigate(request) {
  try {
    // GitHub Pages 는 HTML 에 max-age=600 을 붙인다. no-cache 로 매번 서버에 바뀌었는지 묻는다.
    const response = await fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' });
    // 주소 끝에 / 가 붙는 등 서버가 주소를 옮겼으면 브라우저가 그 주소로 다시 가게 한다
    if (response.redirected) return Response.redirect(response.url, 302);
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request.url, copy));
      return response;
    }
    // 404 등 에러 응답 → 저장된 404 페이지
    return (await caches.match('/404.html')) || response;
  } catch (err) {
    // 오프라인: 같은 주소의 저장본, 없으면 홈
    return (await caches.match(request.url, { ignoreSearch: true })) || (await caches.match('/')) || Response.error();
  }
}

async function handleAsset(request) {
  // 버전까지 같은 저장본
  const exact = await caches.match(request);
  if (exact) return exact;
  try {
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
    }
    return response;
  } catch (err) {
    // 오프라인: 버전이 달라도 설치 때 받아 둔 저장본으로 버틴다
    return (await caches.match(request, { ignoreSearch: true })) || Response.error();
  }
}

// 페이지가 새 워커를 바로 쓰겠다고 알려 올 때
self.addEventListener('message', event => {
  if (event.data === 'skip-waiting') self.skipWaiting();
  // 페이지가 자기가 최신 배포로 그려졌는지 확인하려고 묻는다
  if (event.data === 'get-build' && event.ports[0]) event.ports[0].postMessage(BUILD);
});
