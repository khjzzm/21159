document.addEventListener('DOMContentLoaded', function() {
    generateKoreanTables();
    generateSimpleTables('am', WEIGHTLIFTING_RECORDS.amateur);
    generateSimpleTables('wr', WEIGHTLIFTING_RECORDS.world, { world: true });
    initRecordTypeTabs();
    initKoreanFilters();
    initGenderFilter('amGender', 'amateur-section', 'am');
    initGenderFilter('wrGender', 'world-section', 'wr');
    applyRowClasses();
});

// ========== Record Type Tabs ==========
// 탭마다 주소가 따로 있다: (기본) 한국기록, #world, #amateur, #ranking
// 탭을 누르면 주소가 바뀌어 그대로 공유·즐겨찾기할 수 있고, 뒤로 가기로 이전 탭에 돌아간다.
function initRecordTypeTabs() {
    var buttons = document.querySelectorAll('.record-type-btn');

    function show(type) {
        var found = false;
        buttons.forEach(function(b) {
            var on = b.dataset.type === type;
            if (on) found = true;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
        });
        if (!found) return show('korean');
        document.querySelectorAll('.record-type-section').forEach(function(s) {
            s.classList.toggle('active', s.id === type + '-section');
        });
    }

    buttons.forEach(function(btn) {
        btn.addEventListener('click', function() {
            var type = btn.dataset.type;
            show(type);
            // 한국기록은 기본 탭이라 # 없이 둔다
            var hash = type === 'korean' ? '' : '#' + type;
            if (location.hash !== hash) history.pushState(null, '', location.pathname + location.search + hash);
        });
    });

    function fromAddress() { show(location.hash.slice(1) || 'korean'); }
    window.addEventListener('popstate', fromAddress);
    window.addEventListener('hashchange', fromAddress);
    fromAddress();
}

// ========== Korean Record Filters ==========
function initKoreanFilters() {
    // Gender
    document.querySelectorAll('.segment-btn[data-kr-gender]').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.segment-btn[data-kr-gender]').forEach(function(b) {
                b.classList.remove('active');
            });
            btn.classList.add('active');
            var gender = btn.dataset.krGender;
            document.querySelectorAll('#korean-section .records-section').forEach(function(sec) {
                sec.classList.remove('active');
            });
            document.getElementById('kr-' + gender + '-records').classList.add('active');
        });
    });

    // Age category
    document.querySelectorAll('.segment-btn[data-age]').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.segment-btn[data-age]').forEach(function(b) {
                b.classList.remove('active');
            });
            btn.classList.add('active');
            var age = btn.dataset.age;
            document.querySelectorAll('#korean-section .table-container[data-age]').forEach(function(tc) {
                tc.style.display = tc.dataset.age === age ? '' : 'none';
            });
        });
    });
}

// ========== Gender Filter (동호인기록, 세계기록) ==========
// dataKey: 버튼의 dataset 키 (amGender ↔ data-am-gender), prefix: 표 컨테이너 id 접두사
function initGenderFilter(dataKey, sectionId, prefix) {
    var attr = dataKey.replace(/[A-Z]/g, function(c) { return '-' + c.toLowerCase(); });
    var buttons = document.querySelectorAll('.segment-btn[data-' + attr + ']');
    buttons.forEach(function(btn) {
        btn.addEventListener('click', function() {
            buttons.forEach(function(b) { b.classList.remove('active'); });
            btn.classList.add('active');
            document.querySelectorAll('#' + sectionId + ' .records-section').forEach(function(sec) {
                sec.classList.remove('active');
            });
            document.getElementById(prefix + '-' + btn.dataset[dataKey] + '-records').classList.add('active');
        });
    });
}

// ========== Table Generation ==========
// ========== Table Rendering ==========
// 데이터: records-data.js 의 WEIGHTLIFTING_RECORDS
var ageCategories = ['general', 'junior', 'student', 'middle'];

function generateKoreanTables() {
    ['men', 'women'].forEach(function(gender) {
        var container = document.getElementById('kr-' + gender + '-records');
        ageCategories.forEach(function(age, i) {
            var div = document.createElement('div');
            div.className = 'table-container';
            div.dataset.age = age;
            if (i > 0) div.style.display = 'none';
            div.innerHTML = generateRecordTable(WEIGHTLIFTING_RECORDS.korean[gender][age], { gender: gender });
            container.appendChild(div);
        });
    });
}

