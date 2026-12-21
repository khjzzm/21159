#!/usr/bin/env node
/**
 * 워크아웃별 개별 페이지 생성  →  /wod/<이름>/index.html, /wod/index.html
 *
 *   node tools/build-wods.js        # 단독 실행 (보통은 build-pages.js 가 먼저 불러 준다)
 *
 * 원본 데이터는 따로 두지 않고 기존 페이지의 것을 그대로 읽는다.
 *   Hero WOD      hero-wod/hero_data.js      (HERO_WODS)
 *   The Girls     the-girls/the-girls.js     (WODS)
 *   Open          crossfit-wod/index.html    (.workout-card)
 * 그래서 그쪽에 워크아웃을 추가하면 개별 페이지도 따라 생긴다.
 *
 * "Murph 와드" 처럼 워크아웃 이름으로 검색하는 사람이 바로 들어올 수 있게 하려는 페이지다.
 * 틀은 sinclair/index.html 의 머리·꼬리를 빌려 쓴다. /wod 폴더는 결과물이므로 직접 고치지 않는다.
 *
 * 제목·설명에는 워크아웃 이름이 들어가 사전(i18n/strings.js)으로 번역할 수 없다.
 * metaRows() 가 언어별 문장을 만들어 build-pages.js 에 넘겨준다.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const MOVEMENTS = require('./wod-movements.js');
const NOTES = require('./wod-notes.js');
const ROOT = path.join(__dirname, '..');
const SITE = 'https://21-15-9.com';
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
const esc = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = text => esc(text).replace(/"/g, '&quot;');
const slugify = name => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- 데이터 모으기 ----------
function loadHero() {
    const sandbox = {};
    vm.runInNewContext(read('hero-wod/hero_data.js').replace(/^const HERO_WODS/, 'this.HERO_WODS'), sandbox);
    return sandbox.HERO_WODS.map(h => ({
        kind: 'hero', name: h.n, text: h.w, rx: h.rx || '', story: h.t || '', date: h.d || '', type: typeOf(h.w)
    }));
}

function loadGirls() {
    const src = read('the-girls/the-girls.js');
    const start = src.indexOf('var WODS = [');
    const end = src.indexOf('\n    ];', start);
    if (start < 0 || end < 0) throw new Error('the-girls.js 에서 WODS 를 찾지 못했습니다.');
    const list = vm.runInNewContext('(' + src.slice(start + 'var WODS = '.length, end + 6).replace(/;\s*$/, '') + ')');
    return list.map(g => ({
        kind: 'girls', name: g.name, text: g.workout, type: g.type || typeOf(g.workout),
        rx: g.rx ? '♂ ' + g.rx.male + '  ♀ ' + g.rx.female : '', levels: g.levels, amrap: !!g.amrap
    }));
}

function loadOpen() {
    const html = read('crossfit-wod/index.html');
    const out = [];
    const years = html.split(/<div class="workout-year"[^>]*data-year="/).slice(1);
    for (const chunk of years) {
        const year = Number(chunk.slice(0, 4));
        const cards = chunk.split('<div class="workout-card">').slice(1);
        for (const card of cards) {
            const number = (card.match(/class="workout-number">([^<]+)</) || [])[1];
            const type = (card.match(/class="workout-type">([^<]+)</) || [])[1] || '';
            const at = card.indexOf('<div class="workout-content">');
            if (!number || at < 0) continue;
            const content = card.slice(at + '<div class="workout-content">'.length, card.indexOf('</div>', at)).trim();
            const text = content.replace(/<br\s*\/?>\s*/g, '\n').replace(/<\/p>\s*/g, '\n\n').replace(/<[^>]+>/g, '')
                .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
            out.push({ kind: 'open', name: 'Open ' + number.trim(), number: number.trim(), year, text, type: type.trim(), rx: '' });
        }
    }
    return out;
}

