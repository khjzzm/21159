// PR History Module
// localStorage key: 'pr-history'
// Structure: [ { date, exercise, weight, unit, reps?, source } ]

const PRHistory = (function () {
    const STORAGE_KEY = 'pr-history';
    const MAX_RECORDS = 200;

    function getAll() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        } catch (e) {
            return [];
        }
    }

    function save(records) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(-MAX_RECORDS)));
    }

    /**
     * PR 기록 추가
     * @param {string} exercise - 운동 이름 (e.g. 'back-squat', 'squat')
     * @param {number} weight - 무게
     * @param {string} unit - 단위 ('kg' or 'lb')
     * @param {string} source - 출처 페이지 ('weightlifting' or 'nsca')
     * @param {number} [reps] - 반복 횟수 (nsca용)
     */
    function addRecord(exercise, weight, unit, source, reps) {
        if (!weight || isNaN(weight) || weight <= 0) return null;

        var records = getAll();
        var weightNum = parseFloat(weight);
        // kg로 정규화하여 비교
        var weightKg = unit === 'lb' ? weightNum * 0.453592 : weightNum;

        // 같은 운동의 마지막 기록과 동일하면 중복 저장하지 않음
        var lastRecord = records.filter(function (r) { return r.exercise === exercise; }).pop();
        if (lastRecord) {
            var lastKg = lastRecord.unit === 'lb' ? lastRecord.weight * 0.453592 : lastRecord.weight;
            if (Math.abs(lastKg - weightKg) < 0.01) return null;
        }

        var record = {
            date: new Date().toISOString().slice(0, 10),
            exercise: exercise,
            weight: weightNum,
            unit: unit,
            source: source
        };
        if (reps) record.reps = reps;

        // 같은 운동의 기존 최고 기록 확인
        var best = getBest(exercise);
        var isNewPR = !best || weightKg > (best.unit === 'lb' ? best.weight * 0.453592 : best.weight);

        records.push(record);
        save(records);

        return isNewPR ? record : null;
    }

    /**
     * 특정 운동의 최고 기록
     */
    function getBest(exercise) {
        var records = getAll().filter(function (r) { return r.exercise === exercise; });
        if (records.length === 0) return null;

        return records.reduce(function (best, r) {
            var bestKg = best.unit === 'lb' ? best.weight * 0.453592 : best.weight;
            var rKg = r.unit === 'lb' ? r.weight * 0.453592 : r.weight;
            return rKg > bestKg ? r : best;
        });
    }

    /**
     * 특정 운동의 히스토리 (최근순)
     */
    function getHistory(exercise) {
        return getAll()
            .filter(function (r) { return r.exercise === exercise; })
            .reverse();
    }

    /**
     * 모든 운동별 최고 기록 요약
     */
    function getSummary(source) {
        var records = getAll();
        if (source) {
            records = records.filter(function (r) { return r.source === source; });
        }

        var exercises = {};
        records.forEach(function (r) {
            if (!exercises[r.exercise]) {
                exercises[r.exercise] = [];
            }
            exercises[r.exercise].push(r);
        });

        var summary = {};
        Object.keys(exercises).forEach(function (ex) {
            var best = exercises[ex].reduce(function (b, r) {
                var bKg = b.unit === 'lb' ? b.weight * 0.453592 : b.weight;
                var rKg = r.unit === 'lb' ? r.weight * 0.453592 : r.weight;
                return rKg > bKg ? r : b;
            });
            summary[ex] = {
                best: best,
                count: exercises[ex].length
            };
        });

        return summary;
    }

    /**
     * 특정 기록 삭제
     */
    function removeRecord(index) {
        var records = getAll();
        records.splice(index, 1);
        save(records);
    }

    /**
     * 전체 삭제
     */
    function clearAll() {
        localStorage.removeItem(STORAGE_KEY);
    }

    return {
        addRecord: addRecord,
        getBest: getBest,
        getHistory: getHistory,
        getSummary: getSummary,
        getAll: getAll,
        removeRecord: removeRecord,
        clearAll: clearAll
    };
})();

// 종목 이름표. My Page 는 두 계산기의 이력을 한 번에 보여 준다.
PRHistory.LABELS = {
    nsca: {
        'squat-1rm': '스쿼트 1RM',
        'benchpress-1rm': '벤치프레스 1RM',
        'deadlift-1rm': '데드리프트 1RM'
    },
    weightlifting: {
        'clean-and-jerk': '클린 앤 저크',
        'snatch': '스내치',
        'clean': '클린',
        'jerk': '저크',
        'back-squat': '백 스쿼트',
        'front-squat': '프론트 스쿼트',
        'deadlift': '데드리프트',
        'push-press': '푸시 프레스'
    }
};

/**
 * PR 이력 창
 *   source: 'nsca' | 'weightlifting' | null(전체)
 *   exerciseLabels: { 종목 키: 이름 }. 생략하면 source 에 맞는 이름표를 쓴다.
 * 줄마다 지울 수 있고, 바뀌면 document 에 'pr-history-change' 이벤트를 보낸다.
 */
