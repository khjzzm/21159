#!/usr/bin/env node
/**
 * Open Percentile 용 리더보드 표본 수집
 *
 *   node tools/fetch-open-data.js                 # 전체 연도
 *   node tools/fetch-open-data.js 2027            # 해당 연도만
 *   node tools/fetch-open-data.js 2027 --events=1,2
 *   node tools/fetch-open-data.js --resume        # 이미 받은 파일은 건너뛴다 (중간에 끊겼을 때)
 *   node tools/fetch-open-data.js --index         # 내려받지 않고 index.json 만 다시 만든다
 *
 * 결과: open-percentile/data/<연도>/<이벤트>/<지역>_<디비전>.json
 *   { "total": 참가자 수, "sampled": 표본 여부, "p": [[순위, 종류, 값], ...] }
 *   종류: 0 = RX 완료(초), 1 = RX 렙수, 2 = Scaled 완료(초), 3 = Scaled 렙수
 *   순위는 그 지역·디비전 목록 안에서의 순서(1부터)다.
 *
 * 리더보드는 이벤트 순위로 정렬되어 RX → Scaled → 기록 없음 순으로 이어진다.
 * 쪽수가 많은 목록은 고르게 뽑은 쪽만 받아 분포를 만든다 (전 세계 남자는 2,500쪽이 넘는다).
 * 아직 열리지 않은 연도·이벤트는 조용히 건너뛴다.
 */
const fs = require('fs');
const path = require('path');

const ALL_YEARS = [2024, 2025, 2026, 2027];
const EVENTS = [1, 2, 3];
const REGIONS = { kr: '&country=KR', world: '' };
// 개인(남·여)과 연령 디비전. 값은 CrossFit Games 리더보드의 division 번호.
const DIVISIONS = [1, 2, 14, 15, 16, 17, 18, 19, 12, 13, 3, 4, 5, 6, 7, 8, 36, 37, 40, 41, 42, 43];
const PER_PAGE = 50;
const MAX_PAGES = { open: 60, age: 16 };   // 목록 하나에서 받는 최대 쪽수
const MAX_POINTS = 1500;                   // 파일 하나에 남기는 최대 점 수
const CONCURRENCY = 2;
const GAP_MS = 250;                       // 요청 사이 간격. 너무 빠르면 API 가 403 으로 막는다
const DATA_DIR = path.join(__dirname, '..', 'open-percentile', 'data');
const BASE_URL = 'https://c3po.crossfit.com/api/leaderboards/v2/competitions/open';

const args = process.argv.slice(2);
const indexOnly = args.includes('--index');
const resume = args.includes('--resume');
const argYears = args.map(Number).filter(y => ALL_YEARS.includes(y));
const YEARS = argYears.length ? argYears : ALL_YEARS;
const eventsArg = (args.find(a => a.startsWith('--events=')) || '').split('=')[1];
const RUN_EVENTS = eventsArg ? eventsArg.split(',').map(Number).filter(e => EVENTS.includes(e)) : EVENTS;

const sleep = ms => new Promise(r => setTimeout(r, ms));
let requests = 0;

async function fetchJson(url) {
    let lastError;
    for (let attempt = 0; attempt < 6; attempt++) {
        try {
            requests++;
            await sleep(GAP_MS);
            const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
            if (res.status === 400 || res.status === 404) return null;   // 없는 디비전·연도
            if (res.status === 403 || res.status === 429) {
                // 속도 제한: 충분히 쉬었다가 다시 시도한다
                lastError = new Error('HTTP ' + res.status);
                await sleep(45000 * (attempt + 1));
                continue;
            }
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return await res.json();
        } catch (err) {
            lastError = err;
            await sleep(1500 * (attempt + 1));
        }
    }
    throw lastError;
}

function pageUrl(year, event, region, division, page) {
    return `${BASE_URL}/${year}/leaderboards?division=${division}&scaled=0&sort=${event}&occupation=0${REGIONS[region]}&page=${page}`;
}

// "12:34", "339 reps", "286 reps - s" → { time?, value }
function parseScore(display) {
    const cleaned = String(display || '').replace(/\s*-\s*[sf]\s*$/, '').trim();
    const time = cleaned.match(/^(?:(\d+):)?(\d+):(\d{2})$/);
    if (time) return { reps: false, value: (Number(time[1]) || 0) * 3600 + Number(time[2]) * 60 + Number(time[3]) };
    const reps = cleaned.match(/^(\d+)(?:\s*reps?)?$/i);
    if (reps) return { reps: true, value: Number(reps[1]) };
    return null;
}

