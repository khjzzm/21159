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

function showInstallPrompt() {
    if (document.getElementById('pwa-install-btn')) return;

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
    closeBtn.textContent = '✕';
    closeBtn.className = 'pwa-install-close';
    closeBtn.setAttribute('aria-label', '닫기');
    closeBtn.addEventListener('click', (e) => { e.stopPropagation(); hideInstallPrompt(); });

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
