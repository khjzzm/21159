document.addEventListener('DOMContentLoaded', function() {
    // 탭 토글
    document.querySelectorAll('.open-toggle .toggle-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            var tab = this.dataset.tab;
            document.querySelectorAll('.open-toggle .toggle-btn').forEach(function(b) {
                b.classList.remove('active');
            });
            this.classList.add('active');
            document.querySelectorAll('.open-tab').forEach(function(t) {
                t.classList.remove('active');
            });
            document.getElementById('tab-' + tab).classList.add('active');
            // 통계 탭 전환 시 바 애니메이션 트리거
            if (tab === 'stats') {
                chartAnimated = false;
                setTimeout(function() {
                    // 탭이 보이면 바로 애니메이션, 아니면 스크롤에 맡김
                    if (chart && chart.offsetParent !== null) {
                        chartAnimated = true;
                        document.querySelectorAll('.bar-fill').forEach(function(bar, i) {
                            setTimeout(function() {
                                bar.style.width = bar.dataset.width;
                            }, i * 40);
                        });
                    }
                }, 100);
            }
        });
    });

    // 연도 필터 기능 (select box)
    document.getElementById('year-select').addEventListener('change', function() {
        filterWorkouts();

        var selectedYear = this.value;
        if (selectedYear !== 'all') {
            var container = document.querySelector('.workouts-container');
            var rect = container.getBoundingClientRect();
            window.scrollTo({
                top: rect.top + window.scrollY - 100,
                behavior: 'smooth'
            });
        }
    });

    // 페이지 로드 시 모든 워크아웃 표시
    document.querySelectorAll('.workout-year').forEach(function(el) {
        el.style.display = '';
    });

    // 카드 호버 효과 개선
    document.querySelectorAll('.workout-card').forEach(function(card) {
        card.addEventListener('mouseenter', function() {
            this.classList.add('hovered');
        });
        card.addEventListener('mouseleave', function() {
            this.classList.remove('hovered');
        });
    });

    // 워크아웃 카드 클릭 시 클립보드 복사
    document.querySelectorAll('.workout-card').forEach(function(card) {
        card.addEventListener('click', function() {
            var cardEl = this;
            var lines = [cardEl.querySelector('.workout-number').textContent];
            cardEl.querySelectorAll('.workout-content p').forEach(function(p) {
                var lineText = p.innerHTML
                    .replace(/<br\s*\/?>/gi, '\n')
                    .replace(/<strong>/gi, '')
                    .replace(/<\/strong>/gi, '')
                    .replace(/&amp;/g, '&')
                    .replace(/<[^>]+>/g, '')
                    .trim();
                if (lineText) lines.push(lineText);
            });
            var copyText = lines.join('\n');

            try {
                var textarea = document.createElement('textarea');
                textarea.value = copyText;
                textarea.style.position = 'fixed';
                textarea.style.opacity = '0';
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
                showToast('클립보드에 복사되었습니다');
            } catch(e) {
                navigator.clipboard.writeText(copyText).then(function() {
                    showToast('클립보드에 복사되었습니다');
                });
            }
        });
    });

    // 검색 + 연도 필터 통합
    function filterWorkouts() {
        var selectedYear = document.getElementById('year-select').value;
        var searchInput = document.getElementById('search-input');
        var term = (searchInput.value || '').toLowerCase().trim();
        var visibleCount = 0;
        var totalCount = document.querySelectorAll('.workout-card').length;

        document.querySelectorAll('.workout-year').forEach(function(yearEl) {
            var year = yearEl.dataset.year.toString();
            var yearMatch = selectedYear === 'all' || year === selectedYear;

            if (!yearMatch) {
                yearEl.classList.add('hidden');
                yearEl.style.display = 'none';
                return;
            }

            var yearHasVisible = false;
            yearEl.querySelectorAll('.workout-card').forEach(function(card) {
                if (!term || card.textContent.toLowerCase().indexOf(term) !== -1) {
                    card.style.display = '';
                    yearHasVisible = true;
                    visibleCount++;
                } else {
                    card.style.display = 'none';
                }
            });

            if (yearHasVisible) {
                yearEl.classList.remove('hidden');
                yearEl.style.display = '';
            } else {
                yearEl.classList.add('hidden');
                yearEl.style.display = 'none';
            }
        });

        var searchCount = document.getElementById('search-count');
        if (term) {
            searchCount.textContent = visibleCount + ' / ' + totalCount + ' workouts';
        } else {
            searchCount.textContent = '';
        }
    }

    // ========== 통계: 워크아웃 카드 본문에서 직접 계산 ==========
    // 워크아웃을 추가하면 통계도 따라 바뀐다. 동작 판별은 본문 영어 표기의 정규식 기준.
    function strip(text, pattern) { return text.replace(pattern, ''); }
    var MOVES = [
        { name: 'Double-unders', cat: 'cardio', test: function (t) { return /double-under/.test(t); } },
        { name: 'Thrusters', cat: 'barbell', test: function (t) { return /thruster/.test(t); } },
        { name: 'Chest-to-bar pull-ups', cat: 'gymnastics', test: function (t) { return /chest-to-bar/.test(t); } },
        { name: 'Pull-ups', cat: 'gymnastics', test: function (t) { return /pull-up/.test(strip(t, /chest-to-bar pull-ups?/g)); } },
        { name: 'Toes-to-bars', cat: 'gymnastics', test: function (t) { return /toes-to-bar/.test(t); } },
        { name: 'Wall-ball shots', cat: 'other', test: function (t) { return /wall-ball|wall ball/.test(t); } },
        { name: 'Deadlifts', cat: 'barbell', test: function (t) { return /deadlift/.test(t); } },
        { name: 'Snatches', cat: 'barbell', test: function (t) { return /snatch/.test(strip(t, /dumbbell[a-z -]*snatch(es)?/g)); } },
        { name: 'Dumbbell snatches', cat: 'dumbbell', test: function (t) { return /dumbbell[a-z -]*snatch/.test(t); } },
        { name: 'Cleans', cat: 'barbell', test: function (t) { return /clean/.test(strip(t, /clean[- ]and[- ]jerks?|clean & jerks?|dumbbell[a-z -]*clean[a-z -]*|hang clean-to-overheads?/g)); } },
        { name: 'Clean and jerks', cat: 'barbell', test: function (t) { return /clean[- ]and[- ]jerk|clean & jerk|ground-to-overhead/.test(t); } },
        { name: 'Burpees', cat: 'body', test: function (t) { return /burpee/.test(t); } },
        { name: 'Row', cat: 'cardio', test: function (t) { return /\brow\b|rowing/.test(t); } },
        { name: 'Muscle-ups', cat: 'gymnastics', test: function (t) { return /muscle-up/.test(strip(t, /bar muscle-ups?/g)); } },
        { name: 'Bar muscle-ups', cat: 'gymnastics', test: function (t) { return /bar muscle-up/.test(t); } },
        { name: 'Handstand push-ups', cat: 'gymnastics', test: function (t) { return /handstand push-up/.test(t); } },
        { name: 'Handstand walk', cat: 'gymnastics', test: function (t) { return /handstand walk/.test(t); } },
        { name: 'Wall walks', cat: 'gymnastics', test: function (t) { return /wall walk/.test(t); } },
        { name: 'Box jumps', cat: 'body', test: function (t) { return /box jump/.test(t); } },
        { name: 'Lunges', cat: 'body', test: function (t) { return /lunge/.test(t); } },
        { name: 'Overhead squats', cat: 'barbell', test: function (t) { return /overhead squat/.test(t); } },
        { name: 'Dumbbell work', cat: 'dumbbell', test: function (t) { return /dumbbell/.test(t); } }
    ];

    var openWorkouts = [];
    document.querySelectorAll('#tab-workouts .workout-year').forEach(function (yearEl) {
        var year = Number(yearEl.getAttribute('data-year'));
        yearEl.querySelectorAll('.workout-card').forEach(function (card) {
            var content = card.querySelector('.workout-content');
            var text = (content ? content.textContent : '').replace(/\s+/g, ' ').toLowerCase();
            var type = (card.querySelector('.workout-type') || {}).textContent || '';
            var amrap = type.match(/AMRAP (\d+)/);
            var cap = text.match(/time cap:? ?(\d+) minutes?/) || text.match(/(\d+)-minute time cap/);
            openWorkouts.push({
                year: year,
                number: (card.querySelector('.workout-number') || {}).textContent || '',
                format: /AMRAP/.test(type) ? 'AMRAP' : /Load/.test(type) ? 'For Load' : 'For Time',
                minutes: amrap ? Number(amrap[1]) : cap ? Number(cap[1]) : null,
                moves: MOVES.filter(function (m) { return m.test(text); }).map(function (m) { return m.name; })
            });
        });
    });

    var movementData = MOVES.map(function (m) {
        var hits = openWorkouts.filter(function (w) { return w.moves.indexOf(m.name) !== -1; });
        return { name: m.name, cat: m.cat, count: hits.length, last: hits.length ? hits[0] : null };
    }).filter(function (m) { return m.count > 0; }).sort(function (x, y) { return y.count - x.count; });

    // Autocomplete setup
    var acKeywords = [];
    var acSelectedIndex = -1;

    function buildOpenKeywords() {
        var kwSet = {};
        // From movementData
        movementData.forEach(function(item) {
            kwSet[item.name] = true;
        });
        // Common CrossFit Open terms
        var terms = [
            'AMRAP', 'For Time', 'Ladder', 'Chipper',
            'Thrusters', 'Deadlifts', 'Snatches', 'Cleans', 'Clean and Jerks',
            'Double-unders', 'Toes-to-bars', 'Chest-to-bar pull-ups',
            'Bar muscle-ups', 'Ring muscle-ups', 'Muscle-ups',
            'Handstand push-ups', 'Handstand walk',
            'Wall-ball shots', 'Wall walks', 'Box jumps',
            'Overhead squats', 'Front squats', 'Back squats',
            'Pull-ups', 'Push-ups', 'Burpees', 'Burpee box jump-overs',
            'Rowing', 'Row', 'Ski erg', 'Bike',
            'DB snatches', 'Dumbbell', 'Kettlebell',
            'Rope climbs', 'Pistols', 'Lunges', 'Walking lunge',
            'Shoulder-to-overhead', 'Ground-to-overhead',
            'Calories', 'Shuttle runs'
        ];
        terms.forEach(function(t) { kwSet[t] = true; });
        acKeywords = Object.keys(kwSet).sort();
    }

    function escapeHtmlAc(str) {
        var div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function createOpenDropdown() {
        var dd = document.createElement('div');
        dd.className = 'search-autocomplete';
        dd.id = 'search-autocomplete';
        document.getElementById('search-input').parentNode.appendChild(dd);
    }

    function showOpenAutocomplete(query) {
        var dd = document.getElementById('search-autocomplete');
        if (!query || query.length < 1) {
            hideOpenAutocomplete();
            return;
        }
        var q = query.toLowerCase();
        var matches = acKeywords.filter(function(kw) {
            return kw.toLowerCase().indexOf(q) !== -1;
        }).slice(0, 8);

        if (matches.length === 0) {
            hideOpenAutocomplete();
            return;
        }

        dd.innerHTML = '';
        matches.forEach(function(m) {
            var idx = m.toLowerCase().indexOf(q);
            var html = escapeHtmlAc(m.substring(0, idx)) +
                '<mark>' + escapeHtmlAc(m.substring(idx, idx + q.length)) + '</mark>' +
                escapeHtmlAc(m.substring(idx + q.length));
            var item = document.createElement('div');
            item.className = 'search-autocomplete-item';
            item.innerHTML = html;
            item.addEventListener('mousedown', function(e) {
                e.preventDefault();
                document.getElementById('search-input').value = m;
                hideOpenAutocomplete();
                filterWorkouts();
            });
            dd.appendChild(item);
        });

        dd.classList.add('show');
        document.getElementById('search-input').classList.add('autocomplete-open');
        acSelectedIndex = -1;
    }

    function hideOpenAutocomplete() {
        var dd = document.getElementById('search-autocomplete');
        dd.classList.remove('show');
        dd.innerHTML = '';
        document.getElementById('search-input').classList.remove('autocomplete-open');
        acSelectedIndex = -1;
    }

    buildOpenKeywords();
    createOpenDropdown();

    // 검색 입력 이벤트
    var searchTimer;
    var searchInput = document.getElementById('search-input');
    searchInput.addEventListener('input', function() {
        showOpenAutocomplete(this.value);
        clearTimeout(searchTimer);
        searchTimer = setTimeout(filterWorkouts, 200);
    });

    searchInput.addEventListener('keydown', function(e) {
        var dd = document.getElementById('search-autocomplete');
        if (!dd.classList.contains('show')) return;
        var items = dd.querySelectorAll('.search-autocomplete-item');
        if (items.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            acSelectedIndex = Math.min(acSelectedIndex + 1, items.length - 1);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            acSelectedIndex = Math.max(acSelectedIndex - 1, -1);
        } else if (e.key === 'Enter' && acSelectedIndex >= 0) {
            e.preventDefault();
            document.getElementById('search-input').value = items[acSelectedIndex].textContent;
            hideOpenAutocomplete();
            filterWorkouts();
            return;
        } else if (e.key === 'Escape') {
            hideOpenAutocomplete();
            return;
        } else {
            return;
        }

        items.forEach(function(item) {
            item.classList.remove('selected');
        });
        if (acSelectedIndex >= 0) {
            items[acSelectedIndex].classList.add('selected');
            items[acSelectedIndex].scrollIntoView({ block: 'nearest' });
        }
    });

    searchInput.addEventListener('blur', function() {
        setTimeout(hideOpenAutocomplete, 150);
    });

    // 반응형 체크
    function checkMobile() {
        return window.innerWidth <= 768;
    }

    // 창 크기 변경 시 레이아웃 조정
    window.addEventListener('resize', function() {
        // 필요한 경우 레이아웃 재조정
    });

    // 동작 통계 바 차트
    var categories = {
        cardio: '카디오',
        barbell: '바벨',
        gymnastics: '체조',
        dumbbell: '덤벨',
        body: '바디웨이트',
        other: '기타'
    };

    var chart = document.getElementById('movement-chart');
    var chartAnimated = false;

    if (chart && movementData.length > 0) {
        var maxCount = movementData[0].count;

        // 범례
        var legendHtml = '<div class="chart-legend">';
        Object.entries(categories).forEach(function(entry) {
            var key = entry[0];
            var label = entry[1];
            legendHtml += '<div class="legend-item"><span class="legend-dot" data-cat="' + key + '"></span>' + label + '</div>';
        });
        legendHtml += '</div>';
        chart.insertAdjacentHTML('beforebegin', legendHtml);

        // 바 생성
        movementData.forEach(function(item) {
            var pct = (item.count / maxCount * 100).toFixed(1);
            chart.insertAdjacentHTML('beforeend',
                '<div class="bar-row">' +
                    '<span class="bar-label">' + item.name + '</span>' +
                    '<div class="bar-track">' +
                        '<div class="bar-fill" data-cat="' + item.cat + '" data-width="' + pct + '%">' + item.count + '</div>' +
                    '</div>' +
                '</div>'
            );
        });
    }

    // ========== 추가 통계 ==========
    (function renderOpenStats() {
        var total = openWorkouts.length;
        if (!total || !document.getElementById('stat-tiles')) return;

        function count(list, fn) { return list.filter(fn).length; }
        function sbar(label, value, max, tone, note) {
            return '<div class="sbar-row"><span class="sbar-label">' + label + '</span>' +
                '<div class="sbar-track"><div class="sbar-fill ' + (tone || '') + '" style="width:' + (value / max * 100).toFixed(1) + '%"></div></div>' +
                '<span class="sbar-value">' + value + (note ? ' <small>' + note + '</small>' : '') + '</span></div>';
        }

        var years = [];
        openWorkouts.forEach(function (w) { if (years.indexOf(w.year) === -1) years.push(w.year); });
        var latestYear = Math.max.apply(null, years);
        var formats = ['For Time', 'AMRAP', 'For Load'];
        var tones = { 'For Time': 'tone-a', 'AMRAP': 'tone-b', 'For Load': 'tone-c' };
        var timed = openWorkouts.filter(function (w) { return w.minutes !== null; });
        var avgMinutes = timed.reduce(function (sum, w) { return sum + w.minutes; }, 0) / timed.length;
        var forTimeShare = Math.round(count(openWorkouts, function (w) { return w.format === 'For Time'; }) / total * 100);

        // 요약 타일
        var tiles = [
            ['총 워크아웃', String(total)],
            ['시즌', String(years.length)],
            ['For Time 비율', forTimeShare + '%'],
            ['평균 길이', avgMinutes.toFixed(1) + '분'],
            ['최다 등장 동작', movementData[0].name, 'text']
        ];
        document.getElementById('stat-tiles').innerHTML = tiles.map(function (t) {
            return '<div class="stat-tile"><span class="stat-tile-label">' + t[0] + '</span>' +
                '<span class="stat-tile-value' + (t[2] ? ' is-text' : '') + '"' + (t[2] ? ' data-no-i18n' : '') + '>' + t[1] + '</span></div>';
        }).join('');

        // 형식별 개수
        var formatCounts = formats.map(function (f) { return count(openWorkouts, function (w) { return w.format === f; }); });
        document.getElementById('format-chart').innerHTML = formats.map(function (f, i) {
            return sbar('<span data-no-i18n>' + f + '</span>', formatCounts[i], Math.max.apply(null, formatCounts), tones[f], Math.round(formatCounts[i] / total * 100) + '%');
        }).join('');

        // 연도별 구성: 한 줄에 형식별 칸을 이어 붙인다
        var maxPerYear = Math.max.apply(null, years.map(function (y) { return count(openWorkouts, function (w) { return w.year === y; }); }));
        var legend = '<div class="year-legend">' + formats.map(function (f) {
            return '<span><i class="' + tones[f] + '"></i><span data-no-i18n>' + f + '</span></span>';
        }).join('') + '</div>';
        document.getElementById('year-chart').innerHTML = legend + years.slice().sort(function (a, b) { return b - a; }).map(function (y) {
            var segs = formats.map(function (f) {
                var n = count(openWorkouts, function (w) { return w.year === y && w.format === f; });
                return n ? '<div class="year-seg ' + tones[f] + '" style="width:' + (n / maxPerYear * 100).toFixed(1) + '%">' + n + '</div>' : '';
            }).join('');
            return '<div class="year-row"><span class="year-label" data-no-i18n>' + y + '</span><div class="year-track">' + segs + '</div></div>';
        }).join('');

        // 길이 분포
        var buckets = [
            ['7분 이하', function (m) { return m !== null && m <= 7; }],
            ['8~10분', function (m) { return m >= 8 && m <= 10; }],
            ['11~15분', function (m) { return m >= 11 && m <= 15; }],
            ['16~20분', function (m) { return m >= 16 && m <= 20; }],
            ['21분 이상', function (m) { return m > 20; }],
            ['시간 제한 없음', function (m) { return m === null; }]
        ];
        var bucketCounts = buckets.map(function (b) { return count(openWorkouts, function (w) { return b[1](w.minutes); }); });
        document.getElementById('duration-chart').innerHTML = buckets.map(function (b, i) {
            return sbar(b[0], bucketCounts[i], Math.max.apply(null, bucketCounts), i === buckets.length - 1 ? 'tone-c' : 'tone-a');
        }).join('');

        // 동작 × 연도 히트맵
        (function () {
            var host = document.getElementById('move-heatmap');
            var detail = document.getElementById('heatmap-detail');
            if (!host) return;
            var cols = years.slice().sort(function (a, b) { return a - b; });
            var rows = movementData.filter(function (m) { return m.name !== 'Dumbbell work'; });
            var html = '<div class="hm-row hm-head"><span class="hm-name"></span>' + cols.map(function (y) {
                return '<span class="hm-year" data-no-i18n>' + String(y).slice(2) + '</span>';
            }).join('') + '</div>';
            html += rows.map(function (m) {
                return '<div class="hm-row"><span class="hm-name" data-no-i18n>' + m.name + '</span>' + cols.map(function (y) {
                    var hits = openWorkouts.filter(function (w) { return w.year === y && w.moves.indexOf(m.name) !== -1; });
                    if (!hits.length) return '<span class="hm-cell"></span>';
                    var label = m.name + ' · ' + y + ' · ' + hits.map(function (w) { return w.number; }).join(', ');
                    return '<button type="button" class="hm-cell lv' + Math.min(3, hits.length) + '" data-no-i18n data-label="' + label + '" aria-label="' + label + '">' + hits.length + '</button>';
                }).join('') + '</div>';
            }).join('');
            host.style.setProperty('--hm-cols', cols.length);
            host.innerHTML = html;

            function pick(cell) {
                var current = host.querySelector('.hm-cell.is-on');
                if (current) current.classList.remove('is-on');
                cell.classList.add('is-on');
                detail.setAttribute('data-no-i18n', '');
                detail.textContent = cell.getAttribute('data-label');
            }
            host.addEventListener('click', function (e) {
                var cell = e.target.closest('button.hm-cell');
                if (cell) { pick(cell); if (window.haptic) window.haptic(10); }
            });
            host.addEventListener('mouseover', function (e) {
                var cell = e.target.closest('button.hm-cell');
                if (cell) pick(cell);
            });
        })();

        // 오래 안 나온 동작
        var drought = movementData.filter(function (m) { return m.count >= 3 && m.last && m.name !== 'Dumbbell work'; })
            .sort(function (a, b) { return a.last.year - b.last.year || b.count - a.count; }).slice(0, 8);
        document.getElementById('drought-list').innerHTML = drought.map(function (m) {
            var gap = latestYear - m.last.year;
            return '<li><span class="stat-list-name" data-no-i18n>' + m.name + '</span>' +
                '<span class="stat-list-meta">마지막 ' + m.last.number + ' · ' + (gap > 0 ? gap + '년 전' : '올해') + ' · 총 ' + m.count + '회</span></li>';
        }).join('');

        // 자주 같이 나온 조합
        var pairCounts = {};
        openWorkouts.forEach(function (w) {
            var moves = w.moves.filter(function (n) { return n !== 'Dumbbell work'; });
            for (var a = 0; a < moves.length; a++) {
                for (var b = a + 1; b < moves.length; b++) {
                    var key = moves[a] + ' + ' + moves[b];
                    pairCounts[key] = (pairCounts[key] || 0) + 1;
                }
            }
        });
        var pairs = Object.keys(pairCounts).map(function (k) { return [k, pairCounts[k]]; })
            .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8);
        document.getElementById('pair-list').innerHTML = pairs.map(function (p) {
            return '<li><span class="stat-list-name" data-no-i18n>' + p[0] + '</span><span class="stat-list-meta">' + p[1] + '회</span></li>';
        }).join('');
    })();

    // 스크롤 시 애니메이션
    function animateBars() {
        if (chartAnimated || !chart) return;
        var rect = chart.getBoundingClientRect();
        var chartTop = rect.top + window.scrollY;
        var scrollBottom = window.scrollY + window.innerHeight;
        if (scrollBottom > chartTop + 60) {
            chartAnimated = true;
            document.querySelectorAll('.bar-fill').forEach(function(bar, i) {
                setTimeout(function() {
                    bar.style.width = bar.dataset.width;
                }, i * 40);
            });
        }
    }
    window.addEventListener('scroll', animateBars);
    animateBars();

    // 워크아웃 번호(26.1)를 개별 페이지 링크로 바꾼다
    if (window.WOD_SLUGS) {
        document.querySelectorAll('#tab-workouts .workout-number').forEach(function (el) {
            var slug = WOD_SLUGS[el.textContent.trim()];
            if (!slug) return;
            var link = document.createElement('a');
            link.className = 'workout-number plain-link';
            link.href = '/wod/' + slug + '/';
            link.textContent = el.textContent;
            el.parentNode.replaceChild(link, el);
        });
    }

    // 주소의 #stats 로 통계 탭을 바로 열 수 있다
    if (location.hash === '#stats') {
        var statsBtn = document.querySelector('.open-toggle .toggle-btn[data-tab="stats"]');
        if (statsBtn) statsBtn.click();
    }
});

