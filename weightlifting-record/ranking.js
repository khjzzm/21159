/**
 * 동호인 랭킹 탭 (Weightlifting Records)
 * 데이터: ranking-data.js 의 AMATEUR_RANKING (체급별 합계 순위)
 *   rows: [순위, 성명, 생년, 소속, 체중, 인상, 용상, 합계, 대회 번호, 월.일]
 */
(function () {
    'use strict';

    var host = document.getElementById('ranking-table');
    if (!host || typeof AMATEUR_RANKING === 'undefined') return;

    var tr = window.t || function (s) { return s; };
    var data = AMATEUR_RANKING;
    var gender = 'men';
    var classIndex = 4;      // 처음에는 인원이 가장 많은 체급(남자 85kg)을 보여 준다
    var query = '';
    var myTotal = null;

    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

    // 공통 설정에서 성별을 정해 뒀으면 그쪽부터 보여 준다
    try {
        var prefs = JSON.parse(localStorage.getItem('site-prefs')) || {};
        if (prefs.gender === 'female') { gender = 'women'; classIndex = 3; }
    } catch (e) { /* 설정이 없으면 기본값 */ }

    function sinclair(total, bw) {
        if (!window.LiftingPoints) return '';
        var points = LiftingPoints.sinclair(total, bw, gender);
        return points ? points.toFixed(1) : '';
    }

    function renderClasses() {
        document.getElementById('ranking-classes').innerHTML = data[gender].map(function (c, i) {
            return '<button type="button" class="rank-class' + (i === classIndex && !query ? ' active' : '') + '" data-class="' + i + '">' +
                '<span data-no-i18n>' + esc(c.wc) + 'kg</span><small data-no-i18n>' + c.rows.length + '</small></button>';
        }).join('');
        document.querySelectorAll('[data-rank-gender]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-rank-gender') === gender); });
    }

    function rowHtml(r, wc, mine) {
        return '<tr' + (mine ? ' class="rank-mine"' : '') + '>' +
            '<td class="rk-rank" data-no-i18n>' + r[0] + '</td>' +
            (wc ? '<td class="rk-class" data-no-i18n>' + esc(wc) + 'kg</td>' : '') +
            '<td class="rk-name" data-no-i18n><strong>' + esc(r[1]) + '</strong><span>' + r[2] + ' · ' + esc(r[3]) + '</span></td>' +
            '<td class="rk-bw" data-no-i18n>' + r[4].toFixed(2) + '</td>' +
            '<td class="rk-sn" data-no-i18n>' + r[5] + '</td>' +
            '<td class="rk-cj" data-no-i18n>' + r[6] + '</td>' +
            '<td class="rk-total" data-no-i18n>' + r[7] + '</td>' +
            '<td class="rk-sinclair" data-no-i18n>' + sinclair(r[7], r[4]) + '</td>' +
            '<td class="rk-meet"><span>' + esc(data.meets[r[8]]) + '</span> <small data-no-i18n>' + r[9] + '</small></td></tr>';
    }

    function render() {
        renderClasses();
        var searching = query.length > 0;
        var head = '<thead><tr><th>순위</th>' + (searching ? '<th>체급</th>' : '') + '<th>성명</th><th class="rk-bw">체중</th><th>인상</th><th>용상</th><th>합계</th><th class="rk-sinclair">Sinclair</th><th class="rk-meet">대회</th></tr></thead>';
        var body = '';
        var note = document.getElementById('ranking-note');

        if (searching) {
            // 이름·소속 검색: 이 성별의 모든 체급에서 찾는다
            var found = 0;
            data[gender].forEach(function (c) {
                c.rows.forEach(function (r) {
                    if ((r[1] + ' ' + r[3]).toLowerCase().indexOf(query) === -1) return;
                    body += rowHtml(r, c.wc);
                    found++;
                });
            });
            note.setAttribute('data-no-i18n', '');
            note.textContent = found + ' / ' + data[gender].reduce(function (sum, c) { return sum + c.rows.length; }, 0);
            if (!found) body = '<tr><td class="rk-empty" colspan="9">' + tr('검색 결과가 없습니다.') + '</td></tr>';
        } else {
            var cls = data[gender][classIndex];
            var rows = cls.rows;
            // "내 합계"를 넣으면 그 기록이 들어갈 자리에 한 줄을 끼워 보여 준다
            var place = null;
            if (myTotal) {
                var better = rows.filter(function (r) { return r[7] > myTotal; }).length;
                place = better + 1;
            }
            rows.forEach(function (r, i) {
                if (place !== null && i === place - 1) {
                    body += '<tr class="rank-mine"><td class="rk-rank" data-no-i18n>' + place + '</td><td class="rk-name" colspan="4"><strong>' + tr('내 기록') + '</strong></td>' +
                        '<td class="rk-total" data-no-i18n>' + myTotal + '</td><td class="rk-sinclair"></td><td class="rk-meet"></td></tr>';
                }
                body += rowHtml(r, null);
            });
            if (place !== null && place > rows.length) {
                body += '<tr class="rank-mine"><td class="rk-rank" data-no-i18n>' + place + '</td><td class="rk-name" colspan="4"><strong>' + tr('내 기록') + '</strong></td>' +
                    '<td class="rk-total" data-no-i18n>' + myTotal + '</td><td class="rk-sinclair"></td><td class="rk-meet"></td></tr>';
            }
            note.setAttribute('data-no-i18n', '');
            note.textContent = place !== null
                ? cls.wc + 'kg · ' + (rows.length + 1) + ' → ' + place + ' (' + tr('상위') + ' ' + Math.max(1, Math.round(place / (rows.length + 1) * 100)) + '%)'
                : cls.wc + 'kg · ' + rows.length;
        }
        host.innerHTML = '<table class="rank-table">' + head + '<tbody>' + body + '</tbody></table>';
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