function typeOf(text) {
    if (/AMRAP|as many (rounds|reps)/i.test(text)) return 'AMRAP';
    if (/tabata/i.test(text)) return 'Tabata';
    if (/EMOM|every minute on the minute/i.test(text)) return 'EMOM';
    if (/for (max )?load|1-rep max/i.test(text)) return 'For Load';
    return 'For Time';
}

// 타이머 페이지에 넘길 설정 (mode, 분)
function timerQuery(wod) {
    const text = wod.type + '\n' + wod.text;
    // "20 min AMRAP", "12-minute AMRAP", "AMRAP 15", "as many rounds as possible in 20 minutes"
    const amrap = text.match(/(\d+)[- ]?min(?:ute)?s? AMRAP/i) || text.match(/AMRAP\s*(?:in\s*)?(\d+)/i) || text.match(/as many (?:rounds|reps)[^\n]* in (\d+) minutes/i);
    if (amrap) return 'mode=amrap&min=' + amrap[1];
    if (/tabata/i.test(text)) return 'mode=tabata';
    const cap = text.match(/time cap:?\s*(\d+)\s*min/i) || text.match(/(\d+)[- ]minute time cap/i);
    return 'mode=countdown' + (cap ? '&min=' + cap[1] : '');
}

const KIND = {
    hero: { label: 'Hero WOD', sub: '히어로 WOD · 헌정 워크아웃', list: '/hero-wod/', listLabel: 'Hero WODs 전체 보기' },
    girls: { label: 'The Girls', sub: '벤치마크 WOD · The Girls', list: '/the-girls/', listLabel: 'Benchmark WODs 전체 보기' },
    open: { label: 'CrossFit Open', sub: '크로스핏 오픈 워크아웃', list: '/crossfit-wod/', listLabel: 'Open Workouts 전체 보기' }
};

// 언어별 제목·설명 문장
const META = {
    title: {
        hero: { ko: n => `${n} — Hero WOD 워크아웃 | 21-15-9`, en: n => `${n} — CrossFit Hero WOD | 21-15-9`, ja: n => `${n} — CrossFit ヒーロー WOD | 21-15-9`, zh: n => `${n} — CrossFit 英雄 WOD | 21-15-9` },
        girls: { ko: n => `${n} — 벤치마크 WOD (The Girls) | 21-15-9`, en: n => `${n} — CrossFit Benchmark WOD (The Girls) | 21-15-9`, ja: n => `${n} — CrossFit ベンチマーク WOD (The Girls) | 21-15-9`, zh: n => `${n} — CrossFit 基准 WOD (The Girls) | 21-15-9` },
        open: { ko: n => `${n} — 크로스핏 오픈 워크아웃 | 21-15-9`, en: n => `${n} — CrossFit Open Workout | 21-15-9`, ja: n => `${n} — CrossFit Open ワークアウト | 21-15-9`, zh: n => `${n} — CrossFit Open 训练 | 21-15-9` }
    },
    desc: {
        ko: (n, s) => `${n} 워크아웃: ${s} — Rx 무게, 타이머 바로 시작, 내 기록 남기기.`,
        en: (n, s) => `${n} workout: ${s} — Rx weights, a ready-to-start timer and your own record.`,
        ja: (n, s) => `${n} ワークアウト: ${s} — Rx 重量、すぐに始められるタイマー、自分の記録。`,
        zh: (n, s) => `${n} 训练：${s} — Rx 重量、一键开始计时、记录自己的成绩。`
    }
};

