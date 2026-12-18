/**
 * 결과 이미지 카드
 *
 *   ShareCard.open({
 *       kicker: '1RM CALCULATOR',        // 오른쪽 위 작은 글씨
 *       title: 'Back Squat',             // 큰 숫자 위 설명줄
 *       big: '142.5', unit: 'kg',        // 가운데 큰 숫자와 단위
 *       sub: '100kg × 5회 기준',          // 큰 숫자 아래
 *       rows: [['90%', '128kg'], ...],   // 아래쪽 표 (최대 5줄)
 *       draw: function (ctx, box) {},    // 표 대신 직접 그릴 때 (box: x, y, w, h)
 *       file: '21-15-9-1rm'              // 저장 파일 이름 (확장자 제외)
 *   });
 *
 * 정사각형(1080×1080)과 스토리(1080×1920) 두 가지 크기로 저장·공유할 수 있다.
 */
var ShareCard = (function () {
    'use strict';

    var ACCENT = '#e0fd53';
    var DISPLAY = '"Barlow Condensed", "Pretendard Variable", "Pretendard", sans-serif';
    var BODY = '"Pretendard Variable", "Pretendard", "Noto Sans KR", system-ui, sans-serif';
    var SIZES = { square: [1080, 1080], story: [1080, 1920] };

    function tr(text) { return window.t ? window.t(text) : text; }

    function fitFont(ctx, text, weight, size, family, maxWidth, minSize) {
        do {
            ctx.font = weight + ' ' + size + 'px ' + family;
            if (ctx.measureText(text).width <= maxWidth) break;
            size -= 6;
        } while (size > minSize);
        return size;
    }

    function draw(opts, format) {
        var W = SIZES[format][0], H = SIZES[format][1];
        var story = format === 'story';
        var canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        var ctx = canvas.getContext('2d');

        // 바탕
        ctx.fillStyle = '#0b0c0e';
        ctx.fillRect(0, 0, W, H);
        var glow = ctx.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H * 0.4, H * 0.62);
        glow.addColorStop(0, 'rgba(224, 253, 83, 0.15)');
        glow.addColorStop(1, 'rgba(224, 253, 83, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
        ctx.lineWidth = 1;
        for (var gx = 90; gx < W; gx += 90) { ctx.beginPath(); ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, H); ctx.stroke(); }
        for (var gy = 90; gy < H; gy += 90) { ctx.beginPath(); ctx.moveTo(0, gy + 0.5); ctx.lineTo(W, gy + 0.5); ctx.stroke(); }

        // 모서리 표시
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 5;
        var m = 48, c = 56;
        [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(function (k) {
            ctx.beginPath();
            ctx.moveTo(k[0] + c * k[2], k[1]);
            ctx.lineTo(k[0], k[1]);
            ctx.lineTo(k[0], k[1] + c * k[3]);
            ctx.stroke();
        });

        // 머리줄
        var top = story ? 230 : 150;
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';
        ctx.fillStyle = ACCENT;
        ctx.font = '700 54px ' + DISPLAY;
        ctx.fillText('21-15-9', 96, top);
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        fitFont(ctx, opts.kicker || '', 600, 32, DISPLAY, W - 420, 20);
        ctx.fillText((opts.kicker || '').toUpperCase(), W - 96, top - 4);

        // 설명줄
        var y = story ? 560 : 290;
        ctx.textAlign = 'center';
        if (opts.title) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
            fitFont(ctx, opts.title, 600, 42, BODY, W - 200, 24);
            ctx.fillText(opts.title, W / 2, y);
        }

        // 큰 숫자 (+ 단위)
        var big = String(opts.big || '');
        var unit = opts.unit ? ' ' + opts.unit : '';
        var bigSize = fitFont(ctx, big + unit, 700, story ? 300 : 250, DISPLAY, W - 180, 90);
        y += bigSize * 0.92 + (story ? 40 : 10);
        ctx.font = '700 ' + bigSize + 'px ' + DISPLAY;
        var bigWidth = ctx.measureText(big).width;
        ctx.font = '600 ' + Math.round(bigSize * 0.42) + 'px ' + DISPLAY;
        var unitWidth = unit ? ctx.measureText(unit).width : 0;
        var startX = W / 2 - (bigWidth + unitWidth) / 2;
        ctx.textAlign = 'left';
        ctx.fillStyle = ACCENT;
        ctx.shadowColor = 'rgba(224, 253, 83, 0.45)';
        ctx.shadowBlur = 50;
        ctx.font = '700 ' + bigSize + 'px ' + DISPLAY;
        ctx.fillText(big, startX, y);
        ctx.shadowBlur = 0;
        if (unit) {
            ctx.fillStyle = 'rgba(224, 253, 83, 0.8)';
            ctx.font = '600 ' + Math.round(bigSize * 0.42) + 'px ' + DISPLAY;
            ctx.fillText(unit, startX + bigWidth, y);
        }

        ctx.textAlign = 'center';
        if (opts.sub) {
            y += 84;
            ctx.fillStyle = '#ffffff';
            fitFont(ctx, opts.sub, 600, 44, BODY, W - 200, 24);
            ctx.fillText(opts.sub, W / 2, y);
        }

        // 아래쪽: 표 또는 직접 그리기
        var footY = H - (story ? 170 : 84);
        var box = { x: 130, y: y + 60, w: W - 260, h: footY - 70 - (y + 60) };
        if (typeof opts.draw === 'function') {
            ctx.save();
            opts.draw(ctx, box);
            ctx.restore();
        } else if (opts.rows && opts.rows.length) {
            var rows = opts.rows.slice(0, story ? 8 : 5);
            var rowH = Math.min(story ? 96 : 76, box.h / rows.length);
            var startY = box.y + (box.h - rowH * rows.length) / 2;
            rows.forEach(function (row, i) {
                var ry = startY + rowH * i;
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(box.x, ry + rowH - 1); ctx.lineTo(box.x + box.w, ry + rowH - 1); ctx.stroke();
                var size = Math.round(rowH * 0.5);
                ctx.textAlign = 'left';
                ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
                fitFont(ctx, String(row[0]), 600, Math.round(size * 0.82), BODY, box.w * 0.58, 18);
                ctx.fillText(String(row[0]), box.x + 6, ry + rowH * 0.68);
                ctx.textAlign = 'right';
                ctx.fillStyle = '#ffffff';
                fitFont(ctx, String(row[1]), 700, size, DISPLAY, box.w * 0.4, 18);
                ctx.fillText(String(row[1]), box.x + box.w - 6, ry + rowH * 0.7);
            });
        }

        // 꼬리줄
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '600 32px ' + DISPLAY;
        ctx.fillText('21-15-9.COM', W / 2, footY);
        return canvas;
    }

    function fontsReady() {
        if (!document.fonts || !document.fonts.load) return Promise.resolve();
        return Promise.all([
            document.fonts.load('700 100px "Barlow Condensed"'),
            document.fonts.load('600 40px "Pretendard Variable"', '가나다 ABC 123')
        ]).catch(function () {});
    }

    function toBlob(canvas) {
        return new Promise(function (resolve) { canvas.toBlob(resolve, 'image/png'); });
    }

    function download(blob, name) {
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    }

    function canShareFiles() {
        try {
            return !!(navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }));
        } catch (e) { return false; }
    }

    var overlay = null;

    function close() {
        if (!overlay) return;
        overlay.remove();
        overlay = null;
        document.removeEventListener('keydown', onKey);
    }

    function onKey(e) { if (e.key === 'Escape') close(); }

    function open(opts) {
        close();
        var format = 'square';
        overlay = document.createElement('div');
        overlay.className = 'sc-overlay';
        overlay.innerHTML =
            '<div class="sc-panel" role="dialog" aria-modal="true" aria-label="' + tr('이미지 카드') + '">' +
            '<div class="sc-head"><strong>' + tr('이미지 카드') + '</strong>' +
            '<button type="button" class="sc-close" aria-label="' + tr('닫기') + '">×</button></div>' +
            '<div class="sc-preview"></div>' +
            '<div class="segmented sc-format" role="group">' +
            '<button type="button" class="active" data-format="square">' + tr('정사각형') + '</button>' +
            '<button type="button" data-format="story">' + tr('스토리') + '</button></div>' +
            '<div class="sc-actions">' +
            '<button type="button" class="btn btn-secondary" data-act="save">' + tr('이미지 저장') + '</button>' +
            '<button type="button" class="btn btn-primary" data-act="share">' + tr('공유하기') + '</button></div></div>';
        document.body.appendChild(overlay);
        var preview = overlay.querySelector('.sc-preview');
        var shareBtn = overlay.querySelector('[data-act="share"]');
        if (!canShareFiles()) shareBtn.hidden = true;

        function render() {
            return fontsReady().then(function () {
                if (!overlay) return null;
                var canvas = draw(opts, format);
                preview.innerHTML = '';
                preview.appendChild(canvas);
                preview.className = 'sc-preview is-' + format;
                return canvas;
            });
        }
        var current = render();

        function fileName() { return (opts.file || '21-15-9') + (format === 'story' ? '-story' : '') + '.png'; }

        overlay.addEventListener('click', function (e) {
            if (e.target === overlay || e.target.closest('.sc-close')) { close(); return; }
            var formatBtn = e.target.closest('[data-format]');
            if (formatBtn) {
                format = formatBtn.getAttribute('data-format');
                overlay.querySelectorAll('[data-format]').forEach(function (b) { b.classList.toggle('active', b === formatBtn); });
                current = render();
                return;
            }
            var act = e.target.closest('[data-act]');
            if (!act) return;
            current.then(function (canvas) { return canvas ? toBlob(canvas) : null; }).then(function (blob) {
                if (!blob) return;
                if (act.getAttribute('data-act') === 'save') { download(blob, fileName()); return; }
                var file = new File([blob], fileName(), { type: 'image/png' });
                return navigator.share({ files: [file], title: '21-15-9' }).catch(function (err) {
                    if (!err || err.name !== 'AbortError') download(blob, fileName());
                });
            });
        });
        document.addEventListener('keydown', onKey);
        overlay.querySelector('.sc-close').focus();
    }

    return { open: open, draw: draw, close: close };
})();
