(function () {
    'use strict';

    var unit = 'kg';
    var maxInput = document.getElementById('pt-max');
    var roundSelect = document.getElementById('pt-round');

    // RTS(Tuchscherer) RPE 표: [RPE][반복 횟수 1~8] = 1RM 대비 %
    var RPE_CHART = {
        '10': [100, 95.5, 92.2, 89.2, 86.3, 83.7, 81.1, 78.6],
        '9.5': [97.8, 93.9, 90.7, 87.8, 85.0, 82.4, 79.9, 77.4],
        '9': [95.5, 92.2, 89.2, 86.3, 83.7, 81.1, 78.6, 76.2],
        '8.5': [93.9, 90.7, 87.8, 85.0, 82.4, 79.9, 77.4, 75.1],
        '8': [92.2, 89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9]
    };
    var RPE_ORDER = ['10', '9.5', '9', '8.5', '8'];

    function max() {
        var v = parseFloat(maxInput.value);
        return isFinite(v) && v > 0 ? v : null;
    }

    function round(weight) {
        var step = parseFloat(roundSelect.value);
        if (!step) return Math.round(weight * 10) / 10;
        return Math.round(weight / step) * step;
    }

    function fmt(weight) {
        var r = round(weight);
        return (Math.round(r * 10) / 10).toString();
    }

    function renderPercent() {
        var m = max();
        var body = document.getElementById('pt-percent-body');
        var rows = '';
        for (var pct = 100; pct >= 50; pct -= 5) {
            var kgOrLb = m ? fmt(m * pct / 100) : '—';
            var other = m ? (unit === 'kg' ? (round(m * pct / 100) * 2.20462).toFixed(1) + ' lb' : (round(m * pct / 100) * 0.453592).toFixed(1) + ' kg') : '—';
            rows += '<tr><td>' + pct + '%</td><td class="strong">' + kgOrLb + (m ? ' ' + unit : '') + '</td><td class="dim">' + other + '</td></tr>';
        }
        body.innerHTML = rows;
    }

    function renderRpe() {
        var m = max();
        var body = document.getElementById('pt-rpe-body');
        body.innerHTML = RPE_ORDER.map(function (rpe) {
            return '<tr><td>RPE ' + rpe + '</td>' + RPE_CHART[rpe].map(function (pct) {
                return '<td>' + (m ? '<span class="strong-inline">' + fmt(m * pct / 100) + '</span> ' : '') + '<span class="pct-small">' + pct.toFixed(1) + '%</span></td>';
            }).join('') + '</tr>';
        }).join('');
    }

    function render() {
        renderPercent();
        renderRpe();
    }

    function setRoundOptions() {
        var options = unit === 'kg'
            ? [['2.5', '2.5 kg'], ['1', '1 kg'], ['0.5', '0.5 kg'], ['0', '—']]
            : [['5', '5 lb'], ['2.5', '2.5 lb'], ['1', '1 lb'], ['0', '—']];
        roundSelect.innerHTML = options.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('');
    }

    document.querySelectorAll('[data-pt-unit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            if (btn.classList.contains('active')) return;
            document.querySelectorAll('[data-pt-unit]').forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            var m = max();
            unit = btn.getAttribute('data-pt-unit');
            if (m) maxInput.value = (unit === 'lb' ? m * 2.20462 : m * 0.453592).toFixed(1);
            setRoundOptions();
            render();
        });
    });

    maxInput.addEventListener('input', render);
    roundSelect.addEventListener('change', render);

    // 1RM Calculator 에서 넘어올 때: /percent/?max=120&unit=kg
    var params = new URLSearchParams(location.search);
    if (params.get('unit') === 'lb') {
        unit = 'lb';
        document.querySelectorAll('[data-pt-unit]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-pt-unit') === 'lb'); });
    }
    if (parseFloat(params.get('max')) > 0) maxInput.value = params.get('max');

    setRoundOptions();
    render();
})();
