(function () {
    'use strict';

    // 스테이션 순서와 기본 예상 시간(초). 기본값은 1시간 30분 안팎 완주를 가정한 출발점일 뿐이다.
    var STATIONS = [
        { name: 'SkiErg 1000m', sec: 270 },
        { name: 'Sled Push 50m', sec: 180 },
        { name: 'Sled Pull 50m', sec: 270 },
        { name: 'Burpee Broad Jump 80m', sec: 300 },
        { name: 'Row 1000m', sec: 285 },
        { name: 'Farmers Carry 200m', sec: 120 },
        { name: 'Sandbag Lunges 100m', sec: 270 },
        { name: 'Wall Balls ×100', sec: 360 }
    ];

    function $(id) { return document.getElementById(id); }

    function clock(total) {
        var s = Math.max(0, Math.round(total));
        var h = Math.floor(s / 3600);
        var m = Math.floor((s % 3600) / 60);
        var r = s % 60;
        var mm = (h && m < 10 ? '0' : '') + m;
        return (h ? h + ':' : '') + mm + ':' + (r < 10 ? '0' : '') + r;
    }

    function toSeconds(text) {
        var parts = String(text).split(':').map(function (p) { return parseFloat(p) || 0; });
        if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
        if (parts.length === 2) return parts[0] * 60 + parts[1];
        return parts[0] * 60;
    }

    // 스테이션 입력 칸 만들기
    $('hx-stations').innerHTML = STATIONS.map(function (st, i) {
        return '<div class="tool-field"><label for="hx-st-' + i + '" data-no-i18n>' + st.name + '</label>' +
            '<input type="text" inputmode="numeric" id="hx-st-' + i + '" value="' + clock(st.sec) + '" autocomplete="off"></div>';
    }).join('');

    function render() {
        var target = toSeconds($('hx-target').value);
        var roxzone = toSeconds($('hx-roxzone').value);
        var stationTimes = STATIONS.map(function (st, i) { return toSeconds($('hx-st-' + i).value); });
        var stationTotal = stationTimes.reduce(function (a, b) { return a + b; }, 0);
        var runTotal = target - stationTotal - roxzone;
        var pace = runTotal / 8;

        $('hx-stations-total').textContent = clock(stationTotal);
        $('hx-run-total').textContent = runTotal > 0 ? clock(runTotal) : '—';
        $('hx-pace').textContent = runTotal > 0 ? clock(pace) : '—';

        var body = $('hx-body');
        var warn = $('hx-warn');
        if (!(runTotal > 0)) {
            body.innerHTML = '';
            warn.style.display = '';
            return;
        }
        warn.style.display = 'none';

        var elapsed = 0;
        var perTransition = roxzone / 8;
        var rows = '';
        for (var i = 0; i < 8; i++) {
            elapsed += pace;
            rows += '<tr><td>Run ' + (i + 1) + ' · 1km</td><td>' + clock(pace) + '</td><td class="strong">' + clock(elapsed) + '</td></tr>';
            elapsed += perTransition + stationTimes[i];
            rows += '<tr><td data-no-i18n>' + STATIONS[i].name + '</td><td>' + clock(stationTimes[i]) + '</td><td class="strong">' + clock(elapsed) + '</td></tr>';
        }
        body.innerHTML = rows;
    }

    document.querySelectorAll('#hx-form input').forEach(function (input) {
        input.addEventListener('input', render);
    });

    render();
})();
