document.addEventListener('DOMContentLoaded', function() {
    generateKoreanTables();
    generateAmateurTables();
    initRecordTypeTabs();
    initKoreanFilters();
    initAmateurFilters();
    applyRowClasses();
});

// ========== Record Type Tabs ==========
function initRecordTypeTabs() {
    document.querySelectorAll('.record-type-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.record-type-btn').forEach(function(b) {
                b.classList.remove('active');
            });
            btn.classList.add('active');
            document.querySelectorAll('.record-type-section').forEach(function(s) {
                s.classList.remove('active');
            });
            document.getElementById(btn.dataset.type + '-section').classList.add('active');
        });
    });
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

// ========== Amateur Record Filters ==========
function initAmateurFilters() {
    document.querySelectorAll('.segment-btn[data-am-gender]').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.segment-btn[data-am-gender]').forEach(function(b) {
                b.classList.remove('active');
            });
            btn.classList.add('active');
            var gender = btn.dataset.amGender;
            document.querySelectorAll('#amateur-section .records-section').forEach(function(sec) {
                sec.classList.remove('active');
            });
            document.getElementById('am-' + gender + '-records').classList.add('active');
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
            div.innerHTML = generateRecordTable(WEIGHTLIFTING_RECORDS.korean[gender][age]);
            container.appendChild(div);
        });
    });
}

function generateAmateurTables() {
    ['men', 'women'].forEach(function(gender) {
        var div = document.createElement('div');
        div.className = 'table-container';
        div.innerHTML = generateRecordTable(WEIGHTLIFTING_RECORDS.amateur[gender]);
        document.getElementById('am-' + gender + '-records').appendChild(div);
    });
}

function generateRecordTable(table) {
    var lifts = [
        { key: 'snatch', name: '인상', cls: 'lift-snatch', recordCls: 'snatch' },
        { key: 'cj', name: '용상', cls: 'lift-cj', recordCls: 'clean-jerk' },
        { key: 'total', name: '합계', cls: 'lift-total', recordCls: 'total' }
    ];

    var html = '<p class="records-asof">' + escapeHtml(table.asOf) + ' 기준</p>';
    html += '<table class="records-table"><thead><tr>';
    html += '<th>체급</th><th>종목</th><th>기록</th><th>성명</th>';
    html += '<th>소속</th><th>생년</th><th>수립대회</th><th>수립일</th>';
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
            html += '<td class="athlete">' + (isStandard ? '기준기록' : cell(1)) + '</td>';
            html += '<td class="affiliation">' + cell(2) + '</td>';
            html += '<td class="birth-year">' + cell(3) + '</td>';
            html += '<td class="competition">' + cell(4) + '</td>';
            html += '<td class="date">' + cell(5) + '</td>';
            html += '</tr>';
        });
    });

    html += '</tbody></table>';
    return html;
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
