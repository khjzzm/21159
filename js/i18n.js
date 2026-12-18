/**
 * 다국어 지원 (ko 원문 → en / ja / zh)
 *
 * 페이지의 한글 원문을 그대로 사전의 키로 쓴다. 마크업에 표시를 달 필요가 없다.
 *   - 사전: /i18n/<lang>.js 가 window.__I18N__ = { "한글 원문": "번역", ... } 을 정의
 *   - 숫자가 들어간 문구는 숫자를 {0}, {1} 로 바꾼 형태로 찾는다
 *       "254개 헌정 워크아웃"  →  키 "{0}개 헌정 워크아웃"
 *   - 굵게/줄바꿈 같은 인라인 태그만 든 요소는 innerHTML 통째로 찾는다 (어순이 달라도 되게)
 *   - 스크립트가 나중에 넣는 문구(토스트, 목록)는 MutationObserver 가 같은 방식으로 바꾼다
 *   - 화면 밖 문자열(공유 문구, confirm 등)은 window.t('한글') 로 감싼다
 *
 * 주소와 언어
 *   - /timer/ 는 한국어, /en/timer/ · /ja/timer/ · /zh/timer/ 는 tools/build-pages.js 가 미리 번역해 둔 정적 페이지다.
 *     (검색 엔진이 언어별 페이지를 따로 색인할 수 있게 하기 위함)
 *   - 언어는 주소의 접두사로 정한다. 언어를 고른 적이 있는 사람이 한국어 주소로 들어오면 고른 언어 주소로 옮긴다.
 *   - 정적 페이지에서도 사전은 그대로 불러와, 스크립트가 나중에 그리는 문구를 번역한다.
 *   - <html data-i18n="runtime"> 인 페이지(404)는 번역본이 없으므로 예전처럼 그 자리에서 번역한다.
 *
 * 이 파일은 <head> 에서 동기로 로드한다. 사전도 여기서 동기로 불러와
 * 본문 스크립트가 실행되기 전에 t() 를 쓸 수 있게 한다.
 */
