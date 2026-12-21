/**
 * 동작 목록: 워크아웃 본문(영어)에서 동작을 찾아내는 규칙과 언어별 이름.
 * tools/build-wods.js 가 동작별 페이지(/movement/<slug>/)와 워크아웃 페이지의 동작 링크를 만들 때 쓴다.
 *   re 는 소문자로 바꾼 본문에 대고 검사한다.
 */
module.exports = [
    { slug: 'thruster', name: 'Thruster', ko: '쓰러스터', ja: 'スラスター', zh: '火箭推', re: /thruster/ },
    { slug: 'pull-up', name: 'Pull-up', ko: '풀업', ja: 'プルアップ', zh: '引体向上', re: /(?<!chest-to-bar )(?<!c2b )pull-?ups?/ },
    { slug: 'chest-to-bar', name: 'Chest-to-bar Pull-up', ko: '체스트 투 바', ja: 'チェスト・トゥ・バー', zh: '胸触杠引体', re: /chest-to-bar|c2b/ },
    { slug: 'toes-to-bar', name: 'Toes-to-bar', ko: '토즈 투 바', ja: 'トゥーズ・トゥ・バー', zh: '举腿触杠', re: /toes?-to-bars?/ },
    { slug: 'muscle-up', name: 'Muscle-up', ko: '머슬업', ja: 'マッスルアップ', zh: '双力臂', re: /muscle-?ups?/ },
    { slug: 'handstand-push-up', name: 'Handstand Push-up', ko: '핸드스탠드 푸시업', ja: 'ハンドスタンド・プッシュアップ', zh: '倒立撑', re: /handstand push-?ups?|hspu/ },
    { slug: 'handstand-walk', name: 'Handstand Walk', ko: '핸드스탠드 워크', ja: 'ハンドスタンド・ウォーク', zh: '倒立行走', re: /handstand walk/ },
    { slug: 'wall-walk', name: 'Wall Walk', ko: '월 워크', ja: 'ウォールウォーク', zh: '爬墙倒立', re: /wall walks?/ },
    { slug: 'push-up', name: 'Push-up', ko: '푸시업', ja: 'プッシュアップ', zh: '俯卧撑', re: /(?<!handstand )push-?ups?/ },
    { slug: 'ring-dip', name: 'Ring Dip', ko: '링 딥', ja: 'リングディップ', zh: '吊环臂屈伸', re: /ring dips?/ },
    { slug: 'rope-climb', name: 'Rope Climb', ko: '로프 클라임', ja: 'ロープクライム', zh: '爬绳', re: /rope climbs?/ },
    { slug: 'burpee', name: 'Burpee', ko: '버피', ja: 'バーピー', zh: '波比跳', re: /burpees?/ },
    { slug: 'box-jump', name: 'Box Jump', ko: '박스 점프', ja: 'ボックスジャンプ', zh: '跳箱', re: /box jumps?|box jump-overs?/ },
    { slug: 'double-under', name: 'Double-under', ko: '더블 언더', ja: 'ダブルアンダー', zh: '双摇跳绳', re: /double-?unders?/ },
    { slug: 'wall-ball', name: 'Wall-ball Shot', ko: '월볼', ja: 'ウォールボール', zh: '药球投墙', re: /wall-?balls?/ },
    { slug: 'air-squat', name: 'Air Squat', ko: '에어 스쿼트', ja: 'エアスクワット', zh: '徒手深蹲', re: /air squats?|(?<![a-z-] )(?<!overhead )(?<!front )(?<!back )\bsquats\b/ },
    { slug: 'pistol', name: 'Pistol', ko: '피스톨', ja: 'ピストル', zh: '单腿深蹲', re: /pistols?\b|single-leg squats?/ },
    { slug: 'lunge', name: 'Lunge', ko: '런지', ja: 'ランジ', zh: '箭步蹲', re: /lunges?/ },
    { slug: 'sit-up', name: 'Sit-up', ko: '싯업', ja: 'シットアップ', zh: '仰卧起坐', re: /sit-?ups?/ },
    { slug: 'deadlift', name: 'Deadlift', ko: '데드리프트', ja: 'デッドリフト', zh: '硬拉', re: /deadlifts?/ },
    { slug: 'clean', name: 'Clean', ko: '클린', ja: 'クリーン', zh: '高翻', re: /\bcleans?\b(?![- ](?:and|&)[- ]jerk)/ },
    { slug: 'clean-and-jerk', name: 'Clean & Jerk', ko: '클린 앤 저크', ja: 'クリーン＆ジャーク', zh: '挺举', re: /clean[- ](?:and|&)[- ]jerks?|clean & jerks?/ },
    { slug: 'snatch', name: 'Snatch', ko: '스내치', ja: 'スナッチ', zh: '抓举', re: /snatch(?:es)?/ },
    { slug: 'overhead-squat', name: 'Overhead Squat', ko: '오버헤드 스쿼트', ja: 'オーバーヘッドスクワット', zh: '过顶深蹲', re: /overhead squats?/ },
    { slug: 'front-squat', name: 'Front Squat', ko: '프론트 스쿼트', ja: 'フロントスクワット', zh: '前蹲', re: /front squats?/ },
    { slug: 'back-squat', name: 'Back Squat', ko: '백 스쿼트', ja: 'バックスクワット', zh: '后蹲', re: /back squats?/ },
    { slug: 'push-press', name: 'Push Press', ko: '푸시 프레스', ja: 'プッシュプレス', zh: '借力推举', re: /push press(?:es)?/ },
    { slug: 'push-jerk', name: 'Push Jerk', ko: '푸시 저크', ja: 'プッシュジャーク', zh: '借力挺', re: /push jerks?/ },
    { slug: 'shoulder-press', name: 'Shoulder Press', ko: '숄더 프레스', ja: 'ショルダープレス', zh: '肩推', re: /shoulder press(?:es)?|strict press(?:es)?/ },
    { slug: 'bench-press', name: 'Bench Press', ko: '벤치 프레스', ja: 'ベンチプレス', zh: '卧推', re: /bench press(?:es)?/ },
    { slug: 'kettlebell-swing', name: 'Kettlebell Swing', ko: '케틀벨 스윙', ja: 'ケトルベルスイング', zh: '壶铃摆荡', re: /kettlebell swings?|kb swings?/ },
    { slug: 'dumbbell', name: 'Dumbbell', ko: '덤벨', ja: 'ダンベル', zh: '哑铃', re: /dumbbells?/ },
    { slug: 'run', name: 'Run', ko: '달리기', ja: 'ラン', zh: '跑步', re: /\brun\b|\bruns\b|-mile run|meter run|-m run/ },
    { slug: 'row', name: 'Row', ko: '로잉', ja: 'ローイング', zh: '划船', re: /\brow\b|rowing|calorie row|-m row|meter row/ },
    { slug: 'bike', name: 'Bike', ko: '바이크', ja: 'バイク', zh: '单车', re: /\bbike\b|assault bike|echo bike/ },
    { slug: 'ghd', name: 'GHD', ko: 'GHD', ja: 'GHD', zh: 'GHD', re: /\bghd\b|back extensions?/ }
];
