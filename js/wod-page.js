/**
 * 워크아웃 개별 페이지(/wod/<이름>/)의 "내 기록" 칸
 *   - 운동 일지와 My PR 에 남긴 이 워크아웃의 기록을 보여 주고, 그 자리에서 새 기록을 남긴다
 *   - 즐겨찾기 (localStorage 'fav-wods' = [{ slug, name }])
 *   - Rx 무게가 내 1RM 의 몇 %인지 안내 (My PR 에 해당 종목 1RM 이 있을 때)
 */
(function () {
    'use strict';

    var box = document.getElementById('wod-mine');
    if (!box) return;
    var name = box.getAttribute('data-wod');
    var slug = box.getAttribute('data-slug');
    var tr = window.t || function (s) { return s; };
    var norm = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); };

    function read(key, fallback) {
        try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
    }
    function write(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function today() {
        var d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    // 이 워크아웃이 My PR 종목인가
    var prName = null;
    if (window.BENCHMARKS) {
        BENCHMARKS.forEach(function (category) {
            category.items.forEach(function (item) { if (norm(item) === norm(name)) prName = item; });
        });
    }

    // ---------- 내 기록 ----------
    function render() {
        var log = read('workout-log', []);
        var mine = (Array.isArray(log) ? log : []).filter(function (e) { return e && norm(e.t) === norm(name); })
            .sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : b.id - a.id; });
        var stats = read('benchmark-stats', {});
        var best = document.getElementById('wod-best');
        if (prName && stats[prName]) {
            best.innerHTML = '<span>My PR</span> <strong data-no-i18n>' + esc(stats[prName]) + '</strong>';
            best.hidden = false;
        } else {
            best.hidden = true;
        }
        document.getElementById('wod-history').innerHTML = mine.length
            ? mine.slice(0, 8).map(function (e) {
                return '<li><span class="wh-date">' + esc(e.d) + '</span><strong>' + esc(e.r || '—') + '</strong>' +
                    (e.l ? '<span class="wh-level">' + (e.l === 'rx' ? 'RX' : 'Scaled') + '</span>' : '') + '</li>';
            }).join('')
            : '<li class="wh-empty">' + tr('아직 이 워크아웃의 기록이 없습니다.') + '</li>';
    }

    var form = document.getElementById('wod-record');
    var input = document.getElementById('wod-result');
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var result = input.value.trim().slice(0, 60);
        if (!result) { input.focus(); return; }
        var log = read('workout-log', []);
        if (!Array.isArray(log)) log = [];
        log.push({ id: Date.now(), d: today(), t: name, r: result, l: '', m: '' });
        if (!write('workout-log', log)) return;
        // My PR 종목이면 그쪽 값과 추이도 함께 갱신한다
        if (prName) {
            var stats = read('benchmark-stats', {});
            stats[prName] = result;
            var history = read('benchmark-history', {});
            (history[prName] || (history[prName] = [])).push({ v: result, t: Date.now() });
            write('benchmark-stats', stats);
            write('benchmark-history', history);
            if (window.RecordSync) RecordSync.prToGirls(prName, result);
        }
        input.value = '';
        if (window.haptic) window.haptic(20);
        if (window.showToast) window.showToast(tr('기록을 추가했습니다.'));
        render();
    });

    // ---------- 즐겨찾기 ----------
    var favBtn = document.getElementById('wod-fav');
    function isFav() { return read('fav-wods', []).some(function (f) { return f.slug === slug; }); }
    function paintFav() {
        var on = isFav();
        favBtn.classList.toggle('is-on', on);
        favBtn.setAttribute('aria-pressed', String(on));
        favBtn.textContent = on ? '★' : '☆';
    }
    favBtn.addEventListener('click', function () {
        var list = read('fav-wods', []);
        if (!Array.isArray(list)) list = [];
        if (isFav()) list = list.filter(function (f) { return f.slug !== slug; });
        else list.unshift({ slug: slug, name: name });
        write('fav-wods', list.slice(0, 100));
        paintFav();
        if (window.showToast) window.showToast(tr(isFav() ? '즐겨찾기에 추가했습니다.' : '즐겨찾기에서 뺐습니다.'));
    });

    // ---------- Rx 무게가 내 1RM 의 몇 %인가 ----------
    // 본문에서 처음 나오는 바벨 동작과, 내 성별의 Rx 무게(lb)를 찾아 My PR 의 1RM 과 비교한다.
    var LIFTS = [
        [/clean[- ](?:and|&)[- ]jerk|clean & jerk/i, ['1RM Clean & Jerk']],
        [/thruster/i, ['1RM Thruster']],
        [/overhead squat/i, ['1RM Overhead Squat']],
        [/front squat/i, ['1RM Front Squat']],
        [/back squat/i, ['1RM Back Squat']],
        [/snatch/i, ['1RM Squat Snatch', '1RM Power Snatch']],
        [/deadlift/i, ['1RM Deadlift']],
        [/push press/i, ['1RM Push Press']],
        [/push jerk/i, ['1RM Push Jerk']],
        [/bench press/i, ['1RM Bench Press']],
        [/shoulder press/i, ['1RM Shoulder Press']],
        [/clean/i, ['1RM Squat Clean', '1RM Power Clean']]
    ];

    function guide() {
        var el = document.getElementById('wod-guide');
        var textEl = document.querySelector('.wod-text');
        if (!el || !textEl) return;
        var text = textEl.textContent;
        var stats = read('benchmark-stats', {});
        var prefs = window.SitePrefs ? SitePrefs.get() : {};
        var female = prefs.gender === 'female';

        // 가장 먼저 나오는 동작
        var lift = null, at = Infinity;
        LIFTS.forEach(function (entry) {
            var m = text.match(entry[0]);
            if (m && m.index < at) { at = m.index; lift = entry[1]; }
        });
        if (!lift) return;
        var liftName = lift.filter(function (n) { return stats[n]; })[0];
        if (!liftName) return;
        var max = String(stats[liftName]).match(/([\d.]+)\s*(kg|lb|lbs)?/i);
        if (!max) return;
        var maxKg = parseFloat(max[1]) * (max[2] && max[2].toLowerCase() !== 'kg' ? 0.453592 : (max[2] ? 1 : (prefs.unit === 'lb' ? 0.453592 : 1)));
        if (!(maxKg > 0)) return;

        // 내 성별의 Rx 무게: "♂ 95 lb ♀ 65 lb" (Rx 줄 또는 본문), 없으면 "95/65 lb", 그것도 없으면 처음 나오는 lb
        var rxEl = document.querySelector('.wod-rx span');
        var source = (rxEl ? rxEl.textContent : '') + '\n' + text;
        var mark = female ? '♀' : '♂';
        var m1 = source.match(new RegExp(mark + '[^♀♂\\n]*?(\\d{2,3})[- ]?lb'));
        var m2 = source.match(/(\d{2,3})\s*\/\s*(\d{2,3})[- ]?lb/);
        var m3 = source.match(/(\d{2,3})[- ]?lb/);
        var lb = m1 ? Number(m1[1]) : m2 ? Number(female ? m2[2] : m2[1]) : m3 ? Number(m3[1]) : 0;
        if (!(lb > 0)) return;
        var kg = lb * 0.453592;
        var pct = Math.round(kg / maxKg * 100);
        if (pct < 5 || pct > 200) return;
        el.innerHTML = '<span data-no-i18n>Rx ' + lb + ' lb (' + (Math.round(kg * 2) / 2) + ' kg)</span> · ' +
            '<span>내 1RM 의</span> <strong data-no-i18n>' + pct + '%</strong> ' +
            '<span class="wg-lift" data-no-i18n>(' + esc(liftName.replace('1RM ', '')) + ' ' + esc(stats[liftName]) + ')</span>' +
            (pct >= 85 ? ' <span class="wg-warn">무겁습니다. 스케일을 고려하세요.</span>' : '');
        el.hidden = false;
    }

    render();
    paintFav();
    // 공통 설정(SitePrefs)은 fx.js 가 만든다. 이 스크립트가 먼저 실행될 수 있어 조금 늦춰 부른다.
    if (document.readyState === 'complete') guide();
    else window.addEventListener('load', guide);
})();
