/**
 * 주간 플래너: 요일별로 할 운동을 미리 정해 두고, 당일에 타이머·일지로 이어 간다.
 *   localStorage 'week-plan' = { 'YYYY-MM-DD': [{ id, t: 이름, done: 완료 여부 }] }
 * 완료로 표시하면 그 날짜의 운동 일지에도 한 줄 남긴다.
 */
(function () {
    'use strict';

    var KEY = 'week-plan';
    var tr = window.t || function (s) { return s; };
    var L = (window.I18N && I18N.url) || function (p) { return p; };
    var lang = (window.I18N && I18N.lang) || 'ko';
    var locale = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' }[lang];
    var dayFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    var dateFmt = new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric' });
    var rangeFmt = new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric' });

    function read(key, fallback) {
        try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
    }
    function write(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { showToast(tr('저장 공간이 부족해 기록을 저장하지 못했습니다.')); }
    }
    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

    var plan = read(KEY, {});
    if (!plan || typeof plan !== 'object' || Array.isArray(plan)) plan = {};
    var today = iso(new Date());

    // 주의 시작은 월요일
    function mondayOf(date) {
        var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
        return d;
    }
    var weekStart = mondayOf(new Date());

    function daysOfWeek(start) {
        var list = [];
        for (var i = 0; i < 7; i++) {
            var d = new Date(start);
            d.setDate(start.getDate() + i);
            list.push(d);
        }
        return list;
    }

    // 이름으로 워크아웃 페이지 주소를 찾는다 ("Fran" → fran, "Open 26.1" 또는 "26.1" → open-26-1)
    function slugOf(title) {
        var map = window.WOD_SLUGS || {};
        if (map[title]) return map[title];
        var bare = title.replace(/^open\s+/i, '');
        if (map[bare]) return map[bare];
        var lower = title.toLowerCase();
        for (var name in map) { if (name.toLowerCase() === lower) return map[name]; }
        return null;
    }

    function save() { write(KEY, plan); }

    function render() {
        var days = daysOfWeek(weekStart);
        var total = 0, done = 0;
        document.getElementById('plan-range').textContent = rangeFmt.format(days[0]) + ' – ' + rangeFmt.format(days[6]);
        document.getElementById('plan-grid').innerHTML = days.map(function (d) {
            var key = iso(d);
            var items = plan[key] || [];
            total += items.length;
            done += items.filter(function (x) { return x.done; }).length;
            var rows = items.map(function (item) {
                var slug = slugOf(item.t);
                var name = slug ? '<a class="plain-link plan-name" href="' + L('/wod/' + slug + '/') + '">' + esc(item.t) + '</a>' : '<span class="plan-name">' + esc(item.t) + '</span>';
                var timer = '/timer/?name=' + encodeURIComponent(item.t) + (slug ? '&wod=' + slug : '');
                return '<li class="' + (item.done ? 'is-done' : '') + '" data-id="' + item.id + '">' +
                    '<label class="plan-check"><input type="checkbox"' + (item.done ? ' checked' : '') + ' aria-label="' + tr('완료') + '"><span></span></label>' +
                    name +
                    '<a class="plan-go plain-link" href="' + L(timer) + '" aria-label="' + tr('타이머로 시작') + '">▶</a>' +
                    '<button type="button" class="plan-del" aria-label="' + tr('삭제') + '">×</button></li>';
            }).join('');
            return '<section class="plan-day' + (key === today ? ' is-today' : '') + (key < today ? ' is-past' : '') + '" data-day="' + key + '">' +
                '<header><strong>' + dayFmt.format(d) + '</strong><span>' + dateFmt.format(d) + '</span></header>' +
                '<ul class="plan-items">' + rows + '</ul>' +
                '<form class="plan-add" autocomplete="off"><input type="text" list="plan-names" maxlength="60" placeholder="' + tr('운동 추가') + '" aria-label="' + tr('운동 추가') + '"><button type="submit" aria-label="' + tr('추가') + '">+</button></form>' +
                '</section>';
        }).join('');
        document.getElementById('plan-total').textContent = total;
        document.getElementById('plan-done').textContent = done;
    }

    var grid = document.getElementById('plan-grid');

    grid.addEventListener('submit', function (e) {
        e.preventDefault();
        var form = e.target.closest('.plan-add');
        if (!form) return;
        var input = form.querySelector('input');
        var title = input.value.trim().slice(0, 60);
        if (!title) return;
        var day = form.closest('.plan-day').getAttribute('data-day');
        (plan[day] || (plan[day] = [])).push({ id: Date.now(), t: title, done: false });
        save();
        render();
        var next = grid.querySelector('.plan-day[data-day="' + day + '"] .plan-add input');
        if (next) next.focus();
    });

    grid.addEventListener('click', function (e) {
        var del = e.target.closest('.plan-del');
        if (!del) return;
        var li = del.closest('li');
        var day = li.closest('.plan-day').getAttribute('data-day');
        plan[day] = (plan[day] || []).filter(function (x) { return String(x.id) !== li.getAttribute('data-id'); });
        if (!plan[day].length) delete plan[day];
        save();
        render();
    });

    grid.addEventListener('change', function (e) {
        if (!e.target.matches('.plan-check input')) return;
        var li = e.target.closest('li');
        var day = li.closest('.plan-day').getAttribute('data-day');
        var item = (plan[day] || []).filter(function (x) { return String(x.id) === li.getAttribute('data-id'); })[0];
        if (!item) return;
        item.done = e.target.checked;
        save();
        // 완료로 바꾸면 그 날짜의 일지에도 남긴다 (같은 날 같은 이름이 이미 있으면 그대로 둔다)
        if (item.done) {
            var log = read('workout-log', []);
            if (!Array.isArray(log)) log = [];
            var exists = log.some(function (x) { return x.d === day && x.t === item.t; });
            if (!exists) {
                log.push({ id: Date.now(), d: day, t: item.t, r: '', l: '', m: '' });
                write('workout-log', log);
                showToast(tr('운동 일지에도 기록했습니다.'));
            }
            if (window.haptic) window.haptic(20);
        }
        render();
    });

    function shift(weeks) {
        weekStart.setDate(weekStart.getDate() + weeks * 7);
        render();
    }
    document.getElementById('plan-prev').addEventListener('click', function () { shift(-1); });
    document.getElementById('plan-next').addEventListener('click', function () { shift(1); });
    document.getElementById('plan-now').addEventListener('click', function () { weekStart = mondayOf(new Date()); render(); });

    // 지난주 계획을 이번에 보고 있는 주로 복사한다 (완료 표시는 지운다)
    document.getElementById('plan-copy').addEventListener('click', function () {
        var copied = 0;
        daysOfWeek(weekStart).forEach(function (d) {
            var from = new Date(d);
            from.setDate(d.getDate() - 7);
            var source = plan[iso(from)] || [];
            if (!source.length) return;
            var key = iso(d);
            var target = plan[key] || (plan[key] = []);
            source.forEach(function (item, i) {
                if (target.some(function (x) { return x.t === item.t; })) return;
                target.push({ id: Date.now() + copied + i, t: item.t, done: false });
                copied++;
            });
        });
        if (!copied) { showToast(tr('복사할 지난주 계획이 없습니다.')); return; }
        save();
        render();
        showToast(tr('지난주 계획을 복사했습니다.'));
    });

    // 자동완성: 워크아웃 이름 + 자주 하는 리프팅
    var names = Object.keys(window.WOD_SLUGS || {}).map(function (n) { return /^\d{2}\.\d/.test(n) ? 'Open ' + n : n; });
    ['Back Squat', 'Front Squat', 'Deadlift', 'Snatch', 'Clean & Jerk', 'Bench Press', 'Rest Day'].forEach(function (n) { names.push(n); });
    document.getElementById('plan-names').innerHTML = names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('');

    render();
})();
