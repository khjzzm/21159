/**
 * 사이트 공통 연출
 *   1. 숫자 굴림: 결과 숫자가 바뀔 때 이전 값에서 새 값까지 굴러간다
 *   2. 카드 스포트라이트: 카드 위에서 빛이 커서를 따라다닌다 (마우스가 있는 기기만)
 *   3. 제목 스크램블: 페이지 제목이 뒤섞였다가 맞춰진다
 *   4. 명령 팔레트: Ctrl+K (또는 /) 로 페이지 검색·이동
 *   5. 진동: window.haptic(ms)
 * "움직임 줄이기" 설정에서는 1~3 을 끈다.
 */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // ---------- 5. 진동 ----------
    window.haptic = function (pattern) {
        try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* 미지원 */ }
    };

    // ---------- 1. 숫자 굴림 ----------
    var ROLL_SELECTOR = '.tool-result-value, .stat-tile-value:not(.is-text), #result-pct, [data-roll]';
    var NUMBER = /\d[\d,]*(?:\.\d+)?/;
    var CLOCK = /\d+(?::\d{2})+/;

    function parseValue(text) {
        var clock = text.match(CLOCK);
        if (clock) {
            var secs = clock[0].split(':').reduce(function (acc, p) { return acc * 60 + Number(p); }, 0);
            return { kind: 'clock', value: secs, raw: clock[0], index: clock.index, parts: clock[0].split(':').length };
        }
        var num = text.match(NUMBER);
        if (!num) return null;
        var clean = num[0].replace(/,/g, '');
        return { kind: 'number', value: Number(clean), raw: num[0], index: num.index, decimals: (clean.split('.')[1] || '').length, grouped: num[0].indexOf(',') !== -1 };
    }

    function formatValue(parsed, value) {
        if (parsed.kind === 'clock') {
            var s = Math.max(0, Math.round(value));
            var out = [];
            for (var i = 0; i < parsed.parts; i++) {
                var unit = i === parsed.parts - 1 ? s : s % 60;
                out.unshift(i === parsed.parts - 1 ? String(unit) : (unit < 10 ? '0' : '') + unit);
                s = Math.floor(s / 60);
            }
            return out.join(':');
        }
        var fixed = value.toFixed(parsed.decimals);
        return parsed.grouped ? Number(fixed).toLocaleString('en-US', { minimumFractionDigits: parsed.decimals, maximumFractionDigits: parsed.decimals }) : fixed;
    }

    function watchRoll(el) {
        if (el._roll) return;
        el._roll = { last: el.textContent, busy: false };
        new MutationObserver(function () {
            var state = el._roll;
            if (state.busy) return;
            var next = el.textContent;
            var from = parseValue(state.last);
            var to = parseValue(next);
            state.last = next;
            // 숫자가 그대로면(번역으로 글자만 바뀐 경우 등) 굴리지 않는다
            if (!from || !to || from.kind !== to.kind || from.value === to.value) return;

            var before = next.slice(0, to.index);
            var after = next.slice(to.index + to.raw.length);
            var start = performance.now();
            var duration = 520;
            state.busy = true;
            (function frame(now) {
                var t = Math.min(1, (now - start) / duration);
                var eased = 1 - Math.pow(1 - t, 3);
                el.textContent = before + formatValue(to, from.value + (to.value - from.value) * eased) + after;
                if (t < 1) { requestAnimationFrame(frame); return; }
                el.textContent = next;
                // 번역기가 마지막 글자를 바꿀 시간을 준 뒤 기준값을 다시 잡는다
                setTimeout(function () { state.last = el.textContent; state.busy = false; }, 0);
            })(start);
        }).observe(el, { childList: true, characterData: true, subtree: true });
    }

    function initRoll() {
        if (reduceMotion) return;
        document.querySelectorAll(ROLL_SELECTOR).forEach(watchRoll);
        // 나중에 그려지는 결과(통계 타일 등)도 잡는다
        new MutationObserver(function (records) {
            records.forEach(function (rec) {
                for (var i = 0; i < rec.addedNodes.length; i++) {
                    var node = rec.addedNodes[i];
                    if (node.nodeType !== 1) continue;
                    if (node.matches && node.matches(ROLL_SELECTOR)) watchRoll(node);
                    if (node.querySelectorAll) node.querySelectorAll(ROLL_SELECTOR).forEach(watchRoll);
                }
            });
        }).observe(document.body, { childList: true, subtree: true });
    }

    // ---------- 2. 카드 스포트라이트 ----------
    var SPOT_SELECTOR = '.tool-card, .stat-tile, .index-item, .card, .wod-card, .workout-card, .season-card, .bm-item, .repeat-card';

    function initSpotlight() {
        if (!canHover || reduceMotion || window.FX_LITE) return;
        document.documentElement.classList.add('fx-spot-on');
        document.addEventListener('pointermove', function (e) {
            var card = e.target.closest && e.target.closest(SPOT_SELECTOR);
            if (!card) return;
            var rect = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
            card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
        }, { passive: true });
    }

    // ---------- 3. 제목 스크램블 ----------
    function scramble(el) {
        var finalText = el.textContent;
        if (!/^[\x20-\x7E]+$/.test(finalText)) return; // 영문 제목만
        var glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/-';
        var start = performance.now();
        var duration = 620;
        el.setAttribute('aria-label', finalText);
        (function frame(now) {
            var t = Math.min(1, (now - start) / duration);
            var settled = Math.floor(finalText.length * t);
            var out = '';
            for (var i = 0; i < finalText.length; i++) {
                var ch = finalText.charAt(i);
                out += i < settled || ch === ' ' ? ch : glyphs.charAt(Math.floor(Math.random() * glyphs.length));
            }
            el.textContent = out;
            if (t < 1) requestAnimationFrame(frame);
            else el.textContent = finalText;
        })(start);
    }

    function initScramble() {
        if (reduceMotion || window.FX_LITE) return;
        document.querySelectorAll('.page-header h1').forEach(scramble);
    }

    // ---------- 4. 명령 팔레트 ----------
    // 한국어로도 찾을 수 있게 페이지별 검색어를 둔다
    var KEYWORDS = {
        '/': '홈 메인 home',
        '/crossfit-wod/': '오픈 워크아웃 open 통계',
        '/hero-wod/': '히어로 헌정 murph hero',
        '/the-girls/': '벤치마크 걸스 fran grace girls',
        '/wod/': '와드 목록 전체 이름 찾기 index murph fran',
        '/movement/': '동작 쓰러스터 풀업 머슬업 movement thruster',
        '/search-wod/': '와드 검색 search',
        '/random-wod/': '랜덤 와드 random',
        '/timer/': '타이머 amrap emom tabata',
        '/pace/': '페이스 pace',
        '/hyrox/': '하이록스 hyrox',
        '/nsca/': '1rm 최대중량 계산',
        '/plates/': '플레이트 바벨 plate',
        '/convert/': '변환 파운드 킬로그램 lb kg',
        '/erg/': '로잉 스키 바이크 칼로리 erg row',
        '/percent/': '퍼센트 rpe prilepin',
        '/weightlifting/': '역도 상관관계 스내치 클린 ratio',
        '/weightlifting-record/': '역도 기록 한국기록 세계기록 record',
        '/sinclair/': '싱클레어 sinclair robi',
        '/open-percentile/': '퍼센타일 순위 percentile',
        '/benchmark/': 'pr 개인 기록 my',
        '/log/': '운동 일지 달력 기록 log',
        '/plan/': '주간 플래너 계획 스케줄 프로그램 plan',
        '/my/': '마이페이지 내 기록 백업 내보내기 가져오기 옮기기 동기화 backup export',
        '/warmup/': '워밍업 웜업 세트 warm'
    };

    var palette = null;

    function paletteItems() {
        var items = [{ label: '21-15-9', group: 'Home', href: '/' }];
        (window.SITE_MENU || []).forEach(function (group) {
            group.items.forEach(function (item) {
                items.push({ label: item.label.replace(/&amp;/g, '&'), group: group.title, href: item.href });
            });
        });
        items.forEach(function (it) { it.search = (it.label + ' ' + it.group + ' ' + (KEYWORDS[it.href] || '')).toLowerCase(); });
        return items;
    }

    // 워크아웃 이름 → 주소 표 (js/wod-links.js). 이미 불러온 페이지(Hero·The Girls·Open 목록)에서는 그대로 쓴다.
    var wodNames = null;
    var wodLoading = false;
    function loadWodNames(done) {
        function build() {
            var map = window.WOD_SLUGS || {};
            wodNames = Object.keys(map).map(function (name) {
                // Open 은 번호(26.1)로 들어 있다
                var label = /^\d{2}\.\d/.test(name) ? 'Open ' + name : name;
                return { name: label, slug: map[name], key: label.toLowerCase().replace(/[^a-z0-9.]/g, '') };
            });
            done();
        }
        if (wodNames) return;
        if (window.WOD_SLUGS) { build(); return; }
        if (wodLoading) return;
        wodLoading = true;
        var script = document.createElement('script');
        script.src = '/js/wod-links.js';
        script.onload = build;
        document.head.appendChild(script);
    }

    function closePalette() {
        if (!palette) return;
        palette.overlay.remove();
        document.removeEventListener('keydown', palette.onKey, true);
        if (palette.returnFocus && palette.returnFocus.focus) palette.returnFocus.focus();
        palette = null;
    }

    function openPalette() {
        if (palette) return;
        var items = paletteItems();
        var overlay = document.createElement('div');
        overlay.className = 'cmdk-overlay';
        overlay.setAttribute('data-no-i18n', '');
        overlay.innerHTML = '<div class="cmdk" role="dialog" aria-modal="true" aria-label="Search">' +
            '<div class="cmdk-input-row"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>' +
            '<input class="cmdk-input" type="text" autocomplete="off" spellcheck="false" placeholder="Timer, 1RM, Fran …" aria-label="Search pages"><kbd>ESC</kbd></div>' +
            '<ul class="cmdk-list" role="listbox"></ul>' +
            '<div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span></div></div>';
        document.body.appendChild(overlay);

        var input = overlay.querySelector('.cmdk-input');
        var list = overlay.querySelector('.cmdk-list');
        var active = 0;
        var shown = items;

        // 워크아웃 이름 표(341개)는 팔레트를 처음 열 때 한 번만 받아 온다
        loadWodNames(function () { render(); });

        function render() {
            var q = input.value.trim().toLowerCase();
            shown = q ? items.filter(function (it) { return q.split(/\s+/).every(function (word) { return it.search.indexOf(word) !== -1; }); }) : items;
            // 두 글자 이상 치면 워크아웃도 함께 찾는다 (앞에서부터 맞는 것 우선, 최대 8개)
            if (q.length >= 2 && wodNames) {
                var plain = q.replace(/[^a-z0-9.]/g, '');
                var hits = wodNames.filter(function (w) { return plain && w.key.indexOf(plain) !== -1; })
                    .sort(function (a, b) { return (a.key.indexOf(plain) - b.key.indexOf(plain)) || (a.key.length - b.key.length); })
                    .slice(0, 8);
                shown = shown.concat(hits.map(function (w) { return { label: w.name, group: 'WOD', href: '/wod/' + w.slug + '/' }; }));
            }
            active = Math.min(active, Math.max(0, shown.length - 1));
            list.innerHTML = shown.length
                ? shown.map(function (it, i) {
                    return '<li role="option" data-index="' + i + '" class="cmdk-item' + (i === active ? ' active' : '') + '" aria-selected="' + (i === active) + '">' +
                        '<span class="cmdk-label">' + it.label + '</span><span class="cmdk-group">' + it.group + '</span></li>';
                }).join('')
                : '<li class="cmdk-empty">No results</li>';
            var current = list.querySelector('.cmdk-item.active');
            if (current && current.scrollIntoView) current.scrollIntoView({ block: 'nearest' });
        }

        function go(index) {
            var it = shown[index];
            if (it) location.href = window.I18N && I18N.url ? I18N.url(it.href) : it.href;
        }

        function onKey(e) {
            if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
            else if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(shown.length - 1, active + 1); render(); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); render(); }
            else if (e.key === 'Enter') { e.preventDefault(); go(active); }
        }

        input.addEventListener('input', function () { active = 0; render(); });
        list.addEventListener('click', function (e) {
            var li = e.target.closest('.cmdk-item');
            if (li) go(Number(li.getAttribute('data-index')));
        });
        overlay.addEventListener('click', function (e) { if (e.target === overlay) closePalette(); });
        document.addEventListener('keydown', onKey, true);

        palette = { overlay: overlay, onKey: onKey, returnFocus: document.activeElement };
        render();
        input.focus();
    }

    window.openPalette = openPalette;

    function initPalette() {
        document.addEventListener('keydown', function (e) {
            var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || '')) || e.target.isContentEditable;
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette ? closePalette() : openPalette(); }
            else if (e.key === '/' && !typing && !palette) { e.preventDefault(); openPalette(); }
        });
        var trigger = document.getElementById('paletteToggle');
        if (trigger) trigger.addEventListener('click', openPalette);
    }

    // ---------- 사용 통계 (Google Analytics 이벤트) ----------
    // 어떤 도구가 실제로 쓰이는지 보기 위한 것. 입력한 값이나 기록 내용은 보내지 않고,
    // "어느 페이지에서 어떤 버튼을 눌렀는지"만 보낸다.
    //   window.track('이벤트 이름', { 추가 정보 })
    var pageName = ((window.I18N && I18N.basePath) || location.pathname).replace(/^\/|\/$/g, '') || 'home';
    window.track = function (name, params) {
        try {
            if (typeof window.gtag !== 'function') return;
            var data = { page: pageName, lang: (window.I18N && I18N.lang) || 'ko' };
            if (params) Object.keys(params).forEach(function (key) { data[key] = params[key]; });
            window.gtag('event', name, data);
        } catch (e) { /* 통계 실패는 무시 */ }
    };

    // [선택자, 이벤트 이름, 추가 정보를 만드는 함수]
    var TRACKED = [
        ['.calculate-btn', 'tool_calculate', function (el) { return { item: el.getAttribute('data-exercise') || '' }; }],
        ['#calc-btn', 'percentile_check'],
        ['#startBtn', 'timer_start', function () { var m = document.querySelector('.mode-btn.active'); return { mode: m ? m.getAttribute('data-mode') : '' }; }],
        ['#timerLog', 'timer_to_log'],
        ['#log-submit', 'log_add'],
        ['.card-btn, #sc-card, #timerCard, #log-card, #my-card, #result-card', 'card_open'],
        ['.sc-overlay [data-act]', 'card_action', function (el) { return { action: el.getAttribute('data-act') }; }],
        ['#my-export', 'backup_export'],
        ['#my-share', 'backup_share'],
        ['#my-transfer', 'backup_transfer'],
        ['#my-import', 'backup_import'],
        ['#paletteToggle', 'palette_open'],
        ['.lang-option', 'lang_change', function (el) { return { to: el.getAttribute('data-lang-code') || '' }; }],
        ['#themeToggle', 'theme_toggle'],
        ['#btn-reroll', 'random_wod_reroll'],
        ['.wod-actions a, .random-wod-links a', 'wod_action', function (el) { return { target: (el.getAttribute('href') || '').replace(/^\/(en|ja|zh)(?=\/)/, '').split('?')[0] }; }],
        ['#season-ics', 'season_calendar'],
        ['.bm-tab', 'pr_tab', function (el) { return { category: el.getAttribute('data-category') || '' }; }],
        ['.hero-recent a, #my-quick a', 'shortcut_click', function (el) { return { target: (el.getAttribute('href') || '').replace(/^\/(en|ja|zh)(?=\/)/, '') }; }]
    ];

    // 실제 사용자 기기에서 난 스크립트 오류를 통계로 남긴다 (어느 페이지·어느 파일·무슨 오류인지).
    // 개인 정보는 없고, 한 페이지에서 최대 3건만 보낸다. 광고 등 다른 사이트 스크립트의 오류는 내용을 알 수 없어 뺀다.
    function initErrorReport() {
        var sent = 0;
        function report(message, source) {
            if (sent >= 3) return;
            message = String(message || '').slice(0, 120);
            if (!message || message === 'Script error.') return;
            sent++;
            window.track('js_error', { message: message, source: String(source || '').replace(location.origin, '').replace(/\?v=\d+/, '').slice(0, 80) });
        }
        window.addEventListener('error', function (e) {
            // 이미지·스크립트 로딩 실패가 아니라 실행 중 오류만
            // 광고·분석 등 다른 사이트의 스크립트에서 난 오류는 우리가 고칠 수 없으므로 뺀다
            if (e && e.filename && e.filename.indexOf(location.origin) !== 0) return;
            if (e && e.message) report(e.message, (e.filename || '') + ':' + (e.lineno || 0));
        });
        window.addEventListener('unhandledrejection', function (e) {
            var reason = e && e.reason;
            report(reason && reason.message ? reason.message : reason, 'promise');
        });
    }

    function initTracking() {
        initErrorReport();
        document.addEventListener('click', function (e) {
            if (!e.target.closest) return;
            for (var i = 0; i < TRACKED.length; i++) {
                var el = e.target.closest(TRACKED[i][0]);
                if (el) { window.track(TRACKED[i][1], TRACKED[i][2] ? TRACKED[i][2](el) : null); return; }
            }
        }, true);

        // 페이지에서 처음 값을 입력했을 때 한 번: 그 도구를 "실제로 썼다"는 표시
        var used = false;
        document.addEventListener('input', function (e) {
            if (used || !e.target.closest || !e.target.closest('main')) return;
            used = true;
            window.track('tool_use');
        }, true);

        // 홈 화면에 설치해서 연 경우 (세션당 한 번)
        try {
            var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
            if (standalone && !sessionStorage.getItem('pwa-launch')) {
                sessionStorage.setItem('pwa-launch', '1');
                window.track('pwa_launch');
            }
        } catch (e) { /* 무시 */ }
    }

    // ---------- 공통 설정 (My Page 에서 정한다) ----------
    //   localStorage 'site-prefs' = { unit: 'kg' | 'lb', gender: 'male' | 'female', bw: 체중(kg) }
    // 도구마다 단위·성별·체중을 다시 고르지 않도록, 페이지가 다 준비된 뒤 그 값으로 맞춰 준다.
    // 그 도구에서 이미 저장해 둔 값이 있으면 건드리지 않는다.
    window.SitePrefs = {
        get: function () {
            try { return JSON.parse(localStorage.getItem('site-prefs')) || {}; } catch (e) { return {}; }
        },
        set: function (prefs) {
            try { localStorage.setItem('site-prefs', JSON.stringify(prefs)); } catch (e) { /* 저장 실패는 무시 */ }
        }
    };

    function applyPrefs() {
        var prefs = window.SitePrefs.get();
        var page = pageName;
        function click(selector) { var el = document.querySelector(selector); if (el && !el.classList.contains('active')) el.click(); }
        function fill(id, value) {
            var el = document.getElementById(id);
            if (!el || el.value) return;
            el.value = value;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        var saved = {};
        try { saved = JSON.parse(localStorage.getItem('weightlifting-data')) || {}; } catch (e) { saved = {}; }

        if (prefs.unit === 'lb') {
            if (page === 'nsca' && !saved.rmCalculator) click('.unit-btn[data-unit="lb"]');
            if (page === 'weightlifting' && !saved.exercises) click('.unit-btn[data-unit="lb"]');
            if (page === 'warmup') click('[data-wu-unit="lb"]');
            if (page === 'plates') click('.plate-toggle-btn[data-unit="lb"]');
        }
        if (prefs.gender === 'female') {
            if (page === 'sinclair') click('[data-sc-gender="women"]');
            if (page === 'the-girls') click('.bm-gender[data-gender="female"]');
            if (page === 'open-percentile') click('.pct-div[data-division="2"]');
        }
        if (prefs.bw > 0) {
            if (page === 'sinclair') fill('sc-bodyweight', String(prefs.bw));
            if (page === 'erg') {
                var weight = document.getElementById('user-weight');
                // Erg 는 기본값(79.5)이 들어 있다. 사용자가 바꾼 적이 없을 때만 맞춘다.
                if (weight && weight.value === weight.defaultValue) {
                    weight.value = String(prefs.bw);
                    weight.dispatchEvent(new Event('input', { bubbles: true }));
                    weight.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }
        }
    }
    // 각 페이지의 스크립트가 초기화를 마친 뒤에 적용한다
    if (document.readyState === 'complete') setTimeout(applyPrefs, 0);
    else window.addEventListener('load', applyPrefs);

    function init() {
        initTracking();
        initRoll();
        initSpotlight();
        initScramble();
        initPalette();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
