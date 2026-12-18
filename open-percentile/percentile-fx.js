/**
 * 퍼센타일 결과 연출
 *   - 분포 곡선 위에 내 위치를 찍어 보여 준다
 *   - 결과를 이미지 카드(PNG)로 저장하거나 공유한다
 *
 * percentile.js 가 PercentileFx.show({ pct, rank, total }) / PercentileFx.hide() 를 부른다.
 * 곡선은 실제 점수 분포가 아니라 "상위 몇 %"를 종 모양 곡선 위의 위치로 옮긴 그림이다.
 */
var PercentileFx = (function () {
    'use strict';

    var section = document.getElementById('result-section');
    var host = document.getElementById('result-curve');
    var actions = document.getElementById('result-actions');
    if (!section || !host) return { show: function () {}, hide: function () {} };

    var last = null;
    var W = 560, H = 190, PAD = 14, BASE = H - 26;

    function tr(text) { return window.t ? window.t(text) : text; }

    // 표준정규분포 역함수 (Acklam 근사)
    function invNorm(p) {
        var a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
        var b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
        var c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
        var d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
        var q, r;
        if (p < 0.02425) {
            q = Math.sqrt(-2 * Math.log(p));
            return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
        }
        if (p > 1 - 0.02425) {
            q = Math.sqrt(-2 * Math.log(1 - p));
            return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
        }
        q = p - 0.5;
        r = q * q;
        return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    }

    // 상위 pct% → 곡선 위 가로 위치 0~1 (오른쪽일수록 상위)
    function position(pct) {
        var p = Math.max(0.001, Math.min(0.999, 1 - pct / 100));
        return Math.max(0.02, Math.min(0.98, (invNorm(p) + 3) / 6));
    }

    function curveY(u, height) { // u: 0~1
        var z = u * 6 - 3;
        return Math.exp(-z * z / 2) * height;
    }

    function points(width, height, from, to) {
        var list = [];
        for (var i = 0; i <= 80; i++) {
            var u = from + (to - from) * i / 80;
            list.push([u * width, curveY(u, height)]);
        }
        return list;
    }

    function show(result) {
        last = result;
        var u = position(result.pct);
        var innerW = W - PAD * 2, innerH = BASE - 18;
        function path(from, to, close) {
            var pts = points(innerW, innerH, from, to);
            var dAttr = pts.map(function (pt, i) {
                return (i ? 'L' : 'M') + (PAD + pt[0]).toFixed(1) + ' ' + (BASE - pt[1]).toFixed(1);
            }).join(' ');
            if (close) dAttr += ' L' + (PAD + to * innerW).toFixed(1) + ' ' + BASE + ' L' + (PAD + from * innerW).toFixed(1) + ' ' + BASE + ' Z';
            return dAttr;
        }
        var x = PAD + u * innerW;
        var y = BASE - curveY(u, innerH);
        var beat = Math.max(0, 100 - result.pct);
        var beatText = beat >= 99 ? beat.toFixed(2) : beat.toFixed(1);
        var anchor = u > 0.78 ? 'end' : u < 0.22 ? 'start' : 'middle';

        host.innerHTML =
            '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + tr('분포 곡선 위의 내 위치') + '">' +
            '<defs><linearGradient id="curve-fill" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0" stop-color="var(--accent-primary)" stop-opacity="0.05"/>' +
            '<stop offset="1" stop-color="var(--accent-primary)" stop-opacity="0.45"/></linearGradient></defs>' +
            '<path class="curve-area" d="' + path(0, u, true) + '" fill="url(#curve-fill)"/>' +
            '<path class="curve-line" d="' + path(0, 1, false) + '"/>' +
            '<line class="curve-base" x1="' + PAD + '" y1="' + BASE + '" x2="' + (W - PAD) + '" y2="' + BASE + '"/>' +
            '<line class="curve-marker" x1="' + x.toFixed(1) + '" y1="' + BASE + '" x2="' + x.toFixed(1) + '" y2="' + (y - 4).toFixed(1) + '"/>' +
            '<circle class="curve-dot" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="6"/>' +
            '<text class="curve-me" x="' + x.toFixed(1) + '" y="' + Math.max(12, y - 14).toFixed(1) + '" text-anchor="' + anchor + '">YOU</text>' +
            '<text class="curve-axis" x="' + PAD + '" y="' + (H - 6) + '">' + tr('하위') + '</text>' +
            '<text class="curve-axis" x="' + (W - PAD) + '" y="' + (H - 6) + '" text-anchor="end">' + tr('상위') + '</text>' +
            '</svg>' +
            '<p class="curve-caption"><span>참가자의</span> <b data-no-i18n>' + beatText + '%</b> <span>보다 앞섰습니다</span></p>';
        host.hidden = false;
        if (actions) actions.hidden = false;
        // 다시 계산할 때마다 그려지는 애니메이션을 처음부터 돌린다
        host.classList.remove('is-drawn');
        void host.offsetWidth;
        host.classList.add('is-drawn');
        if (window.haptic) window.haptic(result.pct <= 10 ? [30, 60, 30, 60, 120] : 40);
    }

    function hide() {
        last = null;
        host.hidden = true;
        host.innerHTML = '';
        if (actions) actions.hidden = true;
    }

    // ---------- 이미지 카드 ----------
    function text(id) {
        var el = document.getElementById(id);
        return el ? el.textContent.trim() : '';
    }

    // 카드 아래쪽 칸에 분포 곡선을 그린다
    function drawCurve(ctx, box) {
        var accent = '#e0fd53';
        var ch = Math.min(box.h - 70, 320), cw = box.w, cx = box.x;
        var baseY = box.y + (box.h + ch) / 2;
        var u = position(last.pct);
        function trace(from, to) {
            points(cw, ch, from, to).forEach(function (pt, i) {
                if (i) ctx.lineTo(cx + pt[0], baseY - pt[1]); else ctx.moveTo(cx + pt[0], baseY - pt[1]);
            });
        }
        var area = ctx.createLinearGradient(cx, 0, cx + cw, 0);
        area.addColorStop(0, 'rgba(224, 253, 83, 0.04)');
        area.addColorStop(1, 'rgba(224, 253, 83, 0.5)');
        ctx.beginPath();
        trace(0, u);
        ctx.lineTo(cx + u * cw, baseY);
        ctx.lineTo(cx, baseY);
        ctx.closePath();
        ctx.fillStyle = area;
        ctx.fill();
        ctx.beginPath();
        trace(0, 1);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, baseY); ctx.lineTo(cx + cw, baseY);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();
        var mx = cx + u * cw, my = baseY - curveY(u, ch);
        ctx.beginPath();
        ctx.moveTo(mx, baseY); ctx.lineTo(mx, my);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(mx, my, 13, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.font = '700 34px "Barlow Condensed", sans-serif';
        ctx.textAlign = u > 0.8 ? 'right' : u < 0.2 ? 'left' : 'center';
        ctx.fillText('YOU', mx, Math.max(baseY - ch - 12, my - 28));
    }

    var cardBtn = document.getElementById('result-card');
    if (cardBtn) cardBtn.addEventListener('click', function () {
        if (!last || !window.ShareCard) return;
        ShareCard.open({
            kicker: 'Open Percentile',
            title: text('result-meta'),
            big: text('result-pct'),
            sub: text('result-rank'),
            draw: drawCurve,
            file: '21-15-9-open-' + text('result-meta').replace(/[^0-9.]+/g, ' ').trim().split(' ').slice(0, 2).join('-')
        });
    });

    return { show: show, hide: hide };
})();