(function () {
    var SUPPORTED = ['ko', 'en', 'ja', 'zh'];
    var HTML_LANG = { ko: 'ko', en: 'en', ja: 'ja', zh: 'zh-Hans' };
    var HANGUL = /[가-힣]/;
    var root = document.documentElement;

    function detect() {
        var saved = null;
        try { saved = localStorage.getItem('lang'); } catch (e) { /* 저장소 사용 불가 */ }
        if (SUPPORTED.indexOf(saved) !== -1) return saved;
        var langs = navigator.languages || [navigator.language || 'ko'];
        for (var i = 0; i < langs.length; i++) {
            var code = String(langs[i]).toLowerCase().slice(0, 2);
            if (SUPPORTED.indexOf(code) !== -1) return code;
        }
        return 'en';
    }

    // 주소 접두사(/en/ 등)와 접두사를 뗀 경로
    var prefixMatch = location.pathname.match(/^\/(en|ja|zh)(?=\/|$)/);
    var pathLang = prefixMatch ? prefixMatch[1] : null;
    var basePath = pathLang ? (location.pathname.slice(3) || '/') : location.pathname;
    var runtimeOnly = root.getAttribute('data-i18n') === 'runtime';
    var saved = null;
    try { saved = localStorage.getItem('lang'); } catch (e) { /* 저장소 사용 불가 */ }

    function prefixed(code, path) {
        return (code === 'ko' ? '' : '/' + code) + path;
    }

    var lang;
    if (runtimeOnly) lang = detect();
    else if (pathLang) lang = pathLang;
    else if (SUPPORTED.indexOf(saved) > 0) {
        // 다른 언어를 골라 둔 사람이 한국어 주소로 들어왔다: 고른 언어의 페이지로 옮긴다
        lang = 'ko';
        location.replace(prefixed(saved, basePath) + location.search + location.hash);
    } else lang = 'ko';

    root.lang = HTML_LANG[lang];
    root.setAttribute('data-lang', lang);

    var misses = {};
    var dict = null;

    function norm(s) {
        return s.replace(/\s+/g, ' ').trim();
    }

    // 숫자를 자리표시자로 바꾼 키와 원래 숫자 목록
    // "21-15-9", "1RM", "Concept2" 처럼 이름의 일부인 숫자는 그대로 둔다
    var KEEP = /21-15-9|\d+RM|Concept2/g;

    function toPattern(src) {
        var nums = [];
        var kept = [];
        var masked = src.replace(KEEP, function (m) { kept.push(m); return '\u0001'; });
        var pattern = masked.replace(/\d[\d,.:]*\d|\d/g, function (m) {
            nums.push(m);
            return '{' + (nums.length - 1) + '}';
        });
        var k = 0;
        pattern = pattern.replace(/\u0001/g, function () { return kept[k++]; });
        return { pattern: pattern, nums: nums };
    }

    function lookup(src) {
        if (!dict) return null;
        if (Object.prototype.hasOwnProperty.call(dict, src)) return dict[src];
        var p = toPattern(src);
        if (p.nums.length && Object.prototype.hasOwnProperty.call(dict, p.pattern)) {
            return dict[p.pattern].replace(/\{(\d+)\}/g, function (_, i) { return p.nums[i]; });
        }
        misses[p.nums.length ? p.pattern : src] = true;
        return null;
    }

    /** 화면 밖에서 쓰는 문자열용. 한국어면 원문 그대로. */
    function t(src) {
        if (lang === 'ko' || !HANGUL.test(src)) return src;
        var out = lookup(norm(src));
        return out === null ? src : out;
    }

    // ---------- DOM 번역 ----------
    var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1, PRE: 0 };
    var INLINE = { BR: 1, SPAN: 1, STRONG: 1, B: 1, EM: 1, I: 1, SMALL: 1, MARK: 1, U: 1, WBR: 1 };
    var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];

    // innerHTML 통째로 바꿔도 안전한 요소인가: 인라인 장식 태그만 있고 id·data-*·이벤트 대상이 없다
    function isSimpleRich(el) {
        var all = el.getElementsByTagName('*');
        if (!all.length) return false;
        for (var i = 0; i < all.length; i++) {
            var child = all[i];
            if (!INLINE[child.tagName] || child.id) return false;
            for (var a = 0; a < child.attributes.length; a++) {
                var name = child.attributes[a].name;
                if (name.indexOf('data-') === 0 || name === 'style' || name.indexOf('on') === 0) return false;
            }
        }
        return true;
    }

    function translateText(node) {
        var raw = node.nodeValue;
        if (!HANGUL.test(raw)) return;
        var out = lookup(norm(raw));
        if (out === null) return;
        var lead = raw.match(/^\s*/)[0];
        var trail = raw.match(/\s*$/)[0];
        node.nodeValue = lead + out + trail;
    }

    function translateAttrs(el) {
        for (var i = 0; i < ATTRS.length; i++) {
            var value = el.getAttribute(ATTRS[i]);
            if (value && HANGUL.test(value)) {
                var out = lookup(norm(value));
                if (out !== null) el.setAttribute(ATTRS[i], out);
            }
        }
    }

    function translateNode(node) {
        if (node.nodeType === 3) { translateText(node); return; }
        if (node.nodeType !== 1 || SKIP[node.tagName] || node.hasAttribute('data-no-i18n')) return;

        translateAttrs(node);
        if (!HANGUL.test(node.textContent)) {
            // 본문에 한글이 없어도 자식의 속성에는 있을 수 있다
            var withAttrs = node.querySelectorAll('[placeholder],[aria-label],[title],[alt]');
            for (var k = 0; k < withAttrs.length; k++) translateAttrs(withAttrs[k]);
            return;
        }

        if (isSimpleRich(node)) {
            var out = lookup(norm(node.innerHTML));
            if (out !== null) { node.innerHTML = out; return; }
        }
        var children = node.childNodes;
        for (var i = 0; i < children.length; i++) translateNode(children[i]);
    }

    function apply(target) {
        if (lang === 'ko' || !dict) return;
        translateNode(target || document.body);
        if (!target && HANGUL.test(document.title)) {
            var title = lookup(norm(document.title));
            if (title !== null) document.title = title;
        }
    }

    function reveal() {
        root.classList.remove('i18n-pending');
    }

    function start() {
        apply();
        reveal();
        suggest();
        if (lang === 'ko' || !dict || !window.MutationObserver) return;
        // 번역된 글에는 한글이 없으므로, 우리가 바꾼 내용이 다시 걸려도 아무 일도 일어나지 않는다
        new MutationObserver(function (records) {
            for (var i = 0; i < records.length; i++) {
                var rec = records[i];
                if (rec.type === 'characterData') translateText(rec.target);
                else if (rec.type === 'attributes') translateAttrs(rec.target);
                else for (var j = 0; j < rec.addedNodes.length; j++) translateNode(rec.addedNodes[j]);
            }
        }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    }

    function setLang(next) {
        if (SUPPORTED.indexOf(next) === -1 || next === lang) return;
        try { localStorage.setItem('lang', next); } catch (e) { /* 저장 실패는 무시 */ }
        if (runtimeOnly) { location.reload(); return; }
        location.href = prefixed(next, basePath) + location.search + location.hash;
    }

    /** 사이트 안쪽 경로에 지금 언어의 접두사를 붙인다: url('/timer/') → '/en/timer/' */
    function url(path) {
        if (lang === 'ko' || runtimeOnly || typeof path !== 'string' || path.charAt(0) !== '/' || path.charAt(1) === '/') return path;
        if (/^\/(en|ja|zh)(\/|$)/.test(path)) return path;
        // 파일(확장자 있음)은 언어별로 따로 두지 않는다
        if (/\.[a-z0-9]+([?#]|$)/i.test(path)) return path;
        return '/' + lang + path;
    }

    // 스크립트가 만든 링크도 지금 언어의 페이지로 가게 한다
    if (pathLang) {
        document.addEventListener('click', function (e) {
            var link = e.target.closest && e.target.closest('a[href^="/"]');
            if (link) link.setAttribute('href', url(link.getAttribute('href')));
        }, true);
    }

    // 한국어 주소에 다른 언어권 브라우저로 처음 온 사람에게 번역본을 권한다 (자동 이동은 하지 않는다)
    function suggest() {
        if (pathLang || runtimeOnly || saved || lang !== 'ko') return;
        var want = detect();
        if (want === 'ko') return;
        var text = { en: 'View this page in English', ja: 'このページを日本語で見る', zh: '用中文查看此页面' }[want];
        var bar = document.createElement('div');
        bar.className = 'lang-suggest';
        bar.setAttribute('data-no-i18n', '');
        bar.innerHTML = '<a class="plain-link" href="' + prefixed(want, basePath) + '">' + text + ' →</a><button type="button" aria-label="Close">×</button>';
        bar.querySelector('a').addEventListener('click', function () {
            try { localStorage.setItem('lang', want); } catch (e) { /* 무시 */ }
        });
        bar.querySelector('button').addEventListener('click', function () {
            try { localStorage.setItem('lang', 'ko'); } catch (e) { /* 무시 */ }
            bar.remove();
        });
        document.body.appendChild(bar);
    }

    window.I18N = {
        lang: lang,
        supported: SUPPORTED,
        names: { ko: '한국어', en: 'English', ja: '日本語', zh: '中文' },
        t: t,
        apply: apply,
        setLang: setLang,
        url: url,
        /** 언어 접두사를 뗀 경로 (메뉴의 현재 위치 표시용) */
        basePath: basePath,
        /** 개발용: 사전에 없어 번역하지 못한 문구 목록 */
        misses: function () { return Object.keys(misses); }
    };
    window.t = t;

    if (lang !== 'ko') {
        // 번역이 끝날 때까지 본문을 숨겨 한글이 번쩍이지 않게 한다 (최대 2초).
        // 미리 번역된 정적 페이지는 숨길 필요가 없다.
        if (!pathLang) {
            root.classList.add('i18n-pending');
            setTimeout(reveal, 2000);
        }
        // 사전을 동기로 불러와 본문 스크립트보다 먼저 준비한다
        document.write('<script src="/i18n/' + lang + '.js?v=' + (document.currentScript ? (document.currentScript.src.split('?v=')[1] || '') : '') + '"><\/script>');
        document.write('<script>window.I18N.ready()<\/script>');
        window.I18N.ready = function () { dict = window.__I18N__ || null; };
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
