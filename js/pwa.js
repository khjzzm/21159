// Service Worker 등록과 업데이트 적용
//
// 새 버전이 배포되면 새 워커가 설치되자마자 페이지를 넘겨받는다(controllerchange).
// 그 순간 이 페이지는 이전 버전의 파일로 그려져 있으므로 다시 열어야 한다.
//   - 지켜보는 사람이 없거나(탭이 가려짐) 아무 작업도 하지 않는 중이면 조용히 다시 연다.
//   - 타이머가 돌고 있거나 입력 중이면 방해하지 않고, 누를 때까지 남아 있는 "새 버전" 버튼을 띄운다.
// 이 페이지가 어느 배포의 파일로 그려졌는지 (스크립트 주소의 ?v= 값)
var PAGE_BUILD = (document.currentScript && document.currentScript.src.split('?v=')[1]) || '';

if ('serviceWorker' in navigator) {
    var hadController = !!navigator.serviceWorker.controller;   // 처음 설치인지 업데이트인지 구분
    var reloading = false;
    var lastInput = 0;
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (type) {
        window.addEventListener(type, function () { lastInput = Date.now(); }, { passive: true, capture: true });
    });

    // 다시 열면 하던 일을 잃는 상태 (탭이 가려져 있어도 지켜야 한다: 타이머는 화면이 꺼져도 돈다)
    var hasWork = function () {
        var pause = document.getElementById('pauseBtn');                       // 타이머 실행 중
        if (pause && pause.style.display !== 'none') return true;
        if (document.fullscreenElement) return true;
        if (document.querySelector('.sc-overlay, .pr-modal-overlay, .cmdk-overlay')) return true;   // 창이 열려 있음
        var active = document.activeElement;
        return !!(active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName));  // 입력 중
    };

    var applyUpdate = function () {
        if (reloading) return;
        // 보고 있는 중이면 방금까지 만지던 화면을 갑자기 바꾸지 않는다
        var watching = !document.hidden && Date.now() - lastInput < 20000;
        if (hasWork() || watching) {
            showUpdateNotification();
        } else {
            reloading = true;
            window.location.reload();
        }
    };

    // 새 워커에게 배포 표시를 물어, 이 페이지가 그보다 오래된 파일로 그려졌을 때만 다시 연다.
    // (배포 직후에 연 페이지는 이미 새 파일로 그려져 있으므로 다시 열 필요가 없다.)
    var checkStale = function () {
        var worker = navigator.serviceWorker.controller;
        if (!worker || !PAGE_BUILD) return;
        var channel = new MessageChannel();
        channel.port1.onmessage = function (event) {
            if (event.data && event.data !== PAGE_BUILD) applyUpdate();
        };
        worker.postMessage('get-build', [channel.port2]);
    };

    navigator.serviceWorker.addEventListener('controllerchange', function () {
        // 첫 방문에서 워커가 처음 자리 잡는 것은 업데이트가 아니다
        if (!hadController) { hadController = true; return; }
        checkStale();
    });

    // 탭으로 돌아왔을 때: 미뤄 둔 업데이트가 있으면 적용하고, 그 사이 배포가 있었는지도 확인한다
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) return;
        if (document.querySelector('.pwa-update-button')) applyUpdate();
        else checkStale();
    });

    window.addEventListener('load', function () {
        // updateViaCache: 'none' → sw.js 를 확인할 때 브라우저 HTTP 캐시(10분)를 거치지 않는다
        navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(function (registration) {
            // 이미 받아 놓고 대기 중인 새 워커가 있으면 바로 넘겨받게 한다
            if (registration.waiting && navigator.serviceWorker.controller) registration.waiting.postMessage('skip-waiting');

            // 설치해 둔 앱은 며칠씩 열려 있다: 화면으로 돌아올 때와 1시간마다 새 버전을 확인한다
            var lastCheck = Date.now();
            var check = function () {
                if (Date.now() - lastCheck < 60000) return;
                lastCheck = Date.now();
                registration.update().catch(function () { /* 오프라인이면 다음에 */ });
            };
            document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
            window.addEventListener('online', check);
            setInterval(check, 60 * 60 * 1000);
        }).catch(function (error) {
            console.error('SW 등록 실패:', error);
        });
    });
}

// PWA 설치 프롬프트
let deferredPrompt;

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallPrompt();
});

window.addEventListener('appinstalled', () => {
    hideInstallPrompt();
    deferredPrompt = null;
    showToast('21-15-9 앱이 설치되었습니다!');
});

// 닫은 뒤 30일 동안은 설치 버튼을 다시 띄우지 않는다
var INSTALL_DISMISS_KEY = 'pwa-install-dismissed';
var INSTALL_DISMISS_MS = 30 * 24 * 60 * 60 * 1000;

function isInstallDismissed() {
    try {
        return Date.now() - Number(localStorage.getItem(INSTALL_DISMISS_KEY) || 0) < INSTALL_DISMISS_MS;
    } catch (e) {
        return false;
    }
}

function showInstallPrompt() {
    if (document.getElementById('pwa-install-btn') || isInstallDismissed()) return;

    const wrap = document.createElement('div');
    wrap.id = 'pwa-install-btn';
    wrap.className = 'pwa-install';

    const btn = document.createElement('button');
    btn.textContent = '앱 설치';
    btn.className = 'pwa-install-button';

    btn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
        hideInstallPrompt();
    });

    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    closeBtn.className = 'pwa-install-close';
    closeBtn.setAttribute('aria-label', '닫기');
    closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        try { localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now())); } catch (err) { /* 저장 실패는 무시 */ }
        hideInstallPrompt();
    });

    wrap.appendChild(btn);
    wrap.appendChild(closeBtn);
    document.body.appendChild(wrap);

    // 10초 후 자동 숨김
    setTimeout(() => hideInstallPrompt(), 10000);
}

function hideInstallPrompt() {
    const btn = document.getElementById('pwa-install-btn');
    if (btn) btn.remove();
}

// 누를 때까지 남아 있는 "새 버전" 버튼 (자동으로 사라지지 않는다)
function showUpdateNotification() {
    if (document.querySelector('.pwa-update-button')) return;
    const btn = document.createElement('button');
    btn.textContent = '새 버전 업데이트';
    btn.className = 'pwa-update-button';
    btn.addEventListener('click', () => window.location.reload());
    document.body.appendChild(btn);
}

// 오프라인/온라인 상태 감지
window.addEventListener('online', () => showToast('인터넷에 연결되었습니다'));
window.addEventListener('offline', () => showToast('오프라인 모드 - 캐시된 데이터 사용'));
