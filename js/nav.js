/**
 * 사이트 메뉴 (데스크톱 메가메뉴 + 모바일 사이드바)
 * 메뉴 항목은 아래 MENU 한 곳에서만 관리한다.
 * 각 페이지는 빈 <header class="header-container"><div class="header-content"></div></header>
 * 바로 뒤에서 이 스크립트를 로드한다.
 */
(function () {
    var MENU = [
        {
            title: 'CrossFit', href: '/crossfit-wod/', items: [
                { href: '/crossfit-wod/', label: 'CrossFit Open' },
                { href: '/hero-wod/', label: 'Hero &amp; Tribute Workouts' },
                { href: '/the-girls/', label: 'The Girls' },
                { href: '/open-percentile/', label: 'Open Percentile' },
                { href: '/benchmark/', label: 'Benchmark Stats' }
            ]
        },
        {
            title: 'WOD', href: '/search-wod/', items: [
                { href: '/search-wod/', label: 'Search WOD' },
                { href: '/random-wod/', label: 'Random WOD', isNew: true },
                { href: '/timer/', label: 'Timer' }
            ]
        },
        {
            title: 'Calculator', href: '/convert/', items: [
                { href: '/nsca/', label: 'NSCA 1RM' },
                { href: '/convert/', label: 'LB / KG Converter' },
                { href: '/plates/', label: 'Plate Calculator' },
                { href: '/erg/', label: 'Erg Calculator' }
            ]
        },
        {
            title: 'Weightlifting', href: '/weightlifting/', items: [
                { href: '/weightlifting/', label: 'Lift Correlation' },
                { href: '/weightlifting-record/', label: 'Weightlifting Record' }
            ]
        }
    ];

    var SVG_OPEN = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">';
    var ICON_MENU = SVG_OPEN + '<path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    var ICON_CLOSE = SVG_OPEN + '<path d="M6 6l12 12M18 6L6 18"/></svg>';

    // '/nsca', '/nsca/', '/nsca/index.html' → '/nsca'
    function normalize(path) {
        return path.replace(/index\.html$/, '').replace(/\/$/, '');
    }

    var currentPath = normalize(window.location.pathname);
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
            return '<a href="' + group.href + '" class="nav-item nav-trigger' +
                (groupIsCurrent(group) ? ' active' : '') + '">' + group.title + '</a>';
        }).join('');

        var columns = MENU.map(function (group) {
            var links = group.items.map(function (item) {
                var on = isCurrent(item.href);
                return '<a href="' + item.href + '" class="mega-item' +
                    (item.isNew ? ' mega-highlight' : '') + (on ? ' active' : '') + '"' + current(on) + '>' +
                    item.label + (item.isNew ? '<span class="mega-highlight-badge">new</span>' : '') + '</a>';
            }).join('');
            return '<div class="mega-col"><div class="mega-col-title">' + group.title + '</div>' + links + '</div>';
        }).join('');

        return '<a href="/" class="header-title">21-15-9</a>' +
            '<nav class="nav-tabs" aria-label="메인 메뉴">' +
                '<a href="/" class="nav-item' + (isHome ? ' active' : '') + '"' + current(isHome) + '>21-15-9</a>' +
                '<div class="nav-mega-wrapper">' + triggers +
                    '<div class="mega-menu">' + columns + '</div>' +
                '</div>' +
            '</nav>' +
            '<button class="hamburger-menu" id="hamburgerMenu" aria-label="메뉴 열기" aria-expanded="false" aria-controls="sidebarNav">' + ICON_MENU + '</button>';
    }

    function renderSidebar() {
        var groups = MENU.map(function (group) {
            var links = group.items.map(function (item) {
                var on = isCurrent(item.href);
                return '<a href="' + item.href + '" class="sidebar-nav-item' + (on ? ' active' : '') + '"' + current(on) + '>' +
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

    // 헤더는 스크립트 로드 즉시 채워 레이아웃 흔들림을 막는다
    var headerContent = document.querySelector('.header-content');
    if (headerContent) headerContent.innerHTML = renderHeader();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSidebar);
    } else {
        initSidebar();
    }

    // index.html의 "시작하기" 버튼(onclick)에서 사용
    window.toggleSidebar = toggleSidebar;
    window.closeSidebar = closeSidebar;
})();
