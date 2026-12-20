/**
 * 같은 기록이 두 곳에 따로 저장되는 것을 이어 준다.
 *
 *   Benchmark WODs (the-girls)  ↔  My PR      Fran, Grace 같은 The Girls 기록
 *   Lift Ratio                  →  My PR      실제로 든 최고 중량 (더 무거울 때만 올린다)
 *
 * 한쪽에 입력하면 다른 쪽에도 반영한다. 지우는 것은 따라 하지 않는다(실수로 양쪽이 사라지지 않게).
 * 1RM Calculator 의 값은 추정치라서 My PR 로 보내지 않는다.
 */
var RecordSync = (function () {
    'use strict';

    var GIRLS = ['Fran', 'Grace', 'Isabel', 'Diane', 'Helen', 'Karen', 'Jackie', 'Annie', 'Nancy', 'Elizabeth', 'Linda', 'Mary', 'Kelly', 'Eva', 'Cindy', 'Amanda'];
    var GIRLS_AMRAP = { Mary: true, Cindy: true };      // 시간이 아니라 라운드 수를 적는 워크아웃
    // Lift Ratio 의 입력 칸 → My PR 종목
    var LIFTS = {
        'back-squat': '1RM Back Squat', 'front-squat': '1RM Front Squat', 'deadlift': '1RM Deadlift',
        'clean-and-jerk': '1RM Clean & Jerk', 'snatch': '1RM Squat Snatch', 'clean': '1RM Squat Clean',
        'jerk': '1RM Split Jerk', 'push-press': '1RM Push Press'
    };

    function read(key, fallback) {
        try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
    }
    function write(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
    }

    // My PR 의 값을 바꾸고 추이에도 한 줄 남긴다. 값이 같으면 아무것도 하지 않는다.
    function setPr(name, value) {
        var stats = read('benchmark-stats', {});
        if (stats[name] === value) return false;
        stats[name] = value;
        var history = read('benchmark-history', {});
        var list = history[name] || (history[name] = []);
        if (!list.length || list[list.length - 1].v !== value) list.push({ v: value, t: Date.now() });
        return write('benchmark-stats', stats) && write('benchmark-history', history);
    }

    function pad(n) { return n < 10 ? '0' + n : String(n); }

    /** Benchmark WODs 에서 기록을 적었을 때: My PR 의 같은 이름에 반영 */
    function girlsToPr(name, min, sec) {
        if (GIRLS.indexOf(name) === -1) return false;
        var m = parseInt(min, 10) || 0, s = parseInt(sec, 10) || 0;
        if (GIRLS_AMRAP[name]) return m > 0 ? setPr(name, String(m)) : false;
        if (m === 0 && s === 0) return false;
        return setPr(name, m + ':' + pad(s));
    }

    /** My PR 에서 The Girls 종목을 적었을 때: Benchmark WODs 의 기록에 반영 (남·여 화면 어느 쪽에서 봐도 나오게 둘 다) */
    function prToGirls(name, value) {
        if (GIRLS.indexOf(name) === -1 || !value) return false;
        var record = null;
        if (GIRLS_AMRAP[name]) {
            var rounds = parseInt(value, 10);
            if (rounds > 0) record = { min: String(rounds), sec: '' };
        } else {
            var time = String(value).match(/^(\d{1,3}):(\d{1,2})$/);
            if (time) record = { min: String(parseInt(time[1], 10)), sec: String(parseInt(time[2], 10)) };
        }
        if (!record) return false;
        var records = read('bm-records', {});
        records[name + '_male'] = record;
        records[name + '_female'] = record;
        return write('bm-records', records);
    }

    function toKg(value, unit) { return unit === 'lb' ? value * 0.453592 : value; }

    // "140kg", "310 lb", "140" → kg 값. 단위가 없으면 fallbackUnit 으로 본다.
    function parseWeight(text, fallbackUnit) {
        var m = String(text || '').match(/([\d.]+)\s*(kg|lb|lbs)?/i);
        if (!m) return null;
        var n = parseFloat(m[1]);
        if (!isFinite(n) || n <= 0) return null;
        var unit = m[2] ? (m[2].toLowerCase() === 'kg' ? 'kg' : 'lb') : fallbackUnit;
        return toKg(n, unit);
    }

    /**
     * Lift Ratio 에서 값을 저장했을 때: My PR 보다 무거운 종목만 My PR 에 올린다.
     * values: { 'back-squat': '140', ... }  →  반영한 종목 수
     */
    function liftsToPr(values, unit) {
        var stats = read('benchmark-stats', {});
        var raised = 0;
        Object.keys(LIFTS).forEach(function (key) {
            var weight = parseFloat(values[key]);
            if (!(weight > 0)) return;
            var name = LIFTS[key];
            var current = parseWeight(stats[name], unit);
            if (current !== null && toKg(weight, unit) <= current + 0.01) return;
            if (setPr(name, weight + unit)) raised++;
        });
        return raised;
    }

    return { girlsToPr: girlsToPr, prToGirls: prToGirls, liftsToPr: liftsToPr, GIRLS: GIRLS };
})();
