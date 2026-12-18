/**
 * 기록 옮기기: 이 기기에 저장된 기록을 링크 하나(또는 QR 코드)에 담아 다른 기기로 보낸다.
 * 서버를 거치지 않는다. 기록은 주소의 # 뒤에 들어가므로 서버로 전송되지 않는다.
 *
 *   SiteData.KEYS                 백업 대상 localStorage 키
 *   SiteData.collect()            { key: 저장된 문자열 }
 *   SiteData.restore(data)        저장소에 덮어쓴다
 *   SiteData.openTransfer()       QR·링크 창을 연다
 *
 * 받는 쪽: /benchmark/#t=<압축 방식>.<base64url> 로 들어오면 확인 후 가져온다.
 */
var SiteData = (function () {
    'use strict';

    var KEYS = ['benchmark-stats', 'benchmark-history', 'pr-history', 'bm-records', 'weightlifting-data', 'workout-log', 'timer-custom'];
    var QR_LIMIT = 1900;   // 이보다 긴 주소는 QR 이 너무 촘촘해져 카메라가 읽지 못한다

    function tr(text) { return window.t ? window.t(text) : text; }

    function collect() {
        var data = {};
        KEYS.forEach(function (key) {
            var value = null;
            try { value = localStorage.getItem(key); } catch (e) { value = null; }
            if (value !== null && value !== '' && value !== '{}' && value !== '[]') data[key] = value;
        });
        return data;
    }

    function restore(data) {
        KEYS.forEach(function (key) {
            if (typeof data[key] === 'string') localStorage.setItem(key, data[key]);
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
            return location.origin + '/benchmark/#t=' + token;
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
    function close() {
        if (overlay) overlay.remove();
        overlay = null;
        document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }

    function openTransfer() {
        close();
        var count = Object.keys(collect()).length;
        if (!count) {
            if (window.showToast) window.showToast(tr('옮길 기록이 아직 없습니다.'));
            return;
        }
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
            if (e.target === overlay || e.target.closest('.sc-close')) { close(); return; }
            if (e.target.closest('[data-act="copy"]') && url) {
                var done = function () { if (window.showToast) window.showToast(tr('링크를 복사했습니다.')); };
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
        decode(match[1]).then(function (data) {
            var keys = KEYS.filter(function (k) { return typeof data[k] === 'string'; });
            if (!keys.length) throw new Error('empty');
            if (!confirm(tr('이 기기의 기록을 링크에 담긴 기록으로 바꿉니다. 계속할까요?'))) return;
            restore(data);
            location.reload();
        }).catch(function () {
            if (window.showToast) window.showToast(tr('링크의 기록을 읽지 못했습니다.'));
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', receive);
    else receive();

    return { KEYS: KEYS, collect: collect, restore: restore, openTransfer: openTransfer, link: link, decode: decode };
})();
