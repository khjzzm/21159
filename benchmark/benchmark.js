(function () {
    'use strict';

    var STORAGE_KEY = 'benchmark-stats';
    var HISTORY_KEY = 'benchmark-history';
    // 내보내기·가져오기 대상: 이 사이트가 기기에 저장하는 기록 전부
    // 목록은 js/transfer.js 의 SiteData.KEYS 한 곳에서 관리한다
    var BACKUP_KEYS = window.SiteData ? SiteData.KEYS : ['benchmark-stats', 'benchmark-history', 'pr-history', 'bm-records', 'weightlifting-data'];

    var BENCHMARKS = [
        {
            id: 'strength',
            title: 'Strength',
            items: [
                '1RM Back Squat', '1RM Bench Press', '1RM Clean & Jerk', '1RM Deadlift',
                '1RM Front Squat', '1RM Hang Power Clean', '1RM Hang Power Snatch',
                '1RM Hang Squat Clean', '1RM Hang Squat Snatch', '1RM Overhead Squat',
                '1RM Power Clean', '1RM Power Snatch', '1RM Push Jerk', '1RM Push Press',
                '1RM Shoulder Press', '1RM Split Jerk', '1RM Squat Clean', '1RM Squat Snatch',
                '1RM Thruster', '1RM Weighted Pull-up'
            ]
        },
        {
            id: 'repmax',
            title: 'Rep Max',
            items: [
                '3RM Back Squat', '3RM Deadlift', '3RM Front Squat',
                '5RM Back Squat', '5RM Deadlift', '5RM Front Squat'
            ]
        },
        {
            id: 'gymnastics',
            title: 'Gymnastics',
            items: [
                '30 Muscle-ups For Time',
                'Max Bar Muscle-ups', 'Max Chest-to-Bar Pull-ups', 'Max Double-Unders',
                'Max Handstand Hold (Free)', 'Max Handstand Hold (Wall)',
                'Max Handstand Push-ups', 'Max Handstand Push-ups (Strict)',
                'Max L-Sit Hold', 'Max Muscle-ups', 'Max Muscle-ups (Strict)',
                'Max Pull-ups', 'Max Pull-ups (Strict)', 'Max Toes-to-Bar'
            ]
        },
        {
            id: 'cardio',
            title: 'Cardio',
            items: [
                'Bike 50 Cal',
                'Row 100m', 'Row 250m', 'Row 500m', 'Row 1000m', 'Row 2000m', 'Row 3000m', 'Row 5K',
                'Run 100m', 'Run 200m', 'Run 400m', 'Run 800m', 'Run 1 Mile', 'Run 2 Miles', 'Run 5k', 'Run 10K',
                'Run Row Run Rx', 'Run Row Run Scaled', 'Run Row Run Sprint'
            ]
        },
        {
            id: 'wod',
            title: 'WOD',
            items: [
                'Abbate', 'Adambrown', 'Adrian', 'Alec', 'Alexander', 'Amanda', 'Andi', 'Andy', 'Angie', 'Annie',
                'Arnie', 'Artie',
                'Badger', 'Barbara', 'Barbara Ann', 'Barraza', 'Bell', 'Bert', 'Big Sexy', 'Blake', 'Bowen',
                'Bradley', 'Bradshaw', 'Brehm', 'Brenton', 'Brian', 'Bruck', 'Bulger', 'Bull', 'Buriak',
                'Cameron', 'Candy', 'Capoot', 'Carse', 'CHAD1000x', 'Chelsea', 'Cindy', 'City 100', 'Clovis',
                'Coe', 'Coffey', 'Coffland', 'Collin', 'Crain', 'CrossFit Total',
                'Dae Han', 'Dallas 5', 'Daniel', 'Danny', 'Del', 'Desforges', 'DG', 'Diane', 'Dobogai',
                'Dominic J. Hall', 'Donny', 'Dork', 'Dragon', 'Drew', 'DT', 'Dunn', 'DVB',
                'Elizabeth', 'Ellen', 'Emily', 'Erin', 'Estrada', 'Eva', 'Eva Strong',
                'Falkel', 'Feeks', 'FERN', 'Fight Gone Bad', 'Filthy 50', 'Finseth', 'Foo', 'Forrest',
                'Fournier', 'Fran', 'Freestyle Diane',
                'Gage', 'Gale Force', 'Gallant', 'Garbo', 'Garrett', 'Gator', 'Gaza', 'GHD Annie', 'Glen',
                'Goose', 'Grace', 'Grettel', 'Griff', 'Gwen',
                'Hall', 'Hamilton', 'Hammer', 'Hammy', 'Hansen', 'Harper', 'Havana', 'Heavy Grace', 'Helen',
                'Helton', 'Hidalgo', 'Hildy', 'Holbrook', 'Holleyman', 'Hollywood', 'Hoover', 'Hope',
                'Hortman', 'Horton', 'Hotshots 19',
                'Ingrid', 'Isabel',
                'J.J.', 'Jack', 'Jackie', 'Jag 28', 'Jared', 'Jason', 'JBo', 'Jennifer', 'Jenny', 'Jerry',
                'Johnson', 'Jonathon Farmer', 'Jorge', 'Josh', 'Josh-O', 'Joshie', 'Josie', 'JT', 'Justin',
                'K27', 'Karen', 'Kelly', 'Kelly Brown', 'Kerrie', 'Kev', 'Kevin', 'Klepto', 'Kutschbach',
                'L1 Benchmark', 'Ladder Nancy', 'Lane', 'Larry', 'Laura', 'Ledesma', 'Lee', 'Leehan', 'Liam',
                'Linda', 'Locke', 'Loredo', 'Lorenzo', 'Luce', 'Luke', 'Lumberjack 20', 'Lyla', 'Lynne',
                'Maggie', 'Maloney', 'Manion', 'Manuel', 'Marco', 'Marguerita', 'Marston', 'Martin', 'Mary',
                'Matt 16', 'Maupin', 'Maxton', 'McCartney', 'McCluskey', 'McGhee', 'Meadows', 'Michael',
                'Miron', 'Monti', 'Moon', 'Moore', 'Morrison', 'Mr. Joshua', 'Muller', 'Murph',
                'Nancy', 'Nasty Girls', 'Nasty Girls V2', 'Nate', 'Ned', 'Nick', 'Nickman', 'Nicole',
                'Northrup', 'Nukes', 'Nunez', 'Nutts',
                'ODA 7313', 'Omar', 'Otis', 'Ozzy',
                'Partner Kelly', 'Pat', 'Paul', 'Paul Pena', 'Peyton', 'Pheezy', 'Pike', 'Pikey', 'PK',
                'Power Amanda',
                'Rahoi', 'Ralph', 'Randy', 'Rankel', 'Ren\u00e9', 'Rich', 'Ricky', 'Riley', 'RJ', 'Robbie',
                'Rocket', 'Roney', 'Roy', 'Ryan', 'Ryan Comas', 'Ryan SO',
                'Santiago', 'Santora', 'Schmalls', 'Scooter', 'Scotty', 'Sean', 'Servais', 'Severin', 'Sham',
                'Shawn', 'Ship', 'Sisson', 'Small', 'Smykowski', 'Spehar', 'Stephen', 'Strange',
                'Strict Elizabeth',
                'T', 'T.J.', 'T.U.P.', 'Tabata Something Else', 'Tabata This!', 'Tama', 'Taylor', 'Terry',
                'The Chief', 'The Don', 'The Ghost', 'The Lyon', 'The Other Total', 'The Seven', 'Thompson',
                'Tiff', 'Time Priority Angie', 'Timothy Helton', 'TK', 'Tom', 'Tommy V', 'Topsy', 'TPT9000',
                'Triple Deuce', 'Tully', 'Tumilson', 'Twelve Days of Christmas', 'Tyler',
                'Viola',
                'Wade', 'Walsh', 'War Frank', 'Weaver', 'Wes', 'Wesley', 'Weston', 'White', 'Whitt',
                'Whitten', 'Willy', 'Wilmot', 'Wittman', 'Woehlke', 'Wood', 'Wyk',
                'Yeti',
                'Zembiec', 'Zeus', 'Zimmerman'
            ]
        }
    ];

    var stats = {};
    var history = {};
    var currentCategory = 'all';
    var searchQuery = '';
    var totalCount = 0;

    function loadStats() {
        try {
            stats = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        } catch (e) {
            stats = {};
        }
    }

    function saveStats() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    }

    // ---------- 기록 추이 ----------
    // history[name] = [{ v: '100kg', t: 1766000000000 }, ...] (입력을 마칠 때마다 한 줄)
    function loadHistory() {
        try {
            history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '{}');
        } catch (e) {
            history = {};
        }
    }

    function recordHistory(name, value) {
        if (!value) return;
        var list = history[name] || (history[name] = []);
        if (list.length && list[list.length - 1].v === value) return;
        list.push({ v: value, t: Date.now() });
        if (list.length > 200) list.shift();
        localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    }

    // "3:25" → 205, "1:02:03" → 3723, "100kg" → 100. 숫자가 없으면 null.
    function toNumber(value) {
        var time = value.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?/);
        if (time) return time[3] !== undefined ? time[1] * 3600 + time[2] * 60 + Number(time[3]) : time[1] * 60 + Number(time[2]);
        var n = parseFloat(value.replace(/,/g, ''));
        return isFinite(n) ? n : null;
    }

    function chartSvg(list) {
        var points = list.map(function (h) { return { t: h.t, n: toNumber(h.v) }; }).filter(function (p) { return p.n !== null; });
        if (points.length < 2) return '';
        var w = 520, h = 160, pad = 16;
        var min = Math.min.apply(null, points.map(function (p) { return p.n; }));
        var max = Math.max.apply(null, points.map(function (p) { return p.n; }));
        var span = max - min || 1;
        var coords = points.map(function (p, i) {
            var x = pad + (w - pad * 2) * (points.length === 1 ? 0.5 : i / (points.length - 1));
            var y = h - pad - (h - pad * 2) * ((p.n - min) / span);
            return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
        });
        return '<svg class="bm-chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="기록 추이 그래프">' +
            '<polyline fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="' + coords.map(function (c) { return c.join(','); }).join(' ') + '"/>' +
            coords.map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="4" fill="currentColor"/>'; }).join('') +
            '</svg>';
    }

    function showHistory(name) {
        var list = history[name] || [];
        var locale = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' }[(window.I18N && I18N.lang) || 'ko'];
        var fmt = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' });
        var rows = list.slice().reverse().map(function (h) {
            return '<li><span data-no-i18n>' + fmt.format(new Date(h.t)) + '</span><strong data-no-i18n>' + escAttr(h.v) + '</strong></li>';
        }).join('');

        var overlay = document.createElement('div');
        overlay.className = 'pr-modal-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.innerHTML = '<div class="pr-modal">' +
            '<div class="pr-modal-header"><h3 data-no-i18n>' + escAttr(name) + '</h3><button class="pr-modal-close" aria-label="닫기">&times;</button></div>' +
            '<div class="pr-modal-body">' +
                (list.length ? chartSvg(list) + '<ul class="bm-history-list">' + rows + '</ul>' : '<p class="pr-empty-message">아직 저장된 기록 변화가 없습니다.</p>') +
            '</div></div>';
        function close() { overlay.remove(); document.removeEventListener('keydown', onKey); }
        function onKey(e) { if (e.key === 'Escape') close(); }
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay || e.target.classList.contains('pr-modal-close')) close();
        });
        document.addEventListener('keydown', onKey);
        document.body.appendChild(overlay);
        overlay.querySelector('.pr-modal-close').focus();
    }

    // ---------- 내보내기 / 가져오기 ----------
    function handleExport() {
        var data = {};
        BACKUP_KEYS.forEach(function (key) {
            var value = localStorage.getItem(key);
            if (value !== null) data[key] = value;
        });
        var payload = JSON.stringify({ app: '21-15-9', version: 1, exportedAt: new Date().toISOString(), data: data }, null, 2);
        var link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
        link.download = '21-15-9-records-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
        showToast('기록 파일을 내려받았습니다.');
    }

    function handleImport(file) {
        var reader = new FileReader();
        reader.onload = function () {
            var parsed;
            try {
                parsed = JSON.parse(reader.result);
            } catch (e) {
                parsed = null;
            }
            if (!parsed || parsed.app !== '21-15-9' || !parsed.data) {
                showToast('21-15-9 기록 파일이 아닙니다.');
                return;
            }
            if (!confirm(t('이 기기의 기록을 파일 내용으로 바꿉니다. 계속할까요?'))) return;
            BACKUP_KEYS.forEach(function (key) {
                if (typeof parsed.data[key] === 'string') localStorage.setItem(key, parsed.data[key]);
            });
            location.reload();
        };
        reader.readAsText(file);
    }

    function getFilledCount() {
        var count = 0;
        for (var k in stats) {
            if (stats[k] && stats[k].trim()) count++;
        }
        return count;
    }

    function updateSummary() {
        var el = document.getElementById('bm-summary-count');
        if (el) el.textContent = getFilledCount() + ' / ' + totalCount;
    }

    // ---------- WOD 설명 팝오버 ----------
    // Hero WOD 데이터와 wod-extra.js 에서 이름으로 찾는다 (대소문자·공백·기호 무시)
    function normName(name) { return name.toLowerCase().replace(/[^a-z0-9]/g, ''); }
    var wodInfo = {};
    // hero_data.js 는 const 로 선언하므로 window 속성이 아니다
    if (typeof HERO_WODS !== 'undefined') {
        HERO_WODS.forEach(function (h) { wodInfo[normName(h.n)] = { w: h.w, rx: h.rx }; });
    }
    if (window.WOD_EXTRA) {
        Object.keys(WOD_EXTRA).forEach(function (n) { wodInfo[normName(n)] = WOD_EXTRA[n]; });
    }
    function infoFor(name) { return wodInfo[normName(name)] || null; }

    var popover = null;
    var popoverFor = null;

    function hidePopover() {
        if (popover) popover.remove();
        if (popoverFor) popoverFor.setAttribute('aria-expanded', 'false');
        popover = null;
        popoverFor = null;
    }

    function showPopover(nameEl) {
        var name = nameEl.getAttribute('data-wod');
        var info = infoFor(name);
        if (!info) return;
        hidePopover();
        popover = document.createElement('div');
        popover.className = 'bm-popover';
        popover.setAttribute('role', 'tooltip');
        popover.setAttribute('data-no-i18n', '');
        popover.innerHTML = '<strong class="bm-popover-title">' + escAttr(name) + '</strong>' +
            '<p class="bm-popover-workout">' + escAttr(info.w) + '</p>' +
            (info.rx ? '<p class="bm-popover-rx">' + escAttr(info.rx.replace(/\n+/g, '\n')) + '</p>' : '');
        document.body.appendChild(popover);
        popoverFor = nameEl;
        nameEl.setAttribute('aria-expanded', 'true');

        // 이름 아래에 두되, 화면 밖으로 나가면 안쪽으로 당기고 아래 공간이 없으면 위로 올린다
        var rect = nameEl.getBoundingClientRect();
        var pw = popover.offsetWidth;
        var ph = popover.offsetHeight;
        var left = Math.max(8, Math.min(rect.left, window.innerWidth - pw - 8));
        var below = rect.bottom + 6;
        var top = below + ph > window.innerHeight - 8 && rect.top - ph - 6 > 8 ? rect.top - ph - 6 : below;
        popover.style.left = (left + window.scrollX) + 'px';
        popover.style.top = (top + window.scrollY) + 'px';
    }

    function escAttr(str) {
        return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function renderAll() {
        var container = document.getElementById('benchmark-list');
        var html = '';

        BENCHMARKS.forEach(function (cat) {
            html += '<div class="bm-category" data-category="' + cat.id + '">';
            html += '<div class="bm-category-header"><span class="bm-category-title">' + cat.title + '</span><span class="bm-category-count">' + cat.items.length + '</span></div>';

            cat.items.forEach(function (name) {
                var value = stats[name] || '';
                var filled = value.trim() ? ' filled' : '';
                html += '<div class="bm-item' + filled + '" data-name="' + escAttr(name) + '" data-category="' + cat.id + '">';
                html += infoFor(name)
                    ? '<span class="bm-name has-info" data-wod="' + escAttr(name) + '" role="button" tabindex="0" aria-expanded="false" aria-label="' + escAttr(name) + ' workout">' + escAttr(name) + '</span>'
                    : '<span class="bm-name">' + escAttr(name) + '</span>';
                html += '<button type="button" class="bm-history-btn" data-history="' + escAttr(name) + '" aria-label="기록 추이"' + (history[name] && history[name].length ? '' : ' hidden') + '><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg></button>';
                html += '<input class="bm-input" type="text" value="' + escAttr(value) + '" placeholder="--" data-name="' + escAttr(name) + '">';
                html += '</div>';
            });

            html += '</div>';
        });

        html += '<div class="no-results" id="no-results" style="display:none">검색 결과가 없습니다.</div>';
        container.innerHTML = html;
    }

    function applyFilters() {
        var categories = document.querySelectorAll('.bm-category');
        var query = searchQuery.toLowerCase();
        var visibleCount = 0;

        categories.forEach(function (cat) {
            var catId = cat.getAttribute('data-category');
            var categoryMatch = (currentCategory === 'all' || currentCategory === catId);
            var hasVisible = false;

            var items = cat.querySelectorAll('.bm-item');
            items.forEach(function (item) {
                var name = item.getAttribute('data-name').toLowerCase();
                var searchMatch = !query || name.indexOf(query) !== -1;
                var show = false;

                if (currentCategory === 'filled') {
                    show = searchMatch && item.classList.contains('filled');
                } else {
                    show = categoryMatch && searchMatch;
                }

                item.style.display = show ? '' : 'none';
                if (show) {
                    hasVisible = true;
                    visibleCount++;
                }
            });

            cat.style.display = hasVisible ? '' : 'none';
        });

        var noResults = document.getElementById('no-results');
        if (noResults) {
            noResults.style.display = visibleCount === 0 ? '' : 'none';
        }
    }

    function handleInput(e) {
        var input = e.target;
        if (!input.classList.contains('bm-input')) return;

        var name = input.getAttribute('data-name');
        var value = input.value.trim();
        var item = input.closest('.bm-item');

        if (value) {
            stats[name] = value;
            item.classList.add('filled');
        } else {
            delete stats[name];
            item.classList.remove('filled');
        }

        saveStats();
        updateSummary();
    }

    function handleKeydown(e) {
        if (e.key !== 'Enter') return;
        var input = e.target;
        if (!input.classList.contains('bm-input')) return;

        e.preventDefault();
        var allInputs = Array.prototype.slice.call(document.querySelectorAll('.bm-input'));
        var visibleInputs = allInputs.filter(function (inp) {
            return inp.closest('.bm-item').style.display !== 'none';
        });
        var idx = visibleInputs.indexOf(input);
        if (idx >= 0 && idx < visibleInputs.length - 1) {
            visibleInputs[idx + 1].focus();
        } else {
            input.blur();
        }
    }

    function handleShare() {
        var lines = [];
        BENCHMARKS.forEach(function (category) {
            var catLines = [];
            category.items.forEach(function (name) {
                if (stats[name] && stats[name].trim()) {
                    catLines.push(name + ': ' + stats[name]);
                }
            });
            if (catLines.length > 0) {
                lines.push('\u25A0 ' + category.title);
                lines = lines.concat(catLines);
                lines.push('');
            }
        });

        if (lines.length === 0) {
            showToast('기록된 벤치마크가 없습니다.');
            return;
        }

        var text = 'My PR\n\n' + lines.join('\n');
        shareContent('My PR', text, false);
    }

    function handleClear() {
        if (!confirm(t('모든 벤치마크 기록을 삭제하시겠습니까?'))) return;
        stats = {};
        saveStats();
        document.querySelectorAll('.bm-input').forEach(function (input) {
            input.value = '';
        });
        document.querySelectorAll('.bm-item').forEach(function (item) {
            item.classList.remove('filled');
        });
        updateSummary();
        applyFilters();
        showToast('모든 기록이 삭제되었습니다.');
    }

    function initScrollTop() {
        var btn = document.getElementById('scroll-top-btn');
        if (!btn) return;

        window.addEventListener('scroll', function () {
            if (window.scrollY > 400) {
                btn.classList.add('visible');
            } else {
                btn.classList.remove('visible');
            }
        });

        btn.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    function init() {
        BENCHMARKS.forEach(function (cat) { totalCount += cat.items.length; });

        loadStats();
        loadHistory();
        renderAll();
        updateSummary();

        var container = document.getElementById('benchmark-list');
        container.addEventListener('input', handleInput);
        container.addEventListener('keydown', handleKeydown);
        // 입력을 마쳤을 때(포커스 이동·Enter) 한 번만 추이에 남긴다
        container.addEventListener('change', function (e) {
            var input = e.target;
            if (!input.classList.contains('bm-input')) return;
            var name = input.getAttribute('data-name');
            recordHistory(name, input.value.trim());
            var btn = input.closest('.bm-item').querySelector('.bm-history-btn');
            if (btn && history[name] && history[name].length) btn.hidden = false;
        });
        // WOD 이름: 마우스를 올리면(마우스가 있는 기기) 또는 누르면 설명을 보여 준다
        var canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
        if (canHover) {
            container.addEventListener('mouseover', function (e) {
                var nameEl = e.target.closest('.bm-name.has-info');
                if (nameEl && nameEl !== popoverFor) showPopover(nameEl);
            });
            container.addEventListener('mouseout', function (e) {
                var nameEl = e.target.closest('.bm-name.has-info');
                if (nameEl && nameEl === popoverFor && !popoverFor.dataset.pinned) hidePopover();
            });
        }
        container.addEventListener('click', function (e) {
            var nameEl = e.target.closest('.bm-name.has-info');
            if (!nameEl) return;
            // 누르면 고정, 다시 누르면 닫힘
            if (popoverFor === nameEl && nameEl.dataset.pinned) { delete nameEl.dataset.pinned; hidePopover(); return; }
            showPopover(nameEl);
            nameEl.dataset.pinned = '1';
        });
        container.addEventListener('keydown', function (e) {
            var nameEl = e.target.closest && e.target.closest('.bm-name.has-info');
            if (nameEl && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); nameEl.click(); }
        });
        document.addEventListener('click', function (e) {
            if (popoverFor && !e.target.closest('.bm-name.has-info') && !e.target.closest('.bm-popover')) {
                delete popoverFor.dataset.pinned;
                hidePopover();
            }
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && popoverFor) { delete popoverFor.dataset.pinned; hidePopover(); }
        });
        window.addEventListener('resize', function () { if (popoverFor) { delete popoverFor.dataset.pinned; hidePopover(); } });

        container.addEventListener('click', function (e) {
            var btn = e.target.closest('.bm-history-btn');
            if (btn) showHistory(btn.getAttribute('data-history'));
        });

        var exportBtn = document.getElementById('export-btn');
        if (exportBtn) exportBtn.addEventListener('click', handleExport);
        var transferBtn = document.getElementById('transfer-btn');
        if (transferBtn && window.SiteData) transferBtn.addEventListener('click', SiteData.openTransfer);
        var importBtn = document.getElementById('import-btn');
        var importFile = document.getElementById('import-file');
        if (importBtn && importFile) {
            importBtn.addEventListener('click', function () { importFile.click(); });
            importFile.addEventListener('change', function () {
                if (importFile.files[0]) handleImport(importFile.files[0]);
                importFile.value = '';
            });
        }

        document.querySelectorAll('.bm-tab').forEach(function (tab) {
            tab.addEventListener('click', function () {
                document.querySelectorAll('.bm-tab').forEach(function (t) { t.classList.remove('active'); });
                this.classList.add('active');
                currentCategory = this.getAttribute('data-category');
                applyFilters();
            });
        });

        var searchInput = document.getElementById('benchmark-search');
        if (searchInput) {
            searchInput.addEventListener('input', function () {
                searchQuery = this.value.trim();
                applyFilters();
            });
        }

        var shareBtn = document.getElementById('share-btn');
        if (shareBtn) shareBtn.addEventListener('click', handleShare);

        var clearBtn = document.getElementById('clear-btn');
        if (clearBtn) clearBtn.addEventListener('click', handleClear);

        initScrollTop();
    }

    document.addEventListener('DOMContentLoaded', init);
})();
