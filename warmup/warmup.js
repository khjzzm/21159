/**
 * 워밍업 계산기: 목표 중량까지 올라가는 세트별 중량과 한쪽에 끼울 플레이트를 보여 준다.
 */
(function () {
    'use strict';

    var tr = window.t || function (s) { return s; };

    // [목표 대비 %, 반복 수]. 첫 줄(빈 바)은 따로 넣는다.
    var SCHEMES = {
        short: [[50, 5], [75, 3], [90, 1]],
        standard: [[40, 5], [55, 4], [70, 3], [80, 2], [90, 1]],
        long: [[30, 5], [45, 5], [60, 3], [70, 2], [80, 1], [87, 1], [94, 1]]
    };
    var UNITS = {
        kg: { bars: [20, 15, 10, 7], plates: [25, 20, 15, 10, 5, 2.5, 1.25], step: 2.5 },
        lb: { bars: [45, 35, 22, 15], plates: [45, 35, 25, 10, 5, 2.5], step: 5 }
    };
    var COLORS = { kg: { 25: 'red', 20: 'blue', 15: 'yellow', 10: 'green', 5: 'white', 2.5: 'red', 1.25: 'blue' },
        lb: { 45: 'blue', 35: 'yellow', 25: 'green', 10: 'white', 5: 'blue', 2.5: 'green' } };

    var unit = 'kg';
    var scheme = 'standard';
    var targetInput = document.getElementById('wu-target');
    var repsInput = document.getElementById('wu-reps');
    var barSelect = document.getElementById('wu-bar');
    var body = document.getElementById('wu-body');
    var empty = document.getElementById('wu-empty');
    var tableWrap = document.getElementById('wu-table');

    function fillBars() {
        barSelect.innerHTML = UNITS[unit].bars.map(function (b) { return '<option value="' + b + '">' + b + unit + '</option>'; }).join('');
        document.getElementById('wu-target-label').textContent = tr('목표 중량') + ' (' + unit + ')';
    }

    function fmt(n) { return String(Math.round(n * 100) / 100); }

    // 한쪽에 끼울 플레이트 (큰 것부터)
    function platesFor(weight, bar) {
        var side = (weight - bar) / 2, out = [];
        UNITS[unit].plates.forEach(function (p) {
            while (side >= p - 1e-9) { out.push(p); side -= p; }
        });
        return out;
    }

    function roundLoad(weight, bar) {
        var step = UNITS[unit].step;
        return Math.max(bar, Math.round(weight / step) * step);
    }

    function calculate() {
        var target = parseFloat(targetInput.value);
        var bar = parseFloat(barSelect.value);
        var workReps = parseInt(repsInput.value, 10) || 1;
        if (!isFinite(target) || target <= bar) {
            tableWrap.hidden = true;
            empty.hidden = false;
            empty.textContent = isFinite(target) && target > 0 ? tr('목표 중량이 바 무게보다 커야 합니다.') : tr('목표 중량을 입력하면 워밍업 세트가 나옵니다.');
            setTiles('—', '—', '—');
            return;
        }
        var top = roundLoad(target, bar);
        var sets = [{ pct: null, weight: bar, reps: 10 }];
        SCHEMES[scheme].forEach(function (s) {
            var w = roundLoad(top * s[0] / 100, bar);
            if (w > sets[sets.length - 1].weight && w < top) sets.push({ pct: s[0], weight: w, reps: s[1] });
        });
        sets.push({ pct: 100, weight: top, reps: workReps, work: true });

        var volume = 0;
        body.innerHTML = sets.map(function (s, i) {
            volume += s.weight * s.reps;
            var plates = platesFor(s.weight, bar);
            var chips = plates.length
                ? plates.map(function (p) { return '<span class="wu-plate ' + COLORS[unit][p] + '">' + fmt(p) + '</span>'; }).join('')
                : '<span class="wu-bar-only">' + tr('빈 바') + '</span>';
            return '<tr class="' + (s.work ? 'row-total' : '') + '"><td>' + (s.work ? tr('본 세트') : i + 1) + '</td>' +
                '<td class="dim" data-no-i18n>' + (s.pct === null ? '—' : Math.round(s.weight / top * 100) + '%') + '</td>' +
                '<td class="strong" data-no-i18n>' + fmt(s.weight) + unit + '</td>' +
                '<td data-no-i18n>× ' + s.reps + '</td>' +
                '<td class="wu-plates" data-no-i18n>' + chips + '</td></tr>';
        }).join('');
        tableWrap.hidden = false;
        empty.hidden = true;
        setTiles(String(sets.length - 1), fmt(top) + unit, fmt(volume) + unit);
    }

    function setTiles(count, top, volume) {
        document.getElementById('wu-count').textContent = count;
        document.getElementById('wu-top').textContent = top;
        document.getElementById('wu-volume').textContent = volume;
    }

    function bind(attr, apply) {
        document.querySelectorAll('[' + attr + ']').forEach(function (btn) {
            btn.addEventListener('click', function () {
                document.querySelectorAll('[' + attr + ']').forEach(function (b) { b.classList.toggle('active', b === btn); });
                apply(btn.getAttribute(attr));
                calculate();
            });
        });
    }
    bind('data-wu-unit', function (value) { unit = value; fillBars(); });
    bind('data-wu-scheme', function (value) { scheme = value; });

    [targetInput, repsInput].forEach(function (input) { input.addEventListener('input', calculate); });
    barSelect.addEventListener('change', calculate);

    fillBars();
    calculate();
})();
