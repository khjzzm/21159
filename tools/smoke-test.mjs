#!/usr/bin/env node
/**
 * 자동 점검: 페이지를 실제 브라우저(헤드리스)로 열어 핵심 동작이 살아 있는지 확인한다.
 *
 *   node tools/smoke-test.mjs            # 전체
 *   node tools/smoke-test.mjs benchmark  # 이름에 'benchmark' 가 든 항목만
 *
 * 푸시 전에 한 번 돌린다. 하나라도 실패하면 종료 코드 1.
 * 필요한 것: Node 22 이상, Chrome 또는 Edge (경로를 못 찾으면 CHROME_PATH 환경 변수로 지정).
 *
 * 점검 항목은 아래 CHECKS 에 있다. 각 항목의 run 은 페이지 안에서 실행되는 코드이고,
 * true 를 돌려주면 통과, 그 밖의 값(주로 설명 문자열)을 돌려주면 실패다.
 * 페이지 안에서 쓸 수 있는 도우미: $(선택자), $$(선택자), set(요소, 값), wait(ms), visible(요소).
 */
import { spawn, execFileSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const filter = process.argv[2] || '';

// ---------- 점검 항목 ----------
const CHECKS = [
    { name: 'benchmark: 분류 탭이 목록을 걸러 낸다', path: '/benchmark/', run: `
        const count = () => $$('.bm-item').filter(visible).length;
        const all = count();
        const tab = $$('.bm-tab').find(t => t.dataset.category === 'strength');
        if (!tab) return '탭 없음';
        tab.click();
        const strength = count();
        return all > 100 && strength > 0 && strength < all || 'all=' + all + ' strength=' + strength;` },
    { name: 'benchmark: 검색이 동작한다', path: '/benchmark/', run: `
        set($('#benchmark-search'), 'fran');
        const n = $$('.bm-item').filter(visible).length;
        return n > 0 && n < 10 || 'visible=' + n;` },
    { name: 'benchmark: 입력하면 저장되고 추이가 남는다', path: '/benchmark/', run: `
        const input = $('.bm-input');
        set(input, '123');
        const stats = JSON.parse(localStorage.getItem('benchmark-stats') || '{}');
        const history = JSON.parse(localStorage.getItem('benchmark-history') || '{}');
        const name = input.dataset.name;
        return stats[name] === '123' && history[name] && history[name].length === 1 || JSON.stringify([stats, history]);` },
    { name: '1rm: 계산하면 결과 10줄이 나오고 자동 저장된다', path: '/nsca/', run: `
        $('select[name="squat-reps"]').value = '5';
        $('input[name="squat-weight"]').value = '100';
        $('[data-exercise="squat"]').click();
        const rows = $$('#squat-results .result-element').length;
        const saved = JSON.parse(localStorage.getItem('weightlifting-data') || '{}');
        return rows === 10 && saved.rmCalculator && saved.rmCalculator.exercises.squat.weight === '100' || 'rows=' + rows;` },
    { name: 'lift ratio: 입력하면 결과가 나오고 자동 저장된다', path: '/weightlifting/', run: `
        set($('#snatch'), '80');
        const saved = JSON.parse(localStorage.getItem('weightlifting-data') || '{}');
        return saved.exercises && saved.exercises.snatch === '80' && $$('.movement-result-row').length > 0 || JSON.stringify(saved);` },
    { name: 'timer: 체육관 화면 모드 (?tv=1, 버튼, Esc)', path: '/timer/?tv=1', run: `
        const on = () => document.documentElement.classList.contains('gym-mode');
        if (!on()) return '?tv=1 로 켜지지 않음';
        const hidden = getComputedStyle($('.header-container')).display === 'none' && getComputedStyle($('.timer-display')).position === 'fixed';
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        const off = !on();
        $('.timer-gym').click();
        return hidden && off && on() && /^\\d\\d:\\d\\d$/.test($('.gym-clock').textContent) || [hidden, off, on()].join('/');` },
    { name: 'timer: 모드 전환과 시작·리셋', path: '/timer/', run: `
        $('[data-mode="amrap"]').click();
        if ($('#amrapSettings').style.display === 'none') return 'AMRAP 설정이 안 보임';
        $('[data-mode="custom"]').click();
        if (!$$('.custom-row').length) return '커스텀 구간 없음';
        $('#startBtn').click();
        await wait(400);
        if ($('#pauseBtn').style.display === 'none') return '시작 후 일시정지 버튼이 안 보임';
        $('#resetBtn').click();
        return $('#startBtn').style.display !== 'none' || '리셋 후 시작 버튼이 안 보임';` },
    { name: 'open percentile: 순위가 계산된다 (한국·전 세계)', path: '/open-percentile/', run: `
        $('[data-year="2025"]').click();
        $('[data-event="2"]').click();
        $('#time-min').value = 9; $('#time-sec').value = 30;
        $('#calc-btn').click();
        for (let i = 0; i < 40 && !/%/.test($('#result-pct').textContent); i++) await wait(150);
        const kr = $('#result-pct').textContent;
        $('[data-region="world"]').click();
        $('#calc-btn').click();
        await wait(1500);
        const world = $('#result-rank').textContent;
        return /%/.test(kr) && /\\d/.test(world) && !!$('#result-curve svg') || kr + ' / ' + world;` },
    { name: 'open workouts: 통계 탭과 히트맵', path: '/crossfit-wod/', run: `
        const cards = $$('.workout-card').length;
        $('.open-toggle .toggle-btn[data-tab="stats"]').click();
        const tiles = $$('#stat-tiles .stat-tile').length;
        const cells = $$('#move-heatmap button.hm-cell').length;
        return cards > 60 && tiles === 5 && cells > 50 || [cards, tiles, cells].join('/');` },
    { name: 'workout log: 기록 추가·삭제', path: '/log/', run: `
        window.confirm = () => true;
        $('#log-title').value = 'Smoke Test WOD';
        $('#log-result').value = '1:23';
        $('#log-submit').click();
        const added = $$('#day-list .log-entry').length;
        const stored = JSON.parse(localStorage.getItem('workout-log') || '[]').length;
        $('#day-list [data-delete]').click();
        const left = JSON.parse(localStorage.getItem('workout-log') || '[]').length;
        return added === 1 && stored === 1 && left === 0 || [added, stored, left].join('/');` },
    { name: 'warm-up: 세트 표가 나온다', path: '/warmup/', run: `
        set($('#wu-target'), '100');
        return $$('#wu-body tr').length >= 4 && $('#wu-top').textContent === '100kg' || $('#wu-top').textContent;` },
    { name: 'sinclair: 점수가 계산된다', path: '/sinclair/', run: `
        $('#sc-bodyweight').value = '81';
        set($('#sc-total'), '280');
        return /^\\d+\\.\\d+$/.test($('#sc-points').textContent) && !$('#sc-card').hidden || $('#sc-points').textContent;` },
    { name: 'percent table: 표가 채워진다', path: '/percent/', run: `
        set($('#pt-max'), '100');
        return $$('.tool-table tbody tr').length > 5 || '행 수 ' + $$('.tool-table tbody tr').length;` },
    { name: 'converter: lb → kg', path: '/convert/', run: `
        set($('#lb-input'), '100');
        return Math.abs(parseFloat($('#kg-input').value) - 45.36) < 0.05 || $('#kg-input').value;` },
    { name: 'my page: 요약과 가져오기(합치기)', path: '/my/', run: `
        localStorage.setItem('workout-log', JSON.stringify([{ id: 1, d: '2026-01-02', t: 'A', r: '', l: '', m: '' }]));
        SiteData.importData({ 'workout-log': JSON.stringify([{ id: 2, d: '2026-01-03', t: 'B', r: '', l: '', m: '' }]) }, 'merge');
        const merged = JSON.parse(localStorage.getItem('workout-log')).length;
        const items = $$('#my-items li').length;
        return merged === 2 && items >= 4 && typeof ShareCard === 'object' || merged + '/' + items;` },
    { name: '메뉴: 터치로 누르면 하위 메뉴만 열린다', path: '/percent/', run: `
        const trigger = $('.nav-trigger');
        trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
        const click = new MouseEvent('click', { bubbles: true, cancelable: true });
        trigger.dispatchEvent(click);
        return click.defaultPrevented && $('.nav-mega-wrapper').classList.contains('is-open') || '열리지 않음';` },
    { name: '명령 팔레트: 워크아웃 이름 검색', path: '/percent/', run: `
        window.openPalette();
        const input = $('.cmdk-overlay input');
        for (let i = 0; i < 30 && !window.WOD_SLUGS; i++) await wait(100);
        set(input, 'murph');
        const murph = $$('.cmdk-item').map(e => e.textContent).join('|');
        set(input, '26.1');
        const open = $$('.cmdk-item').map(e => e.textContent).join('|');
        return /MurphWOD/.test(murph) && /Open 26\\.1WOD/.test(open) || murph + ' // ' + open;` },
    { name: '오류 수집: 스크립트 오류가 이벤트로 남는다', path: '/percent/', run: `
        const sent = [];
        window.gtag = (kind, name, data) => { if (kind === 'event') sent.push(name + ':' + data.message); };
        window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught TypeError: smoke', filename: location.origin + '/js/x.js?v=1', lineno: 7 }));
        window.dispatchEvent(new ErrorEvent('error', { message: 'Script error.' }));
        return sent.length === 1 && sent[0] === 'js_error:Uncaught TypeError: smoke' || JSON.stringify(sent);` },
    { name: '명령 팔레트: 한글 검색', path: '/percent/', run: `
        window.openPalette();
        const input = $('.cmdk-overlay input');
        if (!input) return '팔레트가 열리지 않음';
        set(input, '타이머');
        const first = $('.cmdk-item');
        return first && /timer/i.test(first.textContent) || '결과 없음';` },
    { name: '영어 번역본: 제목과 메뉴 주소', path: '/en/timer/', run: `
        const href = $('.mega-item').getAttribute('href');
        return document.documentElement.lang === 'en' && !/[가-힣]/.test(document.title) && href.indexOf('/en/') === 0 || document.title + ' ' + href;` },
    { name: '흐름: 워크아웃 → 타이머 설정이 채워진다', path: '/timer/?mode=amrap&min=20&name=Cindy', run: `
        const active = $('.mode-btn.active').dataset.mode;
        return active === 'amrap' && $('#amrapMinutes').value === '20' && $('#timerWod').textContent === 'Cindy' && $('#timeDisplay').textContent === '20:00' || active + ' ' + $('#amrapMinutes').value + ' ' + $('#timeDisplay').textContent;` },
    { name: '흐름: 타이머에 워크아웃 내용이 나온다', path: '/timer/?mode=amrap&min=20&name=Cindy&wod=cindy', run: `
        for (let i = 0; i < 20 && $('#timerWorkout').hidden; i++) await wait(150);
        const lines = $$('#twLines button');
        if (lines.length !== 3) return '줄 수 ' + lines.length;
        lines[0].click();
        return /pull-ups/i.test(lines[0].textContent) && lines[0].parentNode.classList.contains('is-done') && $('.timer-display').classList.contains('has-workout') || lines[0].textContent;` },
    { name: 'timer: 라운드 카운터와 랩 (준비 10초를 기다린다)', path: '/timer/?mode=amrap&min=1&name=Cindy', run: `
        if ($('#lapWrap').hidden) return 'AMRAP 인데 카운터가 안 보임';
        $('#startBtn').click();
        $('#lapBtn').click();
        if ($('#lapCount').textContent !== '0') return '준비 시간에 라운드가 올라감';
        await wait(11200);
        $('#lapBtn').click();
        $('#timeDisplay').click();
        const counted = $('#lapCount').textContent, rows = $$('#lapList li').length;
        $('[data-mode="emom"]');
        $('#resetBtn').click();
        const cleared = $('#lapCount').textContent;
        $('[data-mode="emom"]').click();
        return counted === '2' && rows === 2 && cleared === '0' && $('#lapWrap').hidden || [counted, rows, cleared, $('#lapWrap').hidden].join('/');` },
    { name: '흐름: 타이머 → 일지 → My PR', path: '/log/?t=Fran&r=4:32', run: `
        window.confirm = () => true;
        if ($('#log-title').value !== 'Fran' || $('#log-result').value !== '4:32') return '입력 칸이 채워지지 않음';
        $('#log-submit').click();
        const stats = JSON.parse(localStorage.getItem('benchmark-stats') || '{}');
        const log = JSON.parse(localStorage.getItem('workout-log') || '[]');
        return log.length === 1 && stats.Fran === '4:32' && location.search === '' || JSON.stringify([log.length, stats]);` },
    { name: '흐름: My PR 을 이름으로 바로 찾기', path: '/benchmark/?q=Fran', run: `
        const shown = $$('.bm-item').filter(visible).length;
        return $('#benchmark-search').value === 'Fran' && shown > 0 && shown < 10 || 'visible=' + shown;` },
    { name: '기록 잇기: Benchmark WODs → My PR', path: '/the-girls/', run: `
        const box = $('.bm-my-record[data-wod="Fran"]');
        const min = box.querySelector('.bm-min-input'), sec = box.querySelector('.bm-sec-input');
        min.value = '3'; min.dispatchEvent(new Event('input', { bubbles: true }));
        set(sec, '58');
        const stats = JSON.parse(localStorage.getItem('benchmark-stats') || '{}');
        return stats.Fran === '3:58' || JSON.stringify(stats);` },
    { name: '기록 잇기: My PR → Benchmark WODs', path: '/benchmark/', run: `
        set($('.bm-input[data-name="Grace"]'), '2:41');
        const records = JSON.parse(localStorage.getItem('bm-records') || '{}');
        return records.Grace_male && records.Grace_male.min === '2' && records.Grace_male.sec === '41' && !!records.Grace_female || JSON.stringify(records);` },
    { name: '기록 잇기: Lift Ratio → My PR (더 무거울 때만)', path: '/weightlifting/', run: `
        localStorage.setItem('benchmark-stats', JSON.stringify({ '1RM Back Squat': '150kg', '1RM Squat Snatch': '70kg' }));
        $('#back-squat').value = '140';
        set($('#snatch'), '80');
        const stats = JSON.parse(localStorage.getItem('benchmark-stats'));
        return stats['1RM Back Squat'] === '150kg' && stats['1RM Squat Snatch'] === '80kg' || JSON.stringify(stats);` },
    { name: '홈: 방문한 도구가 My Page 바로가기에 나온다', path: '/timer/', run: `
        const recent = JSON.parse(localStorage.getItem('recent-tools') || '[]');
        if (!recent.length || recent[0].href !== '/timer/') return 'recent-tools=' + JSON.stringify(recent);
        const html = await (await fetch('/my/')).text();
        return /id="my-quick"/.test(html) && /id="my-streak"/.test(html) || 'My Page 에 바로가기 칸이 없음';` },
    { name: '공통 설정: My Page 에서 저장된다', path: '/my/', run: `
        $('[data-pref-unit="lb"]').click();
        $('[data-pref-gender="female"]').click();
        set($('#pref-bw'), '62.5');
        const prefs = JSON.parse(localStorage.getItem('site-prefs') || '{}');
        return prefs.unit === 'lb' && prefs.gender === 'female' && prefs.bw === 62.5 || JSON.stringify(prefs);` },
    { name: '공통 설정: 워밍업·Sinclair 가 그 값으로 시작한다', path: '/sinclair/', run: `
        SitePrefs.set({ unit: 'lb', gender: 'female', bw: 62.5 });
        window.dispatchEvent(new Event('load'));
        await wait(100);
        const women = $('[data-sc-gender="women"]').classList.contains('active');
        const bw = $('#sc-bodyweight').value;
        const html = await (await fetch('/warmup/')).text();
        return women && bw === '62.5' && /data-wu-unit="lb"/.test(html) || women + ' ' + bw;` },
    { name: 'wod 페이지: 내 기록 추가 → 일지·My PR·Benchmark WODs', path: '/wod/fran/', run: `
        set($('#wod-result'), '3:58');
        $('#wod-record button').click();
        const log = JSON.parse(localStorage.getItem('workout-log') || '[]');
        const stats = JSON.parse(localStorage.getItem('benchmark-stats') || '{}');
        const girls = JSON.parse(localStorage.getItem('bm-records') || '{}');
        const shown = $$('#wod-history li strong').map(e => e.textContent).join(',');
        return log.length === 1 && log[0].t === 'Fran' && stats.Fran === '3:58' && !!girls.Fran_male && shown === '3:58' && !$('#wod-best').hidden || JSON.stringify([log, stats, shown]);` },
    { name: 'wod 페이지: 즐겨찾기와 무게 안내', path: '/wod/fran/', run: `
        localStorage.setItem('benchmark-stats', JSON.stringify({ '1RM Thruster': '70kg' }));
        window.dispatchEvent(new Event('load'));
        await wait(100);
        $('#wod-fav').click();
        const favs = JSON.parse(localStorage.getItem('fav-wods') || '[]');
        const guide = $('#wod-guide').textContent;
        return favs.length === 1 && favs[0].slug === 'fran' && $('#wod-fav').classList.contains('is-on') && /95 lb/.test(guide) && /62%/.test(guide) || JSON.stringify(favs) + ' ' + guide;` },
    { name: '역도 기록: 탭마다 주소가 바뀌고 뒤로 가기가 된다', path: '/weightlifting-record/', run: `
        const active = () => $('.record-type-btn.active').dataset.type + location.hash;
        const start = active();
        $('[data-type="world"]').click();
        const world = active();
        $('[data-type="ranking"]').click();
        const ranking = active();
        history.back();
        await wait(300);
        const back = active();
        $('[data-type="korean"]').click();
        const korean = active();
        const ok = start === 'korean' && world === 'world#world' && ranking === 'ranking#ranking' && back === 'world#world' && korean === 'korean' &&
            $('#korean-section').classList.contains('active');
        return ok || [start, world, ranking, back, korean].join(' / ');` },
    { name: '동호인 랭킹: 체급·정렬·내 기록·검색', path: '/weightlifting-record/#ranking', run: `
        if (!$('#ranking-section').classList.contains('active')) return '#ranking 으로 탭이 열리지 않음';
        const count = () => $$('.rank-table tbody tr').length;
        const classes = $$('.rank-class').length;
        // 처음은 "전체": 남자 201명, Sinclair 순
        const all = count();
        const col = cls => $$('.rank-table tbody .' + cls).slice(0, 3).map(e => Number(e.textContent));
        const desc = a => a[0] >= a[1] && a[1] >= a[2];
        const asc = a => a[0] <= a[1] && a[1] <= a[2];
        const sinclair = col('rk-sinclair');
        // 머리글 정렬: 합계 내림 → 다시 누르면 오름, 인상 내림
        $('[data-sort="total"]').click();
        const totalDesc = col('rk-total');
        $('[data-sort="total"]').click();
        const totalAsc = col('rk-total');
        $('[data-sort="snatch"]').click();
        const snatchDesc = col('rk-sn');
        const firstRank = $('.rank-table tbody .rk-rank').textContent;
        // 여자 49kg: 11명
        $('[data-rank-gender="women"]').click();
        $$('.rank-class')[1].click();
        const women = count();
        // 내 기록: 체중 68 → 69kg 체급으로 옮겨 가고, 종목별 순위와 전체 Sinclair 순위가 나온다
        set($('#ranking-me-bw'), '68');
        set($('#ranking-me-snatch'), '75');
        set($('#ranking-me-cj'), '95');
        const myClass = $('.rank-class.active').textContent;
        const total = $('#ranking-me-total').value;
        const mine = $$('.rank-table tr.rank-mine').length;
        const result = $('#ranking-me-result').textContent;
        const savedMe = JSON.parse(localStorage.getItem('ranking-me') || '{}');
        $('#ranking-me-clear').click();
        const cleared = $$('.rank-table tr.rank-mine').length === 0 && $('#ranking-me-result').hidden;
        set($('#ranking-search'), '지엘짐');
        const found = count();
        const ok = classes === 9 && all === 201 && desc(sinclair) && desc(totalDesc) && asc(totalAsc) && desc(snatchDesc) && firstRank === '1' &&
            women === 11 && /^69kg/.test(myClass) && total === '170' && mine === 1 && /69kg/.test(result) && /Sinclair/.test(result) && savedMe.bw === 68 && cleared && found > 5;
        return ok || [classes, all, sinclair, totalDesc, totalAsc, snatchDesc, firstRank, women, myClass, total, mine, result, cleared, found].join(' / ');` },
    { name: '동작별 페이지: 워크아웃 목록과 상호 링크', path: '/movement/thruster/', run: `
        const wods = $$('.wod-links a[href^="/wod/"]').length;
        const partners = $$('.wod-links a[href^="/movement/"]').length;
        const page = await (await fetch('/wod/fran/')).text();
        return $('h1').textContent === 'Thruster' && wods > 30 && partners >= 4 && /href="\\/movement\\/thruster\\/"/.test(page) || wods + '/' + partners;` },
    { name: 'workout log: 검색, 운동별 추이, 주간 추이', path: '/log/', run: `
        window.confirm = () => false;
        const add = (title, result) => { $('#log-title').value = title; $('#log-result').value = result; $('#log-submit').click(); };
        add('Fran', '4:55'); await wait(5); add('Helen', '9:30'); await wait(5); add('Fran', '3:58');
        set($('#log-search'), 'fran');
        const rows = $$('#recent-list li').length;
        const trend = !$('#log-trend').hidden && /4:55 → 3:58/.test($('.log-trend-head').textContent);
        set($('#log-search'), 'zzz');
        const none = $('#log-trend').hidden;
        return rows === 2 && trend && none && $$('.week-col').length === 12 && /1/.test($('.week-col.is-now .week-num').textContent) || [rows, trend, none].join('/');` },
    { name: '주간 플래너: 추가·완료(일지 반영)·삭제', path: '/plan/', run: `
        const day = $('.plan-day.is-today');
        if (!day) return '오늘 칸이 없음';
        const input = day.querySelector('.plan-add input');
        input.value = 'Fran';
        day.querySelector('.plan-add button').click();
        const link = $('.plan-day.is-today a.plan-name');
        if (!link || link.getAttribute('href') !== '/wod/fran/') return '워크아웃 링크 없음';
        const box = $('.plan-day.is-today .plan-check input');
        box.checked = true;
        box.dispatchEvent(new Event('change', { bubbles: true }));
        const log = JSON.parse(localStorage.getItem('workout-log') || '[]');
        const counts = $('#plan-done').textContent + '/' + $('#plan-total').textContent;
        $('.plan-day.is-today .plan-del').click();
        const left = Object.keys(JSON.parse(localStorage.getItem('week-plan') || '{}')).length;
        return log.length === 1 && log[0].t === 'Fran' && counts === '1/1' && left === 0 || [log.length, counts, left].join(' ');` },
    { name: '홈: My Page 오늘 요약', path: '/my/', run: `
        const links = $$('#my-quick a').length;
        return links === 6 && $('#my-date').textContent.length > 3 && $('#my-streak').textContent === '0' || links + ' ' + $('#my-date').textContent;` },
    { name: 'open: 시즌 일정 캘린더 파일과 이벤트 요약', path: '/crossfit-wod/', run: `
        let saved = null;
        const original = URL.createObjectURL;
        URL.createObjectURL = blob => { saved = blob; return original(blob); };
        $('#season-ics').click();
        if (!saved) return '캘린더 파일이 만들어지지 않음';
        const text = await saved.text();
        const events = await (await fetch('/open-percentile/data/events.json')).json();
        return /BEGIN:VCALENDAR/.test(text) && (text.match(/BEGIN:VEVENT/g) || []).length >= 5 && /DTSTART;VALUE=DATE:2027/.test(text) && !!events['2026']['1'].desc || text.slice(0, 200);` },
    { name: '통계: 버튼과 첫 입력이 이벤트로 기록된다', path: '/timer/', run: `
        const sent = [];
        window.gtag = (kind, name, data) => { if (kind === 'event') sent.push(name + ':' + (data.mode || data.page)); };
        set($('#countdownMinutes'), '10');
        $('#startBtn').click();
        $('#resetBtn').click();
        return sent.includes('tool_use:timer') && sent.includes('timer_start:countdown') || JSON.stringify(sent);` },
    { name: 'wod 개별 페이지: 내용과 연결 버튼', path: '/wod/murph/', run: `
        const actions = $$('.wod-actions a').map(a => a.getAttribute('href'));
        return $('h1').textContent === 'Murph' && /1-mile run/.test($('.wod-text').textContent) && actions.length === 3 && actions[0].indexOf('/timer/?mode=') === 0 && $$('.wod-links a').length >= 4 || JSON.stringify(actions);` },
    { name: 'wod 목록: 검색과 개별 페이지 링크', path: '/wod/', run: `
        const total = $$('.wod-links a').length;
        set($('#wod-filter'), 'fran');
        const shown = $$('.wod-links a').filter(a => !a.hidden).length;
        return total > 300 && shown > 0 && shown < 10 || total + '/' + shown;` },
    { name: 'hero 목록: 이름이 개별 페이지로 연결된다', path: '/hero-wod/', run: `
        const link = $('a.wod-name');
        return !!link && link.getAttribute('href').indexOf('/wod/') === 0 || '링크 없음';` },
    { name: '랜딩: 장면과 도구 목록', path: '/', run: `
        return $$('[data-track]').length >= 6 && $$('a.tool').length >= 15 && document.documentElement.classList.contains('scrolly') || $$('[data-track]').length + '/' + $$('a.tool').length;` }
];

// ---------- 모든 페이지가 오류 없이 열리는지 ----------
function allPages() {
    const pages = ['/'];
    for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name.startsWith('.') || ['en', 'ja', 'zh'].includes(entry.name)) continue;
        if (fs.existsSync(path.join(ROOT, entry.name, 'index.html'))) pages.push('/' + entry.name + '/');
    }
    return pages;
}
const LOAD = `return !!$('.nav-mega-wrapper') && !!document.title && !!$('main') || '헤더·본문이 그려지지 않음';`;
for (const page of allPages()) CHECKS.push({ name: '열림: ' + page, path: page, run: LOAD });

