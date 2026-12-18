(function () {
    'use strict';

    var mode = 'fortime';

    function $(id) { return document.getElementById(id); }

    function seconds(minId, secId) {
        var m = parseFloat($(minId).value) || 0;
        var s = parseFloat($(secId).value) || 0;
        return m * 60 + s;
    }

    function clock(total) {
        var s = Math.round(total);
        var m = Math.floor(s / 60);
        var r = s % 60;
        return m + ':' + (r < 10 ? '0' : '') + r;
    }

    // "21-15-9", "5", "10, 20, 30" → 숫자 배열
    function parseScheme(text) {
        return (text.match(/\d+/g) || []).map(Number).filter(function (n) { return n > 0; });
    }

    function renderForTime() {
        var total = seconds('pc-ft-min', 'pc-ft-sec');
        var scheme = parseScheme($('pc-ft-scheme').value);
        var body = $('pc-ft-body');
        var summary = $('pc-ft-summary');
        if (!total || !scheme.length) {
            body.innerHTML = '';
            summary.textContent = '—';
            $('pc-ft-empty').style.display = '';
            return;
        }
        $('pc-ft-empty').style.display = 'none';

        // 숫자가 하나면 "N 라운드"로 보고 같은 길이로 나눈다
        var parts = scheme.length === 1 ? Array.apply(null, Array(Math.min(scheme[0], 60))).map(function () { return 1; }) : scheme;
        var sum = parts.reduce(function (a, b) { return a + b; }, 0);
        var elapsed = 0;
        body.innerHTML = parts.map(function (reps, i) {
            var split = total * reps / sum;
            elapsed += split;
            var label = scheme.length === 1 ? '라운드 ' + (i + 1) : (i + 1) + '세트 (' + reps + ')';
            return '<tr><td>' + label + '</td><td>' + clock(split) + '</td><td class="strong">' + clock(elapsed) + '</td></tr>';
        }).join('');
        summary.textContent = clock(total / parts.length);
    }

    function renderAmrap() {
        var total = (parseFloat($('pc-am-min').value) || 0) * 60;
        var rounds = parseFloat($('pc-am-rounds').value) || 0;
        var body = $('pc-am-body');
        if (!total || !rounds) {
            body.innerHTML = '';
            $('pc-am-summary').textContent = '—';
            $('pc-am-empty').style.display = '';
            return;
        }
        $('pc-am-empty').style.display = 'none';
        var per = total / rounds;
        $('pc-am-summary').textContent = clock(per);
        var rows = '';
        var count = Math.min(Math.ceil(rounds), 60);
        for (var i = 1; i <= count; i++) {
            var at = Math.min(per * i, total);
            rows += '<tr><td>라운드 ' + i + '</td><td class="strong">' + clock(at) + '</td><td class="dim">' + clock(total - at) + '</td></tr>';
        }
        body.innerHTML = rows;
    }

    function render() {
        if (mode === 'fortime') renderForTime();
        else renderAmrap();
    }

    document.querySelectorAll('[data-pc-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            document.querySelectorAll('[data-pc-mode]').forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            mode = btn.getAttribute('data-pc-mode');
            $('pc-fortime').style.display = mode === 'fortime' ? '' : 'none';
            $('pc-amrap').style.display = mode === 'amrap' ? '' : 'none';
            render();
        });
    });

    document.querySelectorAll('#pc-fortime input, #pc-amrap input').forEach(function (input) {
        input.addEventListener('input', render);
    });

    render();
})();
