/**
 * 랜딩 페이지 스크롤 연출
 *
 * - [data-track] 구간마다 스크롤 진행률(0~1)을 CSS 변수 --p 로,
 *   구간이 화면에 들어오는 정도(0~1)를 --e 로 넣는다.
 *   실제 움직임(확대, 페이드, 가로 이동)은 css/index.css 가 --p 로 계산한다.
 * - [data-scrub] 숫자는 진행률에 맞춰 값이 바뀐다 (무게, 퍼센트, 타이머).
 * - [data-count] 숫자는 화면에 들어올 때 한 번 올라간다.
 * - "움직임 줄이기" 설정이거나 sticky 미지원이면 고정 연출 없이 정적으로 보여 준다.
 */
(function () {
    var root = document.documentElement;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canPin = window.CSS && CSS.supports && (CSS.supports('position', 'sticky') || CSS.supports('position', '-webkit-sticky'));
    var scrolly = !reduceMotion && canPin;

    function clamp01(v) {
        return v < 0 ? 0 : v > 1 ? 1 : v;
    }

    // ---------- 다시 온 사람: 최근 쓴 도구 바로가기 ----------
    (function showRecent() {
        var host = document.getElementById('hero-recent');
        if (!host) return;
        var list = [];
        try { list = JSON.parse(localStorage.getItem('recent-tools')) || []; } catch (e) { list = []; }
        if (!Array.isArray(list) || !list.length) return;
        var L = (window.I18N && I18N.url) || function (p) { return p; };
        host.innerHTML = list.slice(0, 3).concat([{ href: '/my/', label: 'My Page' }]).map(function (item) {
            return '<a href="' + L(item.href) + '">' + String(item.label).replace(/</g, '&lt;') + '</a>';
        }).join('');
        host.hidden = false;
    })();

    // ---------- 선언문: 단어 단위로 쪼개기 ----------
    var noSpaces = window.I18N && (I18N.lang === 'ja' || I18N.lang === 'zh');
    document.querySelectorAll('[data-words]').forEach(function (el) {
        if (window.I18N) I18N.apply(el);
        var index = 0;
        // 강조(<span class="accent">)는 유지하면서 텍스트 노드만 단어로 나눈다
        Array.prototype.slice.call(el.childNodes).forEach(function (node) {
            var isAccent = node.nodeType === 1;
            var text = node.textContent;
            var frag = document.createDocumentFragment();
            (noSpaces ? text.match(/[\s]+|[^\s、。，．,.]{1,2}[、。，．,.]?/g) || [] : text.split(/(\s+)/)).forEach(function (part) {
                if (!part) return;
                if (/^\s+$/.test(part)) {
                    frag.appendChild(document.createTextNode(' '));
                    return;
                }
                var span = document.createElement('span');
                span.className = isAccent ? 'w accent' : 'w';
                span.style.setProperty('--i', index++);
                span.textContent = part;
                frag.appendChild(span);
            });
            el.replaceChild(frag, node);
        });
        el.style.setProperty('--n', index);
    });

    // ---------- 퍼센타일 점 100개 ----------
    document.querySelectorAll('[data-people]').forEach(function (el) {
        var me = Number(el.getAttribute('data-people'));
        var html = '';
        for (var i = 0; i < 100; i++) {
            html += '<i style="--i:' + i + '"' + (i === me ? ' class="me"' : '') + '></i>';
        }
        el.innerHTML = html;
    });

    // ---------- 화면에 들어올 때: 떠오르기 + 숫자 카운트 ----------
    function formatNumber(value, decimals) {
        return value.toLocaleString('ko-KR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    }

    function countUp(el) {
        var target = Number(el.getAttribute('data-count'));
        if (reduceMotion) return; // HTML에 이미 최종 값이 들어 있다
        var start = null;
        var duration = 1400;
        function frame(now) {
            if (start === null) start = now;
            var t = clamp01((now - start) / duration);
            var eased = 1 - Math.pow(1 - t, 3);
            el.textContent = formatNumber(Math.round(target * eased), 0);
            if (t < 1) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    if ('IntersectionObserver' in window) {
        var seen = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var el = entry.target;
                el.classList.add('in');
                if (el.hasAttribute('data-count')) countUp(el);
                seen.unobserve(el);
            });
        }, { threshold: 0.25 });
        document.querySelectorAll('.rv, [data-count]').forEach(function (el) { seen.observe(el); });
    } else {
        document.querySelectorAll('.rv').forEach(function (el) { el.classList.add('in'); });
    }

    if (!scrolly) return;
    root.classList.add('scrolly');

    // 터치 기기(휴대폰·태블릿): 그리기 비용이 큰 연출을 가벼운 것으로 바꾼다 (css/index.css 의 .lp-touch 규칙)
    var touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    if (touch) root.classList.add('lp-touch');

    // 화면 높이: 휴대폰은 주소창이 접히고 펴질 때마다 innerHeight 가 바뀌어 진행률이 튄다.
    // 고정 장면(.pin)과 같은 높이(주소창이 접혔을 때의 100lvh)를 한 번 재서 고정값으로 쓴다.
    var probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
    var viewH = window.innerHeight;

    // ---------- 스크롤 진행률 ----------
    var tracks = Array.prototype.slice.call(document.querySelectorAll('[data-track]')).map(function (el) {
        return {
            el: el,
            top: 0,
            height: 0,
            progress: -1,
            rail: el.querySelector('.rail'),
            barbell: null,
            scrubs: Array.prototype.slice.call(el.querySelectorAll('[data-scrub]')).map(parseScrub)
        };
    });

    // ---------- 3D 바벨 (WebGL 을 쓸 수 있을 때만, 아니면 CSS 2D 바벨 그대로) ----------
    tracks.forEach(function (t) {
        var canvas = t.el.querySelector('.barbell3d');
        if (!canvas || !window.Barbell3D || window.FX_LITE) return;
        var bar = Barbell3D.create(canvas);
        if (!bar) return;
        t.barbell = bar;
        canvas.parentNode.classList.add('has-3d');
        // 마우스 위치에 따라 살짝 기울인다
        t.el.addEventListener('pointermove', function (e) {
            var rect = t.el.getBoundingClientRect();
            bar.setTilt((e.clientX - rect.left) / rect.width * 2 - 1, (e.clientY - rect.top) / rect.height * 2 - 1);
        }, { passive: true });
    });

    /**
     * data-scrub 형식
     *   "steps:0=20,0.21=70,0.36=110"  → 진행률이 기준을 넘을 때마다 값이 바뀐다
     *   "range:100>8.3@0.12-0.72:1"    → 구간 안에서 100 → 8.3 으로 보간 (소수 1자리)
     *   "clock:0>1275@0.1-0.75"        → 초를 mm:ss 로 표시
     */
    function parseScrub(el) {
        var spec = el.getAttribute('data-scrub');
        var kind = spec.slice(0, spec.indexOf(':'));
        var body = spec.slice(kind.length + 1);

        if (kind === 'steps') {
            var steps = body.split(',').map(function (pair) {
                var parts = pair.split('=');
                return { at: Number(parts[0]), value: parts[1] };
            });
            return { el: el, last: null, value: function (p) {
                var out = steps[0].value;
                for (var i = 0; i < steps.length; i++) if (p >= steps[i].at) out = steps[i].value;
                return out;
            } };
        }

        var m = body.match(/^([\d.]+)>([\d.]+)@([\d.]+)-([\d.]+)(?::(\d+))?$/);
        var from = Number(m[1]), to = Number(m[2]), a = Number(m[3]), b = Number(m[4]);
        var decimals = Number(m[5] || 0);
        return { el: el, last: null, value: function (p) {
            var v = from + (to - from) * clamp01((p - a) / (b - a));
            if (kind === 'clock') {
                var s = Math.round(v);
                var mm = Math.floor(s / 60), ss = s % 60;
                return (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
            }
            return formatNumber(v, decimals);
        } };
    }

    function measure() {
        var scrollY = window.pageYOffset;
        viewH = probe.offsetHeight || window.innerHeight;
        tracks.forEach(function (t) {
            var rect = t.el.getBoundingClientRect();
            t.top = rect.top + scrollY;
            t.height = rect.height;
            if (t.rail) {
                // 가로 갤러리: 마지막 카드가 화면 안에 들어올 만큼만 이동
                var shift = Math.max(0, t.rail.scrollWidth - window.innerWidth);
                t.el.style.setProperty('--shift', shift + 'px');
            }
            t.progress = -1;
        });
    }

    // 스크롤 위치에서 구간별 목표 진행률을 구한다
    function readTargets() {
        var scrollY = window.pageYOffset;
        var vh = viewH;
        tracks.forEach(function (t) {
            var span = t.height - vh;
            var raw = span > 0 ? (scrollY - t.top) / span : (scrollY >= t.top ? 1 : 0);
            // 화면 근처에 있을 때만 합성 레이어 힌트를 준다
            var active = scrollY + vh > t.top - vh && scrollY < t.top + t.height + vh;
            if (active !== t.active) {
                t.active = active;
                t.el.classList.toggle('is-active', active);
            }
            t.targetE = clamp01((scrollY + vh - t.top) / vh);
            t.targetP = clamp01(raw);
        });
    }

    function apply(t, p, e) {
        // --e: 구간 윗변이 화면 아래 끝(0)에서 위 끝(1)까지 올라온 정도
        e = Math.round(e * 1000) / 1000;
        if (e !== t.enter) {
            t.enter = e;
            t.el.style.setProperty('--e', e);
        }
        p = Math.round(p * 2000) / 2000;
        if (p === t.progress) return;
        t.progress = p;
        t.el.style.setProperty('--p', p);
        if (t.barbell) t.barbell.setProgress(p);
        t.scrubs.forEach(function (sc) {
            var text = sc.value(p);
            if (text !== sc.last) {
                sc.last = text;
                sc.el.textContent = text;
            }
        });
    }

    // 손가락으로 튕긴 스크롤은 위치가 한 번에 크게 바뀐다. 값을 그대로 따라가면 장면이 뚝뚝 끊기므로
    // 매 프레임 남은 거리의 일부만 따라가게 해 부드럽게 잇는다. 화면 밖 구간은 바로 맞춘다.
    var EASE = 0.2;
    var running = false;
    var first = true;

    function frame() {
        var moving = false;
        tracks.forEach(function (t) {
            if (first || !t.active || t.curP === undefined) {
                t.curP = t.targetP;
                t.curE = t.targetE;
            } else {
                var dp = t.targetP - t.curP, de = t.targetE - t.curE;
                t.curP = Math.abs(dp) < 0.0006 ? t.targetP : t.curP + dp * EASE;
                t.curE = Math.abs(de) < 0.0012 ? t.targetE : t.curE + de * EASE;
                if (t.curP !== t.targetP || t.curE !== t.targetE) moving = true;
            }
            apply(t, t.curP, t.curE);
        });
        first = false;
        if (moving) requestAnimationFrame(frame);
        else running = false;
    }

    function update() {
        readTargets();
        if (!running) {
            running = true;
            requestAnimationFrame(frame);
        }
    }

    function requestUpdate() { update(); }

    // 처음과 크기가 바뀐 직후에는 따라가지 않고 바로 맞춘다
    function snap() {
        first = true;
        measure();
        update();
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    var lastWidth = window.innerWidth;
    window.addEventListener('resize', function () {
        // 터치 기기에서 높이만 바뀐 것은 주소창이 접히거나 펴진 것이다. 다시 재면 스크롤 도중 화면이 튄다.
        if (touch && window.innerWidth === lastWidth) return;
        lastWidth = window.innerWidth;
        snap();
    });
    window.addEventListener('orientationchange', function () { setTimeout(snap, 300); });
    window.addEventListener('load', snap);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(snap);

    measure();
    readTargets();
    frame();


    // ---------- 히어로 HUD: 점과 선이 떠다니는 데이터 배경 + 계기판 숫자 ----------
    (function initHud() {
        var canvas = document.getElementById('hud-canvas');
        var hero = document.querySelector('.hero');
        if (!canvas || !hero || !canvas.getContext) return;
        var ctx = canvas.getContext('2d');
        var points = [];
        var pointer = { x: -9999, y: -9999 };
        var running = false;
        var w = 0, h = 0, dpr = 1;

        function resize() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = canvas.clientWidth;
            h = canvas.clientHeight;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            // 화면 넓이에 비례한 개수 (휴대폰에서는 적게)
            var count = Math.max(28, Math.min(90, Math.round(w * h / 16000)));
            points = [];
            for (var i = 0; i < count; i++) {
                points.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.32, vy: (Math.random() - 0.5) * 0.32, r: Math.random() * 1.6 + 0.6 });
            }
        }

        function frame() {
            if (!running) return;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            var link = Math.min(170, Math.max(110, w / 9));
            for (var i = 0; i < points.length; i++) {
                var p = points[i];
                p.x += p.vx; p.y += p.vy;
                if (p.x < 0 || p.x > w) p.vx *= -1;
                if (p.y < 0 || p.y > h) p.vy *= -1;
                // 커서 가까이의 점은 밀려난다
                var dx = p.x - pointer.x, dy = p.y - pointer.y, d2 = dx * dx + dy * dy;
                if (d2 < 19600) { var f = (1 - d2 / 19600) * 0.6; p.x += dx / Math.sqrt(d2 + 1) * f; p.y += dy / Math.sqrt(d2 + 1) * f; }

                for (var j = i + 1; j < points.length; j++) {
                    var q = points[j];
                    var ex = p.x - q.x, ey = p.y - q.y, dist = Math.sqrt(ex * ex + ey * ey);
                    if (dist < link) {
                        ctx.strokeStyle = 'rgba(224, 253, 83, ' + ((1 - dist / link) * 0.22).toFixed(3) + ')';
                        ctx.lineWidth = 1;
                        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
                    }
                }
                ctx.fillStyle = 'rgba(224, 253, 83, 0.6)';
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
            }
            requestAnimationFrame(frame);
        }

        hero.addEventListener('pointermove', function (e) {
            var rect = canvas.getBoundingClientRect();
            pointer.x = e.clientX - rect.left;
            pointer.y = e.clientY - rect.top;
        }, { passive: true });
        hero.addEventListener('pointerleave', function () { pointer.x = pointer.y = -9999; });
        window.addEventListener('resize', resize);

        // 히어로가 화면에 보일 때만 그린다
        new IntersectionObserver(function (entries) {
            var visible = entries[0].isIntersecting;
            if (visible && !running && !window.FX_LITE && !reduceMotion && !touch) { running = true; requestAnimationFrame(frame); }
            else if (!visible) running = false;
        }, { threshold: 0 }).observe(hero);
        resize();

        // 계기판 숫자: 스크롤 위치와 현재 시각
        var scrollEl = document.getElementById('hud-scroll');
        var clockEl = document.getElementById('hud-clock');
        function pad(n, len) { var s = String(n); while (s.length < len) s = '0' + s; return s; }
        function tick() {
            var d = new Date();
            if (clockEl) clockEl.textContent = pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2) + ':' + pad(d.getSeconds(), 2);
        }
        tick();
        setInterval(tick, 1000);
        window.addEventListener('scroll', function () {
            var max = document.documentElement.scrollHeight - window.innerHeight;
            if (scrollEl) scrollEl.textContent = pad(Math.round(clamp01(window.pageYOffset / Math.max(1, max)) * 100), 3);
        }, { passive: true });
    })();
})();
