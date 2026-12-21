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

    function readJson(key, fallback) {
        try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
    }
    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

    // ---------- 오늘 요약과 바로가기 (설치한 앱은 이 화면에서 시작한다) ----------
    function renderHome() {
        var now = new Date();
        document.getElementById('my-date').textContent = new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', weekday: 'long' }).format(now);

        var log = readJson('workout-log', []);
        var days = {};
        (Array.isArray(log) ? log : []).forEach(function (e) { if (e && e.d) days[e.d] = (days[e.d] || 0) + 1; });
        var today = iso(now);
        // 오늘(없으면 어제)부터 거슬러 이어진 날 수
        var cursor = new Date(now);
        if (!days[iso(cursor)]) cursor.setDate(cursor.getDate() - 1);
        var streak = 0;
        while (days[iso(cursor)]) { streak++; cursor.setDate(cursor.getDate() - 1); }
        document.getElementById('my-streak').textContent = streak;
        document.getElementById('my-today-count').textContent = days[today] || 0;
        document.getElementById('my-year-days').textContent = Object.keys(days).filter(function (d) { return d.slice(0, 4) === String(now.getFullYear()); }).length;

        // 최근 쓴 도구(없으면 많이 쓰는 도구)
        var recent = readJson('recent-tools', []);
        var fallback = [
            { href: '/timer/', label: 'Timer' }, { href: '/nsca/', label: '1RM Calculator' }, { href: '/plates/', label: 'Plate Calculator' },
            { href: '/random-wod/', label: 'Random WOD' }, { href: '/crossfit-wod/', label: 'Open Workouts' }, { href: '/benchmark/', label: 'My PR' }
        ];
        var tools = (Array.isArray(recent) ? recent : []).slice(0, 6);
        fallback.forEach(function (item) {
            if (tools.length < 6 && !tools.some(function (x) { return x.href === item.href; })) tools.push(item);
        });
        // 오늘 계획 (주간 플래너)
        var planned = (readJson('week-plan', {})[today] || []).filter(function (x) { return !x.done; });
        var planEl = document.getElementById('my-plan');
        if (planEl && planned.length) {
            document.getElementById('my-plan-list').textContent = planned.map(function (x) { return x.t; }).join(' · ');
            planEl.hidden = false;
        }

        // 즐겨찾기한 워크아웃
        var favs = readJson('fav-wods', []);
        var favBox = document.getElementById('my-favs');
        if (favBox && Array.isArray(favs) && favs.length) {
            document.getElementById('my-fav-list').innerHTML = favs.map(function (f) {
                return '<a class="plain-link" href="' + L('/wod/' + String(f.slug).replace(/[^a-z0-9-]/g, '') + '/') + '">' + String(f.name).replace(/</g, '&lt;') + '</a>';
            }).join('');
            favBox.hidden = false;
        }

        document.getElementById('my-quick').innerHTML = tools.map(function (item) {
            return '<a class="plain-link" href="' + L(item.href) + '">' + String(item.label).replace(/</g, '&lt;') + '</a>';
        }).join('');
    }

    // ---------- 내 기록 카드 ----------

    // 이름 목록에서 우선순위 순서로 앞쪽 몇 개를 고른다
    function pick(map, priority, limit) {
        var names = Object.keys(map).filter(function (n) { return String(map[n]).trim(); });
        names.sort(function (x, y) {
            var ix = priority.indexOf(x), iy = priority.indexOf(y);
            return (ix === -1 ? 999 : ix) - (iy === -1 ? 999 : iy) || (x < y ? -1 : 1);
        });
        return names.slice(0, limit).map(function (n) { return [n, String(map[n])]; });
    }

    // 1년 잔디를 카드 아래 칸에 그린다.
    // 정사각형은 한 줄(53주), 세로로 긴 스토리는 상·하반기 두 줄로 나눠 칸을 키운다.
    function drawYear(counts, year) {
        return function (ctx, box) {
            var first = new Date(year, 0, 1);
            var start = new Date(first);
            start.setDate(start.getDate() - start.getDay());
            var end = new Date(year, 11, 31);
            var weeks = Math.ceil((end - start) / 86400000 / 7) + 1;
            var gap = 4, labelH = 34, rowGap = 30;

            function cellFor(rows) {
                var perRow = Math.ceil(weeks / rows);
                var byWidth = (box.w - gap * (perRow - 1)) / perRow;
                var byHeight = ((box.h - rowGap * (rows - 1)) / rows - labelH - gap * 6) / 7;
                return Math.floor(Math.min(byWidth, byHeight, 34));
            }
            var rows = cellFor(2) > cellFor(1) ? 2 : 1;
            var cell = cellFor(rows);
            var perRow = Math.ceil(weeks / rows);
            var gridW = perRow * cell + (perRow - 1) * gap;
            var rowH = labelH + 7 * cell + 6 * gap;
            var totalH = rows * rowH + (rows - 1) * rowGap;
            var x0 = box.x + (box.w - gridW) / 2;
            var y0 = box.y + (box.h - totalH) / 2;
            var monthFmt = new Intl.DateTimeFormat(locale, { month: 'short' });
            ctx.font = '600 ' + Math.max(18, Math.min(26, cell)) + 'px "Barlow Condensed", "Pretendard Variable", sans-serif';
            ctx.textAlign = 'left';
            var cursor = new Date(start);
            for (var w = 0; w < weeks; w++) {
                var row = Math.floor(w / perRow), col = w % perRow;
                var top = y0 + row * (rowH + rowGap) + labelH;
                for (var d = 0; d < 7; d++) {
                    if (cursor.getFullYear() === year) {
                        var n = counts[iso(cursor)] || 0;
                        ctx.fillStyle = n === 0 ? 'rgba(255, 255, 255, 0.09)' : n === 1 ? 'rgba(224, 253, 83, 0.55)' : n === 2 ? 'rgba(224, 253, 83, 0.8)' : '#e0fd53';
                        ctx.fillRect(x0 + col * (cell + gap), top + d * (cell + gap), cell, cell);
                        if (cursor.getDate() === 1 && (rows === 2 || cursor.getMonth() % 2 === 0)) {
                            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                            ctx.fillText(monthFmt.format(cursor), x0 + col * (cell + gap), top - 10);
                        }
                    }
                    cursor.setDate(cursor.getDate() + 1);
                }
            }
        };
    }

    function buildCards() {
        var pages = [];
        var year = new Date().getFullYear();

        // 1) 올해 운동한 날 + 1년 잔디
        var log = readJson('workout-log', []);
        var counts = {};
        (Array.isArray(log) ? log : []).forEach(function (e) { if (e && e.d) counts[e.d] = (counts[e.d] || 0) + 1; });
        var days = Object.keys(counts).filter(function (d) { return d.slice(0, 4) === String(year); });
        if (days.length) {
            pages.push({
                kicker: 'Workout Log ' + year, title: tr('올해 운동한 날'), big: String(days.length), unit: tr('일'),
                sub: tr('전체 기록') + ' ' + log.length, draw: drawYear(counts, year), file: '21-15-9-log-' + year
            });
        }

        // 2) My PR: 근력(1RM 등)과 WOD 를 나눠 보여 준다
        var stats = readJson('benchmark-stats', {});
        var strength = {}, wods = {};
        Object.keys(stats).forEach(function (name) {
            if (/^\d+RM /.test(name)) strength[name] = stats[name];
            else wods[name] = stats[name];
        });
        var lifts = pick(strength, ['1RM Back Squat', '1RM Deadlift', '1RM Clean & Jerk', '1RM Squat Snatch', '1RM Front Squat', '1RM Bench Press', '1RM Squat Clean', '1RM Overhead Squat'], 8);
        if (lifts.length) {
            pages.push({
                kicker: 'My PR · Strength', title: lifts[0][0], big: lifts[0][1],
                rows: lifts.slice(1), sub: lifts.length > 1 ? '' : '', file: '21-15-9-pr-strength'
            });
        }
        var records = pick(wods, ['Fran', 'Grace', 'Helen', 'Diane', 'Murph', 'Cindy', 'Annie', 'Karen', 'Isabel', 'Jackie', 'DT', 'Fight Gone Bad'], 8);
        if (records.length) {
            pages.push({
                kicker: 'My PR · WOD', title: records[0][0], big: records[0][1],
                rows: records.slice(1), file: '21-15-9-pr-wod'
            });
        }

        // 3) Benchmark WOD (The Girls) 기록: { 'Fran_male': { min, sec } }
        var girls = readJson('bm-records', {});
        var girlMap = {};
        Object.keys(girls).forEach(function (key) {
            var rec = girls[key];
            if (!rec || (rec.min === '' && rec.sec === '') || (rec.min === undefined && rec.sec === undefined)) return;
            var name = key.replace(/_(male|female)$/, '');
            var amrap = name === 'Cindy' || name === 'Mary';
            girlMap[name] = amrap ? (rec.min || 0) + 'R+' + (rec.sec || 0) : (rec.min || 0) + ':' + pad(Number(rec.sec) || 0);
        });
        var girlRows = pick(girlMap, ['Fran', 'Grace', 'Isabel', 'Diane', 'Helen', 'Cindy', 'Annie', 'Karen'], 8);
        if (girlRows.length) {
            pages.push({
                kicker: 'Benchmark WODs', title: girlRows[0][0], big: girlRows[0][1],
                rows: girlRows.slice(1), file: '21-15-9-benchmark'
            });
        }

        // 4) 1RM · 역도 PR: 종목별 최고 기록
        if (typeof PRHistory !== 'undefined') {
            var summary = PRHistory.getSummary(null);
            var labels = {};
            Object.keys(PRHistory.LABELS).forEach(function (src) {
                Object.keys(PRHistory.LABELS[src]).forEach(function (k) { labels[k] = PRHistory.LABELS[src][k]; });
            });
            var bests = Object.keys(labels).filter(function (k) { return summary[k]; }).map(function (k) {
                return [tr(labels[k]), summary[k].best.weight + summary[k].best.unit];
            });
            if (bests.length) {
                pages.push({
                    kicker: 'Lifting PR', title: bests[0][0], big: bests[0][1],
                    rows: bests.slice(1, 9), file: '21-15-9-lifting-pr'
                });
            }
        }
        return pages;
    }

    document.getElementById('my-card').addEventListener('click', function () {
        var pages = buildCards();
        if (!pages.length) { showToast(tr('카드로 만들 기록이 아직 없습니다.')); return; }
        ShareCard.open({ pages: pages });
    });

    // ---------- 기본 설정 ----------
    (function initPrefs() {
        var prefs = window.SitePrefs ? SitePrefs.get() : {};
        var bwInput = document.getElementById('pref-bw');
        function paint() {
            document.querySelectorAll('[data-pref-unit]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-pref-unit') === (prefs.unit || 'kg')); });
            document.querySelectorAll('[data-pref-gender]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-pref-gender') === (prefs.gender || 'male')); });
        }
        function save() {
            if (window.SitePrefs) SitePrefs.set(prefs);
            paint();
        }
        document.querySelectorAll('[data-pref-unit]').forEach(function (b) {
            b.addEventListener('click', function () { prefs.unit = b.getAttribute('data-pref-unit'); save(); });
        });
        document.querySelectorAll('[data-pref-gender]').forEach(function (b) {
            b.addEventListener('click', function () { prefs.gender = b.getAttribute('data-pref-gender'); save(); });
        });
        bwInput.value = prefs.bw > 0 ? prefs.bw : '';
        bwInput.addEventListener('change', function () {
            var value = parseFloat(bwInput.value);
            if (value > 0 && value <= 300) prefs.bw = Math.round(value * 10) / 10;
            else delete prefs.bw;
            save();
        });
        paint();
    })();

    renderHome();
    renderSummary();
    renderPersist();
})();
