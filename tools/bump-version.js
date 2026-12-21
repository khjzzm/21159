#!/usr/bin/env node
/**
 * 배포 전 캐시 버전 일괄 갱신
 *
 *   node tools/bump-version.js          # patch 버전 +1 (v1.12.0 → v1.12.1)
 *   node tools/bump-version.js minor    # minor 버전 +1
 *   node tools/bump-version.js --check  # 변경 없이 sw.js 프리캐시 누락만 검사
 *   node tools/bump-version.js --stamp  # 버전 번호는 그대로, 배포 표시만 갱신 (GitHub Actions 배포가 사용)
 *
 * 하는 일
 *   1. 모든 HTML의 ?v=<숫자> 를 현재 시각(초)으로 교체
 *   2. sw.js 의 VERSION 증가와 BUILD(배포 표시) 갱신
 *   3. HTML이 참조하는 로컬 CSS/JS가 sw.js 프리캐시 목록에 있는지 검사
 *   4. 언어별 정적 페이지(/en, /ja, /zh)를 다시 생성 (tools/build-pages.js)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const arg = process.argv[2] || 'patch';
const checkOnly = arg === '--check';

function htmlFiles() {
    const files = ['index.html', '404.html'];
    for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
        // en/ja/zh 는 build-pages.js 가 만드는 번역본이라 원본 목록에서 뺀다
        if (['en', 'ja', 'zh'].includes(entry.name)) continue;
        if (entry.isDirectory() && fs.existsSync(path.join(ROOT, entry.name, 'index.html'))) {
            files.push(entry.name + '/index.html');
        }
    }
    return files;
}

const pages = htmlFiles();
const swPath = path.join(ROOT, 'sw.js');
let sw = fs.readFileSync(swPath, 'utf8');

// 3. 프리캐시 누락 검사
const precached = new Set([...sw.matchAll(/^\s*'(\/[^']*)',?\s*$/gm)].map(m => m[1]));
const missing = new Set();
for (const page of pages) {
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    const dir = '/' + path.posix.dirname(page).replace(/^\.$/, '');
    for (const m of html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"]+\.(?:js|css))(?:\?[^"]*)?"/g)) {
        if (/^https?:/.test(m[1])) continue;
        const url = path.posix.resolve(dir, m[1]);
        if (!precached.has(url)) missing.add(url + '  (' + page + ')');
    }
}
if (missing.size) {
    console.error('sw.js 프리캐시 목록에 없는 파일:');
    for (const m of missing) console.error('  ' + m);
    process.exitCode = 1;
} else {
    console.log('프리캐시 검사 통과 (' + pages.length + '개 페이지)');
}
if (checkOnly) return;

// 1. ?v= 갱신
const stamp = Math.floor(Date.now() / 1000);
let count = 0;
for (const page of pages) {
    const file = path.join(ROOT, page);
    const html = fs.readFileSync(file, 'utf8');
    const next = html.replace(/\?v=\d+/g, () => { count++; return '?v=' + stamp; });
    if (next !== html) fs.writeFileSync(file, next);
}
console.log('?v=' + stamp + ' → ' + count + '곳');

// 2. CACHE_NAME 증가
const m = sw.match(/(const VERSION = 'v)(\d+)\.(\d+)\.(\d+)(')/);
if (!m) {
    console.error('sw.js 에서 VERSION 을 찾지 못했습니다.');
    process.exit(1);
}
let [major, minor, patch] = [m[2], m[3], m[4]].map(Number);
if (arg === 'major') { major++; minor = 0; patch = 0; }
else if (arg === 'minor') { minor++; patch = 0; }
else if (arg === '--stamp') { /* 배포 서버용: 버전 번호는 그대로 두고 배포 표시만 새로 찍는다 */ }
else { patch++; }
const version = major + '.' + minor + '.' + patch;
sw = sw.replace(m[0], m[1] + version + m[5]);
// 페이지가 "내가 최신 배포인가"를 확인할 때 쓰는 표시도 같은 값으로 맞춘다
if (!/const BUILD = '\d+';/.test(sw)) {
    console.error('sw.js 에서 BUILD 를 찾지 못했습니다.');
    process.exit(1);
}
sw = sw.replace(/const BUILD = '\d+';/, "const BUILD = '" + stamp + "';");
fs.writeFileSync(swPath, sw);
console.log('CACHE_NAME → 21-15-9-v' + version + '-' + stamp);

// 4. 번역본 다시 생성 (새 ?v= 값이 번역본에도 들어가게)
require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-i18n.js')], { stdio: 'inherit' });
require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-pages.js')], { stdio: 'inherit' });
