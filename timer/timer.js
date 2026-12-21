document.addEventListener('DOMContentLoaded', function() {
    // 전역 변수
    let timerInterval = null;
    let currentMode = 'countdown';
    let isRunning = false;
    let isPaused = false;
    let startTime = 0;
    let elapsedTime = 0;
    let totalTime = 0;

    // EMOM & Tabata 관련 변수
    let currentRound = 1;
    let totalRounds = 1;
    let isWorkPhase = true;
    let workTime = 20;
    let restTime = 10;
    let emomWorkTime = 40;
    let emomRestTime = 20;
    let intervalTime = 60;

    // 준비시간 관련 변수 (설정 UI 없이 10초 고정)
    let isPrepPhase = false;
    let prepStartTime = 0;
    const prepTime = 10;

    // 커스텀 인터벌: [{ name, seconds }] 를 rounds 번 반복한다
    const CUSTOM_KEY = 'timer-custom';
    let custom = loadCustom();
    let customIndex = -1;

    function loadCustom() {
        try {
            const saved = JSON.parse(localStorage.getItem(CUSTOM_KEY));
            if (saved && Array.isArray(saved.segments) && saved.segments.length) return saved;
        } catch (e) { /* 저장된 값이 없거나 깨졌으면 기본값 */ }
        return { rounds: 5, segments: [{ name: t('운동'), seconds: 60 }, { name: t('휴식'), seconds: 30 }] };
    }
    function saveCustom() {
        try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom)); } catch (e) { /* 저장 실패는 무시 */ }
    }
    function customCycle() {
        return custom.segments.reduce(function (sum, seg) { return sum + seg.seconds; }, 0);
    }

    // 마지막으로 끝낸(또는 멈춘) 기록: 이미지 카드와 "일지에 기록"에 쓴다
    let lastResult = null;
    // 라운드·랩 기록: 눌렀을 때의 경과 시간(초)
    let laps = [];
    let renderLaps = function () {};
    let showLogLink = function () {};
    let hideLogLink = function () {};

    // 화면 꺼짐 방지 (지원 브라우저만)
    let wakeLock = null;
    function keepAwake(on) {
        if (!('wakeLock' in navigator)) return;
        if (on) {
            if (wakeLock) return;
            navigator.wakeLock.request('screen').then(function (lock) {
                wakeLock = lock;
                lock.addEventListener('release', function () { wakeLock = null; });
            }).catch(function () { /* 배터리 절약 모드 등에서는 거절된다 */ });
        } else if (wakeLock) {
            wakeLock.release().catch(function () {});
            wakeLock = null;
        }
    }

    // DOM 요소
    var timeDisplay = document.getElementById('timeDisplay');
    var timerLabel = document.getElementById('timerLabel');
    var roundInfo = document.getElementById('roundInfo');
    var currentRoundEl = document.getElementById('currentRound');
    var totalRoundsEl = document.getElementById('totalRounds');
    var startBtn = document.getElementById('startBtn');
    var pauseBtn = document.getElementById('pauseBtn');
    var resetBtn = document.getElementById('resetBtn');
    var soundEnabled = document.getElementById('soundEnabled');
    var voiceEnabled = document.getElementById('voiceEnabled');
    var cardBtn = document.getElementById('timerCard');

    // 음성 카운트 (Web Speech API). 지원하지 않으면 스위치를 숨긴다.
    var VOICE_LANG = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' }[(window.I18N && I18N.lang) || 'ko'];
    if (voiceEnabled) {
        if (!('speechSynthesis' in window)) voiceEnabled.closest('label').hidden = true;
        try { voiceEnabled.checked = localStorage.getItem('timer-voice') === '1'; } catch (e) { /* 무시 */ }
        voiceEnabled.addEventListener('change', function () {
            try { localStorage.setItem('timer-voice', voiceEnabled.checked ? '1' : '0'); } catch (e) { /* 무시 */ }
            if (voiceEnabled.checked) speak(t('음성 카운트를 켰습니다'));
        });
    }
    function speak(text) {
        if (!voiceEnabled || !voiceEnabled.checked || !('speechSynthesis' in window)) return;
        try {
            var utter = new SpeechSynthesisUtterance(String(text));
            utter.lang = VOICE_LANG;
            utter.rate = 1.1;
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utter);
        } catch (e) { /* 음성 실패는 무시 */ }
    }

    // 마지막 몇 초 카운트: 같은 초에는 한 번만 울린다
    let lastCountSecond = null;
    function countTick(remaining, frequency) {
        if (remaining === lastCountSecond) return;
        lastCountSecond = remaining;
        playBeep(frequency || 1000, 150);
        speak(remaining);
    }

    // 사운드 생성 (Web Audio API 사용)
    let audioContext;

    function initAudio() {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    function playBeep(frequency = 800, duration = 200) {
        if (!soundEnabled.checked) return;

        initAudio();

        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration / 1000);
    }

    // 시간 포맷팅 함수
    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;

        if (mins >= 60) {
            const hours = Math.floor(mins / 60);
            const remainingMins = mins % 60;
            return `${hours.toString().padStart(2, '0')}:${remainingMins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }

        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    // 모드 변경
    document.querySelectorAll('.mode-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            if (isRunning) {
                showToast('타이머가 실행 중입니다. 먼저 정지해주세요.');
                return;
            }

            document.querySelectorAll('.mode-btn').forEach(function(b) {
                b.classList.remove('active');
            });
            this.classList.add('active');

            currentMode = this.dataset.mode;
            resetTimer();
            updateSettingsDisplay();
        });
    });

    // 설정 패널 업데이트
    function updateSettingsDisplay() {
        document.querySelectorAll('.setting-group').forEach(function(el) {
            el.style.display = 'none';
        });
        document.getElementById(currentMode + 'Settings').style.display = 'block';

        // 라운드 정보 표시 여부
        if (currentMode === 'emom' || currentMode === 'tabata' || currentMode === 'custom') {
            roundInfo.style.display = 'block';
        } else {
            roundInfo.style.display = 'none';
        }

        // 라운드 카운터는 For Time 과 AMRAP 에서만 쓴다 (EMOM·TABATA·CUSTOM 은 라운드가 자동으로 넘어간다)
        renderLaps();

        // 타이머 라벨 업데이트
        updateTimerLabel();
    }

    // 타이머 라벨 업데이트
    function updateTimerLabel() {
        switch (currentMode) {
            case 'countdown':
                timerLabel.textContent = 'For Time';
                break;
            case 'amrap':
                timerLabel.textContent = 'AMRAP';
                break;
            case 'emom':
                timerLabel.textContent = `라운드 ${currentRound}`;
                break;
            case 'tabata':
                if (isWorkPhase) {
                    timerLabel.textContent = '운동';
                } else {
                    timerLabel.textContent = '휴식';
                }
                break;
            case 'custom':
                timerLabel.textContent = custom.segments[Math.max(0, customIndex) % custom.segments.length].name;
                break;
        }
    }

    // 시작 버튼
    startBtn.addEventListener('click', function() {
        if (isPaused) {
            resumeTimer();
        } else {
            startTimer();
        }
    });

    // 일시정지 버튼
    pauseBtn.addEventListener('click', function() {
        pauseTimer();
    });

    // 리셋 버튼
    resetBtn.addEventListener('click', function() {
        resetTimer();
    });

    // 타이머 시작
    function startTimer() {
        initAudio(); // 사용자 상호작용 후 오디오 컨텍스트 초기화

        if (prepTime > 0) {
            // 준비시간부터 시작
            startPrepPhase();
        } else {
            // 준비시간 없으면 바로 메인 타이머 시작
            startMainTimer();
        }

        isRunning = true;
        isPaused = false;
        lastResult = null;
        if (cardBtn) cardBtn.hidden = true;
        hideLogLink();
        keepAwake(true);

        startBtn.style.display = 'none';
        pauseBtn.style.display = '';

        var timerDisplayEl = document.querySelector('.timer-display');
        timerDisplayEl.classList.add('pulse');
        setTimeout(function() { timerDisplayEl.classList.remove('pulse'); }, 1000);
    }

    // 타이머 일시정지
    function pauseTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }

        isRunning = false;
        isPaused = true;
        keepAwake(false);
        // For Time 은 멈춘 시각이 곧 기록이다
        if (!isPrepPhase && currentMode === 'countdown' && elapsedTime >= 1000) {
            setResult(formatTime(Math.floor(elapsedTime / 1000)));
        }

        pauseBtn.style.display = 'none';
        startBtn.style.display = '';
        startBtn.textContent = '재시작';

        if (isPrepPhase) {
            timerLabel.textContent = '준비 일시정지';
        } else {
            timerLabel.textContent = '일시정지';
        }
    }

    // 타이머 재시작
    function resumeTimer() {
        if (isPrepPhase) {
            // 준비시간 재시작
            prepStartTime = Date.now() - (prepTime - parseInt(timeDisplay.textContent.split(':').pop())) * 1000;
            timerInterval = setInterval(updatePrepPhase, 100);
        } else {
            // 메인 타이머 재시작
            startTime = Date.now() - elapsedTime;

            switch (currentMode) {
                case 'countdown':
                    timerInterval = setInterval(updateForTime, 100);
                    break;
                case 'amrap':
                    timerInterval = setInterval(updateAmrap, 100);
                    break;
                case 'emom':
                    timerInterval = setInterval(updateEmom, 100);
                    break;
                case 'tabata':
                    timerInterval = setInterval(updateTabata, 100);
                    break;
                case 'custom':
                    timerInterval = setInterval(updateCustom, 100);
                    break;
            }
        }

        isRunning = true;
        isPaused = false;
        keepAwake(true);
        if (cardBtn) cardBtn.hidden = true;
        hideLogLink();

        startBtn.style.display = 'none';
        pauseBtn.style.display = '';

        updateTimerLabel();
    }

    // 타이머 리셋
    function resetTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }

        isRunning = false;
        isPaused = false;
        elapsedTime = 0;
        currentRound = 1;
        isWorkPhase = true;
        isPrepPhase = false; // 준비시간 플래그 리셋
        customIndex = -1;
        lastCountSecond = null;
        laps = [];
        renderLaps();
        lastResult = null;
        if (cardBtn) cardBtn.hidden = true;
        hideLogLink();
        keepAwake(false);

        startBtn.style.display = '';
        startBtn.textContent = '시작';
        pauseBtn.style.display = 'none';

        var timerDisplayEl = document.querySelector('.timer-display');
        timerDisplayEl.classList.remove('warning');
        timerDisplayEl.classList.remove('danger');

        // 초기 시간 설정
        switch (currentMode) {
            case 'countdown':
                timeDisplay.textContent = '00:00'; // For Time은 0부터 시작
                break;
            case 'amrap':
                const amrapMinutes = parseInt(document.getElementById('amrapMinutes').value);
                const amrapSeconds = parseInt(document.getElementById('amrapSeconds').value);
                const finalAmrapMinutes = isNaN(amrapMinutes) ? 15 : amrapMinutes;
                const finalAmrapSeconds = isNaN(amrapSeconds) ? 0 : amrapSeconds;
                totalTime = finalAmrapMinutes * 60 + finalAmrapSeconds;
                timeDisplay.textContent = formatTime(totalTime);
                break;
            case 'emom':
                const emomRounds = parseInt(document.getElementById('emomRounds').value);
                const emomWork = parseInt(document.getElementById('emomWork').value);

                totalRounds = isNaN(emomRounds) ? 10 : emomRounds;
                emomWorkTime = isNaN(emomWork) ? 40 : emomWork;
                intervalTime = 60; // EMOM은 항상 60초 간격
                timeDisplay.textContent = formatTime(emomWorkTime);
                currentRoundEl.textContent = '1';
                totalRoundsEl.textContent = totalRounds;
                break;
            case 'tabata':
                const tabataRounds = parseInt(document.getElementById('tabataRounds').value);
                const tabataWork = parseInt(document.getElementById('tabataWork').value);
                const tabataRest = parseInt(document.getElementById('tabataRest').value);

                totalRounds = isNaN(tabataRounds) ? 8 : tabataRounds;
                workTime = isNaN(tabataWork) ? 20 : tabataWork;
                restTime = isNaN(tabataRest) ? 10 : tabataRest;
                timeDisplay.textContent = formatTime(workTime);
                currentRoundEl.textContent = '1';
                totalRoundsEl.textContent = totalRounds;
                break;
            case 'custom':
                totalRounds = custom.rounds;
                timeDisplay.textContent = formatTime(custom.segments[0].seconds);
                currentRoundEl.textContent = '1';
                totalRoundsEl.textContent = totalRounds;
                break;
        }

        updateTimerLabel();
    }

    // For Time 모드 (스톱워치 + Time Cap)
    function startForTime() {
        const minutes = parseInt(document.getElementById('countdownMinutes').value);
        const seconds = parseInt(document.getElementById('countdownSeconds').value);
        // 값이 NaN이면 기본값 사용, 0은 유효한 값으로 처리
        const finalMinutes = isNaN(minutes) ? 15 : minutes;
        const finalSeconds = isNaN(seconds) ? 0 : seconds;
        totalTime = finalMinutes * 60 + finalSeconds; // Time Cap

        startTime = Date.now();
        timerInterval = setInterval(updateForTime, 100);
        timerLabel.textContent = 'For Time 진행 중';
    }

    function updateForTime() {
        elapsedTime = Date.now() - startTime;
        const currentSeconds = Math.floor(elapsedTime / 1000);

        timeDisplay.textContent = formatTime(currentSeconds);

        // Time Cap 체크
        if (totalTime > 0 && currentSeconds >= totalTime) {
            playBeep(1200, 500);
            finishTimer();
            return;
        }

        // 경고 효과 (For Time용 기준)
        const warningTime = Math.min(60, Math.floor(totalTime * 0.2)); // 전체의 20% 또는 60초
        const dangerTime = Math.min(30, Math.floor(totalTime * 0.1)); // 전체의 10% 또는 30초

        var timerDisplayEl = document.querySelector('.timer-display');
        if (totalTime > 0) {
            const remainingTime = totalTime - currentSeconds;

            if (remainingTime <= warningTime && remainingTime > dangerTime) {
                timerDisplayEl.classList.add('warning');
                timerDisplayEl.classList.remove('danger');
            } else if (remainingTime <= dangerTime && remainingTime > 0) {
                timerDisplayEl.classList.add('danger');
                timerDisplayEl.classList.remove('warning');
                // 마지막 3초 카운트다운
                if (remainingTime <= 3) {
                    countTick(remainingTime);
                }
            } else {
                timerDisplayEl.classList.remove('warning');
                timerDisplayEl.classList.remove('danger');
            }
        }
    }

    // AMRAP 모드
    function startAmrap() {
        const amrapMinutes = parseInt(document.getElementById('amrapMinutes').value);
        const amrapSeconds = parseInt(document.getElementById('amrapSeconds').value);
        const finalAmrapMinutes = isNaN(amrapMinutes) ? 15 : amrapMinutes;
        const finalAmrapSeconds = isNaN(amrapSeconds) ? 0 : amrapSeconds;
        totalTime = finalAmrapMinutes * 60 + finalAmrapSeconds;

        startTime = Date.now();
        timerInterval = setInterval(updateAmrap, 100);
        timerLabel.textContent = 'AMRAP 진행 중';
    }

    function updateAmrap() {
        elapsedTime = Date.now() - startTime;
        const remainingTime = Math.max(0, totalTime - Math.floor(elapsedTime / 1000));

        timeDisplay.textContent = formatTime(remainingTime);

        // 경고 효과 (AMRAP용 기준)
        const warningTime = Math.min(60, Math.floor(totalTime * 0.2)); // 전체의 20% 또는 60초
        const dangerTime = Math.min(30, Math.floor(totalTime * 0.1)); // 전체의 10% 또는 30초

        var timerDisplayEl = document.querySelector('.timer-display');
        if (remainingTime <= warningTime && remainingTime > dangerTime) {
            timerDisplayEl.classList.add('warning');
            timerDisplayEl.classList.remove('danger');
        } else if (remainingTime <= dangerTime && remainingTime > 0) {
            timerDisplayEl.classList.add('danger');
            timerDisplayEl.classList.remove('warning');
        } else {
            timerDisplayEl.classList.remove('warning');
            timerDisplayEl.classList.remove('danger');
        }

        // AMRAP 마지막 3초 카운트다운
        if (remainingTime <= 3 && remainingTime > 0) {
            countTick(remainingTime);
        }

        if (remainingTime === 0) {
            playBeep(1200, 500);
            finishTimer();
        }
    }

    // EMOM 모드
    function startEmom() {
        const emomRounds = parseInt(document.getElementById('emomRounds').value);
        const emomWork = parseInt(document.getElementById('emomWork').value);

        totalRounds = isNaN(emomRounds) ? 10 : emomRounds;
        emomWorkTime = isNaN(emomWork) ? 40 : emomWork;
        intervalTime = 60; // EMOM은 항상 60초 간격

        startTime = Date.now();
        timerInterval = setInterval(updateEmom, 100);
        timerLabel.textContent = `라운드 ${currentRound}`;
    }

    function updateEmom() {
        elapsedTime = Date.now() - startTime;
        const totalSeconds = Math.floor(elapsedTime / 1000);
        const currentRoundNumber = Math.floor(totalSeconds / emomWorkTime) + 1;
        const secondsInCurrentRound = totalSeconds % emomWorkTime;

        // 라운드 변경 체크
        if (currentRoundNumber !== currentRound) {
            currentRound = currentRoundNumber;
            isWorkPhase = true;
            playBeep(1000, 200); // 새 라운드 시작 알림
            currentRoundEl.textContent = currentRound;
            updateTimerLabel();

            if (currentRound > totalRounds) {
                finishTimer();
                return;
            }
        }

        // 각 라운드는 설정한 시간만큼 진행
        const remainingTime = emomWorkTime - secondsInCurrentRound;

        timeDisplay.textContent = formatTime(remainingTime);

        // 경고 효과 (EMOM용 기준)
        const warningTime = Math.min(10, Math.floor(emomWorkTime * 0.1)); // 전체의 10% 또는 10초
        const dangerTime = Math.min(5, Math.floor(emomWorkTime * 0.05)); // 전체의 5% 또는 5초

        var timerDisplayEl = document.querySelector('.timer-display');
        if (remainingTime <= warningTime && remainingTime > dangerTime) {
            timerDisplayEl.classList.add('warning');
            timerDisplayEl.classList.remove('danger');
        } else if (remainingTime <= dangerTime && remainingTime > 0) {
            timerDisplayEl.classList.add('danger');
            timerDisplayEl.classList.remove('warning');
        } else {
            timerDisplayEl.classList.remove('warning');
            timerDisplayEl.classList.remove('danger');
        }
    }

    // TABATA 모드
    function startTabata() {
        const tabataRounds = parseInt(document.getElementById('tabataRounds').value);
        const tabataWork = parseInt(document.getElementById('tabataWork').value);
        const tabataRest = parseInt(document.getElementById('tabataRest').value);

        totalRounds = isNaN(tabataRounds) ? 8 : tabataRounds;
        workTime = isNaN(tabataWork) ? 20 : tabataWork;
        restTime = isNaN(tabataRest) ? 10 : tabataRest;

        startTime = Date.now();
        timerInterval = setInterval(updateTabata, 100);
        updateTimerLabel();
    }

    function updateTabata() {
        elapsedTime = Date.now() - startTime;
        const totalSeconds = Math.floor(elapsedTime / 1000);
        const cycleTime = workTime + restTime; // 한 사이클 총 시간
        const cycleElapsed = totalSeconds % cycleTime;

        let remainingTime;
        let newWorkPhase;

        if (cycleElapsed < workTime) {
            // 운동 페이즈
            newWorkPhase = true;
            remainingTime = workTime - cycleElapsed;
        } else {
            // 휴식 페이즈
            newWorkPhase = false;
            remainingTime = cycleTime - cycleElapsed;
        }

        // 페이즈 변경 감지
        if (newWorkPhase !== isWorkPhase) {
            isWorkPhase = newWorkPhase;
            if (isWorkPhase) {
                // 휴식 -> 운동 (새 라운드 시작)
                const newRound = Math.floor(totalSeconds / cycleTime) + 1;
                if (newRound !== currentRound) {
                    currentRound = newRound;
                    playBeep(1000, 300);
                    currentRoundEl.textContent = currentRound;

                    if (currentRound > totalRounds) {
                        finishTimer();
                        return;
                    }
                }
            } else {
                // 운동 -> 휴식
                playBeep(600, 300);
            }
            updateTimerLabel();
        }

        timeDisplay.textContent = formatTime(remainingTime);

        // 경고 효과 (TABATA용 기준)
        const currentPhaseTime = isWorkPhase ? workTime : restTime;
        const warningTime = Math.min(5, Math.floor(currentPhaseTime * 0.1)); // 전체의 10% 또는 5초
        const dangerTime = Math.min(3, Math.floor(currentPhaseTime * 0.05)); // 전체의 5% 또는 3초

        var timerDisplayEl = document.querySelector('.timer-display');
        if (remainingTime <= warningTime && remainingTime > dangerTime) {
            timerDisplayEl.classList.add('warning');
            timerDisplayEl.classList.remove('danger');
        } else if (remainingTime <= dangerTime && remainingTime > 0) {
            timerDisplayEl.classList.add('danger');
            timerDisplayEl.classList.remove('warning');
        } else {
            timerDisplayEl.classList.remove('warning');
            timerDisplayEl.classList.remove('danger');
        }
    }

    // 커스텀 인터벌 모드
    function startCustom() {
        totalRounds = custom.rounds;
        customIndex = -1;
        startTime = Date.now();
        timerInterval = setInterval(updateCustom, 100);
        updateCustom();
    }

    function updateCustom() {
        elapsedTime = Date.now() - startTime;
        const totalSeconds = Math.floor(elapsedTime / 1000);
        const cycle = customCycle();
        if (totalSeconds >= cycle * custom.rounds) {
            finishTimer();
            return;
        }
        const round = Math.floor(totalSeconds / cycle);
        let within = totalSeconds - round * cycle;
        let segIndex = 0;
        while (within >= custom.segments[segIndex].seconds) {
            within -= custom.segments[segIndex].seconds;
            segIndex++;
        }
        const index = round * custom.segments.length + segIndex;
        const remainingTime = custom.segments[segIndex].seconds - within;

        // 구간이 바뀌면 알림음과 함께 이름을 불러 준다
        if (index !== customIndex) {
            const first = customIndex === -1;
            customIndex = index;
            lastCountSecond = null;
            currentRound = round + 1;
            currentRoundEl.textContent = currentRound;
            updateTimerLabel();
            if (!first) playBeep(segIndex === 0 ? 1000 : 700, 300);
            if (!first) speak(custom.segments[segIndex].name);
        }

        timeDisplay.textContent = formatTime(remainingTime);

        var timerDisplayEl = document.querySelector('.timer-display');
        timerDisplayEl.classList.toggle('danger', remainingTime <= 3);
        timerDisplayEl.classList.toggle('warning', remainingTime > 3 && remainingTime <= 5 && custom.segments[segIndex].seconds >= 20);
        if (remainingTime <= 3 && remainingTime > 0 && custom.segments[segIndex].seconds > 5) countTick(remainingTime);
    }

    // 이미지 카드에 쓸 기록
    function setResult(time) {
        var active = document.querySelector('.mode-btn.active');
        lastResult = { mode: active ? active.textContent.trim() : 'Timer', time: time, laps: laps.length };
        if (cardBtn && window.ShareCard) cardBtn.hidden = false;
        showLogLink();
    }

    function plannedSeconds() {
        switch (currentMode) {
            case 'amrap': return totalTime;
            case 'emom': return totalRounds * emomWorkTime;
            case 'tabata': return totalRounds * (workTime + restTime);
            case 'custom': return custom.rounds * customCycle();
            default: return Math.floor(elapsedTime / 1000);
        }
    }

    if (cardBtn) cardBtn.addEventListener('click', function () {
        if (!lastResult || !window.ShareCard) return;
        var rows = [[t('날짜'), new Date().toLocaleDateString()]];
        if (currentMode !== 'countdown' && currentMode !== 'amrap') rows.push([t('라운드'), String(totalRounds)]);
        else if (lastResult.laps) rows.push([t(currentMode === 'amrap' ? '라운드' : '랩'), String(lastResult.laps)]);
        ShareCard.open({ kicker: 'Timer', title: lastResult.mode, big: lastResult.time, sub: t('운동 완료'), rows: rows, file: '21-15-9-timer' });
    });

    // 타이머 완료
    function finishTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }

        isRunning = false;
        isPaused = false;

        startBtn.style.display = '';
        startBtn.textContent = '시작';
        pauseBtn.style.display = 'none';

        setResult(formatTime(plannedSeconds()));
        keepAwake(false);
        speak(t('완료'));

        timerLabel.textContent = '완료!';
        timeDisplay.textContent = '00:00';

        var timerDisplayEl = document.querySelector('.timer-display');
        timerDisplayEl.classList.remove('warning');
        timerDisplayEl.classList.remove('danger');

        // 완료 알림
        playBeep(1200, 1000);
        showToast('타이머가 완료되었습니다! 🎉');

        // 진동 (모바일)
        if ('vibrate' in navigator) {
            navigator.vibrate([500, 200, 500]);
        }
    }

    // 설정 값 변경 감지
    ['countdownMinutes', 'countdownSeconds'].forEach(function(id) {
        document.getElementById(id).addEventListener('input', function() {
            if (!isRunning && currentMode === 'countdown') {
                resetTimer();
            }
        });
    });

    ['amrapMinutes', 'amrapSeconds'].forEach(function(id) {
        document.getElementById(id).addEventListener('input', function() {
            if (!isRunning && currentMode === 'amrap') {
                resetTimer();
            }
        });
    });

    ['emomRounds', 'emomWork'].forEach(function(id) {
        document.getElementById(id).addEventListener('input', function() {
            if (!isRunning && currentMode === 'emom') {
                resetTimer();
            }
        });
    });

    ['tabataWork', 'tabataRest', 'tabataRounds'].forEach(function(id) {
        document.getElementById(id).addEventListener('input', function() {
            if (!isRunning && currentMode === 'tabata') {
                resetTimer();
            }
        });
    });

    // 키보드 단축키
    document.addEventListener('keydown', function(e) {
        // input 필드에 포커스가 있으면 키보드 단축키 무시
        if (e.target.matches && e.target.matches('input, textarea, select')) {
            return;
        }

        // 스페이스바: 시작/일시정지
        if (e.code === 'Space') {
            e.preventDefault();
            if (isRunning) {
                pauseTimer();
            } else {
                if (isPaused) {
                    resumeTimer();
                } else {
                    startTimer();
                }
            }
        }

        // R키: 리셋
        if (e.code === 'KeyR') {
            e.preventDefault();
            resetTimer();
        }

        // 1-4키: 모드 변경 (stopwatch 제거됨)
        if (e.code >= 'Digit1' && e.code <= 'Digit5') {
            e.preventDefault();
            const modeIndex = parseInt(e.code.slice(-1)) - 1;
            const modes = ['countdown', 'amrap', 'emom', 'tabata', 'custom'];
            if (modes[modeIndex]) {
                var modeBtn = document.querySelector('.mode-btn[data-mode="' + modes[modeIndex] + '"]');
                if (modeBtn) modeBtn.click();
            }
        }
    });

    // 페이지 가시성 변경 시 처리 (백그라운드에서도 정확한 시간 유지)
    document.addEventListener('visibilitychange', function() {
        // 화면 꺼짐 방지는 탭이 가려지면 풀리므로 돌아왔을 때 다시 건다
        if (!document.hidden && isRunning) keepAwake(true);
        if (!document.hidden && isRunning && !isPaused) {
            // 페이지가 다시 보일 때 시간 동기화
            const now = Date.now();
            const actualElapsed = now - startTime;

            // 시간 차이가 클 경우 동기화
            if (Math.abs(actualElapsed - elapsedTime) > 1000) {
                elapsedTime = actualElapsed;
            }
        }
    });

    // 준비시간 시작
    function startPrepPhase() {
        isPrepPhase = true;
        prepStartTime = Date.now();
        timerInterval = setInterval(updatePrepPhase, 100);
        timerLabel.textContent = '준비 중...';
    }

    // 준비시간 업데이트
    function updatePrepPhase() {
        const elapsedPrepTime = Math.floor((Date.now() - prepStartTime) / 1000);
        const remainingPrepTime = Math.max(0, prepTime - elapsedPrepTime);

        timeDisplay.textContent = formatTime(remainingPrepTime);

        // 마지막 3초 카운트다운
        if (remainingPrepTime <= 3 && remainingPrepTime > 0) {
            countTick(remainingPrepTime, 800);
            document.querySelector('.timer-display').classList.add('warning');
        }

        // 준비시간 종료
        if (remainingPrepTime === 0) {
            playBeep(1000, 500); // 시작 신호
            speak(t('시작'));
            lastCountSecond = null;
            clearInterval(timerInterval);
            isPrepPhase = false;
            var timerDisplayEl = document.querySelector('.timer-display');
            timerDisplayEl.classList.remove('warning');
            timerDisplayEl.classList.remove('danger');
            startMainTimer();
        }
    }

    // 메인 타이머 시작
    function startMainTimer() {
        switch (currentMode) {
            case 'countdown':
                startForTime();
                break;
            case 'amrap':
                startAmrap();
                break;
            case 'emom':
                startEmom();
                break;
            case 'tabata':
                startTabata();
                break;
            case 'custom':
                startCustom();
                break;
        }
    }

    // ---------- 커스텀 인터벌 설정 화면 ----------
    var customList = document.getElementById('customSegments');
    var customRoundsInput = document.getElementById('customRounds');
    var customTotal = document.getElementById('customTotal');

    function escapeAttr(text) {
        return String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    }

    function renderCustom() {
        if (!customList) return;
        customList.innerHTML = custom.segments.map(function (seg, i) {
            return '<div class="custom-row" data-index="' + i + '">' +
                '<input type="text" class="custom-name" maxlength="20" value="' + escapeAttr(seg.name) + '" aria-label="' + t('구간 이름') + '">' +
                '<input type="number" class="custom-seconds" min="1" max="3600" value="' + seg.seconds + '" aria-label="' + t('초') + '">' +
                '<span class="custom-unit">' + t('초') + '</span>' +
                '<button type="button" class="custom-remove" aria-label="' + t('구간 삭제') + '"' + (custom.segments.length < 2 ? ' disabled' : '') + '>×</button></div>';
        }).join('');
        customRoundsInput.value = custom.rounds;
        updateCustomTotal();
    }

    function updateCustomTotal() {
        if (customTotal) customTotal.textContent = formatTime(custom.rounds * customCycle());
    }

    function customChanged() {
        saveCustom();
        updateCustomTotal();
        if (!isRunning && !isPaused && currentMode === 'custom') resetTimer();
    }

    if (customList) {
        customList.addEventListener('input', function (e) {
            var row = e.target.closest('.custom-row');
            if (!row) return;
            var seg = custom.segments[Number(row.getAttribute('data-index'))];
            if (e.target.classList.contains('custom-name')) seg.name = e.target.value.trim() || t('구간');
            else seg.seconds = Math.max(1, Math.min(3600, parseInt(e.target.value, 10) || 1));
            customChanged();
        });
        customList.addEventListener('click', function (e) {
            var remove = e.target.closest('.custom-remove');
            if (!remove || custom.segments.length < 2 || isRunning) return;
            custom.segments.splice(Number(remove.closest('.custom-row').getAttribute('data-index')), 1);
            renderCustom();
            customChanged();
        });
        document.getElementById('customAdd').addEventListener('click', function () {
            if (isRunning || custom.segments.length >= 12) return;
            custom.segments.push({ name: t('구간') + ' ' + (custom.segments.length + 1), seconds: 30 });
            renderCustom();
            customChanged();
        });
        customRoundsInput.addEventListener('input', function () {
            custom.rounds = Math.max(1, Math.min(99, parseInt(customRoundsInput.value, 10) || 1));
            customChanged();
        });
        renderCustom();
    }

    // 초기화
    updateSettingsDisplay();
    resetTimer();

    // ---------- 다른 페이지에서 넘겨받은 설정 ----------
    // /timer/?mode=amrap&min=20&name=Cindy  (워크아웃 페이지의 "타이머로 시작")
    var params = new URLSearchParams(location.search);
    var wodName = (params.get('name') || '').slice(0, 60);
    var wantedMode = params.get('mode');
    if (wantedMode) {
        var wantedBtn = document.querySelector('.mode-btn[data-mode="' + wantedMode.replace(/[^a-z]/g, '') + '"]');
        if (wantedBtn) wantedBtn.click();
        var minutes = parseInt(params.get('min'), 10);
        if (minutes > 0 && minutes <= 60) {
            var target = { countdown: 'countdown', amrap: 'amrap' }[currentMode];
            if (target) {
                document.getElementById(target + 'Minutes').value = minutes;
                document.getElementById(target + 'Seconds').value = 0;
                resetTimer();
            }
        }
    }
    var wodEl = document.getElementById('timerWod');
    if (wodEl && wodName) {
        wodEl.textContent = wodName;
        wodEl.hidden = false;
    }

    // ---------- 워크아웃 내용을 타이머 옆에 보여 준다 ----------
    // ?wod=<주소> 면 /wod/<주소>/ 페이지에서 본문을 읽어 오고, ?wod=session 이면 Random WOD 가 맡겨 둔 내용을 쓴다.
    function showWorkout(text, rx) {
        var panel = document.getElementById('timerWorkout');
        var lines = String(text || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean).slice(0, 40);
        if (!panel || !lines.length) return;
        var list = document.getElementById('twLines');
        list.innerHTML = '';
        lines.forEach(function (line) {
            var item = document.createElement('li');
            // "For time:", "3 rounds of:" 같은 줄은 소제목, 그 밖은 누르면 완료 표시가 되는 동작 줄
            if (/:$/.test(line) || /^(for time|amrap|then|rest|time cap)/i.test(line)) {
                item.className = 'tw-title';
                item.textContent = line;
            } else {
                var btn = document.createElement('button');
                btn.type = 'button';
                var qty = line.match(/^(\d[\d,.\-–/]*(?:\s?(?:m|ft|cal|lb|kg))?)\s+(.*)$/i);
                if (qty) {
                    var num = document.createElement('b');
                    num.textContent = qty[1];
                    btn.appendChild(num);
                    btn.appendChild(document.createTextNode(' ' + qty[2]));
                } else {
                    btn.textContent = line;
                }
                item.appendChild(btn);
            }
            list.appendChild(item);
        });
        // 맨몸 워크아웃은 Rx 가 "♂ — ♀ —" 로 비어 있다. 숫자가 있을 때만 보여 준다.
        document.getElementById('twRx').textContent = /\d/.test(rx || '') ? rx : '';
        panel.hidden = false;
        document.querySelector('.timer-display').classList.add('has-workout');
    }

    var workoutPanel = document.getElementById('timerWorkout');
    if (workoutPanel) {
        // 동작 줄을 누르면 끝낸 표시 (라운드를 세는 용도). 리셋하면 지운다.
        workoutPanel.addEventListener('click', function (e) {
            var btn = e.target.closest('.tw-lines button');
            if (btn) btn.parentNode.classList.toggle('is-done');
        });
        resetBtn.addEventListener('click', function () {
            workoutPanel.querySelectorAll('.is-done').forEach(function (li) { li.classList.remove('is-done'); });
        });
    }

    var wodSlug = params.get('wod') || '';
    if (wodSlug === 'session') {
        try {
            var kept = JSON.parse(sessionStorage.getItem('timer-wod'));
            if (kept && kept.text) showWorkout(kept.text, '');
        } catch (e) { /* 맡겨 둔 내용이 없으면 이름만 보여 준다 */ }
    } else if (/^[a-z0-9-]+$/.test(wodSlug)) {
        fetch('/wod/' + wodSlug + '/').then(function (res) { return res.ok ? res.text() : ''; }).then(function (html) {
            if (!html) return;
            var doc = new DOMParser().parseFromString(html, 'text/html');
            var body = doc.querySelector('.wod-text');
            if (!body) return;
            // <br> 과 문단을 줄바꿈으로 바꿔 글자만 꺼낸다
            body.querySelectorAll('br').forEach(function (br) { br.replaceWith('\n'); });
            var text = [].map.call(body.querySelectorAll('p'), function (p) { return p.textContent; }).join('\n');
            var rx = doc.querySelector('.wod-rx span');
            showWorkout(text, rx ? rx.textContent.trim() : '');
        }).catch(function () { /* 오프라인이면 이름만 보여 준다 */ });
    }

    // ---------- 라운드 카운터와 랩 ----------
    // AMRAP: 한 라운드를 끝낼 때마다 눌러 센다. For Time: 누른 시각이 구간 기록으로 남는다.
    // 버튼, 시계 숫자 탭, L 키 어느 것으로도 된다.
    var lapWrap = document.getElementById('lapWrap');
    var lapCount = document.getElementById('lapCount');
    var lapList = document.getElementById('lapList');
    var lapBtn = document.getElementById('lapBtn');
    var lapUnit = document.getElementById('lapUnit');

    renderLaps = function () {
        if (!lapWrap) return;
        var on = currentMode === 'countdown' || currentMode === 'amrap';
        lapWrap.hidden = !on;
        if (!on) return;
        var isAmrap = currentMode === 'amrap';
        lapUnit.textContent = isAmrap ? '라운드' : '랩';
        lapBtn.textContent = isAmrap ? '라운드 +1' : '랩 기록';
        lapCount.textContent = laps.length;
        // 최근 것부터 6줄: 번호, 누른 시각, 앞 기록과의 간격
        lapList.innerHTML = laps.map(function (sec, i) {
            var split = sec - (i ? laps[i - 1] : 0);
            return '<li><span class="lap-no">' + (isAmrap ? 'R' : 'L') + (i + 1) + '</span><span class="lap-at">' + formatTime(sec) + '</span><span class="lap-split">+' + formatTime(split) + '</span></li>';
        }).reverse().slice(0, 6).join('');
    };

    function addLap() {
        if (currentMode !== 'countdown' && currentMode !== 'amrap') return;
        if (!isRunning || isPrepPhase) return;
        laps.push(Math.floor(elapsedTime / 1000));
        renderLaps();
        playBeep(900, 70);
        if (window.haptic) window.haptic(15);
        lapCount.classList.remove('bump');
        void lapCount.offsetWidth;
        lapCount.classList.add('bump');
    }

    if (lapBtn) lapBtn.addEventListener('click', addLap);
    timeDisplay.addEventListener('click', addLap);
    document.addEventListener('keydown', function (e) {
        if (e.code === 'KeyL' && !(e.target.matches && e.target.matches('input, textarea, select'))) addLap();
    });
    renderLaps();

    // 끝난(또는 멈춘) 기록을 운동 일지로 넘긴다
    var logLink = document.getElementById('timerLog');
    showLogLink = function () {
        if (!logLink || !lastResult) return;
        var title = wodName || lastResult.mode;
        // For Time 은 시간이 기록, AMRAP 은 센 라운드 수가 기록이다. 나머지는 일지에서 직접 적는다.
        var result = currentMode === 'countdown' ? lastResult.time : (currentMode === 'amrap' && lastResult.laps ? lastResult.laps + 'R' : '');
        var url = '/log/?t=' + encodeURIComponent(title) + (result ? '&r=' + encodeURIComponent(result) : '');
        logLink.href = window.I18N && I18N.url ? I18N.url(url) : url;
        logLink.hidden = false;
    };
    hideLogLink = function () { if (logLink) logLink.hidden = true; };
});