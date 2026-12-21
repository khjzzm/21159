/**
 * 타이머 화면 연출 (timer.js 의 동작은 건드리지 않고 화면만 꾸민다)
 *   - 숫자가 바뀔 때 그 자리만 굴러 넘어간다
 *   - 진행 막대: For Time 은 타임캡까지, 나머지는 구간이 줄어드는 만큼
 *   - 전체 화면 버튼
 *   - 시작·완료 시 진동
 * timer.js 는 #timeDisplay 의 textContent 로 값을 쓰고 읽는다. 여기서는 그 글자를
 * 자릿수별 span 으로 감쌀 뿐이라 textContent 는 그대로 "12:34" 로 읽힌다.
 */
(function () {
    'use strict';

    var display = document.getElementById('timeDisplay');
    var label = document.getElementById('timerLabel');
    var card = document.querySelector('.timer-display');
    if (!display || !card) return;

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- 진행 막대와 전체 화면 버튼 ----------
    var progress = document.createElement('div');
    progress.className = 'timer-progress';
    progress.setAttribute('aria-hidden', 'true');
    progress.innerHTML = '<div class="timer-progress-fill"></div>';
    card.querySelector('.timer-main').appendChild(progress);
    var fill = progress.firstChild;

    var fsButton = document.createElement('button');
    fsButton.type = 'button';
    fsButton.className = 'timer-fullscreen';
    fsButton.setAttribute('aria-label', '전체 화면');
    fsButton.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
    card.appendChild(fsButton);
    if (!card.requestFullscreen && !card.webkitRequestFullscreen) fsButton.hidden = true;
    fsButton.addEventListener('click', function () {
        var active = document.fullscreenElement || document.webkitFullscreenElement;
        if (active) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        else (card.requestFullscreen || card.webkitRequestFullscreen).call(card);
    });

    // ---------- 체육관 화면 모드 ----------
    // TV 나 큰 모니터에 띄워 멀리서 보는 용도. 헤더·설정·광고를 숨기고 시계와 워크아웃만 화면 가득 보여 준다.
    // 전체 화면 API 를 쓰지 않아 화면 공유·캐스팅 중인 탭에서도 그대로 된다. /timer/?tv=1 로 바로 열 수 있다.
    var gymButton = document.createElement('button');
    gymButton.type = 'button';
    gymButton.className = 'timer-gym';
    gymButton.setAttribute('aria-label', '체육관 화면 모드');
    gymButton.setAttribute('aria-pressed', 'false');
    gymButton.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/></svg>';
    card.appendChild(gymButton);

    var gymClock = document.createElement('div');
    gymClock.className = 'gym-clock';
    gymClock.setAttribute('aria-hidden', 'true');
    gymClock.setAttribute('data-no-i18n', '');
    card.appendChild(gymClock);
    var clockTimer = null;

    function tickClock() {
        var d = new Date();
        gymClock.textContent = (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
    }

    function setGym(on) {
        document.documentElement.classList.toggle('gym-mode', on);
        gymButton.setAttribute('aria-pressed', String(on));
        clearInterval(clockTimer);
        if (on) {
            tickClock();
            clockTimer = setInterval(tickClock, 10000);
            window.scrollTo(0, 0);
        }
        if (window.track) window.track('timer_gym_mode', { on: on ? 1 : 0 });
    }
    gymButton.addEventListener('click', function () { setGym(!document.documentElement.classList.contains('gym-mode')); });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && document.documentElement.classList.contains('gym-mode')) setGym(false);
    });
    if (/[?&]tv=1/.test(location.search)) setGym(true);

    // ---------- 숫자 굴림 ----------
    var lastText = '';
    var rendering = false;

    function toSeconds(text) {
        return text.split(':').reduce(function (acc, part) { return acc * 60 + (parseInt(part, 10) || 0); }, 0);
    }

    function capSeconds() {
        var m = document.getElementById('countdownMinutes');
        var s = document.getElementById('countdownSeconds');
        return (parseInt(m && m.value, 10) || 0) * 60 + (parseInt(s && s.value, 10) || 0);
    }

    var peak = 0;      // 줄어드는 구간의 시작값
    var previous = 0;

    function updateProgress(seconds) {
        var active = document.querySelector('.mode-btn.active');
        var mode = active ? active.getAttribute('data-mode') : '';
        var prep = /준비|Ready|準備|准备/.test(label.textContent);
        var ratio;
        if (mode === 'countdown' && !prep) {
            var cap = capSeconds();
            ratio = cap ? seconds / cap : 0;
        } else {
            // 값이 커지면 새 구간(라운드·휴식)이 시작된 것
            if (seconds > previous) peak = seconds;
            ratio = peak ? 1 - seconds / peak : 0;
        }
        previous = seconds;
        fill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, ratio)).toFixed(4) + ')';
    }

    function render() {
        var text = display.textContent;
        if (text === lastText && display.firstElementChild) return;
        rendering = true;
        var html = '';
        for (var i = 0; i < text.length; i++) {
            var ch = text.charAt(i);
            var changed = !reduceMotion && lastText.length === text.length && lastText.charAt(i) !== ch;
            html += ch === ':'
                ? '<span class="td-sep">:</span>'
                : '<span class="td' + (changed ? ' tick' : '') + '">' + ch + '</span>';
        }
        display.innerHTML = html;
        lastText = text;
        updateProgress(toSeconds(text));
        rendering = false;
    }

    new MutationObserver(function () { if (!rendering) render(); })
        .observe(display, { childList: true, characterData: true, subtree: true });
    render();

    // ---------- 진동 ----------
    var startBtn = document.getElementById('startBtn');
    if (startBtn && window.haptic) startBtn.addEventListener('click', function () { window.haptic(30); });
    var wasDone = false;
    new MutationObserver(function () {
        var done = /완료!|Done!|完了！|完成！/.test(label.textContent);
        if (done && !wasDone && window.haptic) window.haptic([200, 100, 200, 100, 400]);
        wasDone = done;
        if (done) fill.style.transform = 'scaleX(1)';
    }).observe(label, { childList: true, characterData: true, subtree: true });

    // 리셋하면 진행 막대도 비운다
    var resetBtn = document.getElementById('resetBtn');
    if (resetBtn) resetBtn.addEventListener('click', function () {
        peak = 0; previous = 0;
        setTimeout(function () { fill.style.transform = 'scaleX(0)'; }, 0);
    });
})();
