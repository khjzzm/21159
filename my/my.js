/**
 * My Page: 이 기기에 저장된 기록을 한곳에서 보고 백업·옮기기·보호를 한다.
 * 데이터 처리는 js/transfer.js 의 SiteData 가 맡는다.
 */
(function () {
    'use strict';

    var tr = window.t || function (s) { return s; };
    var lang = (window.I18N && I18N.lang) || 'ko';
    var locale = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' }[lang];
    var L = (window.I18N && I18N.url) || function (path) { return path; };

    function renderSummary() {
        var info = SiteData.summary();
        var state = SiteData.backupState();

        document.getElementById('my-total').textContent = info.total;
        var backupEl = document.getElementById('my-backup');
        backupEl.textContent = state.at ? new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(new Date(state.at)) : '—';
        document.getElementById('my-backup-sub').textContent = !state.hasData ? '기록이 없습니다'
            : !state.at ? '아직 백업한 적이 없습니다'
            : state.changed ? '백업 뒤에 바뀐 기록이 있습니다' : '최신 상태입니다';

        // 상태 띠
        var banner = document.getElementById('my-banner');
        banner.hidden = !(state.hasData && state.changed);
        banner.querySelector('span').textContent = state.at ? '마지막 백업 뒤에 기록이 바뀌었습니다. 다시 백업해 두세요.' : '기록이 이 기기에만 있습니다. 지금 한 번 백업해 두세요.';

        document.getElementById('my-items').innerHTML = info.items.map(function (item) {
            // 1RM·역도 이력은 두 계산기에 나뉘어 있어, 페이지로 보내지 않고 여기서 창으로 보여 준다
            var open = item.key === 'pr-history'
                ? '<a class="plain-link" href="' + L(item.href) + '" data-open="pr-history">'
                : '<a class="plain-link" href="' + L(item.href) + '">';
            return '<li class="' + (item.count ? '' : 'is-empty') + '">' + open +
                '<span class="my-item-name">' + item.label + '</span>' +
                '<span class="my-item-count" data-no-i18n>' + (item.count ? item.count : '—') + '</span>' +
                '<span class="my-item-go" aria-hidden="true">→</span></a></li>';
        }).join('');

        ['my-export', 'my-share', 'my-transfer', 'my-clear'].forEach(function (id) {
            document.getElementById(id).disabled = !state.hasData;
        });
    }

    function renderPersist() {
        var statusEl = document.getElementById('my-persist-status');
        var btn = document.getElementById('my-persist');
        SiteData.persisted().then(function (on) {
            if (on === null) {
                statusEl.textContent = '이 브라우저는 저장 보호를 지원하지 않습니다.';
                btn.hidden = true;
            } else if (on) {
                statusEl.textContent = '보호 중: 브라우저가 이 사이트의 기록을 알아서 지우지 않습니다.';
                statusEl.className = 'my-status is-on';
                btn.hidden = true;
            } else {
                statusEl.textContent = '보호 꺼짐: 저장 공간이 부족하거나 오래 방문하지 않으면 브라우저가 기록을 지울 수 있습니다.';
                statusEl.className = 'my-status is-off';
                btn.hidden = false;
            }
        });
    }

    document.getElementById('my-persist').addEventListener('click', function () {
        SiteData.persist().then(function (granted) {
            showToast(tr(granted ? '저장 보호를 켰습니다.' : '브라우저가 허용하지 않았습니다. 홈 화면에 추가한 뒤 다시 눌러 보세요.'));
            renderPersist();
        });
    });

    // ---------- 백업 ----------
    document.getElementById('my-export').addEventListener('click', function () {
        SiteData.exportFile().then(renderSummary);
    });
    var shareBtn = document.getElementById('my-share');
    if (!SiteData.canShareFile()) shareBtn.hidden = true;
    shareBtn.addEventListener('click', function () {
        SiteData.exportFile({ share: true }).then(renderSummary);
    });
    document.getElementById('my-transfer').addEventListener('click', SiteData.openTransfer);

    var fileInput = document.getElementById('my-file');
    document.getElementById('my-import').addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
        if (!fileInput.files[0]) return;
        SiteData.readFile(fileInput.files[0]).then(SiteData.askImport, function () {
            showToast(tr('21-15-9 기록 파일이 아닙니다.'));
        });
        fileInput.value = '';
    });

    document.getElementById('my-clear').addEventListener('click', function () {
        if (!confirm(tr('이 기기에 저장된 기록을 모두 지웁니다. 되돌릴 수 없습니다. 계속할까요?'))) return;
        SiteData.clearAll();
        showToast(tr('기록을 모두 지웠습니다.'));
        renderSummary();
    });

    // iOS Safari: 홈 화면에 추가하지 않으면 7일간 방문이 없을 때 기록이 지워질 수 있다
    var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios && !standalone) document.getElementById('my-ios').hidden = false;

    document.getElementById('my-items').addEventListener('click', function (e) {
        var link = e.target.closest('[data-open="pr-history"]');
        if (!link || typeof showPRModal !== 'function') return;
        e.preventDefault();
        showPRModal(null);
    });
    // 창에서 이력을 지우면 개수와 백업 상태를 다시 그린다
    document.addEventListener('pr-history-change', renderSummary);

    renderSummary();
    renderPersist();
})();
