#!/usr/bin/env node
/**
 * 대한역도연맹 동호인 랭킹 엑셀(.xls)을 사이트용 데이터로 바꾼다.
 *
 *   node tools/import-amateur-ranking.js "<남자 폴더>" "<여자 폴더>"
 *   → weightlifting-record/ranking-data.js
 *
 * 폴더 안의 파일 하나가 체급 하나다 (예: "5. 동호인 남 85.xls").
 * 열: Rank, 세부종목, 종별, 팀구분, 성명, 출생연도, 소속명, 체중, 인상, 용상, 합계, 대회명, 경기일자
 *
 * 엑셀을 읽으려면 xlsx 패키지가 필요하다. 저장소에는 넣지 않았으니 필요할 때만 설치한다:
 *   npm install --no-save xlsx
 * (또는 다른 폴더에 설치하고 NODE_PATH 로 그 node_modules 를 가리킨다)
 */
const fs = require('fs');
const path = require('path');

let XLSX;
try { XLSX = require('xlsx'); } catch (e) {
    console.error('xlsx 패키지가 없습니다. 먼저 실행: npm install --no-save xlsx');
    process.exit(1);
}

const folders = process.argv.slice(2);
if (!folders.length) { console.error('사용법: node tools/import-amateur-ranking.js "<남자 폴더>" "<여자 폴더>"'); process.exit(1); }

// 긴 대회 이름을 표에 쓰는 짧은 이름으로 (기존 동호인기록 표와 같은 표기)
function shortMeet(name) {
    if (/회장배/.test(name)) return '회장배';
    if (/국토정중앙배/.test(name)) return '국토정중앙배';
    if (/전국생활체육역도대회/.test(name)) return '생활체육';
    return name.replace(/^제\d+회\s*/, '');
}

const out = { men: [], women: [] };
const meets = [];
let latest = '';
let count = 0;

for (const folder of folders) {
    for (const file of fs.readdirSync(folder).filter(f => /\.xlsx?$/i.test(f)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10))) {
        const book = XLSX.readFile(path.join(folder, file));
        const rows = XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { header: 1, raw: false, defval: '' }).slice(1).filter(r => r[4]);
        if (!rows.length) continue;
        const event = rows[0][1];                               // "남자 85kg"
        const gender = /여자/.test(event) ? 'women' : 'men';
        const wc = event.replace(/^(남자|여자)\s*/, '').replace(/kg$/i, '');
        const list = rows.map(r => {
            const [rank, , , , name, born, team, bw, snatch, cj, total, meet, date] = r;
            if (Number(snatch) + Number(cj) !== Number(total)) throw new Error(`합계가 맞지 않습니다: ${file} ${name}`);
            const short = shortMeet(meet);
            if (!meets.includes(short)) meets.push(short);
            if (date > latest) latest = date;
            count++;
            // [순위, 성명, 생년, 소속, 체중, 인상, 용상, 합계, 대회 번호, 월.일]
            return [Number(rank), name.trim(), Number(born), team.trim(), Number(bw), Number(snatch), Number(cj), Number(total), meets.indexOf(short), date.slice(5).replace('-', '.')];
        });
        out[gender].push({ wc, rows: list });
    }
}

const year = Number(latest.slice(0, 4));
const body = `/**
 * ${year} 동호인 랭킹 (대한역도연맹 주최대회 기록 기준, 체급별 합계 순위)
 * 자동 생성 파일: tools/import-amateur-ranking.js 가 연맹의 엑셀 파일에서 만든다. 직접 고치지 않는다.
 *   rows: [순위, 성명, 생년, 소속, 체중, 인상, 용상, 합계, 대회 번호(meets), 월.일]
 */
var AMATEUR_RANKING = ${JSON.stringify({ year, asOf: latest.replace(/-/g, '.'), meets, men: out.men, women: out.women })
        .replace(/\{"wc"/g, '\n    {"wc"').replace(/\],\[/g, '],\n        [').replace(/"rows":\[\[/g, '"rows":[\n        [').replace(/"men":\[/, '\n  "men":[').replace(/"women":\[/, '\n  "women":[')};
`;
fs.writeFileSync(path.join(__dirname, '..', 'weightlifting-record', 'ranking-data.js'), body);
console.log(`${year} 동호인 랭킹: 남자 ${out.men.length}체급, 여자 ${out.women.length}체급, ${count}명 (기준일 ${latest})`);