function showPRModal(source, exerciseLabels) {
    var existing = document.getElementById('pr-modal-overlay');
    if (existing) existing.remove();

    if (!exerciseLabels) {
        exerciseLabels = {};
        Object.keys(PRHistory.LABELS).forEach(function (src) {
            if (source && src !== source) return;
            Object.keys(PRHistory.LABELS[src]).forEach(function (key) { exerciseLabels[key] = PRHistory.LABELS[src][key]; });
        });
    }
    var exerciseKeys = Object.keys(exerciseLabels);
    var tr = window.t || function (text) { return text; };

    var overlay = document.createElement('div');
    overlay.className = 'pr-modal-overlay';
    overlay.id = 'pr-modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', tr('PR 기록'));
    overlay.innerHTML = '<div class="pr-modal">' +
        '<div class="pr-modal-header"><h3>PR 기록</h3><button class="pr-modal-close" aria-label="닫기">&times;</button></div>' +
        '<div class="pr-modal-body"></div>' +
        '<div class="pr-modal-footer"></div></div>';
    var body = overlay.querySelector('.pr-modal-body');
    var footer = overlay.querySelector('.pr-modal-footer');
    var shareLines = [];

    function render() {
        var all = PRHistory.getAll();
        var summary = PRHistory.getSummary(source);
        var rows = '';
        shareLines = [];
        exerciseKeys.forEach(function (key) {
            var data = summary[key];
            // 전체 보기에서는 기록이 없는 종목은 줄이지 않고 뺀다
            if (!data) {
                if (source) rows += '<div class="pr-exercise"><div class="pr-exercise-header"><span class="pr-exercise-name">' + exerciseLabels[key] + '</span><span class="pr-best pr-empty">—</span></div></div>';
                return;
            }
            var best = data.best;
            var line = exerciseLabels[key] + ': ' + best.weight + best.unit;
            if (best.reps) line += ' (' + best.reps + ')';
            shareLines.push(line);

            // 저장 순서(= all 의 위치)를 함께 들고 다녀야 지울 수 있다
            var history = [];
            all.forEach(function (r, index) { if (r.exercise === key) history.push({ r: r, index: index }); });
            var list = history.reverse().slice(0, 30).map(function (h) {
                return '<div class="pr-history-item">' +
                    '<span class="pr-date" data-no-i18n>' + h.r.date + '</span>' +
                    '<span class="pr-weight" data-no-i18n>' + h.r.weight + h.r.unit + (h.r.reps ? ' <span class="pr-note">' + h.r.reps + '</span>' : '') + '</span>' +
                    '<button type="button" class="pr-item-delete" data-index="' + h.index + '" aria-label="' + tr('삭제') + '">&times;</button>' +
                    '</div>';
            }).join('');
            rows += '<div class="pr-exercise"><div class="pr-exercise-header">' +
                '<span class="pr-exercise-name">' + exerciseLabels[key] + '</span>' +
                '<span class="pr-best" data-no-i18n>' + best.weight + best.unit + '</span></div>' +
                '<div class="pr-history-list">' + list + '</div></div>';
        });
        var empty = !shareLines.length;
        body.innerHTML = empty && !source || !rows
            ? '<p class="pr-empty-message">아직 PR 기록이 없습니다.<br>1RM Calculator나 Lift Ratio에서 계산하면 자동으로 쌓입니다.</p>'
            : rows;
        footer.innerHTML = empty ? '' : '<button class="pr-clear-btn">전체 삭제</button><button class="pr-share-btn">공유</button>';
        footer.hidden = empty;
    }

    function changed() {
        document.dispatchEvent(new CustomEvent('pr-history-change'));
    }

    function close() {
        overlay.remove();
        document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }

    overlay.addEventListener('click', function (e) {
        if (e.target === overlay || e.target.closest('.pr-modal-close')) { close(); return; }
        var del = e.target.closest('.pr-item-delete');
        if (del) {
            if (!confirm(tr('이 기록을 삭제할까요?'))) return;
            PRHistory.removeRecord(Number(del.getAttribute('data-index')));
            render();
            changed();
            return;
        }
        if (e.target.closest('.pr-clear-btn')) {
            if (!confirm(tr('모든 PR 기록을 삭제하시겠습니까?'))) return;
            if (source) {
                // 이 계산기의 이력만 지운다
                var kept = PRHistory.getAll().filter(function (r) { return r.source !== source; });
                localStorage.setItem('pr-history', JSON.stringify(kept));
            } else {
                PRHistory.clearAll();
            }
            render();
            changed();
            showToast('PR 기록이 삭제되었습니다.');
            return;
        }
        if (e.target.closest('.pr-share-btn')) {
            shareContent('My PR Records', 'My PR Records\n\n' + shareLines.join('\n'), false);
        }
    });
    document.addEventListener('keydown', onKey);
    render();
    document.body.appendChild(overlay);
    overlay.querySelector('.pr-modal-close').focus();
}
