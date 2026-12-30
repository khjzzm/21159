/**
 * 동호인 랭킹 탭 (Weightlifting Records)
 * 데이터: ranking-data.js 의 AMATEUR_RANKING (체급별 합계 순위)
 *   rows: [순위, 성명, 생년, 소속, 체중, 인상, 용상, 합계, 대회 번호, 월.일]
 *
 * 체급별 보기는 연맹의 순위 그대로, "전체"는 그 성별의 모든 체급을 한 표에 모은 것이다.
 * 체급이 다르면 합계만으로 비교하기 어려우므로 전체 보기는 Sinclair 순이 기본이고 합계 순으로 바꿀 수 있다.
 */
(function () {
    'use strict';

    var host = document.getElementById('ranking-table');
    if (!host || typeof AMATEUR_RANKING === 'undefined') return;

    var tr = window.t || function (s) { return s; };
    var data = AMATEUR_RANKING;
    var ALL = -1;
    var gender = 'men';
    var classIndex = ALL;
    var sortBy = 'sinclair';      // 전체 보기의 정렬: 'sinclair' | 'total'
    var query = '';
    var myTotal = null;
    var prefs = {};

    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

    // 공통 설정에서 성별을 정해 뒀으면 그쪽부터 보여 준다
    try {
        prefs = JSON.parse(localStorage.getItem('site-prefs')) || {};
        if (prefs.gender === 'female') gender = 'women';
    } catch (e) { prefs = {}; }

    function points(total, bw) {
        if (!window.LiftingPoints || !(bw > 0)) return 0;
        return LiftingPoints.sinclair(total, bw, gender) || 0;
    }

    function count() {
        return data[gender].reduce(function (sum, c) { return sum + c.rows.length; }, 0);
    }

    // 전체 보기: 모든 체급을 모아 정렬하고 순위를 다시 매긴다 (같은 값은 같은 순위)
    function allRows() {
        var list = [];
        data[gender].forEach(function (c) {
            c.rows.forEach(function (r) { list.push({ r: r, wc: c.wc, s: points(r[7], r[4]) }); });
        });
        var value = sortBy === 'total' ? function (x) { return x.r[7]; } : function (x) { return Math.round(x.s * 10); };
        list.sort(function (a, b) { return value(b) - value(a) || b.r[7] - a.r[7]; });
        list.forEach(function (x, i) { x.rank = i && value(list[i - 1]) === value(x) ? list[i - 1].rank : i + 1; });
        return list;
    }

    function renderClasses() {
        var html = '<button type="button" class="rank-class' + (classIndex === ALL && !query ? ' active' : '') + '" data-class="' + ALL + '">' +
            '<span>전체</span><small data-no-i18n>' + count() + '</small></button>';
        html += data[gender].map(function (c, i) {
            return '<button type="button" class="rank-class' + (i === classIndex && !query ? ' active' : '') + '" data-class="' + i + '">' +
                '<span data-no-i18n>' + esc(c.wc) + 'kg</span><small data-no-i18n>' + c.rows.length + '</small></button>';
        }).join('');
        document.getElementById('ranking-classes').innerHTML = html;
        document.querySelectorAll('[data-rank-gender]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-rank-gender') === gender); });
        // 정렬 선택은 전체 보기에서만 보인다
        var sort = document.getElementById('ranking-sort');
        sort.hidden = !(classIndex === ALL && !query);
        sort.querySelectorAll('[data-rank-sort]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-rank-sort') === sortBy); });
    }

    function rowHtml(r, wc, rank, sinclair) {
        return '<tr>' +
            '<td class="rk-rank" data-no-i18n>' + rank + '</td>' +
            (wc ? '<td class="rk-class" data-no-i18n>' + esc(wc) + 'kg</td>' : '') +
            '<td class="rk-name" data-no-i18n><strong>' + esc(r[1]) + '</strong><span>' + r[2] + ' · ' + esc(r[3]) + '</span></td>' +
            '<td class="rk-bw" data-no-i18n>' + r[4].toFixed(2) + '</td>' +
            '<td class="rk-sn" data-no-i18n>' + r[5] + '</td>' +
            '<td class="rk-cj" data-no-i18n>' + r[6] + '</td>' +
            '<td class="rk-total" data-no-i18n>' + r[7] + '</td>' +
            '<td class="rk-sinclair" data-no-i18n>' + (sinclair ? sinclair.toFixed(1) : '') + '</td>' +
            '<td class="rk-meet"><span>' + esc(data.meets[r[8]]) + '</span> <small data-no-i18n>' + r[9] + '</small></td></tr>';
    }

    function mineHtml(place, withClass, sinclair) {
        return '<tr class="rank-mine"><td class="rk-rank" data-no-i18n>' + place + '</td>' + (withClass ? '<td class="rk-class"></td>' : '') +
            '<td class="rk-name" colspan="4"><strong>' + tr('내 기록') + '</strong></td>' +
            '<td class="rk-total" data-no-i18n>' + myTotal + '</td><td class="rk-sinclair" data-no-i18n>' + (sinclair ? sinclair.toFixed(1) : '') + '</td><td class="rk-meet"></td></tr>';
    }

    function render() {
        renderClasses();
        var searching = query.length > 0;
        var all = classIndex === ALL;
        var withClass = searching || all;
        var head = '<thead><tr><th>순위</th>' + (withClass ? '<th>체급</th>' : '') + '<th>성명</th><th class="rk-bw">체중</th><th>인상</th><th>용상</th><th>합계</th><th class="rk-sinclair">Sinclair</th><th class="rk-meet">대회</th></tr></thead>';
        var body = '';
        var note = document.getElementById('ranking-note');
        note.setAttribute('data-no-i18n', '');

        if (searching) {
            // 이름·소속 검색: 이 성별의 모든 체급에서 찾는다 (순위는 체급 안에서의 순위)
            var found = 0;
            data[gender].forEach(function (c) {
                c.rows.forEach(function (r) {
                    if ((r[1] + ' ' + r[3]).toLowerCase().indexOf(query) === -1) return;
                    body += rowHtml(r, c.wc, r[0], points(r[7], r[4]));
                    found++;
                });
            });
            note.textContent = found + ' / ' + count();
            if (!found) body = '<tr><td class="rk-empty" colspan="9">' + tr('검색 결과가 없습니다.') + '</td></tr>';
        } else if (all) {
            var list = allRows();
            // 내 합계가 들어갈 자리: 합계 순은 합계로, Sinclair 순은 공통 설정의 체중이 있을 때만 계산한다
            var mySinclair = myTotal && prefs.bw > 0 ? points(myTotal, prefs.bw) : 0;
            var place = null;
            if (myTotal && sortBy === 'total') place = list.filter(function (x) { return x.r[7] > myTotal; }).length + 1;
            else if (mySinclair) place = list.filter(function (x) { return x.s > mySinclair; }).length + 1;
            list.forEach(function (x, i) {
                if (place !== null && i === place - 1) body += mineHtml(place, true, mySinclair);
                body += rowHtml(x.r, x.wc, x.rank, x.s);
            });
            if (place !== null && place > list.length) body += mineHtml(place, true, mySinclair);
            note.textContent = tr('전체') + ' · ' + (place !== null
                ? (list.length + 1) + ' → ' + place + ' (' + tr('상위') + ' ' + Math.max(1, Math.round(place / (list.length + 1) * 100)) + '%)'
                : String(list.length));
        } else {
            var cls = data[gender][classIndex];
            var rows = cls.rows;
            // "내 합계"를 넣으면 그 기록이 들어갈 자리에 한 줄을 끼워 보여 준다
            var spot = myTotal ? rows.filter(function (r) { return r[7] > myTotal; }).length + 1 : null;
            rows.forEach(function (r, i) {
                if (spot !== null && i === spot - 1) body += mineHtml(spot, false, 0);
                body += rowHtml(r, null, r[0], points(r[7], r[4]));
            });
            if (spot !== null && spot > rows.length) body += mineHtml(spot, false, 0);
            note.textContent = cls.wc + 'kg · ' + (spot !== null
                ? (rows.length + 1) + ' → ' + spot + ' (' + tr('상위') + ' ' + Math.max(1, Math.round(spot / (rows.length + 1) * 100)) + '%)'
                : String(rows.length));
        }
        host.innerHTML = '<table class="rank-table' + (withClass ? ' has-class' : '') + '">' + head + '<tbody>' + body + '</tbody></table>';
    }

    document.querySelectorAll('[data-rank-gender]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            gender = btn.getAttribute('data-rank-gender');
            classIndex = Math.min(classIndex, data[gender].length - 1);
            render();
        });
    });
    document.getElementById('ranking-classes').addEventListener('click', function (e) {
        var btn = e.target.closest('[data-class]');
        if (!btn) return;
        classIndex = Number(btn.getAttribute('data-class'));
        // 체급을 고르면 검색을 푼다
        query = '';
        document.getElementById('ranking-search').value = '';
        render();
    });
    document.getElementById('ranking-sort').addEventListener('click', function (e) {
        var btn = e.target.closest('[data-rank-sort]');
        if (!btn) return;
        sortBy = btn.getAttribute('data-rank-sort');
        render();
    });
    document.getElementById('ranking-search').addEventListener('input', function (e) {
        query = e.target.value.trim().toLowerCase();
        render();
    });
    document.getElementById('ranking-mine').addEventListener('input', function (e) {
        var value = parseFloat(e.target.value);
        myTotal = value > 0 && value < 600 ? value : null;
        render();
    });

    document.getElementById('ranking-asof').textContent = data.asOf;
    document.getElementById('ranking-year').textContent = data.year;
    render();
})();
