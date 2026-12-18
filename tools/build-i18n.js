#!/usr/bin/env node
/**
 * 번역 사전 생성
 *
 *   node tools/build-i18n.js                 # i18n/strings.js → i18n/en.js, ja.js, zh.js
 *   node tools/build-i18n.js --check <file>  # 수집한 키 목록(JSON 배열)에서 번역이 없는 것만 출력
 *
 * 키 목록은 브라우저 콘솔에서 영어 등으로 바꾼 뒤 I18N.misses() 로 얻는다.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const rows = require(path.join(ROOT, 'i18n', 'strings.js'));
const LANGS = ['en', 'ja', 'zh'];

const seen = new Set();
for (const row of rows) {
    if (row.length !== 4 || row.some(cell => typeof cell !== 'string' || !cell)) {
        console.error('형식 오류 (4칸이어야 함):', JSON.stringify(row).slice(0, 80));
        process.exit(1);
    }
    if (seen.has(row[0])) {
        console.error('중복 키:', row[0]);
        process.exit(1);
    }
    seen.add(row[0]);
    // 자리표시자({0}, {1}…)는 원문과 번역문에 같은 것이 있어야 한다
    const want = (row[0].match(/\{\d+\}/g) || []).sort().join();
    row.slice(1).forEach((cell, i) => {
        const got = [...new Set(cell.match(/\{\d+\}/g) || [])].sort().join();
        if (got !== [...new Set(want.split(',').filter(Boolean))].sort().join()) {
            console.error(`자리표시자 불일치 [${LANGS[i]}]:`, row[0].slice(0, 60));
            process.exit(1);
        }
    });
}

const checkAt = process.argv.indexOf('--check');
if (checkAt !== -1) {
    const keys = JSON.parse(fs.readFileSync(process.argv[checkAt + 1], 'utf8'));
    const missing = keys.filter(k => !seen.has(k));
    console.log(missing.join('\n'));
    console.error(`${keys.length}개 중 ${missing.length}개 번역 없음`);
    return;
}

LANGS.forEach((lang, i) => {
    const dict = {};
    for (const row of rows) dict[row[0]] = row[i + 1];
    const body = '/* 자동 생성 파일 — i18n/strings.js 를 고친 뒤 node tools/build-i18n.js 로 다시 만든다 */\n' +
        'window.__I18N__ = ' + JSON.stringify(dict, null, 0) + ';\n';
    fs.writeFileSync(path.join(ROOT, 'i18n', lang + '.js'), body);
    console.log(`i18n/${lang}.js  ${rows.length}개 문구  ${(Buffer.byteLength(body) / 1024).toFixed(1)}KB`);
});
