#!/usr/bin/env node
/**
 * 언어별 정적 페이지 생성
 *
 *   node tools/build-pages.js           # /en/, /ja/, /zh/ 아래에 번역된 페이지를 만들고 sitemap.xml 을 갱신
 *   node tools/build-pages.js --misses  # 사전에 없어 번역하지 못한 문구도 함께 출력
 *
 * 한국어 페이지(/timer/index.html)를 원본으로, i18n/strings.js 사전을 적용해
 * /en/timer/index.html 같은 번역본을 만든다. 검색 엔진이 언어별로 색인할 수 있게 하려는 것이다.
 *
 * 번역 규칙은 브라우저의 js/i18n.js 와 같다.
 *   - 글자 노드 단위로 사전을 찾고, 숫자는 {0}, {1} 자리표시자로 바꿔 찾는다
 *   - 인라인 태그만 든 요소는 innerHTML 통째로 먼저 찾는다
 *   - data-no-i18n, script, style 은 건드리지 않는다
 * 여기서 놓친 문구와 스크립트가 나중에 그리는 문구는 브라우저에서 js/i18n.js 가 마저 번역한다.
 *
 * 번역본은 직접 고치지 않는다. 원본이나 사전을 고친 뒤 이 스크립트를 다시 돌린다.
 * (tools/bump-version.js 가 끝에 자동으로 실행한다.)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://21-15-9.com';
const LANGS = ['en', 'ja', 'zh'];
const HTML_LANG = { ko: 'ko', en: 'en', ja: 'ja', zh: 'zh-Hans' };
const OG_LOCALE = { en: 'en_US', ja: 'ja_JP', zh: 'zh_CN' };
const HANGUL = /[가-힣]/;
const showMisses = process.argv.includes('--misses');

// 워크아웃 개별 페이지(/wod/...)를 먼저 다시 만든다. 그 제목·설명은 이름이 들어가 사전에 없으므로 따로 받는다.
const wods = require('./build-wods.js');
wods.build();
const rows = require(path.join(ROOT, 'i18n', 'strings.js')).concat(wods.metaRows());
const dicts = {};
LANGS.forEach((lang, i) => {
    dicts[lang] = new Map(rows.map(row => [row[0], row[i + 1]]));
});

// ---------- 원본 페이지 목록 ----------
function sourcePages() {
    const pages = [''];
    for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
        if (!entry.isDirectory() || LANGS.includes(entry.name) || entry.name.startsWith('.')) continue;
        if (fs.existsSync(path.join(ROOT, entry.name, 'index.html'))) pages.push(entry.name);
        // 한 단계 아래 폴더의 페이지 (/wod/murph/)
        for (const sub of fs.readdirSync(path.join(ROOT, entry.name), { withFileTypes: true })) {
            if (sub.isDirectory() && fs.existsSync(path.join(ROOT, entry.name, sub.name, 'index.html'))) pages.push(entry.name + '/' + sub.name);
        }
    }
    return pages;
}

// ---------- 사전 찾기 (js/i18n.js 와 같은 규칙) ----------
const KEEP = /21-15-9|\d+RM|Concept2/g;
const norm = s => s.replace(/\s+/g, ' ').trim();

function toPattern(src) {
    const nums = [], kept = [];
    const masked = src.replace(KEEP, m => { kept.push(m); return '\u0001'; });
    let pattern = masked.replace(/\d[\d,.:]*\d|\d/g, m => { nums.push(m); return '{' + (nums.length - 1) + '}'; });
    let k = 0;
    pattern = pattern.replace(/\u0001/g, () => kept[k++]);
    return { pattern, nums };
}

function makeLookup(dict, misses) {
    return function lookup(src, quiet) {
        if (dict.has(src)) return dict.get(src);
        const p = toPattern(src);
        if (p.nums.length && dict.has(p.pattern)) return dict.get(p.pattern).replace(/\{(\d+)\}/g, (_, i) => p.nums[i]);
        if (!quiet) misses.add(p.nums.length ? p.pattern : src);
        return null;
    };
}

// ---------- HTML 토큰화 ----------
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea']);
const SKIP = new Set(['script', 'style', 'noscript', 'textarea', 'code']);
const INLINE = new Set(['br', 'span', 'strong', 'b', 'em', 'i', 'small', 'mark', 'u', 'wbr']);
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];

function tokenize(html) {
    const tokens = [];
    let i = 0;
    while (i < html.length) {
        if (html.startsWith('<!--', i)) {
            const end = html.indexOf('-->', i);
            const stop = end === -1 ? html.length : end + 3;
            tokens.push({ type: 'other', raw: html.slice(i, stop) });
            i = stop;
        } else if (html[i] === '<' && /[a-zA-Z\/!]/.test(html[i + 1] || '')) {
            // 따옴표 안의 > 는 태그 끝이 아니다
            let j = i + 1, quote = null;
            for (; j < html.length; j++) {
                const ch = html[j];
                if (quote) { if (ch === quote) quote = null; }
                else if (ch === '"' || ch === "'") quote = ch;
                else if (ch === '>') break;
            }
            const raw = html.slice(i, j + 1);
            const m = raw.match(/^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)/);
            if (!m) { tokens.push({ type: 'other', raw }); i = j + 1; continue; }
            const tag = m[2].toLowerCase();
            tokens.push({ type: m[1] ? 'close' : 'open', tag, raw });
            i = j + 1;
            if (!m[1] && RAW.has(tag)) {
                const close = html.toLowerCase().indexOf('</' + tag, i);
                const stop = close === -1 ? html.length : close;
                if (stop > i) tokens.push({ type: 'rawtext', raw: html.slice(i, stop) });
                i = stop;
            }
        } else {
            let j = html.indexOf('<', i + 1);
            while (j !== -1 && !/[a-zA-Z\/!]/.test(html[j + 1] || '')) j = html.indexOf('<', j + 1);
            if (j === -1) j = html.length;
            tokens.push({ type: 'text', raw: html.slice(i, j) });
            i = j;
        }
    }
    return tokens;
}

// 토큰 → 트리. 노드: { tag, open(토큰 번호), close, children } 또는 { text: 토큰 번호 }
function buildTree(tokens) {
    const root = { tag: '#root', children: [] };
    const stack = [root];
    tokens.forEach((tok, index) => {
        const top = stack[stack.length - 1];
        if (tok.type === 'open') {
            const node = { tag: tok.tag, open: index, close: null, children: [] };
            top.children.push(node);
            if (!VOID.has(tok.tag) && !/\/>$/.test(tok.raw)) stack.push(node);
        } else if (tok.type === 'close') {
            for (let k = stack.length - 1; k > 0; k--) {
                if (stack[k].tag === tok.tag) { stack[k].close = index; stack.length = k; break; }
            }
        } else if (tok.type === 'text') {
            top.children.push({ text: index });
        }
    });
    return root;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', middot: '·', rarr: '→', larr: '←', times: '×', ndash: '–', mdash: '—', hellip: '…', darr: '↓', uarr: '↑' };
function decode(text) {
    return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (whole, name) => {
        if (name[0] === '#') return String.fromCodePoint(name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10));
        return Object.prototype.hasOwnProperty.call(ENTITIES, name) ? ENTITIES[name] : whole;
    });
}
const encodeText = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\u00a0/g, '&nbsp;');
const encodeAttr = text => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function attr(raw, name) {
    const m = raw.match(new RegExp('\\s' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i'));
    return m ? (m[1] !== undefined ? m[1] : m[2]) : null;
}
function setAttr(raw, name, value) {
    return raw.replace(new RegExp('(\\s' + name + '\\s*=\\s*)(?:"[^"]*"|\'[^\']*\')', 'i'), (_, head) => head + '"' + value + '"');
}

function translateBody(tokens, lookup) {
    const tree = buildTree(tokens);

    function hasHangul(node) {
        if (node.text !== undefined) return HANGUL.test(tokens[node.text].raw);
        return node.children.some(hasHangul);
    }
    function simpleRich(node) {
        let any = false;
        const walk = n => n.children.every(child => {
            if (child.text !== undefined) return true;
            any = true;
            const raw = tokens[child.open].raw;
            if (!INLINE.has(child.tag) || /\s(id|style|data-[\w-]+|on\w+)\s*=/i.test(raw)) return false;
            return walk(child);
        });
        return walk(node) && any;
    }
    function translateAttrs(node) {
        let raw = tokens[node.open].raw;
        for (const name of ATTRS) {
            const value = attr(raw, name);
            if (value && HANGUL.test(value)) {
                const out = lookup(norm(decode(value)));
                if (out !== null) raw = setAttr(raw, name, encodeAttr(out));
            }
        }
        tokens[node.open].raw = raw;
    }
    function visit(node) {
        if (node.text !== undefined) {
            const tok = tokens[node.text];
            if (!HANGUL.test(tok.raw)) return;
            const out = lookup(norm(decode(tok.raw)));
            if (out === null) return;
            tok.raw = tok.raw.match(/^\s*/)[0] + encodeText(out) + tok.raw.match(/\s*$/)[0];
            return;
        }
        if (node.tag !== '#root') {
            if (SKIP.has(node.tag) || /\sdata-no-i18n(\s|=|>|\/)/i.test(tokens[node.open].raw)) return;
            translateAttrs(node);
            if (node.close !== null && hasHangul(node) && simpleRich(node)) {
                // 브라우저의 innerHTML 과 같은 모양의 키로 찾는다
                const inner = tokens.slice(node.open + 1, node.close).map(t => t.raw).join('');
                const out = lookup(norm(inner), true);
                if (out !== null) {
                    for (let k = node.open + 1; k < node.close; k++) tokens[k].raw = '';
                    tokens[node.open + 1].raw = out;
                    return;
                }
            }
        }
        node.children.forEach(visit);
    }
    visit(tree);
}

