# 21-15-9 | CrossFit & 웨이트리프팅 계산기

**Fran부터 1RM까지** - CrossFit의 가장 유명한 벤치마크 워크아웃 "Fran"의 rep scheme에서 영감을 받은 종합 트레이닝 도구입니다. 웨이트리프팅 동작 간의 상관관계를 계산하고, NSCA 공식을 기반으로 1RM을 추정하며, 오픈 워크아웃 아카이브부터 히어로 WOD, 역도 세계 기록, 크로스핏 타이머까지 CrossFit 박스와 웨이트룸에서 필요한 모든 도구를 제공합니다.

🌐 **Live Site**: [21-15-9.com](https://21-15-9.com)

## 주요 기능

### 🏋️‍♂️ 웨이트리프팅 동작 상관관계
- 백 스쿼트 기준 상관관계 (스내치 60~65%, 클린 앤 저크 80~85%, 프론트 스쿼트 85~93%)
- 클린 앤 저크 기준 상관관계 (프론트 스쿼트 85~90%, 스내치 80~85%)
- CrossFit 특화 동작 간 상관관계 (파워 클린→클린, 파워 스내치→스내치, 푸시 프레스→저크)
- 클린, 저크, 데드리프트, 푸시 프레스 등 8개 동작 지원
- 입력 즉시 모든 연관 동작의 수행 가능 범위 자동 계산
- KG/LB 실시간 단위 변환 및 변환 무게 동시 표시

### 📊 NSCA 기반 1RM 최대중량
- 스쿼트, 벤치프레스, 데드리프트의 1RM부터 10RM까지 추정
- NSCA(National Strength and Conditioning Association) 공식 기반 정확한 계산
- 반복 횟수(1~10회)와 무게 입력으로 모든 RM 값 자동 산출
- 입력한 반복 횟수에 해당하는 RM 결과 강조 표시
- KG/LB 단위 변환 지원 및 변환 무게 동시 표시

### ⚖️ LB / KG Converter
- 파운드(LB)와 킬로그램(KG) 간 실시간 무게 단위 변환
- 소수점 둘째 자리까지 정밀한 변환 결과 제공

### 🔩 Plate Calculator
- 올림픽 규격 바벨 플레이트 조합 시각화
- 목표 무게에 필요한 플레이트 조합 자동 계산
- KG/LB 바벨 규격 모두 지원

### 🏆 CrossFit Open 워크아웃 아카이브
- 2011년부터 2026년까지 모든 CrossFit Open 워크아웃 완전 수록
- 연도별 드롭다운 필터링으로 원하는 연도 워크아웃만 보기
- 모든 워크아웃의 남녀별 중량 및 박스 높이 정확하게 구분
- AMRAP, For Time, For Load 등 워크아웃 타입 명확한 분류
- 각 워크아웃의 정확한 Time Cap 정보 표기
- 카드 클릭으로 워크아웃 내용 클립보드 복사

### 🧑‍🚒 Hero & Tribute Workouts
- 254개 크로스핏 히어로 & 트리뷰트 워크아웃 전체 아카이브
- 워크아웃 이름 또는 운동 동작으로 실시간 검색
- 각 워크아웃의 헌정 대상(Tribute) 및 배경 스토리 토글 표시
- RX 기준 무게 및 동작 표기
- 더블 클릭으로 워크아웃 내용 클립보드 복사

### 🥇 Weightlifting Record
- 대한역도연맹 한국기록 (일반 / 주니어 / 학생 / 중학생, 남녀 체급별)
- IWF 세계기록 (남녀 체급별, 2026년 체급 개편 이후)
- 동호인기록 (대한역도연맹 주최대회 기준)
- 인상, 용상, 합계별 기록·선수·소속·수립대회·수립일
- 데이터: `weightlifting-record/records-data.js` (연맹 자료실 기록표 PDF 기준, 갱신 시 이 파일 수정)

### 🏅 동호인 랭킹
- Weightlifting Records 의 "동호인 랭킹" 탭: 대한역도연맹 주최대회 기록 기준 체급별 합계 순위 (2026년 남녀 8체급, 319명)
- 이름·소속 검색, "내 합계"를 넣으면 그 체급에서 몇 위인지 표시, 실제 계체 체중 기준 Sinclair
- 데이터 갱신: 연맹의 체급별 엑셀(.xls)을 받아 `npm install --no-save xlsx` 후 `node tools/import-amateur-ranking.js "<남자 폴더>" "<여자 폴더>"` → `weightlifting-record/ranking-data.js`

### ⏱️ Timer
- For Time, AMRAP, EMOM, TABATA와 구간을 직접 짜는 CUSTOM 인터벌 모드 지원
- 음성 카운트(3-2-1, 구간 이름 읽기), 실행 중 화면 꺼짐 방지, 완료 기록 이미지 카드
- 시작 전 10초 준비시간(Countdown) 기능
- 경고 색상 변화 및 비프음으로 시간 알림
- 키보드 단축키: 스페이스바(시작/일시정지), R키(리셋), 1~5키(모드 변경)
- 모바일 가로 모드에서 전체 화면 타이머 경험
- 라운드 카운터·랩(For Time, AMRAP), 워크아웃 내용 패널, 체육관 화면 모드(`/timer/?tv=1`, TV·큰 모니터용)
- 백그라운드 탭 전환 시에도 정확한 시간 동기화

### 💪 The Girls — CrossFit Benchmark WODs
- Fran, Grace, Diane 등 16개 벤치마크 WOD 수록
- 레벨별 목표 시간 가이드 (Beginner / Intermediate / Advanced / Elite)
- 남녀별 레벨 기준 분리
- 개인 기록(PR) 입력 및 localStorage 저장
- 현재 레벨 자동 판별 및 시각화

### 📊 Open Percentile
- 크로스핏 오픈 점수 입력 → 참가자 중 상위 몇%인지 계산
- 범위: 한국 / 전 세계, RX / Scaled, 개인(남·여)과 연령 디비전(14-15 ~ 70+)
- 데이터: `tools/fetch-open-data.js`가 리더보드에서 고르게 뽑은 표본 (`open-percentile/data/<연도>/<이벤트>/<지역>_<디비전>.json`)
- 시즌 중에는 GitHub Actions(`.github/workflows/open-data.yml`)가 매일 자동 갱신, 새 연도는 화면에 자동으로 추가
- 2024~2026 오픈 지원
- 완료(시간) / 타임캡(렙수) 입력 모드
- 샘플링 기반 순위 추정 및 퍼센타일 바 시각화

### 🚣 Erg Calculator
- 로잉, 스키에르그, 어썰트바이크 페이스 & 칼로리 계산기
- 거리/칼로리 ↔ 페이스/칼로리레이트 양방향 변환
- Concept2 공식 기반 체중 보정 칼로리 표시
- 장비별 독립 패널 및 실시간 계산

### 📝 Benchmark Stats
- CrossFit Games 선수 프로필 기준 벤치마크 개인 기록 관리
- Strength / Rep Max / Gymnastics / Cardio / WOD 카테고리 및 검색
- 기록 localStorage 저장 및 공유

### 🔍 Search WOD
- 동작, 장비별 크로스핏 워크아웃 검색
- 필터 조합으로 원하는 WOD 찾기

### 🧮 Sinclair Calculator
- 역도 Sinclair 점수 (2025~2028 계수)와 체급별 세계기록 기준 Robi 점수
- 기록표의 합계 줄에도 Sinclair 참고 점수 표시 (체급 상한 체중 기준)
- 계산식은 `js/lifting-points.js`

### 📐 Percent Table
- 1RM 기준 50~100% 훈련 무게표, RPE 표(RTS), Prilepin 표

### 🏃 WOD Pace / HYROX Pace
- WOD Pace: For Time 목표 시간과 렙 구성으로 세트별 통과 시간, AMRAP 목표 라운드로 라운드당 시간
- HYROX Pace: 목표 완주 시간과 스테이션 예상 시간으로 필요한 러닝 페이스와 16개 구간 통과 시간

### 🆕 새 오픈 워크아웃이 발표되면 (예: 27.1)
1. `crossfit-wod/index.html` 에 그 해의 `.workout-year` 묶음과 `.workout-card` 를 추가 (기존 카드를 복사해 내용만 교체)
2. `node tools/bump-version.js` 실행 → 개별 페이지(`/wod/open-27-1/`), 통계, Open Percentile 의 이벤트 설명(`open-percentile/data/events.json`)이 함께 갱신됨
3. 리더보드 데이터는 GitHub Actions 가 매일 받아 오고, Open Percentile 의 연도 버튼은 데이터가 생기면 자동으로 추가됨
- 이벤트 설명을 더 다듬고 싶으면 `open-percentile/percentile.js` 의 `EVENTS` 에 직접 적은 것이 우선 적용됨

### 📅 2027 시즌 일정
- Open Workouts 상단에 오픈 등록·발표·제출 마감·쿼터파이널·게임즈 일정과 다음 일정까지 남은 날짜
- 일정은 `crossfit-wod/open.js`의 `SEASON` 배열 (UTC 시각, 기기 시간대로 표시)

### 📈 My PR 기록 추이와 백업
- 값을 고칠 때마다 날짜와 함께 쌓아 그래프와 목록으로 표시
- 내보내기/가져오기로 기기에 저장된 기록 전체를 JSON 파일로 옮김
- "다른 기기로 옮기기": 기록을 압축해 링크(#t=...)와 QR 코드에 담음. 서버를 거치지 않음 (`js/transfer.js`, QR 생성은 `js/vendor/qrcode.js` MIT)

### 👤 My Page (기록 관리)
- `/my/`: 기기에 저장된 기록을 항목별 개수·용량으로 보여 주고, 마지막 백업 시각과 그 뒤 변경 여부를 표시
- 파일 내보내기·공유, 파일 가져오기(합치기/바꾸기 선택), QR·링크로 기기 간 옮기기, 전체 삭제
- 저장 보호(`navigator.storage.persist`) 요청, iOS Safari 홈 화면 추가 안내
- 기록이 바뀐 뒤 오래 백업하지 않으면 기록 페이지 아래에 알림 띠 표시
- 데이터 처리는 `js/transfer.js`(SiteData) 한 곳. 백업 대상 키를 늘릴 때는 그 파일의 `ITEMS`만 수정 (계산기 입력값·커스텀 타이머 설정은 기록이 아니라 대상에서 제외)
- 로그인 동기화를 붙일 때도 이 페이지와 SiteData 를 기준으로 확장

### 📄 워크아웃 개별 페이지 (`/wod/<이름>/`)
- Hero WOD 254개, The Girls 16개, 역대 Open 71개를 워크아웃마다 한 장씩 생성 (예: `/wod/murph/`, `/wod/fran/`, `/wod/open-26-1/`), 전체 목록은 `/wod/`
- 워크아웃 내용, Rx, 헌정 이야기 또는 레벨별 목표, "타이머로 시작 · 운동 일지에 기록 · My PR에 기록" 버튼
- `node tools/build-wods.js` 가 기존 페이지의 데이터(hero_data.js, the-girls.js, crossfit-wod/index.html)를 읽어 만듦. `/wod` 폴더와 `js/wod-links.js` 는 결과물이라 직접 고치지 않음 (`build-pages.js` 가 먼저 실행)
- Hero·The Girls·Open 목록의 워크아웃 이름이 개별 페이지로 연결됨

### 🧩 동작별 페이지 (`/movement/<동작>/`)
- 쓰러스터, 풀업 등 36개 동작마다 그 동작이 들어간 The Girls · Open · Hero 워크아웃 목록과 함께 자주 나오는 동작
- 판별 규칙과 4개 언어 이름은 `tools/wod-movements.js`. 워크아웃 페이지에는 들어간 동작 링크가 붙음

### 📝 워크아웃 설명과 내 기록
- 대표 워크아웃 18개(The Girls 16개, Murph, DT)에 운영 팁과 스케일 방법: `tools/wod-notes.js` (4개 언어). 항목을 추가하면 해당 페이지에 자동으로 표시
- 워크아웃 페이지의 "내 기록": 일지·My PR 에 남긴 기록 표시와 바로 입력, 즐겨찾기(`fav-wods`), Rx 무게가 내 1RM 의 몇 %인지 안내 (`js/wod-page.js`)
- 공유 미리보기 이미지: `node tools/build-og.mjs` 가 워크아웃마다 1200×630 이미지를 `assets/og/` 에 생성 (배포 때 자동 실행, 저장소에는 넣지 않음)

### 📆 Weekly Plan (`/plan/`)
- 요일별 운동 계획, 완료 표시 시 그 날짜의 운동 일지에 기록, 지난주 복사, 워크아웃 페이지·타이머 연결 (`week-plan`)

### ⚙️ 공통 설정
- My Page 의 "기본 설정"에서 단위·성별·체중을 정하면 1RM · Lift Ratio · 플레이트 · 워밍업 · Sinclair · Erg · Benchmark WODs · Open Percentile 이 그 값으로 시작 (`site-prefs`, `js/fx.js` 의 `applyPrefs`)

### 🗓️ Workout Log
- 날짜별 운동 일지(이름, 결과, RX/Scaled, 메모), 월 달력, 1년 잔디 그래프, 연속 기록
- 검색(이름·메모·결과), 검색 결과가 한 가지 운동이면 기록 추이 그래프, 최근 12주 주간 추이
- 기기 저장(`workout-log`), 백업·옮기기 대상에 포함

### 🔥 Warm-up Calculator
- 목표 중량까지의 워밍업 세트별 중량·반복 수와 한쪽 플레이트 조합 (kg/lb, 짧게·표준·길게)

### 🖼️ 이미지 카드
- 1RM, Sinclair, Open Percentile, 타이머, 운동 일지 결과를 PNG 카드로 저장·공유 (`js/share-card.js`)
- 정사각형(1080×1080)과 스토리(1080×1920) 두 가지 크기

### 🎲 Random WOD
- 랜덤 크로스핏 워크아웃 생성기

### 💾 데이터 관리
- 계산 결과 로컬 스토리지 저장 및 불러오기
- 결과 공유 및 클립보드 복사 기능
- 웨이트리프팅과 1RM 데이터 독립적 저장/관리

### 🌗 라이트 / 다크 모드
- 헤더의 버튼으로 전환, 선택은 기기에 저장 (처음에는 시스템 설정을 따름)
- 색은 `css/common.css`의 변수로 관리: `:root`가 다크 기본값, `:root[data-theme="light"]`가 라이트 값
- 새 스타일을 쓸 때는 색을 직접 적지 말고 변수 사용 (글자 강조는 `--accent-text`, 채움은 `--accent-primary`)

### 🔤 글꼴과 색 기준
- games.crossfit.com 의 구성을 기준으로 맞춤: 압축 대문자 제목, 순검정/따뜻한 흰색 바탕, 라임 포인트, 항상 검은 헤더
- 제목·메뉴·큰 숫자: Barlow Condensed (기준 사이트의 상용 글꼴 PF DIN 대신 쓰는 오픈 라이선스 글꼴), 작은 라벨: Roboto Mono, 본문: Pretendard
- 글꼴 파일은 `assets/fonts/`에 자체 호스팅 (SIL Open Font License)

### 🌐 다국어 (한국어 · English · 日本語 · 中文)
- 주소로 언어를 나눔: `/timer/`(한국어), `/en/timer/`, `/ja/timer/`, `/zh/timer/`. 검색 엔진이 언어별로 색인하도록 `hreflang`과 사이트맵을 함께 생성
- `/en`, `/ja`, `/zh` 폴더는 `node tools/build-pages.js`가 만드는 결과물이라 직접 고치지 않음 (`bump-version.js`가 끝에 자동 실행)
- 헤더의 언어 버튼으로 전환, 선택은 기기에 저장. 언어를 고른 사람이 한국어 주소로 오면 고른 언어 주소로 이동
- 다른 언어권 브라우저로 한국어 주소에 처음 오면 번역본을 권하는 띠만 보여 줌 (자동 이동 없음)
- 번역 방식: 한글 원문을 사전의 키로 사용 (마크업에 표시를 달지 않음). 빌드 때 정적으로 번역하고, 스크립트가 나중에 그리는 문구는 `js/i18n.js`가 브라우저에서 번역
- 번역 원본은 `i18n/strings.js` 한 파일 (한국어 원문, 영어, 일본어, 중국어 간체 4칸)
- 문구를 추가·수정했다면: `i18n/strings.js`에 줄을 추가하고 `node tools/build-i18n.js` 실행
- 빠진 번역 찾기: 다른 언어로 바꾼 뒤 브라우저 콘솔에서 `I18N.misses()`
- 번역하지 않는 것: 한국기록의 선수 이름·소속, 워크아웃 본문(원래 영어)

### 📱 PWA (Progressive Web App)
- 앱 설치 프롬프트 지원
- Service Worker 기반 오프라인 캐싱
- 오프라인/온라인 상태 감지 및 알림

### 📊 사용 통계
- Google Analytics 이벤트로 어떤 도구가 쓰이는지 기록 (`js/fx.js` 의 `TRACKED` 표와 `window.track()`)
- 보내는 것: 페이지 이름, 언어, 누른 버튼의 종류(예: `timer_start`, `tool_use`, `card_open`, `backup_export`). 입력한 값이나 기록 내용은 보내지 않음
- 스크립트 오류도 `js_error` 이벤트로 수집 (우리 사이트 파일에서 난 오류만, 페이지당 최대 3건)
- GA4 의 "이벤트" 보고서에서 확인. 버튼을 새로 추가하면 `TRACKED` 에 한 줄 추가

### 🔄 새 버전 반영 (캐시)
- HTML 은 서비스 워커가 항상 서버에 새로 확인 (GitHub Pages 의 10분 캐시를 건너뜀), 오프라인일 때만 저장본 사용
- CSS/JS 는 `?v=<배포 시각>` 까지 같은 저장본만 사용 → 새 HTML 에는 항상 새 CSS/JS 가 붙음
- 열어 둔 채 배포가 일어난 페이지는 새 워커의 `BUILD` 값과 자기 `?v=` 를 비교해, 한가하면 자동으로 다시 열고 타이머 실행·입력 중이면 "새 버전 업데이트" 버튼을 남겨 둠
- 그래서 배포 전에 `node tools/bump-version.js` 를 반드시 실행 (`?v=`, `CACHE_NAME`, `BUILD` 를 함께 갱신)

### 🚫 404 페이지
- CrossFit 테마 디자인으로 브랜드 일관성 유지
- 메인 페이지 및 인기 페이지 바로가기 제공

### 🏠 랜딩 페이지
- 스크롤에 맞춰 장면이 바뀌는 스크롤텔링 구성 (히어로 → 선언문 → 4개 챕터 → 미니 데모 → 가로 갤러리 → 전체 도구)
- `js/landing.js`가 구간별 진행률을 CSS 변수 `--p`로 넣고, `css/index.css`가 그 값으로 움직임을 계산 (외부 라이브러리 없음)
- "움직임 줄이기" 설정에서는 고정 연출 없이 정적 화면으로 표시
- 사진 출처와 라이선스: `img/landing/CREDITS.md`
- 히어로 HUD(격자·스캔 라인·계기 표시)와 별자리 배경, WebGL 3D 바벨(`js/barbell3d.js`, WebGL 불가 시 CSS 바벨로 대체)

### ✨ 화면 연출
- 공통(`js/fx.js`): 결과 숫자 굴림, 카드 마우스 스포트라이트, 제목 스크램블, 명령 팔레트(`Ctrl/⌘ + K` 또는 `/`), 진동(`window.haptic`)
- 페이지 전환: CSS View Transitions (`@view-transition`, 지원 브라우저만)
- 타이머(`timer/timer-fx.js`): 자릿수 굴림, 진행 막대, 전체 화면, 마지막 구간 화면 테두리 맥박
- Open Percentile(`open-percentile/percentile-fx.js`): 분포 곡선 위 내 위치, 결과 이미지 카드 저장·공유
- Open Workouts 통계: 동작 × 연도 히트맵
- "움직임 줄이기" 설정에서는 모든 연출이 꺼짐

## 기술 스택

- HTML5
- CSS3 (반응형 디자인)
- JavaScript (ES6+)
- Google Analytics 4, Google AdSense
- PWA (Service Worker)

## 설치 및 실행

1. 저장소 클론
```bash
git clone https://github.com/khjzzm/21159.git
```

2. 로컬 웹 서버 실행 (절대 경로를 사용하므로 `index.html`을 직접 열면 동작하지 않습니다)
```bash
npx serve .
# 또는
python -m http.server 8000
```

## 배포

GitHub Pages로 배포합니다.

**배포 방식: GitHub Actions**
- `main` 에 푸시하면 `.github/workflows/deploy.yml` 이 빌드 → 자동 점검 → 배포. 점검이 실패하면 배포하지 않음
- 저장소에는 원본만 둠. 번역본(`/en /ja /zh`), 워크아웃·동작 페이지(`/wod`, `/movement`), 공유 이미지(`assets/og`), 번역 사전(`i18n/en.js` 등), `js/wod-links.js`, `events.json` 은 빌드 결과물이라 `.gitignore` 대상
- 캐시 버전(`?v=`, `BUILD`)은 배포할 때 자동으로 찍힘. 푸시 전에 `bump-version.js` 를 돌릴 필요 없음 (사람이 읽는 `VERSION` 을 올리고 싶을 때만 실행)
- 로컬에서 보기: `node tools/build-i18n.js && node tools/build-pages.js` 로 결과물을 만든 뒤 정적 서버로 열기
- 푸시 전 점검: `node tools/smoke-test.mjs` (결과물이 없으면 알아서 만듦)
- 되돌리기: Settings → Pages → Source 를 "Deploy from a branch" 로 바꾸면 브랜치 배포로 돌아가지만, 그때는 결과물을 다시 커밋해야 함

```bash
node tools/bump-version.js          # HTML의 ?v= 와 sw.js CACHE_NAME(patch) 갱신
node tools/bump-version.js minor    # minor 버전 증가
node tools/bump-version.js --check  # sw.js 프리캐시 누락만 검사
```

- 푸시 전 자동 점검: `node tools/smoke-test.mjs` (페이지를 헤드리스 브라우저로 열어 탭·계산·저장·메뉴 등 핵심 동작 확인, 인자로 이름 일부를 주면 그 항목만). 기능을 추가하면 이 파일의 `CHECKS` 에 한 줄 추가. 푸시하면 GitHub Actions(`smoke.yml`)도 같은 점검을 돌림
- 메뉴 항목 추가/변경: `js/nav.js`의 `MENU` 한 곳만 수정 (헤더 메가메뉴와 모바일 사이드바에 함께 반영)
- 새 페이지 추가 시: `sw.js` 프리캐시 목록, `llms.txt`, `manifest.json`도 함께 갱신. `sitemap.xml` 은 빌드 때 자동 생성(수정일은 그 페이지 원본의 마지막 커밋 날짜)이라 손댈 필요 없음
- OG 이미지/아이콘 PNG는 `assets/`의 SVG 원본을 래스터화한 것 (SVG 수정 시 PNG도 다시 생성)
- 오픈 퍼센타일 데이터 갱신: `node tools/fetch-open-data.js [연도] [--events=1,2] [--resume]` (API 속도 제한 때문에 천천히 받음, 연도당 20분 안팎)
- 번역본만 다시 만들기: `node tools/build-pages.js` (`--misses`로 사전에 없는 문구 확인)
- 저사양 기기·데이터 절약 모드에서는 3D 바벨·배경 캔버스·스포트라이트를 자동으로 끔 (`html.fx-lite`)

## 브라우저 지원

- Chrome (최신 버전)
- Firefox (최신 버전)
- Safari (최신 버전)
- Edge (최신 버전)

## 파일 구조

```
21-15-9/
├── index.html              # 랜딩 페이지
├── 404.html                # 404 에러 페이지
├── sw.js                   # Service Worker (오프라인 캐싱)
├── manifest.json           # PWA 매니페스트
├── css/                    # 공통 스타일
│   ├── common.css          # 변수, 리셋, 기본 요소, 토스트, PWA 버튼
│   ├── nav.css             # 헤더 메가메뉴 및 사이드바
│   ├── index.css           # 랜딩 페이지
│   ├── 404.css             # 404 페이지
│   └── lift-controls.css   # nsca/, weightlifting/ 공통 컨트롤
├── js/                     # 공통 스크립트
│   ├── nav.js              # 메뉴 정의(MENU), 헤더/사이드바 렌더링
│   ├── script.js           # 단위 변환, 토스트, 공유, 공통 유틸
│   ├── landing.js          # 랜딩 페이지 스크롤 연출
│   ├── barbell3d.js        # 랜딩 3D 바벨 (WebGL)
│   ├── fx.js               # 공통 화면 연출, 명령 팔레트, 진동
│   ├── share-card.js       # 결과 이미지 카드 (정사각형·스토리)
│   ├── transfer.js         # 기록 백업·가져오기·옮기기 (SiteData)
│   ├── vendor/qrcode.js    # QR 코드 생성 (qrcode-generator, MIT)
│   ├── input-validation.js # 입력 필드 유효성 검사
│   ├── pr-history.js       # PR 기록 저장/조회 (nsca, weightlifting)
│   └── pwa.js              # SW 등록, 설치 프롬프트, 업데이트 알림
├── assets/                 # 아이콘 및 OG 이미지 (SVG 원본 + PNG)
├── img/landing/            # 랜딩 페이지 사진 (WebP, 출처는 CREDITS.md)
├── tools/                  # 개발용 Node 스크립트 (사이트에서 사용하지 않음)
│   ├── bump-version.js     # 캐시 버전 갱신 + 프리캐시 검사
│   ├── build-i18n.js       # 번역 사전 생성 (i18n/strings.js → en/ja/zh.js)
│   ├── smoke-test.mjs      # 핵심 동작 자동 점검 (헤드리스 브라우저)
│   ├── build-wods.js       # 워크아웃·동작 페이지(/wod, /movement) 생성
│   ├── wod-movements.js    # 동작 판별 규칙과 언어별 이름
│   ├── wod-notes.js        # 대표 워크아웃의 운영 팁·스케일 방법
│   ├── build-og.mjs        # 워크아웃별 공유 미리보기 이미지 (og-template.html 사용)
│   ├── build-pages.js      # 언어별 정적 페이지(/en, /ja, /zh)와 sitemap.xml 생성
│   └── fetch-open-data.js  # 오픈 리더보드 표본 수집
├── en/ ja/ zh/             # 번역본 (build-pages.js 결과물, 직접 수정 금지)
├── .github/workflows/      # 오픈 시즌 데이터 자동 갱신
├── my/                     # My Page (기록 백업·옮기기·보호)
├── plan/                   # Weekly Plan (주간 플래너)
├── privacy/                # 개인정보처리방침
├── log/                    # Workout Log (운동 일지)
├── warmup/                 # Warm-up Calculator
├── weightlifting/          # 웨이트리프팅 동작 상관관계
├── nsca/                   # NSCA 기반 1RM 최대중량
├── convert/                # LB / KG Converter
├── plates/                 # Plate Calculator
├── erg/                    # Erg Calculator
├── crossfit-wod/           # CrossFit Open 워크아웃 아카이브
├── hero-wod/               # Hero & Tribute Workouts (hero_data.js)
├── the-girls/              # The Girls 벤치마크 WOD
├── open-percentile/        # 오픈 퍼센타일 계산기 (data/*.json)
├── benchmark/              # Benchmark Stats
├── search-wod/             # Search WOD (wod-data.js)
├── random-wod/             # Random WOD
├── weightlifting-record/   # Weightlifting Record
└── timer/                  # 크로스핏 타이머
```

각 페이지 폴더는 `index.html` + 전용 CSS/JS로 구성됩니다.
