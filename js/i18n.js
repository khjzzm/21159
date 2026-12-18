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

    var lang = detect();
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
        // 스크립트가 그린 화면까지 한 번에 바꾸려면 다시 여는 편이 가장 확실하다
        location.reload();
    }

    window.I18N = {
        lang: lang,
        supported: SUPPORTED,
        names: { ko: '한국어', en: 'English', ja: '日本語', zh: '中文' },
        t: t,
        apply: apply,
        setLang: setLang,
        /** 개발용: 사전에 없어 번역하지 못한 문구 목록 */
        misses: function () { return Object.keys(misses); }
    };
    window.t = t;

    if (lang !== 'ko') {
        // 번역이 끝날 때까지 본문을 숨겨 한글이 번쩍이지 않게 한다 (최대 2초)
        root.classList.add('i18n-pending');
        setTimeout(reveal, 2000);
        // 사전을 동기로 불러와 본문 스크립트보다 먼저 준비한다
        document.write('<script src="/i18n/' + lang + '.js?v=' + (document.currentScript ? (document.currentScript.src.split('?v=')[1] || '') : '') + '"><\/script>');
        document.write('<script>window.I18N.ready()<\/script>');
        window.I18N.ready = function () { dict = window.__I18N__ || null; };
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