// ---------- 정적 서버 ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); res.end('not found'); return; }
        res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
        res.end(data);
    });
});

function findBrowser() {
    const candidates = [
        process.env.CHROME_PATH,
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
        'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
        '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    ].filter(Boolean);
    return candidates.find(p => fs.existsSync(p));
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
    // 번역본·워크아웃 페이지는 저장소에 없는 빌드 결과물이다. 없으면 먼저 만든다.
    if (!fs.existsSync(path.join(ROOT, 'en', 'index.html')) || !fs.existsSync(path.join(ROOT, 'wod', 'index.html')) || !fs.existsSync(path.join(ROOT, 'i18n', 'en.js'))) {
        console.log('빌드 결과물이 없어 먼저 만듭니다 (build-i18n, build-pages)…');
        execFileSync(process.execPath, [path.join(ROOT, 'tools', 'build-i18n.js')], { stdio: 'ignore' });
        execFileSync(process.execPath, [path.join(ROOT, 'tools', 'build-pages.js')], { stdio: 'ignore' });
    }
    const browserPath = findBrowser();
    if (!browserPath) { console.error('Chrome/Edge 를 찾지 못했습니다. CHROME_PATH 로 경로를 지정하세요.'); process.exit(2); }
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port;
    const debugPort = 9300 + Math.floor(Math.random() * 500);
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'smoke-'));
    const browser = spawn(browserPath, ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=' + debugPort, '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });

    let ws, id = 0, failed = 0, ran = 0;
    const pending = new Map();
    let errors = [];
    const send = (method, params = {}) => new Promise((resolve, reject) => {
        const i = ++id;
        const timer = setTimeout(() => { pending.delete(i); reject(new Error(method + ' 응답 없음')); }, 20000);
        pending.set(i, value => { clearTimeout(timer); resolve(value); });
        ws.send(JSON.stringify({ id: i, method, params }));
    });

    try {
        let target;
        for (let i = 0; i < 60 && !target; i++) {
            await sleep(250);
            try { target = (await (await fetch('http://127.0.0.1:' + debugPort + '/json')).json()).find(t => t.type === 'page'); } catch (e) { /* 아직 안 뜸 */ }
        }
        if (!target) throw new Error('브라우저에 연결하지 못했습니다.');
        ws = new WebSocket(target.webSocketDebuggerUrl);
        await new Promise(r => ws.addEventListener('open', r));
        ws.addEventListener('message', ev => {
            const m = JSON.parse(ev.data);
            if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
            if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
        });
        await send('Page.enable');
        await send('Runtime.enable');
        // 서비스 워커가 끼어들면 이전 실행의 저장본이 섞인다
        await send('Network.enable');
        await send('Network.setBypassServiceWorker', { bypass: true });
        await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

        const helpers = `const $ = s => document.querySelector(s); const $$ = s => [...document.querySelectorAll(s)];
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const visible = el => el.offsetParent !== null;
            const set = (el, value) => { el.value = value; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };`;

        for (const check of CHECKS) {
            if (filter && !check.name.includes(filter) && !check.path.includes(filter)) continue;
            ran++;
            errors = [];
            let result;
            try {
                // 항목끼리 저장소가 섞이지 않게 매번 비우고 한국어·다크로 맞춘다
                await send('Page.navigate', { url: base + '/404.html' });
                await sleep(300);
                await send('Runtime.evaluate', { expression: `localStorage.clear(); localStorage.setItem('lang', 'ko'); localStorage.setItem('theme', 'dark'); localStorage.setItem('pwa-install-dismissed', String(Date.now()));` });
                await send('Page.navigate', { url: base + check.path });
                await sleep(1500);
                const out = await send('Runtime.evaluate', { expression: `(async () => { ${helpers} ${check.run} })()`, awaitPromise: true, returnByValue: true });
                if (out.exceptionDetails) result = '예외: ' + (out.exceptionDetails.exception?.description || out.exceptionDetails.text).split('\n')[0];
                else result = out.result.value;
            } catch (err) {
                result = '실행 실패: ' + err.message;
            }
            if (result === true && errors.length) result = 'JS 오류: ' + errors[0].split('\n')[0];
            if (result === true) console.log('  통과  ' + check.name);
            else { failed++; console.log('  실패  ' + check.name + '\n        → ' + result); }
        }
    } finally {
        try { ws && ws.close(); } catch (e) { /* 무시 */ }
        browser.kill();
        server.close();
        setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* 브라우저가 아직 쥐고 있으면 둔다 */ } }, 500);
    }
    console.log(`\n${ran}개 중 ${ran - failed}개 통과` + (failed ? `, ${failed}개 실패` : ''));
    process.exitCode = failed ? 1 : 0;
}

main().catch(err => { console.error(err); process.exit(2); });
