// Service Worker 등록
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            showUpdateNotification();
                        }
                    });
                });
            })
            .catch(error => {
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

function showUpdateNotification() {
    const btn = document.createElement('button');
    btn.textContent = '새 버전 업데이트';
    btn.className = 'pwa-update-button';

    btn.addEventListener('click', () => window.location.reload());
    document.body.appendChild(btn);

    setTimeout(() => btn.remove(), 10000);
}

// 오프라인/온라인 상태 감지
window.addEventListener('online', () => showToast('인터넷에 연결되었습니다'));
window.addEventListener('offline', () => showToast('오프라인 모드 - 캐시된 데이터 사용'));
