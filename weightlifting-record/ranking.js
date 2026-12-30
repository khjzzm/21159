/**
 * 동호인 랭킹 탭 (Weightlifting Records)
 * 데이터: ranking-data.js 의 AMATEUR_RANKING (체급별 합계 순위)
 *   rows: [순위, 성명, 생년, 소속, 체중, 인상, 용상, 합계, 대회 번호, 월.일]
 *
 * - 체급별 보기와 "전체"(그 성별의 모든 체급을 한 표에) 보기
 * - 표 머리글(인상·용상·합계·Sinclair)을 누르면 그 기준으로 정렬하고, 다시 누르면 오름·내림이 바뀐다.
 *   순위 숫자는 언제나 "그 기준으로 높은 순"이다.
 * - 내 기록(체중·인상·용상·합계)을 넣으면 내 체급을 찾아 주고, 종목별 순위와 전체 Sinclair 순위를 알려 준다.
 */
(function () {
    'use strict';

    var host = document.getElementById('ranking-table');
    if (!host || typeof AMATEUR_RANKING === 'undefined') return;

    var tr = window.t || function (s) { return s; };
    var data = AMATEUR_RANKING;
    var ALL = -1;
    var KEYS = { snatch: 5, cj: 6, total: 7 };        // 정렬 기준 → rows 의 칸 번호
    var LABELS = { snatch: '인상', cj: '용상', total: '합계', sinclair: 'Sinclair' };

    var gender = 'men';
    var classIndex = ALL;
    var sortKey = null;           // null 이면 보기의 기본값(체급: 합계, 전체: Sinclair)
    var sortDir = 'desc';
    var query = '';
    var me = { bw: null, snatch: null, cj: null, total: null };

    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

    // 공통 설정의 성별·체중, 지난번에 넣은 내 기록으로 시작한다
    try {
        var prefs = JSON.parse(localStorage.getItem('site-prefs')) || {};
        if (prefs.gender === 'female') gender = 'women';
        if (prefs.bw > 0) me.bw = prefs.bw;
        var saved = JSON.parse(localStorage.getItem('ranking-me')) || {};
        ['bw', 'snatch', 'cj', 'total'].forEach(function (k) { if (saved[k] > 0) me[k] = saved[k]; });
        if (saved.gender === 'men' || saved.gender === 'women') gender = saved.gender;
    } catch (e) { /* 저장된 값이 없으면 빈 칸으로 */ }

    function points(total, bw) {
        if (!window.LiftingPoints || !(bw > 0) || !(total > 0)) return 0;
        return LiftingPoints.sinclair(total, bw, gender) || 0;
    }

    function count() {
        return data[gender].reduce(function (sum, c) { return sum + c.rows.length; }, 0);
    }

    // 체중으로 체급 찾기: 상한이 체중 이상인 첫 체급, 없으면 최중량급
    function classOf(bw) {
        var list = data[gender];
        for (var i = 0; i < list.length; i++) {
            if (list[i].wc.charAt(0) !== '+' && bw <= parseFloat(list[i].wc)) return i;
        }
        return list.length - 1;
    }

    function activeKey() { return sortKey || (classIndex === ALL ? 'sinclair' : 'total'); }

    // 한 줄을 정렬·순위 계산에 쓰는 모양으로
    function entry(r, wc) {
        return { r: r, wc: wc, snatch: r[5], cj: r[6], total: r[7], sinclair: points(r[7], r[4]) };
    }

    function valueOf(x, key) { return key === 'sinclair' ? Math.round(x.sinclair * 10) : x[key]; }

    // 내 기록을 다른 줄과 같은 모양으로 (값이 없는 기준은 0)
    function myEntry() {
        var total = me.total || (me.snatch && me.cj ? me.snatch + me.cj : 0);
        return { mine: true, snatch: me.snatch || 0, cj: me.cj || 0, total: total, sinclair: points(total, me.bw), bw: me.bw };
    }

    // 목록을 key 기준으로 높은 순으로 놓고 순위를 매긴다 (같은 값은 같은 순위). 내 기록이 있으면 함께 넣는다.
    function ranked(list, key, includeMe) {
        var all = list.slice();
        var mine = includeMe ? myEntry() : null;
        if (mine && valueOf(mine, key) > 0) all.push(mine);
        all.sort(function (a, b) { return valueOf(b, key) - valueOf(a, key) || (b.total - a.total) || (a.mine ? -1 : b.mine ? 1 : 0); });
        all.forEach(function (x, i) { x.rank = i && valueOf(all[i - 1], key) === valueOf(x, key) ? all[i - 1].rank : i + 1; });
        return all;
    }

    function entriesOf(index) {
        var list = [];
        data[gender].forEach(function (c, i) {
            if (index !== ALL && i !== index) return;
            c.rows.forEach(function (r) { list.push(entry(r, c.wc)); });
        });
        return list;
    }

    // ---------- 화면 ----------
    function renderClasses() {
        var html = '<button type="button" class="rank-class' + (classIndex === ALL && !query ? ' active' : '') + '" data-class="' + ALL + '">' +
            '<span>전체</span><small data-no-i18n>' + count() + '</small></button>';
        html += data[gender].map(function (c, i) {
            return '<button type="button" class="rank-class' + (i === classIndex && !query ? ' active' : '') + '" data-class="' + i + '">' +
                '<span data-no-i18n>' + esc(c.wc) + 'kg</span><small data-no-i18n>' + c.rows.length + '</small></button>';
        }).join('');
        document.getElementById('ranking-classes').innerHTML = html;
        document.querySelectorAll('[data-rank-gender]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-rank-gender') === gender); });
    }

    function headCell(key) {
        var on = activeKey() === key;
        var arrow = on ? (sortDir === 'desc' ? '▼' : '▲') : '';
        return '<th class="rk-sortable rk-' + (key === 'sinclair' ? 'sinclair' : key) + (on ? ' is-sorted' : '') + '"' +
            (on ? ' aria-sort="' + (sortDir === 'desc' ? 'descending' : 'ascending') + '"' : '') + '>' +
            '<button type="button" data-sort="' + key + '">' + (key === 'sinclair' ? '<span data-no-i18n>Sinclair</span>' : '<span>' + LABELS[key] + '</span>') +
            '<i data-no-i18n aria-hidden="true">' + arrow + '</i></button></th>';
    }

    function rowHtml(x, withClass) {
        if (x.mine) {
            return '<tr class="rank-mine"><td class="rk-rank" data-no-i18n>' + x.rank + '</td>' + (withClass ? '<td class="rk-class"></td>' : '') +
                '<td class="rk-name"><strong>' + tr('내 기록') + '</strong></td>' +
                '<td class="rk-bw" data-no-i18n>' + (x.bw ? x.bw.toFixed(2) : '') + '</td>' +
                '<td class="rk-sn" data-no-i18n>' + (x.snatch || '') + '</td><td class="rk-cj" data-no-i18n>' + (x.cj || '') + '</td>' +
                '<td class="rk-total" data-no-i18n>' + (x.total || '') + '</td>' +
                '<td class="rk-sinclair" data-no-i18n>' + (x.sinclair ? x.sinclair.toFixed(1) : '') + '</td><td class="rk-meet"></td></tr>';
        }
        var r = x.r;
        return '<tr>' +
            '<td class="rk-rank" data-no-i18n>' + x.rank + '</td>' +
            (withClass ? '<td class="rk-class" data-no-i18n>' + esc(x.wc) + 'kg</td>' : '') +
            '<td class="rk-name" data-no-i18n><strong>' + esc(r[1]) + '</strong><span>' + r[2] + ' · ' + esc(r[3]) + '</span></td>' +
            '<td class="rk-bw" data-no-i18n>' + r[4].toFixed(2) + '</td>' +
            '<td class="rk-sn" data-no-i18n>' + r[5] + '</td>' +
            '<td class="rk-cj" data-no-i18n>' + r[6] + '</td>' +
            '<td class="rk-total" data-no-i18n>' + r[7] + '</td>' +
            '<td class="rk-sinclair" data-no-i18n>' + (x.sinclair ? x.sinclair.toFixed(1) : '') + '</td>' +
            '<td class="rk-meet"><span>' + esc(data.meets[r[8]]) + '</span> <small data-no-i18n>' + r[9] + '</small></td></tr>';
    }

    function render() {
        renderClasses();
        var searching = query.length > 0;
        var all = classIndex === ALL;
        var withClass = searching || all;
        var key = activeKey();
        var note = document.getElementById('ranking-note');
        note.setAttribute('data-no-i18n', '');

        // 순위는 보고 있는 범위(체급 또는 전체) 안에서 매긴다. 검색은 그 결과에서 걸러 보여 줄 뿐이다.
        var list = ranked(entriesOf(searching ? ALL : classIndex), key, !searching);
        var total = list.filter(function (x) { return !x.mine; }).length;
        if (searching) {
            list = list.filter(function (x) { return !x.mine && (x.r[1] + ' ' + x.r[3]).toLowerCase().indexOf(query) !== -1; });
            note.textContent = list.length + ' / ' + total;
        } else {
            note.textContent = (all ? tr('전체') : data[gender][classIndex].wc + 'kg') + ' · ' + total + ' · ' + tr(LABELS[key]) + ' ' + (sortDir === 'desc' ? '▼' : '▲');
        }
        if (sortDir === 'asc') list.reverse();

        var head = '<thead><tr><th>순위</th>' + (withClass ? '<th>체급</th>' : '') + '<th>성명</th><th class="rk-bw">체중</th>' +
            headCell('snatch') + headCell('cj') + headCell('total') + headCell('sinclair') + '<th class="rk-meet">대회</th></tr></thead>';
        var body = list.length
            ? list.map(function (x) { return rowHtml(x, withClass); }).join('')
            : '<tr><td class="rk-empty" colspan="9">' + tr('검색 결과가 없습니다.') + '</td></tr>';
        host.innerHTML = '<table class="rank-table' + (withClass ? ' has-class' : '') + '">' + head + '<tbody>' + body + '</tbody></table>';
        renderMine();
    }

    // ---------- 내 순위 요약 ----------
    function placeIn(list, key) {
        var all = ranked(list, key, true);
        var mine = all.filter(function (x) { return x.mine; })[0];
        return mine ? { rank: mine.rank, of: all.length } : null;
    }

    function renderMine() {
        var box = document.getElementById('ranking-me-result');
        var mine = myEntry();
        if (!(mine.total > 0 || mine.snatch > 0 || mine.cj > 0)) { box.hidden = true; box.innerHTML = ''; return; }

        // 체중을 넣었으면 그 체급, 아니면 지금 보고 있는 체급 (전체를 보고 있으면 체급 순위는 건너뛴다)
        var index = me.bw > 0 ? classOf(me.bw) : classIndex;
        var parts = [];
        if (index !== ALL) {
            var cls = entriesOf(index);
            var lines = ['total', 'snatch', 'cj'].map(function (key) {
                var p = placeIn(cls, key);
                return p ? '<span class="rm-item"><span>' + LABELS[key] + '</span> <b data-no-i18n>' + p.rank + '</b><small data-no-i18n>/' + p.of + '</small></span>' : '';
            }).join('');
            parts.push('<div class="rm-row"><strong data-no-i18n>' + esc(data[gender][index].wc) + 'kg</strong>' + lines + '</div>');
        }
        // 전체: 체중이 있으면 Sinclair 로, 없으면 합계로
        var overall = entriesOf(ALL);
        var byKey = mine.sinclair ? 'sinclair' : (mine.total ? 'total' : null);
        if (byKey) {
            var p = placeIn(overall, byKey);
            parts.push('<div class="rm-row"><strong>전체</strong><span class="rm-item">' +
                (byKey === 'sinclair' ? '<span data-no-i18n>Sinclair ' + mine.sinclair.toFixed(1) + '</span>' : '<span>합계</span>') +
                ' <b data-no-i18n>' + p.rank + '</b><small data-no-i18n>/' + p.of + '</small></span>' +
                '<span class="rm-pct"><span>상위</span> <b data-no-i18n>' + Math.max(1, Math.round(p.rank / p.of * 100)) + '%</b></span></div>');
        }
        box.innerHTML = parts.join('');
        box.hidden = !parts.length;
    }

    // ---------- 조작 ----------
    document.querySelectorAll('[data-rank-gender]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            gender = btn.getAttribute('data-rank-gender');
            // 성별이 바뀌면 체급 구성이 다르다: 체중이 있으면 그 체급으로, 없으면 전체로
            classIndex = me.bw > 0 ? classOf(me.bw) : ALL;
            saveMe();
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

    // 머리글을 누르면 그 기준으로 정렬, 같은 머리글을 다시 누르면 오름·내림 전환
    host.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-sort]');
        if (!btn) return;
        var key = btn.getAttribute('data-sort');
        if (activeKey() === key) sortDir = sortDir === 'desc' ? 'asc' : 'desc';
        else { sortKey = key; sortDir = 'desc'; }
        render();
    });

    document.getElementById('ranking-search').addEventListener('input', function (e) {
        query = e.target.value.trim().toLowerCase();
        render();
    });

    function saveMe() {
        try { localStorage.setItem('ranking-me', JSON.stringify({ gender: gender, bw: me.bw, snatch: me.snatch, cj: me.cj, total: me.total })); } catch (e) { /* 무시 */ }
    }

    var fields = { bw: 'ranking-me-bw', snatch: 'ranking-me-snatch', cj: 'ranking-me-cj', total: 'ranking-me-total' };
    Object.keys(fields).forEach(function (key) {
        var input = document.getElementById(fields[key]);
        if (me[key]) input.value = me[key];
        input.addEventListener('input', function () {
            var value = parseFloat(input.value);
            me[key] = value > 0 && value < 600 ? value : null;
            // 인상·용상을 둘 다 넣으면 합계를 채워 준다
            if ((key === 'snatch' || key === 'cj') && me.snatch && me.cj) {
                me.total = me.snatch + me.cj;
                document.getElementById(fields.total).value = me.total;
            }
            // 체중을 넣으면 내 체급으로 옮겨 보여 준다
            if (key === 'bw' && me.bw) {
                classIndex = classOf(me.bw);
                query = '';
                document.getElementById('ranking-search').value = '';
            }
            saveMe();
            render();
        });
    });
    document.getElementById('ranking-me-clear').addEventListener('click', function () {
        me = { bw: null, snatch: null, cj: null, total: null };
        Object.keys(fields).forEach(function (key) { document.getElementById(fields[key]).value = ''; });
        saveMe();
        render();
    });

    // 지난번에 체중을 넣어 뒀으면 그 체급부터 보여 준다
    if (me.bw > 0 && (me.total || me.snatch || me.cj)) classIndex = classOf(me.bw);

    document.getElementById('ranking-asof').textContent = data.asOf;
    document.getElementById('ranking-year').textContent = data.year;
    render();
})();
