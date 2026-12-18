// 에러 트래킹 (콘솔 + localStorage)
(function() {
    var ERROR_KEY = 'error-log';
    var MAX_ERRORS = 50;

    function logError(entry) {
        try {
            var logs = JSON.parse(localStorage.getItem(ERROR_KEY) || '[]');
            logs.push(entry);
            if (logs.length > MAX_ERRORS) logs = logs.slice(-MAX_ERRORS);
            localStorage.setItem(ERROR_KEY, JSON.stringify(logs));
        } catch (e) { /* localStorage 용량 초과 시 무시 */ }
    }

    window.onerror = function(msg, src, line, col) {
        logError({ t: Date.now(), m: msg, s: src, l: line, c: col });
    };

    window.onunhandledrejection = function(e) {
        logError({ t: Date.now(), m: 'Promise: ' + (e.reason && e.reason.message || e.reason) });
    };
})();

// 공통 상수
const KG_TO_LB = 2.20462;
const LB_TO_KG = 0.453592;
let currentUnit = 'kg';

// 단위 변환 함수
function convertWeight(weight, fromUnit, toUnit) {
    if (fromUnit === toUnit) return weight;
    return fromUnit === 'kg'
        ? (weight * KG_TO_LB).toFixed(2)
        : (weight * LB_TO_KG).toFixed(2);
}

/**
 * 모든 단위 표시 요소 업데이트
 */
function updateUnitDisplay() {
    document.querySelectorAll('.unit-display').forEach(span => {
        span.textContent = currentUnit;
    });
}

// 토스트 메시지 표시 함수
function showToast(message) {
    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.textContent = message;
    document.getElementById('toast-container').appendChild(toast);

    setTimeout(function() {
        toast.classList.add('show');
        setTimeout(function() {
            toast.classList.remove('show');
            setTimeout(function() { toast.remove(); }, 300);
        }, 2000);
    }, 100);
}

// HTML 이스케이프
function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// 오프라인 안내 배너 (el: 배너로 바꿀 요소)
function showOfflineBanner(el, msg) {
    el.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1 1l22 22M16.72 11.06A10.94 10.94 0 0119 12.55M5 12.55a10.94 10.94 0 015.17-2.39M10.71 5.05A16 16 0 0122.56 9M1.42 9a15.91 15.91 0 014.7-2.88M8.53 16.11a6 6 0 016.95 0M12 20h.01"/></svg>' +
        '<strong>오프라인 상태입니다</strong>' + (msg || '인터넷 연결 후 다시 시도해주세요.');
    el.className = 'offline-banner';
    el.style.display = 'block';
}

// Web Share API 헬퍼
// url: 생략하면 현재 페이지, false면 URL 제외
function shareContent(title, text, url) {
    var includeUrl = url !== false;
    if (includeUrl && !url) url = window.location.href;

    if (navigator.share) {
        var shareData = { title: title, text: text };
        if (includeUrl) shareData.url = url;
        navigator.share(shareData).catch(function () {});
    } else {
        var copyText = includeUrl ? text + '\n' + url : text;
        navigator.clipboard.writeText(copyText).then(function () {
            showToast('클립보드에 복사되었습니다');
        }).catch(function () {
            showToast('복사에 실패했습니다.');
        });
    }
}

// placeholder 업데이트 함수
function updatePlaceholders() {
    if (window.location.pathname.includes('convert')) return;
    document.querySelectorAll('.weight-input').forEach(function(el) {
        el.placeholder = '무게(' + currentUnit.toLowerCase() + ')';
    });
}

// 공통 이벤트 핸들러
document.addEventListener('DOMContentLoaded', function() {
    updatePlaceholders();

    document.querySelectorAll('.unit-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            if (window.location.pathname.includes('convert')) return;
            if (this.classList.contains('active')) return;

            var newUnit = this.dataset.unit;
            var oldUnit = currentUnit;

            document.querySelectorAll('.unit-btn').forEach(function(b) {
                b.classList.remove('active');
            });
            this.classList.add('active');

            document.querySelectorAll('.weight-input').forEach(function(input) {
                var weight = input.value;
                if (weight) {
                    input.value = convertWeight(weight, oldUnit, newUnit);
                }
            });

            currentUnit = newUnit;
            updatePlaceholders();
            updateUnitDisplay();

            if (typeof updateResults === 'function') updateResults();
            if (typeof calculateAll === 'function') calculateAll();
        });
    });

    initSkipLink();
});

// Skip-to-content 링크 초기화
function initSkipLink() {
    // 메인 콘텐츠 영역에 id 부여
    const main = document.querySelector('main');
    if (main && !main.id) {
        main.id = 'main-content';
    }

    const targetId = main ? 'main-content' : 'content';

    // skip link 삽입
    const skipLink = document.createElement('a');
    skipLink.href = '#' + targetId;
    skipLink.className = 'skip-link';
    skipLink.textContent = '본문으로 건너뛰기';
    document.body.insertBefore(skipLink, document.body.firstChild);
}