function summary(wod) {
    const line = wod.text.replace(/:\s*\n\s*/g, ': ').replace(/\s*\n\s*/g, ', ').replace(/\s+/g, ' ').replace(/"/g, '').trim();
    return line.length > 120 ? line.slice(0, 117).replace(/[,\s]+\S*$/, '') + '…' : line;
}

function collect() {
    const all = [...loadHero(), ...loadGirls(), ...loadOpen()];
    const used = new Set();
    for (const wod of all) {
        let slug = slugify(wod.name);
        if (!slug) slug = 'wod';
        if (used.has(slug)) slug += '-' + wod.kind;
        let n = 2;
        while (used.has(slug)) slug = slugify(wod.name) + '-' + wod.kind + '-' + n++;
        used.add(slug);
        wod.slug = slug;
        wod.summary = summary(wod);
        const lower = wod.text.toLowerCase();
        wod.moves = MOVEMENTS.filter(m => m.re.test(lower)).map(m => m.slug);
    }
    return all;
}

/** build-pages.js 용: [한국어, 영어, 일본어, 중국어] */
function metaRows() {
    const rows = [];
    for (const wod of collect()) {
        const t = META.title[wod.kind];
        rows.push([t.ko(wod.name), t.en(wod.name), t.ja(wod.name), t.zh(wod.name)]);
        rows.push([META.desc.ko(wod.name, wod.summary), META.desc.en(wod.name, wod.summary), META.desc.ja(wod.name, wod.summary), META.desc.zh(wod.name, wod.summary)]);
    }
    const all = collect();
    for (const m of MOVEMENTS) {
        const n = all.filter(w => w.moves.includes(m.slug)).length;
        if (!n) continue;
        if (m.ko !== m.name) rows.push([m.ko, m.name, m.ja, m.zh]);
        const t = MOVE_META.title, d = MOVE_META.desc;
        rows.push([t.ko(m, n), t.en(m, n), t.ja(m, n), t.zh(m, n)]);
        rows.push([d.ko(m, n), d.en(m, n), d.ja(m, n), d.zh(m, n)]);
        rows.push([MOVE_META.sub.ko(m, n), MOVE_META.sub.en(m, n), MOVE_META.sub.ja(m, n), MOVE_META.sub.zh(m, n)]);
    }
    for (const slug of Object.keys(NOTES)) {
        rows.push(NOTES[slug].tip);
        rows.push(NOTES[slug].scale);
    }
    // 같은 한국어 원문이 두 번 들어가지 않게 한다
    const seen = new Set();
    return rows.filter(r => !seen.has(r[0]) && seen.add(r[0]));
}

const MOVE_META = {
    title: {
        ko: (m, n) => `${m.ko} 와드 모음 — ${m.name} 워크아웃 ${n}개 | 21-15-9`,
        en: (m, n) => `${m.name} WODs — ${n} CrossFit workouts | 21-15-9`,
        ja: (m, n) => `${m.ja}の WOD 一覧 — ${m.name} ワークアウト ${n} 種 | 21-15-9`,
        zh: (m, n) => `${m.zh} WOD 合集 — ${n} 个含 ${m.name} 的训练 | 21-15-9`
    },
    desc: {
        ko: (m, n) => `${m.ko}(${m.name})가 들어간 크로스핏 워크아웃 ${n}개 - Hero WOD, The Girls, 역대 오픈에서 모았습니다. 워크아웃을 골라 내용을 보고 타이머로 바로 시작하세요.`,
        en: (m, n) => `${n} CrossFit workouts that include the ${m.name} - collected from Hero WODs, The Girls and past Opens. Pick one, read the details and start the timer.`,
        ja: (m, n) => `${m.ja}（${m.name}）を含む CrossFit ワークアウト ${n} 種 - Hero WOD、The Girls、歴代 Open から集めました。選んで内容を確認し、すぐにタイマーを開始できます。`,
        zh: (m, n) => `包含${m.zh}（${m.name}）的 ${n} 个 CrossFit 训练 - 收集自 Hero WOD、The Girls 和历届 Open。选择一个查看内容并立即开始计时。`
    },
    sub: {
        ko: (m, n) => `${m.ko}가 들어간 워크아웃 ${n}개`,
        en: (m, n) => `${n} workouts with the ${m.name}`,
        ja: (m, n) => `${m.ja}を含むワークアウト ${n} 種`,
        zh: (m, n) => `包含${m.zh}的 ${n} 个训练`
    }
};

// ---------- 페이지 만들기 ----------
function frame() {
    const tpl = read('sinclair/index.html');
    const mainStart = tpl.indexOf('            <div class="page-header">');
    const adStart = tpl.indexOf('        <!-- 컨텐츠 하단 광고 -->');
    const scriptStart = tpl.indexOf('    <script src="/js/share-card.js');
    const bodyEnd = tpl.indexOf('</body>');
    if (mainStart < 0 || adStart < 0 || scriptStart < 0) throw new Error('sinclair/index.html 틀의 표시를 찾지 못했습니다.');
    let head = tpl.slice(0, mainStart)
        .replace(/\n?\s*<!-- hreflang:[\s\S]*?<!-- \/hreflang -->/, '')
        .replace(/\s*<meta name="keywords"[^>]*>/, '');
    // 이 페이지에 필요 없는 계산기 스크립트는 뺀다
    const tail = tpl.slice(adStart, scriptStart).replace(/\s*<script src="\/weightlifting-record\/records-data\.js[^\n]*\n\s*<script src="\/js\/lifting-points\.js[^\n]*\n/, '\n') + tpl.slice(bodyEnd);
    return { head, tail, version: tpl.match(/\?v=(\d+)/)[1] };
}

function fillHead(head, { title, desc, url, name, crumbs, version }) {
    const all = (a, b) => { if (!head.includes(a)) throw new Error('틀에 없음: ' + a.slice(0, 50)); head = head.split(a).join(b); };
    all('역도 Sinclair 점수 계산기 (2025~2028 계수) - 체중과 합계 기록으로 Sinclair 계수와 점수, 체급별 세계기록 기준 Robi 점수를 계산합니다.', escAttr(desc));
    all('Sinclair Calculator — 역도 Sinclair·Robi 점수 계산기 | 21-15-9', escAttr(title));
    all('https://21-15-9.com/sinclair/', url);
    all('21-15-9 Sinclair Calculator', '21-15-9 ' + escAttr(name));
    all(`    <link rel="stylesheet" href="/css/tools.css?v=${version}">`, `    <link rel="stylesheet" href="/css/tools.css?v=${version}">\n    <link rel="stylesheet" href="/css/wod.css?v=${version}">`);
    // 빵부스러기 구조화 데이터
    const items = crumbs.map((c, i) => `            {\n                "@type": "ListItem",\n                "position": ${i + 1},\n                "name": ${JSON.stringify(c[0])},\n                "item": "${c[1]}"\n            }`).join(',\n');
    head = head.replace(/"itemListElement": \[[\s\S]*?\n        \]/, `"itemListElement": [\n${items}\n        ]`);
    return head;
}

function textHtml(text) {
    return text.split(/\n{2,}/).map(block => '<p>' + block.split('\n').map(esc).join('<br>\n') + '</p>').join('\n');
}

function levelTime(seconds) { return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'); }

function levelTable(wod) {
    if (!wod.levels) return '';
    const names = ['Elite', 'Advanced', 'Intermediate'];
    const cell = v => wod.amrap ? v + '+' : '&lt; ' + levelTime(v);
    const rows = names.map((n, i) => `<tr><td data-no-i18n>${n}</td><td data-no-i18n>${cell(wod.levels.male[i])}</td><td data-no-i18n>${cell(wod.levels.female[i])}</td></tr>`).join('');
    return `
                <section class="tool-card">
                    <h2>레벨별 목표</h2>
                    <div class="tool-table-wrap"><table class="tool-table">
                        <thead><tr><th>레벨</th><th>남자</th><th>여자</th></tr></thead>
                        <tbody>${rows}</tbody>
                    </table></div>
                </section>`;
}

function page(wod, all, fr) {
    const kind = KIND[wod.kind];
    const url = `${SITE}/wod/${wod.slug}/`;
    const same = all.filter(w => w.kind === wod.kind);
    const at = same.indexOf(wod);
    // 앞뒤 워크아웃과 같은 종류에서 고르게 뽑은 몇 개
    const related = [];
    const push = w => { if (w && w !== wod && !related.includes(w)) related.push(w); };
    push(same[at - 1]); push(same[at + 1]);
    for (let k = 1; related.length < 8 && k < same.length; k++) push(same[(at + k * 37) % same.length]);
    const q = encodeURIComponent(wod.kind === 'open' ? wod.name : wod.name);
    const head = fillHead(fr.head, {
        title: META.title[wod.kind].ko(wod.name), desc: META.desc.ko(wod.name, wod.summary), url, name: wod.name, version: fr.version,
        crumbs: [['21-15-9', SITE + '/'], [kind.label, SITE + kind.list], [wod.name, url]]
    });
    const main = `            <div class="page-header">
                <h1 data-no-i18n>${esc(wod.name)}</h1>
                <p>${kind.sub}</p>
            </div>

            <div class="tool-page wod-page">
                <section class="tool-card wod-main">
                    <div class="wod-meta" data-no-i18n>
                        <span class="wod-badge">${kind.label}</span>
                        <span class="wod-type">${esc(wod.type)}</span>${wod.date ? `\n                        <span class="wod-date">${esc(wod.date)}</span>` : ''}
                    </div>
                    <div class="wod-text" data-no-i18n>
${textHtml(wod.text)}
                    </div>${wod.rx ? `\n                    <p class="wod-rx"><strong>Rx</strong> <span data-no-i18n>${esc(wod.rx)}</span></p>` : ''}${wod.moves.length ? `
                    <div class="wod-moves">
${wod.moves.map(slug => { const m = MOVEMENTS.find(x => x.slug === slug); return `                        <a class="plain-link" href="/movement/${slug}/">${m.ko}</a>`; }).join('\n')}
                    </div>` : ''}
                    <div class="wod-actions">
                        <a class="btn btn-primary" href="/timer/?${timerQuery(wod).replace(/&/g, '&amp;')}&amp;name=${q}&amp;wod=${wod.slug}">타이머로 시작</a>
                        <a class="btn btn-secondary" href="/log/?t=${q}">운동 일지에 기록</a>${wod.kind === 'open' ? `\n                        <a class="btn btn-secondary" href="/open-percentile/">내 순위 확인</a>` : `\n                        <a class="btn btn-secondary" href="/benchmark/?q=${q}">My PR에 기록</a>`}
                    </div>
                </section>

${NOTES[wod.slug] ? `                <section class="tool-card wod-notes">
                    <h2>어떻게 풀까</h2>
                    <p>${NOTES[wod.slug].tip[0]}</p>
                    <h2>스케일 방법</h2>
                    <p>${NOTES[wod.slug].scale[0]}</p>
                    <p class="tool-note">일반적인 가이드입니다. 무게와 동작은 자신의 수준과 몸 상태에 맞춰 조절하세요.</p>
                </section>

` : ''}                <section class="tool-card wod-mine" id="wod-mine" data-wod="${escAttr(wod.name)}" data-slug="${wod.slug}">
                    <div class="wod-mine-head">
                        <h2>내 기록</h2>
                        <button type="button" class="wod-fav" id="wod-fav" aria-pressed="false" aria-label="즐겨찾기">☆</button>
                    </div>
                    <p class="wod-best" id="wod-best" hidden></p>
                    <p class="wod-guide" id="wod-guide" hidden></p>
                    <ul class="wod-history" id="wod-history" data-no-i18n></ul>
                    <form class="wod-record" id="wod-record" autocomplete="off">
                        <input type="text" id="wod-result" maxlength="60" placeholder="오늘 기록 (예: 4:32, 12R+5)" aria-label="오늘 기록">
                        <button type="submit" class="btn btn-primary">기록 추가</button>
                    </form>
                </section>${levelTable(wod)}${wod.story ? `

                <section class="tool-card">
                    <h2>헌정 이야기</h2>
                    <p class="wod-story" data-no-i18n>${esc(wod.story)}</p>
                </section>` : ''}

                <section class="tool-card">
                    <h2>다른 워크아웃</h2>
                    <div class="wod-links" data-no-i18n>
${related.map(w => `                        <a class="plain-link" href="/wod/${w.slug}/">${esc(w.name)}</a>`).join('\n')}
                    </div>
                    <p class="tool-note"><a href="${kind.list}">${kind.listLabel} →</a></p>
                </section>
            </div>
        </div>

`;
    // 이 워크아웃의 공유 미리보기 이미지가 만들어져 있으면(tools/build-og.mjs) 공통 이미지 대신 쓴다
    let pageHead = head;
    if (fs.existsSync(path.join(ROOT, 'assets', 'og', wod.slug + '.jpg'))) {
        pageHead = head.split(SITE + '/assets/og-image.png').join(SITE + '/assets/og/' + wod.slug + '.jpg')
            .replace('<meta property="og:image:type" content="image/png">', '<meta property="og:image:type" content="image/jpeg">');
    }
    const scripts = ['/benchmark/items.js', '/js/record-sync.js', '/js/wod-page.js'].map(src => `    <script src="${src}?v=${fr.version}"></script>\n`).join('');
    return pageHead + main + fr.tail.replace('</body>', scripts + '</body>');
}

function indexPage(all, fr) {
    const url = SITE + '/wod/';
    const head = fillHead(fr.head, {
        title: 'WOD 전체 목록 — Hero · The Girls · Open 워크아웃 | 21-15-9',
        desc: '크로스핏 워크아웃 전체 목록 - Hero WOD, The Girls 벤치마크, 역대 오픈 워크아웃을 이름으로 찾아 내용과 Rx 무게를 확인하고 타이머로 바로 시작하세요.',
        url, name: 'WOD Index', version: fr.version, crumbs: [['21-15-9', SITE + '/'], ['WOD', url]]
    });
    const group = (kind, title) => {
        const list = all.filter(w => w.kind === kind);
        return `
                <section class="tool-card">
                    <h2>${title} <small data-no-i18n>${list.length}</small></h2>
                    <div class="wod-links" data-no-i18n>
${list.map(w => `                        <a class="plain-link" href="/wod/${w.slug}/">${esc(w.name)}</a>`).join('\n')}
                    </div>
                </section>`;
    };
    const main = `            <div class="page-header">
                <h1>WOD Index</h1>
                <p>이름으로 찾는 크로스핏 워크아웃 전체 목록</p>
            </div>

            <div class="tool-page wod-page">
                <div class="tool-field wod-search"><label for="wod-filter">워크아웃 이름 검색</label><input type="search" id="wod-filter" placeholder="예: Murph, Fran, 26.1" autocomplete="off"></div>${group('girls', 'The Girls')}${group('open', 'CrossFit Open')}${group('hero', 'Hero WODs')}
            </div>
        </div>

`;
    const filter = `    <script>
    (function () {
        var input = document.getElementById('wod-filter');
        var links = document.querySelectorAll('.wod-links a');
        input.addEventListener('input', function () {
            var q = input.value.trim().toLowerCase();
            links.forEach(function (a) { a.hidden = !!q && a.textContent.toLowerCase().indexOf(q) === -1; });
        });
    })();
    </script>
`;
    return head + main + fr.tail.replace('</body>', filter + '</body>');
}

// Open Percentile 이 이벤트 설명으로 쓰는 요약: { 연도: { 이벤트: { type, cap, desc, rx } } }
// Open Workouts 페이지에 카드를 추가하면 여기도 따라 생긴다 (27.1 을 두 군데에 따로 적지 않아도 된다).
function writeOpenEvents(all) {
    const events = {};
    for (const wod of all.filter(w => w.kind === 'open')) {
        const m = wod.number.match(/^(\d{2})\.(\d)$/);      // 23.2A 같은 변형은 리더보드 이벤트가 아니다
        if (!m) continue;
        const lines = wod.text.split('\n').map(l => l.trim()).filter(Boolean);
        const cap = (wod.text.match(/time cap:?\s*(\d+)\s*min/i) || [])[1];
        // 동작 이름만 추린다: 앞의 수량·단위를 떼고, 같은 동작은 한 번만
        const moves = [];
        for (const line of lines) {
            if (/^(for time|amrap|time cap|♀|♂|then|rest|complete|as many|\*|prior to|post|if you|begin|every|in \d|\d+ rounds?|rounds? |round \d)/i.test(line) || /:$/.test(line)) continue;
            // "80-foot dumbbell lunge" → "dumbbell lunge", "20 wall-ball shots" → "wall-ball shots" (단위만 떼고 이름의 하이픈은 둔다)
            let name = line.replace(/^[\d,.–/ ]+-?(?:(?:foot|feet|ft|meters?|m|calories?|cal|lb|kg|inch|reps?|rounds? of)\b)?\s*/i, '').replace(/\s*\(.*$/, '').replace(/,.*$/, '').trim();
            if (!name || name.length > 40 || /\d{2,}/.test(name)) continue;
            name = name.charAt(0).toUpperCase() + name.slice(1);
            const key = name.toLowerCase().replace(/s$/, '');
            if (!moves.some(x => x.toLowerCase().replace(/s$/, '') === key)) moves.push(name);
        }
        const rx = lines.filter(l => /^[♀♂]/.test(l)).map(l => l.replace(/\s+/g, ' ')).join('  ');
        const year = 2000 + Number(m[1]);
        (events[year] || (events[year] = {}))[m[2]] = {
            type: wod.type, cap: cap ? cap + ' min' : null,
            desc: moves.slice(0, 4).join(' + ') || wod.summary.slice(0, 80), rx: rx.length > 90 ? rx.slice(0, 87) + '…' : rx
        };
    }
    fs.writeFileSync(path.join(ROOT, 'open-percentile', 'data', 'events.json'), JSON.stringify(events));
}

// 동작별 페이지: /movement/<slug>/ 와 /movement/ 목록
function buildMovements(all, fr) {
    const dir = path.join(ROOT, 'movement');
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const used = MOVEMENTS.map(m => ({ m, wods: all.filter(w => w.moves.includes(m.slug)) })).filter(x => x.wods.length);
    const links = wods => wods.map(w => `                        <a class="plain-link" href="/wod/${w.slug}/">${esc(w.name)}</a>`).join('\n');
    const group = (wods, kind, title) => {
        const list = wods.filter(w => w.kind === kind);
        return list.length ? `
                <section class="tool-card">
                    <h2>${title} <small data-no-i18n>${list.length}</small></h2>
                    <div class="wod-links" data-no-i18n>
${links(list)}
                    </div>
                </section>` : '';
    };
    for (const { m, wods } of used) {
        const url = `${SITE}/movement/${m.slug}/`;
        const head = fillHead(fr.head, {
            title: MOVE_META.title.ko(m, wods.length), desc: MOVE_META.desc.ko(m, wods.length), url, name: m.name, version: fr.version,
            crumbs: [['21-15-9', SITE + '/'], ['Movements', SITE + '/movement/'], [m.name, url]]
        });
        // 함께 자주 나오는 동작
        const together = {};
        wods.forEach(w => w.moves.forEach(s => { if (s !== m.slug) together[s] = (together[s] || 0) + 1; }));
        const partners = Object.keys(together).sort((a, b) => together[b] - together[a]).slice(0, 8).map(s => MOVEMENTS.find(x => x.slug === s));
        const main = `            <div class="page-header">
                <h1 data-no-i18n>${esc(m.name)}</h1>
                <p>${MOVE_META.sub.ko(m, wods.length)}</p>
            </div>

            <div class="tool-page wod-page">${group(wods, 'girls', 'The Girls')}${group(wods, 'open', 'CrossFit Open')}${group(wods, 'hero', 'Hero WODs')}${partners.length ? `

                <section class="tool-card">
                    <h2>함께 자주 나오는 동작</h2>
                    <div class="wod-links">
${partners.map(p => `                        <a class="plain-link" href="/movement/${p.slug}/">${p.ko}</a>`).join('\n')}
                    </div>
                    <p class="tool-note"><a href="/movement/">동작 전체 보기 →</a></p>
                </section>` : ''}
            </div>
        </div>

`;
        fs.mkdirSync(path.join(dir, m.slug), { recursive: true });
        fs.writeFileSync(path.join(dir, m.slug, 'index.html'), head + main + fr.tail);
    }
    const url = SITE + '/movement/';
    const head = fillHead(fr.head, {
        title: '동작별 와드 모음 — 쓰러스터, 풀업, 머슬업 워크아웃 | 21-15-9',
        desc: '크로스핏 동작별 워크아웃 모음 - 쓰러스터, 풀업, 머슬업, 더블 언더 등 동작을 고르면 그 동작이 들어간 Hero WOD, The Girls, 역대 오픈 워크아웃을 보여 줍니다.',
        url, name: 'Movements', version: fr.version, crumbs: [['21-15-9', SITE + '/'], ['Movements', url]]
    });
    const main = `            <div class="page-header">
                <h1>Movements</h1>
                <p>동작을 고르면 그 동작이 들어간 워크아웃을 보여 줍니다</p>
            </div>

            <div class="tool-page wod-page">
                <section class="tool-card">
                    <div class="move-grid">
${used.sort((a, b) => b.wods.length - a.wods.length).map(({ m, wods }) => `                        <a class="plain-link move-item" href="/movement/${m.slug}/"><strong data-no-i18n>${esc(m.name)}</strong><span>${m.ko}</span><b data-no-i18n>${wods.length}</b></a>`).join('\n')}
                    </div>
                    <p class="tool-note"><a href="/wod/">워크아웃 이름으로 찾기 →</a></p>
                </section>
            </div>
        </div>

`;
    fs.writeFileSync(path.join(dir, 'index.html'), head + main + fr.tail);
}

function build() {
    const all = collect();
    const fr = frame();
    const dir = path.join(ROOT, 'wod');
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), indexPage(all, fr));
    for (const wod of all) {
        fs.mkdirSync(path.join(dir, wod.slug), { recursive: true });
        fs.writeFileSync(path.join(dir, wod.slug, 'index.html'), page(wod, all, fr));
    }
    writeOpenEvents(all);
    buildMovements(all, fr);

    // 목록 페이지가 개별 페이지로 연결할 때 쓰는 이름 → 주소 표
    const map = {};
    for (const wod of all) map[wod.kind === 'open' ? wod.number : wod.name] = wod.slug;
    fs.writeFileSync(path.join(ROOT, 'js', 'wod-links.js'), '/* 자동 생성 (tools/build-wods.js): 워크아웃 이름 → /wod/<주소>/ */\nwindow.WOD_SLUGS = ' + JSON.stringify(map) + ';\n');
    return all;
}

module.exports = { build, metaRows, collect };

if (require.main === module) {
    const all = build();
    const count = kind => all.filter(w => w.kind === kind).length;
    console.log(`워크아웃 페이지 ${all.length}장 (Hero ${count('hero')}, The Girls ${count('girls')}, Open ${count('open')}) + 목록 1장`);
}
