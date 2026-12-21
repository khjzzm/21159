#!/usr/bin/env node
/**
 * 워크아웃별 공유 미리보기 이미지 생성  →  assets/og/<주소>.jpg (1200×630)
 *
 *   node tools/build-og.mjs            # 전부
 *   node tools/build-og.mjs fran murph # 지정한 워크아웃만
 *
 * 카톡·SNS 에 워크아웃 링크를 붙였을 때 그 워크아웃의 이름과 내용이 보이게 하려는 이미지다.
 * 헤드리스 브라우저로 tools/og-template.html 을 띄우고, 내용을 바꿔 가며 화면을 찍는다.
 * 결과물은 저장소에 넣지 않는다(.gitignore). 배포 워크플로가 build-pages 보다 먼저 실행하고,
 * tools/build-wods.js 는 이미지가 있는 워크아웃만 그 이미지를 og:image 로 쓴다(없으면 공통 이미지).
 *
 * 필요한 것: Node 22 이상, Chrome 또는 Edge (경로를 못 찾으면 CHROME_PATH 로 지정).
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets', 'og');
const require = createRequire(import.meta.url);
const { collect } = require('./build-wods.js');

const only = process.argv.slice(2);
const KIND = { hero: 'HERO WOD', girls: 'THE GIRLS', open: 'CROSSFIT OPEN' };

const TYPES = { '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.css': 'text/css', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
        res.end(data);
    });
});

function findBrowser() {
    return [
        process.env.CHROME_PATH,
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
        'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
        '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    ].filter(Boolean).find(p => fs.existsSync(p));
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
    const browserPath = findBrowser();
    if (!browserPath) { console.error('Chrome/Edge 를 찾지 못했습니다. CHROME_PATH 로 경로를 지정하세요.'); process.exit(2); }
    const wods = collect().filter(w => !only.length || only.includes(w.slug));
    fs.mkdirSync(OUT, { recursive: true });

    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port;
    const port = 9300 + Math.floor(Math.random() * 500);
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
    const browser = spawn(browserPath, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=' + port, '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });

    let ws, id = 0, made = 0;
    const pending = new Map();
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
            try { target = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find(t => t.type === 'page'); } catch (e) { /* 아직 안 뜸 */ }
        }
        if (!target) throw new Error('브라우저에 연결하지 못했습니다.');
        ws = new WebSocket(target.webSocketDebuggerUrl);
        await new Promise(r => ws.addEventListener('open', r));
        ws.addEventListener('message', ev => {
            const m = JSON.parse(ev.data);
            if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
        });
        await send('Page.enable');
        await send('Runtime.enable');
        await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
        await send('Page.navigate', { url: base + '/tools/og-template.html' });
        await sleep(800);
        // 글꼴이 내려올 때까지 기다린다
        await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => 1)', awaitPromise: true });

        for (const wod of wods) {
            const lines = wod.text.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 5);
            const data = { name: wod.name, kind: KIND[wod.kind], type: wod.type, lines, more: wod.text.split('\n').filter(l => l.trim()).length > 5, url: '21-15-9.com/wod/' + wod.slug };
            await send('Runtime.evaluate', { expression: `window.render(${JSON.stringify(data)})`, awaitPromise: true });
            const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
            fs.writeFileSync(path.join(OUT, wod.slug + '.jpg'), Buffer.from(shot.data, 'base64'));
            made++;
        }
    } finally {
        try { ws && ws.close(); } catch (e) { /* 무시 */ }
        browser.kill();
        server.close();
        setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* 둔다 */ } }, 500);
    }
    const size = fs.readdirSync(OUT).reduce((sum, f) => sum + fs.statSync(path.join(OUT, f)).size, 0);
    console.log(`공유 이미지 ${made}장 (assets/og, ${(size / 1024 / 1024).toFixed(1)}MB)`);
}

main().catch(err => { console.error(err); process.exit(1); });
