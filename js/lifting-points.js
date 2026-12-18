/**
 * 역도 점수 계산 (Sinclair, Robi)
 * sinclair/ 페이지와 weightlifting-record/ 기록표가 함께 쓴다.
 *
 * Sinclair 2025~2028 계수: 2024-12-31 기준 세계기록 합계로 맞춘 값.
 *   계수 = 10^(A × log10(체중 / b)²), 체중이 b 이상이면 1
 * Robi: 같은 체급 세계기록 합계를 1000점으로 두는 IWF 점수.
 *   점수 = 1000 × (합계 / 세계기록 합계)^3.3219281
 */
var LiftingPoints = (function () {
    var SINCLAIR = {
        men: { A: 0.700767819, b: 201.159 },
        women: { A: 0.674107991, b: 163.918 }
    };
    var ROBI_EXPONENT = 3.3219281;

    function sinclairCoefficient(bodyweight, gender) {
        var c = SINCLAIR[gender];
        if (!c || !(bodyweight > 0)) return null;
        if (bodyweight >= c.b) return 1;
        var x = Math.log(bodyweight / c.b) / Math.LN10;
        return Math.pow(10, c.A * x * x);
    }

    function sinclair(total, bodyweight, gender) {
        var coef = sinclairCoefficient(bodyweight, gender);
        if (coef === null || !(total > 0)) return null;
        return total * coef;
    }

    function robi(total, worldRecordTotal) {
        if (!(total > 0) || !(worldRecordTotal > 0)) return null;
        return 1000 * Math.pow(total / worldRecordTotal, ROBI_EXPONENT);
    }

    return {
        sinclairCoefficient: sinclairCoefficient,
        sinclair: sinclair,
        robi: robi
    };
})();