// ---------- 페이지 한 장 만들기 ----------
function pageUrl(lang, page) {
    return SITE + (lang === 'ko' ? '' : '/' + lang) + '/' + (page ? page + '/' : '');
}

function hreflangBlock(page) {
    const lines = ['ko', ...LANGS].map(l => `    <link rel="alternate" hreflang="${HTML_LANG[l]}" href="${pageUrl(l, page)}">`);
    lines.push(`    <link rel="alternate" hreflang="x-default" href="${pageUrl('ko', page)}">`);
    return '    <!-- hreflang: tools/build-pages.js 가 관리 -->\n' + lines.join('\n') + '\n    <!-- /hreflang -->';
}

// 머리의 주소 관련 태그를 정리한다 (원본·번역본 공통)
function fixHead(html, lang, page) {
    const url = pageUrl(lang, page);
    html = html.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
    html = html.replace(/(<meta property="og:url" content=")[^"]*(">)/, `$1${url}$2`);
    html = html.replace(/\n?\s*<!-- hreflang:[\s\S]*?<!-- \/hreflang -->/, '');
    html = html.replace(/(<link rel="canonical" href="[^"]*">)/, `$1\n${hreflangBlock(page)}`);
    return html;
}

function buildPage(source, lang, page, pages, misses) {
    const lookup = makeLookup(dicts[lang], misses);
    let html = fixHead(source, lang, page);
    const dir = page ? '/' + page + '/' : '/';

    // 머리: 제목과 설명
    html = html.replace(/<html lang="ko"/, `<html lang="${HTML_LANG[lang]}"`);
    html = html.replace(/(<meta property="og:locale" content=")[^"]*(">)/, `$1${OG_LOCALE[lang]}$2`);
    html = html.replace(/<title>([\s\S]*?)<\/title>/, (whole, title) => {
        if (!HANGUL.test(title)) return whole;
        const out = lookup(norm(decode(title)));
        return out === null ? whole : '<title>' + encodeText(out) + '</title>';
    });
    html = html.replace(/<meta\s+(?:name|property)="(description|og:title|og:description|twitter:title|twitter:description|og:image:alt|twitter:image:alt|keywords)"\s+content="([^"]*)">/g, (whole, name, content) => {
        if (!HANGUL.test(content)) return whole;
        const out = lookup(norm(decode(content)), name === 'keywords');
        return out === null ? whole : whole.replace('content="' + content + '"', 'content="' + encodeAttr(out) + '"');
    });

    // 한글 키워드는 번역본에서 뺀다 (검색 엔진은 keywords 를 쓰지 않는다)
    html = html.replace(/\n?[ \t]*<meta name="keywords" content="[^"]*[가-힣][^"]*">/, '');

    // 본문
    const bodyAt = html.search(/<body[\s>]/);
    const head = html.slice(0, bodyAt);
    const tokens = tokenize(html.slice(bodyAt));
    translateBody(tokens, lookup);

    // 주소: 상대 경로는 원본 폴더 기준 절대 경로로, 사이트 안 페이지 링크는 언어 접두사를 붙인다
    const known = new Set(pages.map(p => '/' + (p ? p + '/' : '')));
    function fixUrls(raw, tag) {
        return raw.replace(/(\s(?:src|href)\s*=\s*")([^"]*)(")/gi, (whole, a, value, c) => {
            if (!value || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\?)/i.test(value)) return whole;
            if (value[0] !== '/') return a + path.posix.join(dir, value) + c;
            if (tag === 'a') {
                const m = value.match(/^([^?#]*)(.*)$/);
                const target = m[1].endsWith('/') ? m[1] : m[1] + '/';
                if (known.has(target)) return a + '/' + lang + target + m[2] + c;
            }
            return whole;
        });
    }
    tokens.forEach(tok => { if (tok.type === 'open') tok.raw = fixUrls(tok.raw, tok.tag); });
    const fixedHead = head.replace(/<(link|script)\b[^>]*>/g, m => fixUrls(m, 'head'));

    return fixedHead + tokens.map(t => t.raw).join('');
}

// ---------- 사이트맵 ----------
// 페이지가 마지막으로 바뀐 날짜: 그 페이지를 이루는 원본 파일의 마지막 커밋 날짜를 쓴다.
// (검색 엔진은 lastmod 가 실제와 맞을 때만 다시 읽으러 오는 신호로 쓴다. 배포할 때마다 오늘 날짜를 찍으면 무시당한다.)
// git 기록을 볼 수 없으면(얕은 복제 등) 오늘 날짜로 대신한다.
const { execFileSync } = require('child_process');
const dateCache = new Map();
function lastChanged(paths) {
    const key = paths.join('|');
    if (dateCache.has(key)) return dateCache.get(key);
    let date = '';
    try {
        const git = args => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
        // 예전에는 배포할 때마다 모든 HTML 의 ?v= 값만 바꾸는 커밋이 있었다. 그런 커밋은 내용 변경이 아니므로 건너뛴다.
        // 최근 커밋부터 보며, ?v= · canonical · hreflang 이 아닌 줄이 바뀐 첫 커밋의 날짜를 쓴다.
        const commits = git(['log', '-25', '--format=%H %cs', '--', ...paths]).trim().split('\n').filter(Boolean);
        for (const line of commits) {
            const [hash, day] = line.split(' ');
            const diff = git(['show', '--format=', '-U0', hash, '--', ...paths]);
            const real = diff.split('\n').some(l => /^[+-](?![+-])/.test(l) && l.length > 1 && !/\?v=\d+|rel="canonical"|hreflang|og:url/.test(l));
            if (real) { date = day; break; }
        }
        if (!date && commits.length) date = commits[commits.length - 1].split(' ')[1];
    } catch (e) { date = ''; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) date = new Date().toISOString().slice(0, 10);
    dateCache.set(key, date);
    return date;
}

// 페이지 → 그 내용을 결정하는 원본 파일들
const WOD_SOURCES = ['hero-wod/hero_data.js', 'the-girls/the-girls.js', 'crossfit-wod/index.html', 'tools/build-wods.js', 'tools/wod-notes.js', 'tools/wod-movements.js'];
function sourcesOf(page) {
    if (page === '') return ['index.html', 'css/index.css', 'js/landing.js'];
    if (page === 'wod' || page.startsWith('wod/') || page === 'movement' || page.startsWith('movement/')) return WOD_SOURCES;
    return [page + '/'];
}

// 검색 엔진에 알려 주는 상대적 중요도 (참고값)
const PRIORITY = { '': '1.0', 'privacy': '0.3', 'my': '0.4', 'plan': '0.6', 'log': '0.6' };
const MAIN_TOOLS = ['weightlifting', 'nsca', 'convert', 'plates', 'timer', 'crossfit-wod', 'hero-wod', 'the-girls', 'wod', 'movement'];
function priorityOf(page) {
    if (PRIORITY[page] !== undefined) return PRIORITY[page];
    if (page.includes('/')) return '0.5';
    return MAIN_TOOLS.includes(page) ? '0.8' : '0.7';
}

function buildSitemap(pages) {
    let out = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n';
    for (const page of pages) {
        const lastmod = lastChanged(sourcesOf(page));
        const base = priorityOf(page);
        const alternates = ['ko', ...LANGS].map(l => `        <xhtml:link rel="alternate" hreflang="${HTML_LANG[l]}" href="${pageUrl(l, page)}"/>`).join('\n') +
            `\n        <xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl('ko', page)}"/>`;
        for (const lang of ['ko', ...LANGS]) {
            const priority = lang === 'ko' ? base : (Math.max(0.1, Number(base) - 0.1)).toFixed(1);
            out += `    <url>\n        <loc>${pageUrl(lang, page)}</loc>\n        <lastmod>${lastmod}</lastmod>\n        <changefreq>monthly</changefreq>\n        <priority>${priority}</priority>\n${alternates}\n    </url>\n`;
        }
    }
    out += '</urlset>\n';
    fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), out);
}

// ---------- 실행 ----------
const pages = sourcePages();
const allMisses = {};
let written = 0;

for (const lang of LANGS) fs.rmSync(path.join(ROOT, lang), { recursive: true, force: true });

for (const page of pages) {
    const file = path.join(ROOT, page, 'index.html');
    const original = fs.readFileSync(file, 'utf8');
    const crlf = original.includes('\r\n');
    const source = original.replace(/\r\n/g, '\n');

    // 원본(한국어)에도 canonical·hreflang 을 맞춰 둔다
    const fixed = fixHead(source, 'ko', page);
    if (fixed !== source) fs.writeFileSync(file, crlf ? fixed.replace(/\n/g, '\r\n') : fixed);

    for (const lang of LANGS) {
        const misses = new Set();
        const out = buildPage(fixed, lang, page, pages, misses);
        const dir = path.join(ROOT, lang, page);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), out);
        written++;
        if (lang === 'en') allMisses[page || '(home)'] = [...misses];
    }
}
buildSitemap(pages);

const missCount = Object.values(allMisses).reduce((sum, list) => sum + list.length, 0);
console.log(`번역본 ${written}장 (${pages.length}개 페이지 × ${LANGS.length}개 언어), sitemap.xml 갱신`);
console.log(`정적으로 번역하지 못한 문구 ${missCount}개 (브라우저에서 js/i18n.js 가 마저 번역)`);
if (showMisses) {
    for (const [page, list] of Object.entries(allMisses)) {
        if (list.length) console.log('\n[' + page + ']\n' + list.map(s => '  ' + s).join('\n'));
    }
}