function extract(data, event, page, out) {
    (data.leaderboardRows || []).forEach((row, i) => {
        const score = (row.scores || []).find(s => Number(s.ordinal) === event);
        if (!score || !score.scoreDisplay || score.scoreDisplay === '--') return;
        const tier = String(score.scaled);
        if (tier !== '0' && tier !== '1') return;   // Foundations 등은 뺀다
        const parsed = parseScore(score.scoreDisplay);
        if (!parsed || !parsed.value) return;
        out.push([(page - 1) * PER_PAGE + i + 1, (tier === '1' ? 2 : 0) + (parsed.reps ? 1 : 0), parsed.value]);
    });
}

async function pool(items, worker) {
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
        while (next < items.length) {
            const item = items[next++];
            await worker(item);
        }
    }));
}

async function fetchList(year, event, region, division) {
    const first = await fetchJson(pageUrl(year, event, region, division, 1));
    if (!first || !first.pagination) return null;
    const totalPages = Number(first.pagination.totalPages) || 0;
    const total = Number(first.pagination.totalCompetitors) || 0;
    if (!total || !totalPages) return null;

    const limit = division <= 2 ? MAX_PAGES.open : MAX_PAGES.age;
    const pages = new Set();
    if (totalPages <= limit) for (let p = 2; p <= totalPages; p++) pages.add(p);
    else for (let i = 1; i < limit; i++) pages.add(Math.max(2, Math.round(1 + (totalPages - 1) * i / (limit - 1))));

    const points = [];
    extract(first, event, 1, points);
    await pool([...pages], async page => {
        const data = await fetchJson(pageUrl(year, event, region, division, page));
        if (data) extract(data, event, page, points);
    });
    points.sort((a, b) => a[0] - b[0]);
    if (!points.length) return null;

    // 너무 촘촘하면 고르게 솎아 낸다 (처음과 끝은 남긴다)
    let kept = points;
    if (points.length > MAX_POINTS) {
        kept = [];
        for (let i = 0; i < MAX_POINTS; i++) kept.push(points[Math.round(i * (points.length - 1) / (MAX_POINTS - 1))]);
    }
    return { total, sampled: totalPages > limit || kept.length !== points.length, p: kept };
}

function writeIndex() {
    const index = { updated: new Date().toISOString().slice(0, 10), years: {} };
    if (!fs.existsSync(DATA_DIR)) return;
    for (const year of fs.readdirSync(DATA_DIR).filter(n => /^\d{4}$/.test(n)).sort()) {
        const events = {};
        for (const event of fs.readdirSync(path.join(DATA_DIR, year)).filter(n => /^\d$/.test(n)).sort()) {
            const files = fs.readdirSync(path.join(DATA_DIR, year, event)).filter(n => n.endsWith('.json')).map(n => n.slice(0, -5));
            if (files.length) events[event] = files.sort();
        }
        if (Object.keys(events).length) index.years[year] = events;
    }
    fs.writeFileSync(path.join(DATA_DIR, 'index.json'), JSON.stringify(index));
    console.log('index.json: ' + Object.keys(index.years).join(', '));
}

async function main() {
    if (indexOnly) { writeIndex(); return; }
    let saved = 0, skipped = 0, failed = 0;
    for (const year of YEARS) {
        for (const event of RUN_EVENTS) {
            // 이 연도·이벤트가 열려 있는지 한국 남자 목록으로 먼저 확인한다
            let open = null;
            try { open = await fetchJson(pageUrl(year, event, 'kr', 1, 1)); } catch (e) { open = null; }
            const hasScores = open && (open.leaderboardRows || []).some(row =>
                (row.scores || []).some(s => Number(s.ordinal) === event && s.scoreDisplay && s.scoreDisplay !== '--'));
            if (!hasScores) { console.log(`${year}.${event}: 기록 없음, 건너뜀`); continue; }

            const dir = path.join(DATA_DIR, String(year), String(event));
            fs.mkdirSync(dir, { recursive: true });
            for (const region of Object.keys(REGIONS)) {
                for (const division of DIVISIONS) {
                    const label = `${year}.${event} ${region} div${division}`;
                    if (resume && fs.existsSync(path.join(dir, `${region}_${division}.json`))) continue;
                    try {
                        const list = await fetchList(year, event, region, division);
                        if (!list) { skipped++; continue; }
                        fs.writeFileSync(path.join(dir, `${region}_${division}.json`), JSON.stringify(list));
                        saved++;
                        console.log(`${label}: ${list.total}명, 점 ${list.p.length}개${list.sampled ? ' (표본)' : ''}`);
                    } catch (err) {
                        failed++;
                        console.error(`${label}: 실패 ${err.message}`);
                    }
                }
            }
        }
    }
    writeIndex();
    console.log(`완료: 저장 ${saved}, 없음 ${skipped}, 실패 ${failed}, 요청 ${requests}회`);
    // 일부 실패는 기존 파일이 남아 있으므로 치명적이지 않다. 하나도 못 받았을 때만 실패로 본다.
    if (failed && !saved) process.exit(1);
}

main().catch(err => { console.error(err); process.exit(1); });
