(function () {
    'use strict';

    var gender = 'men';
    var bodyweightInput = document.getElementById('sc-bodyweight');
    var snatchInput = document.getElementById('sc-snatch');
    var cjInput = document.getElementById('sc-cj');
    var totalInput = document.getElementById('sc-total');
    var classSelect = document.getElementById('sc-class');

    function num(input) {
        var v = parseFloat(input.value);
        return isFinite(v) && v > 0 ? v : null;
    }

    function worldClasses() {
        return WEIGHTLIFTING_RECORDS.world[gender].classes;
    }

    // 체중에 맞는 체급을 고른다 ("+110" 같은 최중량급은 마지막)
    function classForBodyweight(bw) {
        var classes = worldClasses();
        for (var i = 0; i < classes.length; i++) {
            var limit = parseFloat(classes[i].wc);
            if (classes[i].wc.charAt(0) !== '+' && bw <= limit) return classes[i].wc;
        }
        return classes[classes.length - 1].wc;
    }

    function fillClasses() {
        var current = classSelect.value;
        classSelect.innerHTML = worldClasses().map(function (c) {
            return '<option value="' + c.wc + '">' + c.wc + 'kg</option>';
        }).join('');
        if (current) classSelect.value = current;
    }

    function setText(id, text) {
        document.getElementById(id).textContent = text;
    }

    function calculate() {
        var bw = num(bodyweightInput);
        var snatch = num(snatchInput);
        var cj = num(cjInput);

        // 인상·용상을 둘 다 넣으면 합계를 채워 준다
        if (snatch && cj) totalInput.value = String(Math.round((snatch + cj) * 10) / 10);
        var total = num(totalInput);

        if (bw && !classSelect.dataset.touched) classSelect.value = classForBodyweight(bw);

        var coef = bw ? LiftingPoints.sinclairCoefficient(bw, gender) : null;
        var points = bw && total ? LiftingPoints.sinclair(total, bw, gender) : null;
        setText('sc-coef', coef ? coef.toFixed(4) : '—');
        setText('sc-points', points ? points.toFixed(2) : '—');

        // Robi: 선택한 체급의 세계기록 합계가 기준
        var cls = worldClasses().filter(function (c) { return c.wc === classSelect.value; })[0];
        var wr = cls ? cls.total[0] : null;
        var robi = total && wr ? LiftingPoints.robi(total, wr) : null;
        setText('sc-robi', robi ? robi.toFixed(1) : '—');
        cardData = points ? { points: points, coef: coef, robi: robi, total: total, bw: bw, wc: cls ? cls.wc : '' } : null;
        document.getElementById('sc-card').hidden = !cardData;
        document.getElementById('sc-robi-base').textContent = cls
            ? cls.wc + 'kg 세계기록 합계 ' + wr + 'kg 기준'
            : '';
    }

    document.querySelectorAll('[data-sc-gender]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            document.querySelectorAll('[data-sc-gender]').forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            gender = btn.getAttribute('data-sc-gender');
            delete classSelect.dataset.touched;
            classSelect.value = '';
            fillClasses();
            calculate();
        });
    });

    [bodyweightInput, snatchInput, cjInput, totalInput].forEach(function (input) {
        input.addEventListener('input', calculate);
    });
    classSelect.addEventListener('change', function () {
        classSelect.dataset.touched = '1';
        calculate();
    });

    var cardData = null;
    document.getElementById('sc-card').addEventListener('click', function () {
        if (!cardData) return;
        var tr = window.t || function (s) { return s; };
        var rows = [[tr('합계'), cardData.total + 'kg'], [tr('체중'), cardData.bw + 'kg'], [tr('Sinclair 계수'), cardData.coef.toFixed(4)]];
        if (cardData.robi) rows.push(['Robi (' + cardData.wc + 'kg)', cardData.robi.toFixed(1)]);
        ShareCard.open({ kicker: 'Sinclair Calculator', title: tr('Sinclair 점수') + ' · ' + tr(gender === 'men' ? '남자' : '여자'), big: cardData.points.toFixed(2), rows: rows, file: '21-15-9-sinclair' });
    });

    fillClasses();
    calculate();
})();
