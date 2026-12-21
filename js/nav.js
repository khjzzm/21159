/**
 * 사이트 메뉴 (데스크톱 메가메뉴 + 모바일 사이드바)
 * 메뉴 항목은 아래 MENU 한 곳에서만 관리한다.
 * 각 페이지는 빈 <header class="header-container"><div class="header-content"></div></header>
 * 바로 뒤에서 이 스크립트를 로드한다.
 */
(function () {
    // 저사양 기기나 데이터 절약 모드에서는 무거운 연출(3D, 배경 캔버스, 스포트라이트)을 끈다
    var conn = navigator.connection || {};
    window.FX_LITE = !!(conn.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
        (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2));
    if (window.FX_LITE) document.documentElement.classList.add('fx-lite');

    var MENU = [
        {
            title: 'Workouts', href: '/crossfit-wod/', items: [
                { href: '/crossfit-wod/', label: 'Open Workouts' },
                { href: '/hero-wod/', label: 'Hero WODs' },
                { href: '/the-girls/', label: 'Benchmark WODs' },
                { href: '/wod/', label: 'WOD Index' },
                { href: '/movement/', label: 'Movements' }
            ]
        },
        {
            title: 'Train', href: '/search-wod/', items: [
                { href: '/search-wod/', label: 'WOD Search' },
                { href: '/random-wod/', label: 'Random WOD' },
                { href: '/timer/', label: 'Timer' },
                { href: '/pace/', label: 'WOD Pace' },
                { href: '/hyrox/', label: 'HYROX Pace' }
            ]
        },
        {
            title: 'Calculator', href: '/nsca/', items: [
                { href: '/nsca/', label: '1RM Calculator' },
                { href: '/plates/', label: 'Plate Calculator' },
                { href: '/convert/', label: 'LB / KG Converter' },
                { href: '/erg/', label: 'Erg Calculator' },
                { href: '/percent/', label: 'Percent Table' },
                { href: '/warmup/', label: 'Warm-up Calculator' }
            ]
        },
        {
            title: 'Weightlifting', href: '/weightlifting/', items: [
                { href: '/weightlifting/', label: 'Lift Ratio' },
                { href: '/weightlifting-record/', label: 'Weightlifting Records' },
                { href: '/sinclair/', label: 'Sinclair Calculator' }
            ]
        },
        {
            title: 'My Record', href: '/open-percentile/', items: [
                { href: '/open-percentile/', label: 'Open Percentile' },
                { href: '/benchmark/', label: 'My PR' },
                { href: '/log/', label: 'Workout Log' },
                { href: '/plan/', label: 'Weekly Plan' },
                { href: '/my/', label: 'My Page' }
            ]
        }
    ];

    var SVG_OPEN = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">';
    var ICON_MENU = SVG_OPEN + '<path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    var ICON_CLOSE = SVG_OPEN + '<path d="M6 6l12 12M18 6L6 18"/></svg>';
    var SVG_SMALL = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    var ICON_SUN = SVG_SMALL + '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    var ICON_SEARCH = SVG_SMALL + '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>';
    var ICON_MOON = SVG_SMALL + '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';

    // 명령 팔레트(js/fx.js)가 같은 메뉴를 쓴다
    window.SITE_MENU = MENU;

    // 최근 쓴 도구를 기억해 둔다 (My Page 와 메인의 "바로가기"가 쓴다).
    //   localStorage 'recent-tools' = [{ href, label, n: 방문 횟수, t: 마지막 방문 시각 }]
    (function rememberTool() {
        var path = ((window.I18N && I18N.basePath) || location.pathname).replace(/index\.html$/, '');
        if (path === '/' || path === '/my/') return;
        var found = null;
        MENU.forEach(function (group) {
            group.items.forEach(function (item) { if (item.href === path) found = item; });
        });
        if (!found) return;
        try {
            var list = JSON.parse(localStorage.getItem('recent-tools')) || [];
            var entry = list.filter(function (x) { return x.href === found.href; })[0] || { href: found.href, n: 0 };
            entry.label = found.label;
            entry.n += 1;
            entry.t = Date.now();
            list = [entry].concat(list.filter(function (x) { return x.href !== found.href; })).slice(0, 12);
            localStorage.setItem('recent-tools', JSON.stringify(list));
        } catch (e) { /* 저장소를 못 쓰면 기억하지 않는다 */ }
    })();

    // '/nsca', '/nsca/', '/nsca/index.html' → '/nsca'
    function normalize(path) {
        return path.replace(/index\.html$/, '').replace(/\/$/, '');
    }

    // 번역본 주소(/en/timer/)에서도 메뉴 위치를 찾을 수 있게 접두사를 뗀 경로를 쓴다
    var currentPath = normalize((window.I18N && I18N.basePath) || window.location.pathname);
    var L = (window.I18N && I18N.url) || function (path) { return path; };
    var isHome = currentPath === '';

    function isCurrent(href) {
        return normalize(href) === currentPath;
    }

    function groupIsCurrent(group) {
        return group.items.some(function (item) { return isCurrent(item.href); });
    }

    function current(on) {
        return on ? ' aria-current="page"' : '';
    }

    function renderHeader() {
        var triggers = MENU.map(function (group) {
            return '<a href="' + L(group.href) + '" class="nav-item nav-trigger' +
                (groupIsCurrent(group) ? ' active' : '') + '">' + group.title + '</a>';
        }).join('');

        var columns = MENU.map(function (group) {
            var links = group.items.map(function (item) {
                var on = isCurrent(item.href);
                return '<a href="' + L(item.href) + '" class="mega-item' +
                    (item.isNew ? ' mega-highlight' : '') + (on ? ' active' : '') + '"' + current(on) + '>' +
                    item.label + (item.isNew ? '<span class="mega-highlight-badge">new</span>' : '') + '</a>';
            }).join('');
            return '<div class="mega-col"><div class="mega-col-title">' + group.title + '</div>' + links + '</div>';
        }).join('');

        return '<a href="' + L('/') + '" class="header-title">21-15-9</a>' +
            '<nav class="nav-tabs" aria-label="메인 메뉴">' +
                '<a href="' + L('/') + '" class="nav-item' + (isHome ? ' active' : '') + '"' + current(isHome) + '>21-15-9</a>' +
                '<div class="nav-mega-wrapper">' + triggers +
                    '<div class="mega-menu">' + columns + '</div>' +
                '</div>' +
            '</nav>' +
            '<button class="palette-toggle" id="paletteToggle" type="button" aria-label="Search (Ctrl+K)">' + ICON_SEARCH + '<kbd>Ctrl K</kbd></button>' +
            renderLangSwitch() +
            '<button class="theme-toggle" id="themeToggle" type="button"></button>' +
            '<button class="hamburger-menu" id="hamburgerMenu" aria-label="메뉴 열기" aria-expanded="false" aria-controls="sidebarNav">' + ICON_MENU + '</button>';
    }

    // ---------- 언어 선택 ----------
    function renderLangSwitch() {
        var i18n = window.I18N;
        if (!i18n) return '';
        var options = i18n.supported.map(function (code) {
            return '<button type="button" class="lang-option' + (code === i18n.lang ? ' active' : '') + '" data-lang-code="' + code + '" lang="' + code + '">' + i18n.names[code] + '</button>';
        }).join('');
        return '<div class="lang-switch" data-no-i18n>' +
            '<button type="button" class="lang-toggle" id="langToggle" aria-haspopup="true" aria-expanded="false" aria-label="' + i18n.lang.toUpperCase() + ' · Language">' + i18n.lang.toUpperCase() + '</button>' +
            '<div class="lang-menu" id="langMenu" hidden>' + options + '</div>' +
        '</div>';
    }

    function initLangSwitch() {
        var toggle = document.getElementById('langToggle');
        var menu = document.getElementById('langMenu');
        if (!toggle || !menu) return;

        function setOpen(open) {
            menu.hidden = !open;
            toggle.setAttribute('aria-expanded', String(open));
        }

        toggle.addEventListener('click', function (e) {
            e.stopPropagation();
            setOpen(menu.hidden);
        });
        menu.addEventListener('click', function (e) {
            var option = e.target.closest('[data-lang-code]');
            if (option) window.I18N.setLang(option.getAttribute('data-lang-code'));
            setOpen(false);
        });
        document.addEventListener('click', function () { setOpen(false); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    }

    function renderSidebar() {
        var groups = MENU.map(function (group) {
            var links = group.items.map(function (item) {
                var on = isCurrent(item.href);
                return '<a href="' + L(item.href) + '" class="sidebar-nav-item' + (on ? ' active' : '') + '"' + current(on) + '>' +
                    item.label + (item.isNew ? ' <span class="sidebar-highlight-badge">N</span>' : '') + '</a>';
            }).join('');
            return '<div class="nav-group"><div class="nav-group-title">' + group.title + '</div>' + links + '</div>';
        }).join('');

        return '<div class="sidebar-overlay" id="sidebarOverlay"></div>' +
            '<nav class="sidebar-nav" id="sidebarNav" aria-label="모바일 메뉴" aria-hidden="true">' +
                '<div class="sidebar-header">' +
                    '<span class="sidebar-title">21-15-9</span>' +
                    '<button class="sidebar-close" id="sidebarClose" aria-label="메뉴 닫기">' + ICON_CLOSE + '</button>' +
                '</div>' +
                '<div class="sidebar-content">' + groups +
                    '<nav class="sidebar-secondary" aria-label="Secondary"><ul>' +
                        '<li><a href="https://khjzzm.github.io/" target="_blank" rel="noopener" class="sidebar-ext-link">Blog</a></li>' +
                        '<li class="sidebar-sep" aria-hidden="true">|</li>' +
                        '<li><a href="https://github.com/khjzzm" target="_blank" rel="noopener" class="sidebar-ext-link">GitHub</a></li>' +
                        '<li class="sidebar-sep" aria-hidden="true">|</li>' +
                        '<li><a href="mailto:khjzzm@gmail.com" class="sidebar-ext-link">Mail</a></li>' +
                        '<li class="sidebar-sep" aria-hidden="true">|</li>' +
                        '<li><a href="' + L('/privacy/') + '" class="sidebar-ext-link">Privacy</a></li>' +
                    '</ul></nav>' +
                '</div>' +
            '</nav>';
    }

    function setSidebarOpen(isOpen) {
        var sidebarNav = document.getElementById('sidebarNav');
        var hamburger = document.getElementById('hamburgerMenu');
        if (!sidebarNav) return;

        sidebarNav.classList.toggle('open', isOpen);
        sidebarNav.setAttribute('aria-hidden', String(!isOpen));
        document.body.style.overflow = isOpen ? 'hidden' : '';

        if (hamburger) {
            hamburger.innerHTML = isOpen ? ICON_CLOSE : ICON_MENU;
            hamburger.setAttribute('aria-expanded', String(isOpen));
            hamburger.setAttribute('aria-label', isOpen ? '메뉴 닫기' : '메뉴 열기');
        }

        if (isOpen) {
            var firstLink = sidebarNav.querySelector('.sidebar-nav-item');
            if (firstLink) firstLink.focus();
        } else if (hamburger) {
            hamburger.focus();
        }
    }

    function toggleSidebar() {
        var sidebarNav = document.getElementById('sidebarNav');
        if (sidebarNav) setSidebarOpen(!sidebarNav.classList.contains('open'));
    }

    function closeSidebar() {
        setSidebarOpen(false);
    }

    function initSidebar() {
        document.body.insertAdjacentHTML('beforeend', renderSidebar());

        var sidebarNav = document.getElementById('sidebarNav');
        var hamburger = document.getElementById('hamburgerMenu');
        if (hamburger) hamburger.addEventListener('click', toggleSidebar);
        document.getElementById('sidebarClose').addEventListener('click', closeSidebar);

        // ESC로 닫기 + 포커스 트랩
        document.addEventListener('keydown', function (e) {
            if (!sidebarNav.classList.contains('open')) return;

            if (e.key === 'Escape') {
                closeSidebar();
                return;
            }

            if (e.key === 'Tab') {
                var focusable = sidebarNav.querySelectorAll('a[href], button, input, [tabindex]:not([tabindex="-1"])');
                var first = focusable[0];
                var last = focusable[focusable.length - 1];

                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        });
    }

    // ---------- 라이트/다크 테마 ----------
    // 초기 테마는 각 페이지 head 의 인라인 스크립트가 정한다 (저장값 → 없으면 시스템 설정).
    function currentTheme() {
        return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    }

    function syncThemeUi() {
        var theme = currentTheme();
        var button = document.getElementById('themeToggle');
        if (button) {
            // 누르면 바뀔 모드의 아이콘을 보여 준다
            button.innerHTML = theme === 'dark' ? ICON_SUN : ICON_MOON;
            button.setAttribute('aria-label', theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
        }
    }

    function toggleTheme() {
        var next = currentTheme() === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem('theme', next); } catch (e) { /* 저장 실패는 무시 */ }
        syncThemeUi();
    }

    // 헤더는 스크립트 로드 즉시 채워 레이아웃 흔들림을 막는다
    var headerContent = document.querySelector('.header-content');
    if (headerContent) {
        headerContent.innerHTML = renderHeader();
        document.getElementById('themeToggle').addEventListener('click', toggleTheme);
        initLangSwitch();
    }
    syncThemeUi();

    // ---------- 메가 메뉴: 터치와 키보드 ----------
    // 마우스는 올리면 열린다(CSS :hover). 손가락은 "올리기"가 없어서 상단 메뉴를 누르면 곧바로
    // 그 페이지로 넘어가 버렸다. 터치·펜으로 누른 첫 번째는 메뉴만 열고, 열린 상태에서 다시 누르면 이동한다.
    (function initMegaMenu() {
        var wrapper = document.querySelector('.nav-mega-wrapper');
        if (!wrapper) return;
        var lastPointer = 'mouse';
        var openedBy = null;     // 메뉴를 연 상단 항목

        function setOpen(trigger) {
            openedBy = trigger;
            wrapper.classList.toggle('is-open', !!trigger);
            wrapper.querySelectorAll('.nav-trigger').forEach(function (el) {
                el.classList.toggle('is-pressed', el === trigger);
            });
        }

        document.addEventListener('pointerdown', function (e) {
            lastPointer = e.pointerType || 'mouse';
            // 메뉴 바깥을 누르면 닫는다
            if (openedBy && !e.target.closest('.nav-mega-wrapper')) setOpen(null);
        }, true);

        wrapper.addEventListener('click', function (e) {
            var trigger = e.target.closest('.nav-trigger');
            if (!trigger || lastPointer === 'mouse') return;
            if (openedBy === trigger) return;       // 같은 항목을 한 번 더 누름 → 그 페이지로 이동
            e.preventDefault();
            setOpen(trigger);
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && openedBy) setOpen(null);
        });
        // 뒤로 가기로 돌아왔을 때 열린 채 남지 않게 한다
        window.addEventListener('pageshow', function () { setOpen(null); });
    })();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSidebar);
    } else {
        initSidebar();
    }

    // index.html의 "시작하기" 버튼(onclick)에서 사용
    window.toggleSidebar = toggleSidebar;
    window.closeSidebar = closeSidebar;
})();
