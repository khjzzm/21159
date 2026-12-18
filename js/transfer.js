/**
 * 기기에 저장된 기록 관리 (백업 · 옮기기 · 합치기)
 * 서버를 거치지 않는다. My Page(/my/)가 화면을 맡고, 여기는 데이터만 다룬다.
 *
 *   SiteData.KEYS                 백업 대상 localStorage 키
 *   SiteData.collect()            { key: 저장된 문자열 }
 *   SiteData.summary()            항목별 개수·크기
 *   SiteData.exportFile()         JSON 파일로 내려받기 (share: true 면 공유 시트)
 *   SiteData.importData(data, 'merge' | 'replace')
 *   SiteData.openTransfer()       QR·링크 창
 *   SiteData.backupState()        마지막 백업 시각과 그 뒤로 바뀌었는지
 *   SiteData.persist()            브라우저에 "지우지 말아 달라"고 요청
 *
 * 받는 쪽: /my/#t=<압축 방식>.<base64url> 로 들어오면 합칠지 바꿀지 물어본 뒤 가져온다.
 * 링크의 기록은 주소의 # 뒤에 있어 서버로 전송되지 않는다.
 */
var SiteData = (function () {
    'use strict';

    // label 은 My Page 목록에 쓰는 이름, href 는 그 기록을 쓰는 페이지
    var ITEMS = [
        { key: 'workout-log', label: '운동 일지', href: '/log/' },
        { key: 'benchmark-stats', label: 'My PR 기록', href: '/benchmark/' },
        { key: 'benchmark-history', label: 'My PR 기록 추이', href: '/benchmark/' },
        { key: 'bm-records', label: 'Benchmark WOD 기록', href: '/the-girls/' },
        { key: 'pr-history', label: '1RM · 역도 PR 이력', href: '/nsca/' },
        { key: 'weightlifting-data', label: '계산기 저장값', href: '/weightlifting/' },
        { key: 'timer-custom', label: '커스텀 타이머 설정', href: '/timer/' }
    ];
    var KEYS = ITEMS.map(function (item) { return item.key; });
    var META_KEY = 'backup-meta';      // { at: 마지막 백업 시각, sig: 그때의 기록 지문 }
    var QR_LIMIT = 1900;               // 이보다 긴 주소는 QR 이 너무 촘촘해져 카메라가 읽지 못한다
    var REMIND_DAYS = 30;

    function tr(text) { return window.t ? window.t(text) : text; }
    function toast(text) { if (window.showToast) window.showToast(tr(text)); }

    function read(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }

    function parse(text) {
        try { return JSON.parse(text); } catch (e) { return null; }
    }

    function isEmpty(value) {
        return value === null || value === '' || value === '{}' || value === '[]';
    }

    function collect() {
        var data = {};
        KEYS.forEach(function (key) {
            var value = read(key);
            if (!isEmpty(value)) data[key] = value;
        });
        return data;
    }

    // 항목 수: 배열은 길이, 객체는 값이 든 키 수 (그 안이 배열이면 원소 수의 합)
    function countOf(key, value) {
        var parsed = parse(value);
        if (Array.isArray(parsed)) return parsed.length;
        if (!parsed || typeof parsed !== 'object') return value ? 1 : 0;
        if (key === 'timer-custom') return 1;
        return Object.keys(parsed).reduce(function (sum, k) {
            var v = parsed[k];
            if (Array.isArray(v)) return sum + v.length;
            if (v && typeof v === 'object') return sum + (Object.keys(v).length ? 1 : 0);
            return sum + (v === null || v === undefined || String(v).trim() === '' ? 0 : 1);
        }, 0);
    }

    function summary() {
        var total = 0, bytes = 0;
        var items = ITEMS.map(function (item) {
            var value = read(item.key);
            var empty = isEmpty(value);
            var count = empty ? 0 : countOf(item.key, value);
            var size = empty ? 0 : value.length;
            total += count;
            bytes += size;
            return { key: item.key, label: item.label, href: item.href, count: count, bytes: size };
        });
        return { items: items, total: total, bytes: bytes };
    }

    // ---------- 백업 상태 ----------
    function signature() {
        var data = collect(), hash = 0, text = '';
        Object.keys(data).sort().forEach(function (key) { text += key + data[key]; });
        for (var i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
        return text.length + ':' + hash;
    }

    function backupState() {
        var meta = parse(read(META_KEY)) || {};
        var hasData = Object.keys(collect()).length > 0;
        return {
            at: meta.at || null,
            hasData: hasData,
            changed: hasData && meta.sig !== signature(),
            days: meta.at ? Math.floor((Date.now() - meta.at) / 86400000) : null
        };
    }

    function markBackedUp() {
        try { localStorage.setItem(META_KEY, JSON.stringify({ at: Date.now(), sig: signature() })); } catch (e) { /* 무시 */ }
    }

    // ---------- 내보내기 ----------
    function payload() {
        return JSON.stringify({ app: '21-15-9', version: 2, exportedAt: new Date().toISOString(), data: collect() }, null, 2);
    }

    function fileName() {
        return '21-15-9-records-' + new Date().toISOString().slice(0, 10) + '.json';
    }

    function exportFile(options) {
        if (!Object.keys(collect()).length) { toast('내보낼 기록이 아직 없습니다.'); return Promise.resolve(false); }
        var blob = new Blob([payload()], { type: 'application/json' });
        if (options && options.share) {
            var file = new File([blob], fileName(), { type: 'application/json' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                return navigator.share({ files: [file], title: '21-15-9' }).then(function () {
                    markBackedUp();
                    return true;
                }, function () { return false; });
            }
        }
        var link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = fileName();
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
        markBackedUp();
        toast('기록 파일을 내려받았습니다.');
        return Promise.resolve(true);
    }

    function canShareFile() {
        try {
            return !!(navigator.canShare && navigator.canShare({ files: [new File(['{}'], 'a.json', { type: 'application/json' })] }));
        } catch (e) { return false; }
    }

    // ---------- 가져오기 ----------
    function unionArrays(a, b, idOf) {
        var seen = {}, out = [];
        // 가져온 쪽(b)을 먼저 넣어 같은 항목이면 가져온 값이 남게 한다
        b.concat(a).forEach(function (item) {
            var id = idOf ? idOf(item) : JSON.stringify(item);
            if (seen[id]) return;
            seen[id] = true;
            out.push(item);
        });
        return out;
    }

    function mergeValue(key, localText, incomingText) {
        var local = parse(localText), incoming = parse(incomingText);
        if (local === null || incoming === null) return incomingText;
        if (Array.isArray(local) && Array.isArray(incoming)) {
            var merged = key === 'workout-log'
                ? unionArrays(local, incoming, function (e) { return String(e && e.id); })
                : unionArrays(local, incoming);
            if (key === 'workout-log') merged.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : a.id - b.id; });
            if (key === 'pr-history') {
                merged.sort(function (a, b) { return String(a.date) < String(b.date) ? -1 : 1; });
                merged = merged.slice(-200);
            }
            return JSON.stringify(merged);
        }
        if (typeof local === 'object' && typeof incoming === 'object' && !Array.isArray(local) && !Array.isArray(incoming)) {
            if (key === 'timer-custom') return incomingText;
            var out = {};
            Object.keys(local).forEach(function (k) { out[k] = local[k]; });
            Object.keys(incoming).forEach(function (k) {
                var a = out[k], b = incoming[k];
                if (Array.isArray(a) && Array.isArray(b)) {
                    // 기록 추이: 시각순으로 합친다
                    out[k] = unionArrays(a, b).sort(function (x, y) { return (x.t || 0) - (y.t || 0); });
                } else if (b !== null && b !== undefined && String(b).trim() !== '') {
                    out[k] = b;
                }
            });
            return JSON.stringify(out);
        }
        return incomingText;
    }

    /** data: { key: 문자열 }. mode 'replace' 는 이 기기의 기록을 지우고 넣는다. */
    function importData(data, mode) {
        var keys = KEYS.filter(function (key) { return typeof data[key] === 'string'; });
        if (!keys.length) return 0;
        if (mode === 'replace') KEYS.forEach(function (key) { try { localStorage.removeItem(key); } catch (e) { /* 무시 */ } });
        keys.forEach(function (key) {
            var local = read(key);
            var next = mode === 'replace' || isEmpty(local) ? data[key] : mergeValue(key, local, data[key]);
            localStorage.setItem(key, next);
        });
        return keys.length;
    }

    function restore(data) { return importData(data, 'replace'); }

    function clearAll() {
        KEYS.concat([META_KEY]).forEach(function (key) { try { localStorage.removeItem(key); } catch (e) { /* 무시 */ } });
    }

    function readFile(file) {
        return new Promise(function (resolve, reject) {
            var reader = new FileReader();
            reader.onload = function () {
                var parsed = parse(reader.result);
                if (!parsed || parsed.app !== '21-15-9' || !parsed.data) reject(new Error('not ours'));
                else resolve(parsed.data);
            };
            reader.onerror = reject;
            reader.readAsText(file);
        });
    }

    // 가져오기 전에 합칠지 바꿀지 묻는다
    function askImport(data) {
        var count = KEYS.filter(function (key) { return typeof data[key] === 'string'; }).length;
        if (!count) { toast('가져올 기록이 없습니다.'); return; }
        // 이 기기에 기록이 없으면 물어볼 것이 없다
        if (!Object.keys(collect()).length) { importData(data, 'replace'); location.reload(); return; }
        closeOverlay();
        overlay = document.createElement('div');
        overlay.className = 'sc-overlay';
        overlay.innerHTML =
            '<div class="sc-panel tf-panel" role="dialog" aria-modal="true" aria-label="' + tr('기록 가져오기') + '">' +
            '<div class="sc-head"><strong>' + tr('기록 가져오기') + '</strong>' +
            '<button type="button" class="sc-close" aria-label="' + tr('닫기') + '">×</button></div>' +
            '<p class="tf-desc">' + tr('이 기기에 이미 기록이 있습니다. 가져온 기록을 어떻게 할까요?') + '</p>' +
            '<div class="tf-choices">' +
            '<button type="button" class="btn btn-primary" data-mode="merge">' + tr('합치기') + '</button>' +
            '<p>' + tr('두 기록을 합칩니다. 같은 항목은 가져온 값으로 바뀝니다.') + '</p>' +
            '<button type="button" class="btn btn-secondary" data-mode="replace">' + tr('바꾸기') + '</button>' +
            '<p>' + tr('이 기기의 기록을 지우고 가져온 기록만 남깁니다.') + '</p></div></div>';
        document.body.appendChild(overlay);
        document.addEventListener('keydown', onKey);
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay || e.target.closest('.sc-close')) { closeOverlay(); return; }
            var btn = e.target.closest('[data-mode]');
            if (!btn) return;
            importData(data, btn.getAttribute('data-mode'));
            location.reload();
        });
    }

    // ---------- 압축과 인코딩 ----------
    function toBase64Url(bytes) {
        var bin = '';
        for (var i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    function fromBase64Url(text) {
        var bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes;
    }

    function pipe(bytes, stream) {
        return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function (buf) { return new Uint8Array(buf); });
    }

    function encode(data) {
        var raw = new TextEncoder().encode(JSON.stringify(data));
        if (typeof CompressionStream === 'undefined') return Promise.resolve('0.' + toBase64Url(raw));
        return pipe(raw, new CompressionStream('deflate-raw'))
            .then(function (packed) { return '1.' + toBase64Url(packed); })
            .catch(function () { return '0.' + toBase64Url(raw); });
    }

    function decode(token) {
        var kind = token.charAt(0);
        var bytes = fromBase64Url(token.slice(2));
        var unpacked = kind === '1' ? pipe(bytes, new DecompressionStream('deflate-raw')) : Promise.resolve(bytes);
        return unpacked.then(function (out) { return JSON.parse(new TextDecoder().decode(out)); });
    }

    function link() {
        return encode(collect()).then(function (token) {
            return location.origin + '/my/#t=' + token;
        });
    }

    // ---------- QR ----------
    var qrLoading = null;
    function loadQr() {
        if (window.qrcode) return Promise.resolve();
        if (!qrLoading) qrLoading = new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = '/js/vendor/qrcode.js';
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
        });
        return qrLoading;
    }

    function qrSvg(text) {
        var qr = window.qrcode(0, 'L');
        qr.addData(text, 'Byte');
        qr.make();
        var n = qr.getModuleCount(), quiet = 3, size = n + quiet * 2, path = '';
        for (var r = 0; r < n; r++) {
            for (var c = 0; c < n; c++) {
                if (qr.isDark(r, c)) path += 'M' + (c + quiet) + ' ' + (r + quiet) + 'h1v1h-1z';
            }
        }
        return '<svg viewBox="0 0 ' + size + ' ' + size + '" shape-rendering="crispEdges" role="img" aria-label="QR">' +
            '<rect width="' + size + '" height="' + size + '" fill="#fff"/><path d="' + path + '" fill="#000"/></svg>';
    }

    // ---------- 보내기 창 ----------
    var overlay = null;
    function closeOverlay() {
        if (overlay) overlay.remove();
        overlay = null;
        document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') closeOverlay(); }

    function openTransfer() {
        closeOverlay();
        if (!Object.keys(collect()).length) { toast('옮길 기록이 아직 없습니다.'); return; }
        overlay = document.createElement('div');
        overlay.className = 'sc-overlay';
        overlay.innerHTML =
            '<div class="sc-panel tf-panel" role="dialog" aria-modal="true" aria-label="' + tr('다른 기기로 옮기기') + '">' +
            '<div class="sc-head"><strong>' + tr('다른 기기로 옮기기') + '</strong>' +
            '<button type="button" class="sc-close" aria-label="' + tr('닫기') + '">×</button></div>' +
            '<p class="tf-desc">' + tr('받을 기기의 카메라로 QR 코드를 찍거나, 링크를 복사해 그 기기에서 여세요. 기록은 서버에 올라가지 않고 링크 안에만 들어 있습니다.') + '</p>' +
            '<div class="tf-qr"><span class="tf-wait">' + tr('만드는 중…') + '</span></div>' +
            '<div class="sc-actions"><button type="button" class="btn btn-primary" data-act="copy" disabled>' + tr('링크 복사') + '</button></div></div>';
        document.body.appendChild(overlay);
        document.addEventListener('keydown', onKey);

        var url = '';
        var box = overlay.querySelector('.tf-qr');
        var copyBtn = overlay.querySelector('[data-act="copy"]');
        link().then(function (made) {
            url = made;
            if (!overlay) return;
            copyBtn.disabled = false;
            if (url.length > QR_LIMIT) {
                box.innerHTML = '<p class="tf-toolong">' + tr('기록이 많아 QR 코드로는 담을 수 없습니다. 링크 복사나 파일 내보내기를 이용해 주세요.') + '</p>';
                return;
            }
            return loadQr().then(function () { if (overlay) box.innerHTML = qrSvg(url); });
        }).catch(function () {
            if (overlay) box.innerHTML = '<p class="tf-toolong">' + tr('QR 코드를 만들지 못했습니다. 링크 복사를 이용해 주세요.') + '</p>';
        });

        overlay.addEventListener('click', function (e) {
            if (e.target === overlay || e.target.closest('.sc-close')) { closeOverlay(); return; }
            if (e.target.closest('[data-act="copy"]') && url) {
                var done = function () { toast('링크를 복사했습니다.'); };
                if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { prompt('', url); });
                else prompt('', url);
            }
        });
    }

    // ---------- 받기 ----------
    function receive() {
        var match = location.hash.match(/^#t=([01]\.[A-Za-z0-9_-]+)$/);
        if (!match) return;
        // 주소에서 기록을 바로 지운다 (새로 고침·공유로 다시 실행되지 않게)
        history.replaceState(null, '', location.pathname + location.search);
        decode(match[1]).then(askImport).catch(function () { toast('링크의 기록을 읽지 못했습니다.'); });
    }

    // ---------- 보호: 영구 저장 ----------
    function persisted() {
        if (!navigator.storage || !navigator.storage.persisted) return Promise.resolve(null);   // 지원하지 않음
        return navigator.storage.persisted().catch(function () { return null; });
    }

    function persist() {
        if (!navigator.storage || !navigator.storage.persist) return Promise.resolve(null);
        return navigator.storage.persist().catch(function () { return false; });
    }

    // ---------- 백업 알림 ----------
    // 기록이 바뀐 뒤 오래 백업하지 않았으면 기록 페이지 아래에 한 줄로 알린다 (My Page 는 자체 표시가 있다)
    function remind() {
        if (/\/my\/?$/.test(location.pathname)) return;
        var state = backupState();
        if (!state.hasData || !state.changed) return;
        var snoozed = Number(read('backup-snooze')) || 0;
        if (Date.now() < snoozed) return;
        var due = state.at ? state.days >= REMIND_DAYS : summary().total >= 10;
        if (!due) return;
        var bar = document.createElement('div');
        bar.className = 'backup-remind';
        var url = window.I18N && I18N.url ? I18N.url('/my/') : '/my/';
        bar.innerHTML = '<span>' + tr(state.at ? '백업한 지 오래됐습니다. 기록은 이 기기에만 있습니다.' : '기록이 이 기기에만 있습니다. 한 번 백업해 두세요.') + '</span>' +
            '<a class="btn btn-primary btn-sm" href="' + url + '">' + tr('백업하기') + '</a>' +
            '<button type="button" aria-label="' + tr('닫기') + '">×</button>';
        bar.querySelector('button').addEventListener('click', function () {
            // 일주일 뒤에 다시 알린다
            try { localStorage.setItem('backup-snooze', String(Date.now() + 7 * 86400000)); } catch (e) { /* 무시 */ }
            bar.remove();
        });
        document.body.appendChild(bar);
    }

    function start() {
        receive();
        remind();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();

    return {
        KEYS: KEYS, collect: collect, summary: summary, restore: restore, importData: importData, askImport: askImport,
        readFile: readFile, exportFile: exportFile, canShareFile: canShareFile, clearAll: clearAll,
        openTransfer: openTransfer, link: link, decode: decode,
        backupState: backupState, markBackedUp: markBackedUp, persisted: persisted, persist: persist
    };
})();