// 성별 표만 있는 기록 (동호인기록, 세계기록)
function generateSimpleTables(prefix, tables, options) {
    ['men', 'women'].forEach(function(gender) {
        var div = document.createElement('div');
        div.className = 'table-container';
        var opts = { gender: gender };
        if (options) for (var key in options) opts[key] = options[key];
        div.innerHTML = generateRecordTable(tables[gender], opts);
        document.getElementById(prefix + '-' + gender + '-records').appendChild(div);
    });
}

// options.world: 소속 대신 국가를 표시하고 생년 열을 뺀다
function generateRecordTable(table, options) {
    var isWorld = !!(options && options.world);
    var lifts = [
        { key: 'snatch', name: '인상', cls: 'lift-snatch', recordCls: 'snatch' },
        { key: 'cj', name: '용상', cls: 'lift-cj', recordCls: 'clean-jerk' },
        { key: 'total', name: '합계', cls: 'lift-total', recordCls: 'total' }
    ];

    var html = '<p class="records-asof">' + escapeHtml(table.asOf) + ' 기준</p>';
    html += '<table class="records-table"><thead><tr>';
    html += '<th>체급</th><th>종목</th><th>기록</th><th>성명</th>';
    html += '<th>' + (isWorld ? '국가' : '소속') + '</th>' + (isWorld ? '' : '<th>생년</th>');
    html += '<th>수립대회</th><th>수립일</th><th class="sinclair">Sinclair</th>';
    html += '</tr></thead><tbody>';

    table.classes.forEach(function(weightClass) {
        lifts.forEach(function(lift, i) {
            // [기록, 성명, 소속, 생년, 수립대회, 수립일] / 수립자가 없으면 [기준기록]
            var rec = weightClass[lift.key];
            var isStandard = rec.length === 1;
            var cell = function(index) {
                return isStandard ? '-' : escapeHtml(String(rec[index]));
            };

            html += '<tr' + (isStandard ? ' class="standard-record"' : '') + '>';
            if (i === 0) {
                html += '<td class="weight-class" rowspan="3">' + escapeHtml(weightClass.wc) + 'kg</td>';
            }
            html += '<td class="lift-type ' + lift.cls + '">' + lift.name + '</td>';
            html += '<td class="' + lift.recordCls + '">' + rec[0] + '</td>';
            html += '<td class="athlete"' + (isStandard || isWorld ? '' : ' data-no-i18n') + '>' + (isStandard ? '기준기록' : cell(1)) + '</td>';
            html += '<td class="affiliation"' + (isWorld ? '' : ' data-no-i18n') + '>' + cell(2) + '</td>';
            if (!isWorld) html += '<td class="birth-year">' + cell(3) + '</td>';
            html += '<td class="competition">' + cell(4) + '</td>';
            html += '<td class="date">' + cell(5) + '</td>';
            html += '<td class="sinclair">' + (lift.key === 'total' ? sinclairOf(weightClass.wc, rec[0], options && options.gender) : '') + '</td>';
            html += '</tr>';
        });
    });

    html += '</tbody></table>';
    return html;
}

// 합계 기록의 Sinclair 점수. 실제 계체 체중을 알 수 없어 체급 상한 체중으로 계산한 참고값이다.
// 최중량급(+110 등)은 체중 기준이 없어 표시하지 않는다.
function sinclairOf(weightClass, total, gender) {
    if (!window.LiftingPoints || !gender || weightClass.charAt(0) === '+') return '';
    var points = LiftingPoints.sinclair(total, parseFloat(weightClass), gender);
    return points ? points.toFixed(1) : '';
}

// ========== Row Classes ==========
function applyRowClasses() {
    document.querySelectorAll('.lift-type').forEach(function(cell) {
        var row = cell.parentElement;
        var text = cell.textContent.trim();
        if (text === '인상') row.classList.add('snatch-row');
        else if (text === '용상') row.classList.add('clean-jerk-row');
        else if (text === '합계') row.classList.add('total-row');
    });
}