// ========== 2027 시즌 일정 ==========
// 시각은 UTC. 발표는 수요일 정오(PT), 점수 제출 마감은 월요일 오후 5시(PT).
// 날짜만 있는 항목(time 없음)은 현지 날짜로 그대로 보여 준다.
(function () {
    var SEASON = [
        { name: '오픈 등록 시작', date: '2027-01-07' },
        { name: '27.1 발표', time: '2027-02-17T20:00:00Z' },
        { name: '27.1 제출 마감', time: '2027-02-23T01:00:00Z' },
        { name: '27.2 발표', time: '2027-02-24T20:00:00Z' },
        { name: '27.2 제출 마감', time: '2027-03-02T01:00:00Z' },
        { name: '27.3 발표', time: '2027-03-03T20:00:00Z' },
        { name: '27.3 제출 마감', time: '2027-03-09T01:00:00Z' },
        { name: '쿼터파이널', date: '2027-03-15', end: '2027-03-22' },
        { name: 'CrossFit Games (팜플로나)', date: '2027-07-29', end: '2027-08-01' }
    ];

    var list = document.getElementById('season-list');
    if (!list) return;

    var locale = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' }[(window.I18N && I18N.lang) || 'ko'];
    var dateFmt = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', weekday: 'short' });
    var timeFmt = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' });

    function localDate(text) {
        var p = text.split('-').map(Number);
        return new Date(p[0], p[1] - 1, p[2]);
    }

    var now = Date.now();
    var nextIndex = -1;
    var html = SEASON.map(function (ev, i) {
        var start = ev.time ? new Date(ev.time) : localDate(ev.date);
        // 날짜만 있는 항목은 그날(또는 종료일)이 끝날 때까지 지나지 않은 것으로 본다
        var endsAt = ev.time ? start.getTime() : localDate(ev.end || ev.date).getTime() + 86400000;
        var past = endsAt < now;
        if (!past && nextIndex === -1) nextIndex = i;
        var when = ev.time ? timeFmt.format(start) : dateFmt.format(start) + (ev.end ? ' – ' + dateFmt.format(localDate(ev.end)) : '');
        return '<li class="' + (past ? 'past' : '') + (i === nextIndex ? ' next' : '') + '">' +
            '<span class="season-event">' + ev.name + '</span><span class="season-when" data-no-i18n>' + when + '</span></li>';
    }).join('');
    list.innerHTML = html;

    // 일정 전체를 캘린더 파일(.ics)로 내려받는다. 휴대폰에서 열면 기본 캘린더 앱에 추가된다.
    var icsBtn = document.getElementById('season-ics');
    if (icsBtn) icsBtn.addEventListener('click', function () {
        var tr = window.t || function (s) { return s; };
        function p2(n) { return n < 10 ? '0' + n : String(n); }
        function utc(d) { return d.getUTCFullYear() + p2(d.getUTCMonth() + 1) + p2(d.getUTCDate()) + 'T' + p2(d.getUTCHours()) + p2(d.getUTCMinutes()) + '00Z'; }
        function day(d) { return d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()); }
        var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//21-15-9//CrossFit Season//KO', 'CALSCALE:GREGORIAN'];
        SEASON.forEach(function (ev, i) {
            lines.push('BEGIN:VEVENT', 'UID:season-2027-' + i + '@21-15-9.com', 'DTSTAMP:' + utc(new Date()));
            if (ev.time) {
                var start = new Date(ev.time);
                lines.push('DTSTART:' + utc(start), 'DTEND:' + utc(new Date(start.getTime() + 3600000)));
            } else {
                // 종일 일정: 끝 날짜는 "다음 날"로 적는 것이 규칙이다
                var last = localDate(ev.end || ev.date);
                last.setDate(last.getDate() + 1);
                lines.push('DTSTART;VALUE=DATE:' + day(localDate(ev.date)), 'DTEND;VALUE=DATE:' + day(last));
            }
            lines.push('SUMMARY:CrossFit · ' + String(tr(ev.name)).replace(/([,;])/g, '\\$1'), 'URL:https://games.crossfit.com/', 'END:VEVENT');
        });
        lines.push('END:VCALENDAR');
        var blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
        var link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'crossfit-2027-season.ics';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
    });

    var nextEl = document.getElementById('season-next');
    if (nextIndex === -1) { nextEl.textContent = ''; return; }
    var next = SEASON[nextIndex];
    var target = next.time ? new Date(next.time).getTime() : localDate(next.date).getTime();
    var days = Math.ceil((target - now) / 86400000);
    // 이름과 D-day 를 따로 넣어 각각 번역되게 한다
    nextEl.innerHTML = '<span>다음 일정:</span> <span>' + next.name + '</span> <span data-no-i18n>· ' + (days > 0 ? 'D-' + days : '') + '</span>' + (days > 0 ? '' : '<span>진행 중</span>');
})();
