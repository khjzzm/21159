/**
 * 대표 워크아웃의 설명: 운영 팁(tip)과 스케일 방법(scale).
 * 각 항목은 [한국어, 영어, 일본어, 중국어]. tools/build-wods.js 가 워크아웃 페이지에 넣는다.
 * 일반적인 가이드이며, 무게와 동작은 각자의 수준에 맞춰 조절해야 한다.
 */
module.exports = {
    fran: {
        tip: ['짧고 강한 스프린트입니다. 쓰러스터를 끊지 않는 무게가 핵심이고, 21개 세트에서 너무 달리면 15개에서 무너집니다. 풀업은 일찍 작게 나누는 편이 전체 기록에 유리합니다.',
            'A short, brutal sprint. The key is a thruster weight you can keep moving; going too hot on the 21s wrecks the 15s. Breaking the pull-ups early into small sets usually pays off.',
            '短く激しいスプリントです。スラスターを止めずに続けられる重量が鍵で、21 回のセットで飛ばしすぎると 15 回で崩れます。プルアップは早めに小分けにすると全体のタイムが良くなります。',
            '短而猛的冲刺。关键是选择能连续完成火箭推的重量；21 次那组冲得太猛，15 次就会崩。引体向上尽早拆成小组，整体成绩往往更好。'],
        scale: ['쓰러스터는 21개를 두 번 안에 끝낼 수 있는 무게로 낮추고, 풀업은 밴드 풀업이나 링 로우로 바꿉니다. 목표는 10분 안에 끝내는 것입니다.',
            'Drop the thrusters to a weight you can do the 21 in two sets or fewer, and swap pull-ups for banded pull-ups or ring rows. Aim to finish inside 10 minutes.',
            'スラスターは 21 回を 2 セット以内で終えられる重量に下げ、プルアップはバンド補助やリングロウに替えます。10 分以内の完了が目安です。',
            '火箭推降到 21 次能在两组内完成的重量，引体向上换成弹力带辅助或吊环划船。目标是 10 分钟内完成。']
    },
    grace: {
        tip: ['30개를 얼마나 고르게 치느냐의 싸움입니다. 처음부터 연속으로 달리기보다 1개씩 빠르게 끊어 치는(싱글) 전략이 대부분에게 더 빠릅니다. 바를 내려놓는 시간을 일정하게 유지하세요.',
            'It is all about even pacing across 30 reps. For most people fast singles beat an unbroken start. Keep the rest between reps consistent.',
            '30 回をどれだけ均等に刻めるかの勝負です。最初から連続で飛ばすより、1 回ずつ素早く行うシングルのほうが多くの人には速くなります。バーを置く時間を一定に保ちましょう。',
            '关键在于 30 次的节奏是否均匀。对大多数人来说，快速单次比一开始连续做更快。保持每次放杠的间隔一致。'],
        scale: ['1RM 클린 앤 저크의 50~60% 정도, 5분 안에 끝낼 수 있는 무게를 고릅니다. 자세가 무너지면 파워 클린과 푸시 프레스로 나눠도 됩니다.',
            'Pick about 50–60% of your 1RM clean & jerk, a load you can finish within 5 minutes. If form breaks down, split it into a power clean and push press.',
            '1RM クリーン＆ジャークの 50〜60% 程度、5 分以内に終えられる重量を選びます。フォームが崩れるならパワークリーンとプッシュプレスに分けても構いません。',
            '选择约为挺举 1RM 的 50~60%、能在 5 分钟内完成的重量。动作变形时可拆成力量翻和借力推举。']
    },
    isabel: {
        tip: ['Grace 와 같은 구조지만 스내치라 기술이 더 중요합니다. 피로해질수록 바가 몸에서 멀어지니, 매번 같은 자세로 세팅하는 싱글이 안전하고 빠릅니다.',
            'Same structure as Grace, but the snatch makes technique matter more. The bar drifts away as you tire, so consistent singles with the same setup are both safer and faster.',
            'Grace と同じ構成ですが、スナッチなので技術がより重要です。疲れるほどバーが体から離れるため、毎回同じ構えで行うシングルが安全で速いです。',
            '结构与 Grace 相同，但抓举更讲究技术。越累杠铃越容易远离身体，每次用同样的预备姿势做单次既安全又快。'],
        scale: ['파워 스내치로 30개를 5~6분 안에 끝낼 수 있는 무게로 낮춥니다. 어깨 가동성이 부족하면 행 파워 스내치나 덤벨 스내치로 바꿉니다.',
            'Lower the load so you can finish 30 power snatches in 5–6 minutes. If shoulder mobility is limited, switch to hang power snatches or dumbbell snatches.',
            'パワースナッチで 30 回を 5〜6 分で終えられる重量に下げます。肩の可動域が足りない場合はハングパワースナッチやダンベルスナッチに替えます。',
            '把重量降到能用力量抓 5~6 分钟完成 30 次。肩部活动度不足时改为悬垂力量抓或哑铃抓举。']
    },
    diane: {
        tip: ['데드리프트는 허리가 버티는 한 크게 묶고, 승부는 핸드스탠드 푸시업에서 납니다. HSPU 는 실패하기 전에 미리 끊어야 합니다. 한 번 실패하면 회복에 훨씬 오래 걸립니다.',
            'Go big on the deadlifts as long as your back holds; the workout is decided on the handstand push-ups. Break them before you fail, because one failed rep costs far more recovery.',
            'デッドリフトは腰が保つ限り大きくまとめ、勝負はハンドスタンド・プッシュアップで決まります。HSPU は失敗する前に区切りましょう。一度失敗すると回復にずっと時間がかかります。',
            '硬拉在腰能承受的范围内尽量连续做，胜负在倒立撑。倒立撑要在失败前主动拆组，一旦失败恢复时间会长得多。'],
        scale: ['데드리프트는 21개를 두세 번에 끝낼 무게로 낮춥니다. HSPU 는 매트를 받쳐 깊이를 줄이거나, 박스 파이크 푸시업 또는 덤벨 프레스로 바꿉니다.',
            'Reduce the deadlift to a load you can do the 21 in two or three sets. For HSPU, reduce the depth with mats, or use box pike push-ups or dumbbell presses.',
            'デッドリフトは 21 回を 2〜3 セットで終えられる重量に下げます。HSPU はマットで深さを減らすか、ボックス・パイクプッシュアップやダンベルプレスに替えます。',
            '硬拉降到 21 次能分两三组完成的重量。倒立撑可垫高垫子减小幅度，或改为箱上屈体俯卧撑、哑铃推举。']
    },
    helen: {
        tip: ['세 라운드를 같은 속도로 도는 것이 목표입니다. 첫 400m 를 전력으로 뛰면 케틀벨 스윙에서 숨이 찹니다. 스윙 21개는 끊지 않고, 풀업은 두 세트 안에 끝내도록 계획하세요.',
            'Aim for three even rounds. Sprinting the first 400 m leaves you gasping on the swings. Plan to keep the 21 swings unbroken and the pull-ups in two sets or fewer.',
            '3 ラウンドを同じペースで回るのが目標です。最初の 400m を全力で走るとケトルベルスイングで息が上がります。スイング 21 回は止めずに、プルアップは 2 セット以内で終える計画にしましょう。',
            '目标是三轮保持相同速度。第一个 400 米全力冲会让你在壶铃摆荡时喘不过气。计划好 21 次摆荡不间断，引体向上两组内完成。'],
        scale: ['케틀벨은 21개를 한 번에 할 수 있는 무게로 낮추고, 풀업은 밴드 풀업이나 링 로우로 바꿉니다. 달리기가 어려우면 로잉 500m 로 대체합니다.',
            'Use a kettlebell you can swing 21 times unbroken and swap pull-ups for banded pull-ups or ring rows. If running is not possible, row 500 m instead.',
            'ケトルベルは 21 回を連続でできる重さに下げ、プルアップはバンド補助やリングロウに替えます。ランが難しければローイング 500m で代用します。',
            '壶铃降到能连续完成 21 次的重量，引体向上换成弹力带辅助或吊环划船。无法跑步时改为划船 500 米。']
    },
    karen: {
        tip: ['150개를 처음부터 계획된 세트로 나누세요. 25개씩 6세트처럼 정해 두고 쉬는 시간을 짧고 일정하게 유지하는 것이, 한 번에 몰아치다 멈추는 것보다 빠릅니다.',
            'Break the 150 into planned sets from the start. Something like 6 sets of 25 with short, consistent rests beats one big set followed by a long stop.',
            '150 回を最初から計画したセットに分けましょう。25 回 × 6 セットのように決めて短く一定の休憩を保つほうが、一気に行って止まるより速いです。',
            '从一开始就把 150 次按计划拆组。例如 25 次 × 6 组并保持短而一致的休息，比一口气做完再长时间停顿更快。'],
        scale: ['공 무게나 타깃 높이를 낮추거나, 횟수를 100개로 줄입니다. 10~12분 안에 끝내는 것을 목표로 잡습니다.',
            'Use a lighter ball or lower target, or cut the reps to 100. Aim to finish in 10–12 minutes.',
            'ボールの重さやターゲットの高さを下げるか、回数を 100 回に減らします。10〜12 分以内の完了を目標にします。',
            '降低药球重量或目标高度，或把次数减到 100。目标是 10~12 分钟内完成。']
    },
    jackie: {
        tip: ['로잉은 전력의 85~90%로 타고, 내리자마자 쓰러스터를 잡을 수 있게 숨을 남겨 두세요. 쓰러스터 50개는 가볍지만 길어서 2~3세트로 나누는 계획이 필요합니다.',
            'Row at 85–90% so you can pick up the bar right away. The 50 thrusters are light but long, so plan two or three sets.',
            'ローイングは全力の 85〜90% で漕ぎ、降りてすぐスラスターに入れるよう余力を残します。スラスター 50 回は軽いものの長いので、2〜3 セットに分ける計画が必要です。',
            '划船用 85~90% 的强度，下机后要能立刻开始火箭推。50 次火箭推虽轻但很长，需要计划分两三组。'],
        scale: ['쓰러스터는 빈 바 무게를 더 낮추거나 횟수를 줄이고, 풀업은 밴드 풀업이나 링 로우로 바꿉니다. 로잉은 750m 로 줄여도 됩니다.',
            'Go lighter than the empty bar or reduce the thruster reps, and use banded pull-ups or ring rows. The row can be shortened to 750 m.',
            'スラスターは空バーより軽くするか回数を減らし、プルアップはバンド補助やリングロウに替えます。ローイングは 750m に短縮しても構いません。',
            '火箭推可用比空杆更轻的重量或减少次数，引体向上换成弹力带辅助或吊环划船。划船可缩短到 750 米。']
    },
    annie: {
        tip: ['더블 언더가 끊기지 않으면 5~7분대 워크아웃입니다. 줄에 걸렸을 때 서두르지 말고 숨을 한 번 고른 뒤 다시 시작하세요. 싯업은 쉬지 않고 일정한 리듬으로 갑니다.',
            'With unbroken double-unders this is a 5–7 minute workout. When you trip, take one breath and restart calmly. Keep the sit-ups moving at a steady rhythm.',
            'ダブルアンダーが途切れなければ 5〜7 分台のワークアウトです。縄に引っかかっても焦らず、一呼吸おいて再開しましょう。シットアップは休まず一定のリズムで行います。',
            '双摇不断的话是 5~7 分钟的训练。绊绳时别着急，调整一次呼吸再开始。仰卧起坐保持稳定节奏不停。'],
        scale: ['더블 언더가 안 되면 싱글 언더를 2배(100-80-60-40-20)로 하거나, 더블 언더 시도 횟수로 셉니다.',
            'If you do not have double-unders, do twice as many singles (100-80-60-40-20) or count attempts.',
            'ダブルアンダーができない場合はシングルアンダーを 2 倍（100-80-60-40-20）行うか、挑戦回数で数えます。',
            '不会双摇时，改做两倍的单摇（100-80-60-40-20），或按尝试次数计数。']
    },
    nancy: {
        tip: ['달리기와 오버헤드 스쿼트 15개를 다섯 번 반복합니다. OHS 는 15개를 끊지 않을 수 있는 무게여야 하고, 달리기는 마지막 라운드까지 같은 속도를 유지하는 것이 목표입니다.',
            'Five rounds of a run and 15 overhead squats. The OHS should be a weight you can do unbroken, and the goal is to hold the same run pace through the last round.',
            'ランとオーバーヘッドスクワット 15 回を 5 回繰り返します。OHS は 15 回を連続でできる重量にし、ランは最終ラウンドまで同じペースを保つのが目標です。',
            '跑步加 15 次过顶深蹲，重复五轮。过顶深蹲应选能连续完成 15 次的重量，跑步的目标是到最后一轮都保持同样配速。'],
        scale: ['OHS 무게를 낮추거나, 가동성이 부족하면 프론트 스쿼트로 바꿉니다. 달리기는 300m 로 줄이거나 로잉으로 대체할 수 있습니다.',
            'Lower the OHS load, or switch to front squats if mobility is limited. The run can be cut to 300 m or replaced with rowing.',
            'OHS の重量を下げるか、可動域が足りなければフロントスクワットに替えます。ランは 300m に短縮するか、ローイングで代用できます。',
            '降低过顶深蹲重量，活动度不足时改为前蹲。跑步可缩短到 300 米或改为划船。']
    },
    elizabeth: {
        tip: ['원래는 스쿼트 클린입니다. 클린은 빠른 싱글이나 작은 세트로 가고, 링 딥은 어깨가 지치기 전에 미리 나눕니다. 딥에서 멈추면 시간이 가장 많이 샙니다.',
            'The original calls for squat cleans. Use fast singles or small sets on the cleans, and break the ring dips before your shoulders fade. Stalling on the dips costs the most time.',
            '本来はスクワットクリーンです。クリーンは素早いシングルか小さなセットで行い、リングディップは肩が疲れる前に分けます。ディップで止まるのが最も時間を失います。',
            '原版是深蹲翻。高翻用快速单次或小组完成，吊环臂屈伸在肩膀力竭前提前拆组。在臂屈伸上卡住最浪费时间。'],
        scale: ['클린 무게를 낮추고, 링 딥은 밴드 보조 딥이나 박스 딥, 푸시업으로 바꿉니다.',
            'Lower the clean weight and replace ring dips with banded dips, box dips or push-ups.',
            'クリーンの重量を下げ、リングディップはバンド補助ディップ、ボックスディップ、プッシュアップに替えます。',
            '降低高翻重量，吊环臂屈伸改为弹力带辅助臂屈伸、箱上臂屈伸或俯卧撑。']
    },
    linda: {
        tip: ['"세 개의 바가 있는 죽음"이라 불리는 긴 근력 워크아웃입니다. 체중 기준 무게라 사람마다 난이도가 크게 다릅니다. 바 세 개를 미리 세팅해 두고, 벤치 프레스에서 실패하지 않도록 일찍 나누세요.',
            'A long strength workout nicknamed "Three Bars of Death". Loads are based on bodyweight, so difficulty varies a lot. Set up all three bars beforehand and break the bench press early to avoid failing.',
            '「3 本のバーの死」と呼ばれる長い筋力ワークアウトです。体重基準の重量なので人によって難度が大きく変わります。3 本のバーを事前に準備し、ベンチプレスで失敗しないよう早めに分けましょう。',
            '被称为“三根杠的死亡”的长时间力量训练。重量以体重为基准，难度因人而异。事先摆好三根杠铃，卧推尽早拆组以免失败。'],
        scale: ['세 종목 모두 체중 비율을 낮춥니다(예: 데드리프트 1.0배, 벤치 0.6배, 클린 0.5배). 30분 안에 끝낼 수 있게 무게를 잡으세요.',
            'Reduce the bodyweight ratios for all three lifts (for example deadlift 1.0×, bench 0.6×, clean 0.5×). Choose loads that let you finish within 30 minutes.',
            '3 種目とも体重比を下げます（例: デッドリフト 1.0 倍、ベンチ 0.6 倍、クリーン 0.5 倍）。30 分以内に終えられる重量にしましょう。',
            '三个动作都降低体重比例（例如硬拉 1.0 倍、卧推 0.6 倍、高翻 0.5 倍）。选择能在 30 分钟内完成的重量。']
    },
    mary: {
        tip: ['Cindy 의 상급 버전입니다. 핸드스탠드 푸시업과 피스톨이 20분 내내 유지되는지가 관건이라, 처음 5분을 쉽게 느껴질 속도로 시작해야 합니다.',
            'The advanced version of Cindy. Everything depends on whether your handstand push-ups and pistols last 20 minutes, so start at a pace that feels easy for the first 5.',
            'Cindy の上級版です。ハンドスタンド・プッシュアップとピストルが 20 分間持つかが鍵なので、最初の 5 分は楽に感じるペースで始めましょう。',
            'Cindy 的进阶版。关键在于倒立撑和单腿深蹲能否撑满 20 分钟，所以前 5 分钟要用感觉轻松的节奏开始。'],
        scale: ['HSPU 는 박스 파이크 푸시업으로, 피스톨은 박스에 앉았다 일어나는 방식이나 기둥을 잡고, 풀업은 밴드 풀업으로 바꿉니다.',
            'Use box pike push-ups for HSPU, pistols to a box or holding a post, and banded pull-ups.',
            'HSPU はボックス・パイクプッシュアップに、ピストルはボックスに座る方法や支柱を持つ方法に、プルアップはバンド補助に替えます。',
            '倒立撑改为箱上屈体俯卧撑，单腿深蹲改为坐箱或扶杆完成，引体向上改为弹力带辅助。']
    },
    kelly: {
        tip: ['다섯 라운드가 모두 다리를 쓰는 긴 워크아웃입니다. 박스 점프는 스텝 다운으로 내려와 종아리를 아끼고, 월볼은 두세 세트로 나눠 호흡을 유지하세요.',
            'A long workout where all five rounds tax the legs. Step down from the box to save your calves, and split the wall balls into two or three sets to keep breathing.',
            '5 ラウンドすべてが脚を使う長いワークアウトです。ボックスジャンプはステップダウンで降りてふくらはぎを温存し、ウォールボールは 2〜3 セットに分けて呼吸を保ちましょう。',
            '五轮都消耗腿部的长时间训练。跳箱用走下来的方式保护小腿，药球投墙分两三组以保持呼吸。'],
        scale: ['라운드를 3개로 줄이거나, 박스 높이와 공 무게를 낮춥니다. 박스 점프는 스텝 업으로 바꿔도 됩니다.',
            'Cut to 3 rounds, or lower the box and ball weight. Box jumps can become step-ups.',
            'ラウンドを 3 つに減らすか、ボックスの高さとボールの重さを下げます。ボックスジャンプはステップアップに替えても構いません。',
            '减到 3 轮，或降低箱子高度和药球重量。跳箱可改为踏箱。']
    },
    eva: {
        tip: ['The Girls 중 가장 긴 편입니다. 800m 달리기 다섯 번이라 페이스 조절이 전부입니다. 케틀벨 스윙과 풀업 30개는 처음부터 세트를 정해 두고, 달리기에서 회복한다는 생각으로 가세요.',
            'One of the longest of The Girls. With five 800 m runs, pacing is everything. Decide your sets for the 30 swings and 30 pull-ups from the start and treat the runs as recovery.',
            'The Girls の中でも特に長い部類です。800m ランが 5 回あるのでペース配分がすべてです。ケトルベルスイングとプルアップ 30 回は最初からセットを決め、ランで回復するつもりで進めましょう。',
            'The Girls 中最长的训练之一。五次 800 米跑，配速就是一切。30 次壶铃摆荡和引体向上从一开始就定好组数，把跑步当作恢复。'],
        scale: ['라운드를 3개로 줄이거나 달리기를 400m 로 줄입니다. 케틀벨 무게를 낮추고 풀업은 밴드 풀업이나 링 로우로 바꿉니다.',
            'Reduce to 3 rounds or shorten the runs to 400 m. Use a lighter kettlebell and banded pull-ups or ring rows.',
            'ラウンドを 3 つに減らすか、ランを 400m に短縮します。ケトルベルを軽くし、プルアップはバンド補助やリングロウに替えます。',
            '减到 3 轮或把跑步缩短到 400 米。降低壶铃重量，引体向上改为弹力带辅助或吊环划船。']
    },
    cindy: {
        tip: ['1분에 한 라운드 페이스를 20분 동안 유지하면 20라운드입니다. 처음 5분을 너무 빠르게 가지 않는 것이 핵심이고, 가장 먼저 무너지는 푸시업은 초반부터 5개씩 나눠도 좋습니다.',
            'One round per minute for 20 minutes gives you 20 rounds. The key is not going out too fast in the first 5 minutes; push-ups fail first, so splitting them 5 and 5 from the start is fine.',
            '1 分 1 ラウンドのペースを 20 分保てば 20 ラウンドです。最初の 5 分を飛ばしすぎないことが鍵で、最初に崩れやすいプッシュアップは序盤から 5 回ずつに分けても構いません。',
            '每分钟一轮保持 20 分钟就是 20 轮。关键是前 5 分钟不要太快；俯卧撑最先力竭，一开始就拆成 5 + 5 也可以。'],
        scale: ['풀업은 밴드 풀업이나 링 로우, 푸시업은 무릎을 대거나 박스에 손을 올려서 합니다. 시간을 15분으로 줄여도 됩니다.',
            'Use banded pull-ups or ring rows, and knee or box-elevated push-ups. You can also shorten it to 15 minutes.',
            'プルアップはバンド補助やリングロウ、プッシュアップは膝つきやボックスに手を置いて行います。時間を 15 分に短縮しても構いません。',
            '引体向上改为弹力带辅助或吊环划船，俯卧撑改为跪姿或手撑箱子。也可缩短到 15 分钟。']
    },
    amanda: {
        tip: ['횟수는 적지만 기술 난도가 가장 높은 워크아웃 중 하나입니다. 링 머슬업과 스쿼트 스내치 모두 실패하면 손해가 커서, 확실히 성공할 수 있는 세트로 나누는 것이 빠릅니다.',
            'Few reps, but one of the most technical workouts. A missed ring muscle-up or squat snatch is costly, so sets you are sure to make are the fastest way through.',
            '回数は少ないものの、技術的な難度が最も高いワークアウトの一つです。リングマッスルアップもスクワットスナッチも失敗の代償が大きいので、確実に成功できるセットに分けるのが速いです。',
            '次数不多，却是技术难度最高的训练之一。吊环双力臂和深蹲抓举失败的代价都很大，拆成有把握完成的组数才最快。'],
        scale: ['머슬업은 바 머슬업이나 체스트 투 바 풀업 + 링 딥으로, 스내치는 무게를 낮추거나 파워 스내치 + 오버헤드 스쿼트로 바꿉니다.',
            'Swap muscle-ups for bar muscle-ups or chest-to-bar pull-ups plus ring dips, and lighten the snatch or use a power snatch plus overhead squat.',
            'マッスルアップはバーマッスルアップ、またはチェスト・トゥ・バー + リングディップに、スナッチは重量を下げるかパワースナッチ + オーバーヘッドスクワットに替えます。',
            '双力臂改为杠上双力臂，或胸触杠引体加吊环臂屈伸；抓举降低重量，或改为力量抓加过顶深蹲。']
    },
    murph: {
        tip: ['가장 유명한 히어로 WOD 입니다. 풀업·푸시업·스쿼트는 보통 5-10-15 를 20라운드(Cindy 방식)로 나눕니다. 푸시업이 가장 먼저 무너지므로 5-5-5-15-5 처럼 푸시업을 둘로 쪼개는 방법도 많이 씁니다. 첫 1마일을 너무 빨리 뛰지 마세요.',
            'The best-known Hero WOD. Most people partition the work as 20 rounds of 5-10-15 (Cindy style). Push-ups fail first, so splitting them, for example 5-5-5-15-5, is common. Do not run the first mile too fast.',
            '最も有名なヒーロー WOD です。プルアップ・プッシュアップ・スクワットは通常 5-10-15 を 20 ラウンド（Cindy 方式）に分けます。プッシュアップが最初に崩れるので、5-5-5-15-5 のようにプッシュアップを二つに分ける方法もよく使われます。最初の 1 マイルを速く走りすぎないでください。',
            '最著名的英雄 WOD。引体向上、俯卧撑、深蹲通常按 5-10-15 分 20 轮完成（Cindy 方式）。俯卧撑最先力竭，所以常用 5-5-5-15-5 这样把俯卧撑拆成两段的方法。第一英里不要跑得太快。'],
        scale: ['조끼 없이 하거나, 절반(800m 달리기, 50-100-150, 800m 달리기)으로 줄입니다. 풀업은 링 로우, 푸시업은 무릎 푸시업으로 바꿀 수 있습니다.',
            'Go without the vest, or do a half Murph (800 m run, 50-100-150, 800 m run). Ring rows and knee push-ups are common substitutions.',
            'ベストなしで行うか、ハーフ（800m ラン、50-100-150、800m ラン）に減らします。プルアップはリングロウ、プッシュアップは膝つきに替えられます。',
            '不穿负重背心，或做半程（800 米跑、50-100-150、800 米跑）。引体向上可改为吊环划船，俯卧撑可改为跪姿。']
    },
    dt: {
        tip: ['같은 바로 데드리프트 12, 행 파워 클린 9, 푸시 저크 6을 다섯 번 합니다. 무게를 정하는 건 푸시 저크와 클린입니다. 바를 내려놓는 지점을 미리 정해 두세요. 보통 데드리프트 뒤나 클린 중간에 한 번입니다. 그립이 먼저 지칩니다.',
            'Five rounds of 12 deadlifts, 9 hang power cleans and 6 push jerks with the same bar. The jerks and cleans decide the load. Plan where you will put the bar down, usually after the deadlifts or once during the cleans. Your grip goes first.',
            '同じバーでデッドリフト 12 回、ハングパワークリーン 9 回、プッシュジャーク 6 回を 5 ラウンド行います。重量を決めるのはプッシュジャークとクリーンです。バーを置く位置をあらかじめ決めておきましょう。通常はデッドリフトの後かクリーンの途中で 1 回です。握力が先に尽きます。',
            '用同一根杠铃完成硬拉 12 次、悬垂力量翻 9 次、借力挺 6 次，共五轮。决定重量的是借力挺和高翻。事先想好在哪里放杠，通常是硬拉之后或高翻中途一次。握力会最先耗尽。'],
        scale: ['행 파워 클린 9개를 한두 번에 할 수 있는 무게로 낮춥니다. 15분 안에 끝내는 것을 목표로 하고, 라운드를 3개로 줄여도 됩니다.',
            'Lower the load to one you can hang power clean 9 times in one or two sets. Aim to finish within 15 minutes; cutting to 3 rounds is also fine.',
            'ハングパワークリーン 9 回を 1〜2 セットでできる重量に下げます。15 分以内の完了を目標にし、ラウンドを 3 つに減らしても構いません。',
            '把重量降到悬垂力量翻 9 次能分一两组完成。目标是 15 分钟内完成，也可减到 3 轮。']
    }
};
