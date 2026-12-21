/**
 * 운동 일지: 날짜별 기록을 이 기기(localStorage 'workout-log')에 저장한다.
 *   [{ id, d: 'YYYY-MM-DD', t: 제목, r: 결과, l: 'rx' | 'scaled' | '', m: 메모 }]
 */
(function () {
    'use strict';

    var KEY = 'workout-log';
    var tr = window.t || function (s) { return s; };
    var lang = (window.I18N && I18N.lang) || 'ko';
    var locale = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' }[lang];

    function load() {
        try {
            var list = JSON.parse(localStorage.getItem(KEY) || '[]');
            return Array.isArray(list) ? list.filter(function (e) { return e && e.d; }) : [];
        } catch (e) { return []; }
    }
    function save() {
        try { localStorage.setItem(KEY, JSON.stringify(entries)); }
        catch (e) { showToast(tr('저장 공간이 부족해 기록을 저장하지 못했습니다.')); }
    }

    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function iso(date) { return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()); }
    function parse(text) { var p = text.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
    function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
    }

    var entries = load();
    var today = iso(new Date());
    var selected = today;
    var viewYear = new Date().getFullYear();
    var viewMonth = new Date().getMonth();
    var heatYear = viewYear;
    var editingId = null;

    var monthFmt = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' });
    var dayFmt = new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', weekday: 'short' });
    var weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
    var monthShortFmt = new Intl.DateTimeFormat(locale, { month: 'short' });

    function countByDay() {
        var map = {};
        entries.forEach(function (e) { map[e.d] = (map[e.d] || 0) + 1; });
        return map;
    }

    // 오늘(또는 어제)까지 이어진 연속 일수와 최장 연속 일수
    function streaks(days) {
        var set = {};
        days.forEach(function (d) { set[d] = true; });
        var cursor = new Date();
        if (!set[iso(cursor)]) cursor.setDate(cursor.getDate() - 1);
        var current = 0;
        while (set[iso(cursor)]) { current++; cursor.setDate(cursor.getDate() - 1); }
        var best = 0, run = 0, prev = null;
        days.slice().sort().forEach(function (d) {
            var date = parse(d);
            run = prev && Math.round((date - prev) / 86400000) === 1 ? run + 1 : 1;
            if (run > best) best = run;
            prev = date;
        });
        return { current: current, best: best };
    }

    function renderTiles() {
        var counts = countByDay();
        var days = Object.keys(counts);
        var year = String(new Date().getFullYear());
        var month = today.slice(0, 7);
        var s = streaks(days);
        var tiles = [
            ['올해 운동한 날', days.filter(function (d) { return d.slice(0, 4) === year; }).length],
            ['이번 달', days.filter(function (d) { return d.slice(0, 7) === month; }).length],
            ['연속 기록', s.current],
            ['최장 연속', s.best],
            ['전체 기록', entries.length]
        ];
        document.getElementById('log-tiles').innerHTML = tiles.map(function (tile) {
            return '<div class="stat-tile"><span class="stat-tile-label">' + tile[0] + '</span><span class="stat-tile-value">' + tile[1] + '</span></div>';
        }).join('');
        return { tiles: tiles, streak: s };
    }

    // 1년치 잔디: 열 = 주, 행 = 요일(일~토)
    function renderHeatmap() {
        var counts = countByDay();
        var first = new Date(heatYear, 0, 1);
        var start = new Date(first);
        start.setDate(start.getDate() - start.getDay());
        var end = new Date(heatYear, 11, 31);
        var html = '', months = '', week = 0;
        for (var cursor = new Date(start); cursor <= end; week++) {
            html += '<div class="lh-week">';
            for (var dow = 0; dow < 7; dow++) {
                var key = iso(cursor);
                var inYear = cursor.getFullYear() === heatYear;
                var n = counts[key] || 0;
                // 매달 1일이 든 주에 달 이름을 붙인다
                if (inYear && cursor.getDate() === 1) months += '<span style="grid-column:' + (week + 1) + '">' + monthShortFmt.format(cursor) + '</span>';
                html += inYear
                    ? '<button type="button" class="lh-day lv' + Math.min(3, n) + (key === selected ? ' is-on' : '') + (key > today ? ' is-future' : '') + '" data-day="' + key + '" aria-label="' + key + ' · ' + n + '"></button>'
                    : '<span class="lh-day is-out"></span>';
                cursor.setDate(cursor.getDate() + 1);
            }
            html += '</div>';
        }
        var host = document.getElementById('log-heatmap');
        host.style.setProperty('--weeks', week);
        host.innerHTML = '<div class="lh-months" data-no-i18n>' + months + '</div><div class="lh-grid">' + html + '</div>';
        document.getElementById('heat-year').textContent = heatYear;
        // 좁은 화면에서는 고른 날(없으면 연말)이 보이도록 가로로 옮긴다
        var scroller = host.parentElement;
        var focus = host.querySelector('.lh-day.is-on') || host.querySelector('.lh-week:last-child');
        if (scroller && focus) scroller.scrollLeft = Math.max(0, focus.getBoundingClientRect().left - host.getBoundingClientRect().left - scroller.clientWidth + 60);
    }

    function renderCalendar() {
        var counts = countByDay();
        document.getElementById('cal-title').textContent = monthFmt.format(new Date(viewYear, viewMonth, 1));
        var html = '';
        for (var w = 0; w < 7; w++) html += '<span class="cal-dow">' + weekdayFmt.format(new Date(2024, 8, 1 + w)) + '</span>';
        var first = new Date(viewYear, viewMonth, 1);
        for (var blank = 0; blank < first.getDay(); blank++) html += '<span class="cal-day is-out"></span>';
        var last = new Date(viewYear, viewMonth + 1, 0).getDate();
        for (var day = 1; day <= last; day++) {
            var key = viewYear + '-' + pad(viewMonth + 1) + '-' + pad(day);
            var n = counts[key] || 0;
            html += '<button type="button" class="cal-day' + (n ? ' has-log' : '') + (key === today ? ' is-today' : '') + (key === selected ? ' is-on' : '') + '" data-day="' + key + '">' +
                '<span>' + day + '</span>' + (n ? '<i>' + (n > 1 ? n : '') + '</i>' : '') + '</button>';
        }
        document.getElementById('cal-grid').innerHTML = html;
    }

    function renderDay() {
        document.getElementById('day-title').textContent = dayFmt.format(parse(selected));
        var list = entries.filter(function (e) { return e.d === selected; });
        document.getElementById('day-list').innerHTML = list.length ? list.map(function (e) {
            return '<li class="log-entry" data-no-i18n>' +
                '<div class="log-entry-main"><strong>' + escapeHtml(e.t) + '</strong>' +
                (e.l ? '<span class="log-level ' + e.l + '">' + (e.l === 'rx' ? 'RX' : 'Scaled') + '</span>' : '') +
                (e.r ? '<span class="log-result">' + escapeHtml(e.r) + '</span>' : '') + '</div>' +
                (e.m ? '<p class="log-memo">' + escapeHtml(e.m) + '</p>' : '') +
                '<div class="log-entry-actions"><button type="button" data-edit="' + e.id + '">' + tr('수정') + '</button>' +
                '<button type="button" data-delete="' + e.id + '">' + tr('삭제') + '</button></div></li>';
        }).join('') : '<li class="tool-empty">' + tr('이 날의 기록이 없습니다.') + '</li>';
    }

    // "3:25" → 205초, "1:02:03" → 3723초, "100kg" → 100. 숫자가 없으면 null.
    function toNumber(value) {
        var time = String(value).match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?/);
        if (time) return time[3] !== undefined ? time[1] * 3600 + time[2] * 60 + Number(time[3]) : time[1] * 60 + Number(time[2]);
        var n = parseFloat(String(value).replace(/,/g, ''));
        return isFinite(n) ? n : null;
    }

    // 검색 결과가 한 가지 운동이면 그 운동의 기록 추이를 그려 준다
    function renderTrend(list) {
        var host = document.getElementById('log-trend');
        var titles = {};
        list.forEach(function (e) { titles[e.t.toLowerCase().replace(/[^a-z0-9가-힣]/g, '')] = e.t; });
        var points = list.slice().reverse().map(function (e) { return { d: e.d, r: e.r, n: toNumber(e.r || '') }; }).filter(function (p) { return p.n !== null; });
        if (Object.keys(titles).length !== 1 || points.length < 2) { host.hidden = true; host.innerHTML = ''; return; }
        var w = 520, h = 120, pad = 14;
        var min = Math.min.apply(null, points.map(function (p) { return p.n; }));
        var max = Math.max.apply(null, points.map(function (p) { return p.n; }));
        var span = max - min || 1;
        var coords = points.map(function (p, i) {
            return [pad + (w - pad * 2) * i / (points.length - 1), h - pad - (h - pad * 2) * ((p.n - min) / span)];
        });
        host.innerHTML = '<div class="log-trend-head" data-no-i18n><strong>' + escapeHtml(list[0].t) + '</strong><span>' +
            escapeHtml(points[0].r) + ' → ' + escapeHtml(points[points.length - 1].r) + ' · ' + points.length + '</span></div>' +
            '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + tr('기록 추이 그래프') + '">' +
            '<polyline fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="' +
            coords.map(function (c) { return c[0].toFixed(1) + ',' + c[1].toFixed(1); }).join(' ') + '"/>' +
            coords.map(function (c) { return '<circle cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="4" fill="currentColor"/>'; }).join('') + '</svg>';
        host.hidden = false;
    }

    // 최근 12주의 주별 운동 일수
    function renderWeeks() {
        var counts = countByDay();
        var start = new Date();
        start.setHours(0, 0, 0, 0);
        start.setDate(start.getDate() - start.getDay() - 7 * 11);   // 11주 전 일요일
        var weeks = [];
        for (var w = 0; w < 12; w++) {
            var days = 0;
            for (var d = 0; d < 7; d++) {
                var cursor = new Date(start);
                cursor.setDate(start.getDate() + w * 7 + d);
                if (counts[iso(cursor)]) days++;
            }
            var first = new Date(start);
            first.setDate(start.getDate() + w * 7);
            weeks.push({ days: days, label: (first.getMonth() + 1) + '/' + first.getDate() });
        }
        document.getElementById('week-chart').innerHTML = weeks.map(function (week, i) {
            return '<div class="week-col' + (i === 11 ? ' is-now' : '') + '"><span class="week-num">' + (week.days || '') + '</span>' +
                '<div class="week-bar"><i style="height:' + (week.days / 7 * 100).toFixed(0) + '%"></i></div>' +
                '<span class="week-label">' + week.label + '</span></div>';
        }).join('');
        var total = weeks.reduce(function (sum, week) { return sum + week.days; }, 0);
        var note = document.getElementById('week-note');
        note.setAttribute('data-no-i18n', '');
        note.textContent = tr('이번 주') + ' ' + weeks[11].days + ' · ' + tr('주 평균') + ' ' + (total / 12).toFixed(1);
    }

    var searchInput = document.getElementById('log-search');

    function renderRecent() {
        var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
        var sorted = entries.slice().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : b.id - a.id; });
        // 검색 중에는 전체에서 찾아 최대 50개, 평소에는 최근 12개
        var recent = query
            ? sorted.filter(function (e) { return (e.t + ' ' + (e.m || '') + ' ' + (e.r || '')).toLowerCase().indexOf(query) !== -1; }).slice(0, 50)
            : sorted.slice(0, 12);
        renderTrend(query ? recent : []);
        var host = document.getElementById('recent-list');
        if (query && !recent.length) { host.innerHTML = '<li class="tool-empty">' + tr('검색 결과가 없습니다.') + '</li>'; return; }
        host.innerHTML = recent.length ? recent.map(function (e) {
            return '<li data-no-i18n><button type="button" data-day="' + e.d + '"><span class="recent-date">' + e.d.slice(5).replace('-', '.') + '</span>' +
                '<strong>' + escapeHtml(e.t) + '</strong><span class="recent-result">' + escapeHtml(e.r || '') + '</span></button></li>';
        }).join('') : '<li class="tool-empty">' + tr('아직 기록이 없습니다. 오늘 한 운동부터 적어 보세요.') + '</li>';
    }

    function renderAll() {
        renderTiles();
        renderHeatmap();
        renderCalendar();
        renderDay();
        renderWeeks();
        renderRecent();
    }

    function select(day) {
        selected = day;
        var date = parse(day);
        viewYear = date.getFullYear();
        viewMonth = date.getMonth();
        heatYear = viewYear;
        resetForm();
        renderAll();
    }

    // ---------- 입력 ----------
    var form = document.getElementById('log-form');
    var titleInput = document.getElementById('log-title');
    var resultInput = document.getElementById('log-result');
    var memoInput = document.getElementById('log-memo');
    var submitBtn = document.getElementById('log-submit');
    var cancelBtn = document.getElementById('log-cancel');

    function level() {
        var active = document.querySelector('[data-level].active');
        return active ? active.getAttribute('data-level') : '';
    }
    function setLevel(value) {
        document.querySelectorAll('[data-level]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-level') === value); });
    }
    function resetForm() {
        editingId = null;
        form.reset();
        setLevel('');
        submitBtn.textContent = tr('기록 추가');
        cancelBtn.hidden = true;
    }

    document.querySelectorAll('[data-level]').forEach(function (btn) {
        btn.addEventListener('click', function () { setLevel(btn.getAttribute('data-level')); });
    });

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var title = titleInput.value.trim();
        if (!title) { titleInput.focus(); return; }
        var entry = { id: editingId || Date.now(), d: selected, t: title.slice(0, 80), r: resultInput.value.trim().slice(0, 60), l: level(), m: memoInput.value.trim().slice(0, 500) };
        if (editingId) entries = entries.map(function (x) { return x.id === editingId ? entry : x; });
        else entries.push(entry);
        save();
        if (window.haptic) window.haptic(20);
        showToast(tr(editingId ? '기록을 고쳤습니다.' : '기록을 추가했습니다.'));
        offerPr(entry);
        resetForm();
        renderAll();
    });
    cancelBtn.addEventListener('click', resetForm);

    document.getElementById('day-list').addEventListener('click', function (e) {
        var del = e.target.closest('[data-delete]');
        var edit = e.target.closest('[data-edit]');
        if (del) {
            if (!confirm(tr('이 기록을 삭제할까요?'))) return;
            var id = Number(del.getAttribute('data-delete'));
            entries = entries.filter(function (x) { return x.id !== id; });
            save();
            resetForm();
            renderAll();
        } else if (edit) {
            var entry = entries.filter(function (x) { return x.id === Number(edit.getAttribute('data-edit')); })[0];
            if (!entry) return;
            editingId = entry.id;
            titleInput.value = entry.t;
            resultInput.value = entry.r || '';
            memoInput.value = entry.m || '';
            setLevel(entry.l || '');
            submitBtn.textContent = tr('수정 저장');
            cancelBtn.hidden = false;
            titleInput.focus();
        }
    });

    // 날짜 고르기: 달력, 잔디, 최근 기록 어디서든
    document.addEventListener('click', function (e) {
        var day = e.target.closest('[data-day]');
        if (day) select(day.getAttribute('data-day'));
    });

    document.getElementById('cal-prev').addEventListener('click', function () {
        viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; }
        renderCalendar();
    });
    document.getElementById('cal-next').addEventListener('click', function () {
        viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; }
        renderCalendar();
    });
    document.getElementById('cal-today').addEventListener('click', function () { select(today); });
    if (searchInput) searchInput.addEventListener('input', renderRecent);
    document.getElementById('heat-prev').addEventListener('click', function () { heatYear--; renderHeatmap(); });
    document.getElementById('heat-next').addEventListener('click', function () { heatYear++; renderHeatmap(); });

    // 이미지 카드: 올해 요약
    document.getElementById('log-card').addEventListener('click', function () {
        var info = renderTiles();
        ShareCard.open({
            kicker: 'Workout Log ' + new Date().getFullYear(),
            title: tr('올해 운동한 날'),
            big: String(info.tiles[0][1]),
            unit: tr('일'),
            sub: monthFmt.format(new Date()),
            rows: info.tiles.slice(1).map(function (tile) { return [tr(tile[0]), String(tile[1])]; }),
            file: '21-15-9-log-' + new Date().getFullYear()
        });
    });

    // ---------- My PR 과 잇기 ----------
    // 일지에 적은 운동이 My PR 종목이면, 그 기록으로 My PR 도 바꿀지 묻는다.
    var prNames = {};
    if (window.BENCHMARKS) {
        BENCHMARKS.forEach(function (category) {
            category.items.forEach(function (name) { prNames[name.toLowerCase().replace(/[^a-z0-9]/g, '')] = name; });
        });
    }

    function offerPr(entry) {
        if (!entry.r) return;
        var key = entry.t.toLowerCase().replace(/[^a-z0-9]/g, '');
        // "Back Squat" 처럼 1RM 을 빼고 적어도 찾아 준다
        var name = prNames[key] || prNames['1rm' + key];
        if (!name) return;
        var stats = {};
        try { stats = JSON.parse(localStorage.getItem('benchmark-stats')) || {}; } catch (e) { stats = {}; }
        if (stats[name] === entry.r) return;
        var question = stats[name]
            ? tr('My PR 의 기록도 바꿀까요?') + '\n' + name + ': ' + stats[name] + ' → ' + entry.r
            : tr('My PR 에도 기록할까요?') + '\n' + name + ': ' + entry.r;
        if (!confirm(question)) return;
        stats[name] = entry.r;
        var history = {};
        try { history = JSON.parse(localStorage.getItem('benchmark-history')) || {}; } catch (e) { history = {}; }
        (history[name] || (history[name] = [])).push({ v: entry.r, t: Date.now() });
        try {
            localStorage.setItem('benchmark-stats', JSON.stringify(stats));
            localStorage.setItem('benchmark-history', JSON.stringify(history));
            showToast(tr('My PR 에 반영했습니다.'));
        } catch (e) { /* 저장 실패는 무시 */ }
    }

    // 제목 자동완성: 이전에 쓴 제목 + 대표 WOD 이름
    var names = {};
    entries.forEach(function (e) { names[e.t] = true; });
    ['Fran', 'Grace', 'Helen', 'Diane', 'Cindy', 'Murph', 'DT', 'Karen', 'Annie', 'Jackie', 'Isabel', 'Fight Gone Bad',
        'Back Squat', 'Front Squat', 'Deadlift', 'Snatch', 'Clean & Jerk', 'Open 26.1', 'Open 26.2', 'Open 26.3'].forEach(function (n) { names[n] = true; });
    document.getElementById('log-titles').innerHTML = Object.keys(names).map(function (n) { return '<option value="' + escapeHtml(n) + '">'; }).join('');

    renderAll();

    // 타이머·워크아웃 페이지에서 넘어온 값(?t=Fran&r=4:32)을 오늘 날짜의 입력 칸에 채운다
    var incoming = new URLSearchParams(location.search);
    if (incoming.get('t')) {
        titleInput.value = incoming.get('t').slice(0, 80);
        if (incoming.get('r')) resultInput.value = incoming.get('r').slice(0, 60);
        history.replaceState(null, '', location.pathname);
        form.scrollIntoView({ block: 'center' });
        (incoming.get('r') ? memoInput : resultInput).focus();
    }
})();
