# GAKURO POCKET → ミニゲームラッシュ：企画・出典台帳

[基準のカタログ](https://github.com/YIICTSC/math-rogue/blob/1bd8c58da8749541c300f1dfc13f184be0ab34e9/src/mini-games/arduboy/arduboyCatalog.ts) と [525行の台帳](rush-arduboy-mechanics-ledger.json)。元カート534件から既存の利用条件による9件を除く。今回は **525件のカタログID** を照合したのであって、525作品がゲームである・遊んだ・公開可能・実装済みという意味ではない。47件にFXデータ、31件に別のセーブファイルがあるが、いずれも転用しない。

| 状態 | カタログ行数 | 扱い |
| --- | ---: | --- |
| 作者または公式の説明から仕組みを確認 | 67 | 説明で確認した範囲だけを記録。実プレイなし・未実装。 |
| 同じ基本ループの別版を作者が明記 | 1 | ArduRacer通常版とFX版。両方のIDを残し、同じ仕組みは二重計上しない。 |
| 仕組み未確認の候補 | 374 | 作者説明・通常プレイのどちらかで検証し、採用・保留を判定。 |
| 原作の移植・類似ルールのため追加調査 | 8 | 確認したゲームでも通常の候補数に足さない。固有表現差・既存ラッシュとの重複を確認。 |
| 作者記述で確認した非ゲーム | 13 | 卵タイマー・電子書籍など。ラッシュの対象外。 |
| ツール・非ゲーム候補 | 51 | 計算機、図鑑、音楽・科学ツールなど。分類は現在のカテゴリと名称に基づく暫定値。 |
| 作者の内訳を確認したゲーム集 | 5 | 3in1A〜E、計15の子タイトル。単品との重複判定は別。 |
| ゲーム集の内訳要確認 | 1 | 収録ルールごとに子番号を足し、他のゲームや別版との重複を検査。 |
| 作者がゲームと記載・仕組み未確認 | 2 | AI Arduboy と LATE。実操作や個々の目的は未確認。 |
| ゲームか要確認 | 3 | アプリ欄のうち遊びの目的をタイトルだけで判断しないもの。 |

照合キーは大文字小文字を含む元のHEX相対ファイル名をそのまま使う。検索表示キーは全半角と空白を正規化した別項目。Pokedex 2件（図鑑扱い）、Manhole 2件、Sudoku 2件はいずれも識別子が異なり、名前だけで統合しない。同一ルールだと確認できた場合も、元の行を消さず `variantOf` を付ける。既存一覧から外れた9件は `excludedFromPocket` に別記して再収録しない。[既存カタログの除外方針](./arduboy-debug-catalog.md)。

## 進め方

1. 未確認の元IDをひとつずつ開き、作者や公式の説明、または通常のゲームプレイから、操作・勝敗・判断ポイントを短く記録する。確認できない内容をカテゴリや名前だけで推測しない。既存公開一覧にあることと権利許諾は別で、明示条件・第三者IP・権利不明の表現は保留。
2. 参考にするのは抽象化した操作・判断だけ。名前、キャラ、イラスト、音楽・効果音、台詞、固有のマップ・配置、公開ソース、ROM、コンパイル済みデータ、ゲーム内の作品ページをラッシュに取り込まない。元作品そのもの、移植版や公認作品として表示しない。
3. 題材・盤面・画面構成・ルールの組み合わせ・得点を学習ローグ用に設計し直し、短いラウンドで成立するかを検査。ポーズ／再開・タイムアウト・報酬の一重確定、キーボード・スマホ縦横、既存ラッシュの導線を確認する。
4. 行ごとに証拠種別（作者／公式の説明、実際に通常操作で遊んだ記録）、使用しなかった固有表現、重複判断、ラッシュ側のID、検証結果を更新。作者の表現を本文に転載せず、出典URLを個別に保持。肯定的な根拠がないものは計画に含めたまま未確認にする。

`entries[].evidence.originalPitch` は仮案で、実装の確約ではない。台帳は開発資料としてのみ参照し、ラッシュのコードや配布パッケージから読み込まない。525行の分類は出発点で、最終の対象数は別版・内蔵モード・利用条件を個別に確認してから確定する。

## 第2調査：17作品の追加

第1調査の11件と別のカタログIDを確認し、作者公開説明で計28件。以下は仕組みの確認とオリジナル案で、原作実プレイ・ラッシュ実装・素材や類似表現の利用許諾を示さない。元作品以外をさらに参照していると作者が明記したものや既存ラッシュに近いものには、台帳に公開前の確認点をつけた。

- [Beam 'em Up](https://github.com/unwiredben/arduboy-beamemup)（`Arcade/BeamEmUp.hex`）：上から対象を吸い上げ、途中で手放すと対象が落ちて軽く跳ねる。 ラッシュ案：吸着ハンドで落ち葉を拾い、短く離して跳ねを利用しながら色別の回収箱に入れる。
- [Ravine Despoiler](https://github.com/unwiredben/arduboy-ravine-despoiler/)（`Arcade/RavineDespoiler.hex`）：水平移動の速さと投下時点を選び、当たりが重なると加点、外すと減点。 ラッシュ案：移動中の散水機から水玉を落とし、一滴で複数の乾いた鉢を濡らす。外した水は残量から引く。
- [Space Cab](https://github.com/Press-Play-On-Tape/SpaceCab)（`Arcade/SpaceCab.hex`）：操舵・推力・着地脚を管理して客を目的地へ運び、燃料切れや着地の失敗を避ける。 ラッシュ案：動く桟橋に気球かごを合わせ、荷台ロックを掛けてからぬいぐるみを運ぶ。 注意：元作品は別ゲームへのトリビュート。旅客機体・各着地点・スコア方式は踏襲しない。
- [Rooftop Rescue](https://github.com/BertVeer/Rooftop)（`Action/rooftop.hex`）：左右で機体を動かし、上下で釣り下げたロープを伸縮させる。 ラッシュ案：左右に動く倉庫クレーンでロープの深さを変え、落とし物の取っ手を引っ掛ける。
- [Jump Boy 2](https://github.com/t-iwasaki/arduboy-JumpBoy2)（`Arcade/JumpBoy2.hex`）：跳ぶたびに床板が減り、収集数の節目で敵と出口用の鍵が出現する。 ラッシュ案：踏むと一枚ずつ消える床で、ランタンの灯りを順に集め、色が切り替わる出口に戻る。
- [DanceRow](https://github.com/madya121/DanceRow)（`Arcade/Dancerow.hex`）：表示された方向を入力したうえで拍に合わせ確定し、タイミングで得点が変わる。 ラッシュ案：左右交互の身ぶりをリズムに合わせて覚え、ラストだけ手拍子。独自の曲、パターン、得点。 注意：作者は別作品のクローンと明記。原曲・振付・得点体系は参照せず、新しい組み合わせの独立設計を先に確認。
- [KeyKat](https://github.com/pngwen/keykat-it)（`Arcade/keykat.hex`）：故障した端末を切って入れ直し、故障頻度が増える中で一定割合以上を稼働させる。 ラッシュ案：3本の水路バルブを一度閉めてから開き直し、花壇が干上がらないよう2本を稼働させ続ける。 注意：元主人公・画面・端末配置を使用しない。
- [Crate Confusion](https://github.com/phoboslab/arduboy-games)（`Arcade/Crateconfusion.hex`）：障害物との衝突を避けつつ、燃料だけを拾う。 ラッシュ案：落ちるいろ紙の合間から、残り時間を伸ばす切手だけを選って拾う。
- [Octet Night](https://github.com/franalvarez21/OctetNight)（`Puzzle/OctetNight.hex`）：種まきと収穫、探索での素材拾い、売買による種の補充がつながる。 ラッシュ案：短い市場の注文に合わせ苗を1つ選び、育つまでに拾った副材料と組み合わせて納品。
- [HigherLower](https://github.com/nchpmn/HigherLower)（`Arcade/HigherLower-v2.0.1.hex`）：隠れた値に対して「もっと上」「もっと下」だけが返る。 ラッシュ案：星の温度を3回の測定で絞る。毎回手掛かりを見て、残った範囲の刻み幅を選ぶ。
- [Diamonds](https://github.com/kyuranGames/diamonds)（`Arcade/diamonds.hex`）：現在のモードに応じて壊せるブロックが変わる。 ラッシュ案：切り替え式の色スタンプで、同じ記号の通行板だけ開けて光の粒を出口に導く。 注意：作者が元アイデアと別作者のグラフィックを明記。元ルールの再構成や素材利用は保留、抽象的な切替の着想のみ。
- [NumberMind](https://github.com/yoshi41/NumberMind)（`Puzzle/NumberMind.hex`）：数字の並びを推測し、値と場所の両一致と、値だけ一致を分けた手掛かりを返す。 ラッシュ案：3つのベルを順に並べ、正しい場所と音だけ一致を絵で示す。短い推理1局。
- [Flood Fill](https://github.com/garyfranz/arduboy_floodfill)（`Puzzle/Floodfill.hex`）：出発点とつながった領域の模様を変え、限られた手数で同じ模様にする。 ラッシュ案：二つの染め口のどちらに色を入れるか選び、3回以内に見本どおりの色境界をつくる。
- [Lunar Lander Artemis IV](https://github.com/Karl-Williams/Lunar-Lander-Artemis-IV)（`Action/LunarLanderArtemis_V1.hex`）：重力・慣性の下で推力と回転を操作し、安全な速度と角度の両方をそろえて着地する。 ラッシュ案：風に揺れるお届け箱を傾きと速度の二つの目印で見ながら、柔らかい受け台に置く。
- [Randocity](https://github.com/pmwasson/Randocity)（`Racing/Randocity.hex`）：同じ種から同じ街が生成され、配達や端まで移動する目的別モードがある。 ラッシュ案：小さな交差点地図に片道標識を生成し、スピード勝負ではなく配送順の判断で二か所を回る。
- [Ardu Skiing](https://github.com/FrankVanDeVen/ArduSkiing)（`Sports/ArduSkiing.hex`）：旗の間を通過すると加点、外すか旗に接触すると減点される。 ラッシュ案：そりで左右に移り、正しい目印のペアだけをくぐる。抜けられる幅と順番を毎回変える。
- [2D Minigolf](https://github.com/BennettB123/Arduboy-2DMiniGolf)（`Sports/2d-minigolf.hex`）：方向を先に確定してから、上下する強さメーターの狙った瞬間に打つ。 ラッシュ案：二段階の判断を使い、ビー玉を坂と跳ね板で指定のポケットへ。既存ゴルフや原作コースの再利用はしない。 注意：既存ゴルフとの差分を実機で比較し、手触りが同じなら別案を採用。

## 第3調査：対象の切り分けと15作品の追加

ユーザー確認に従い、ツール・非ゲームは対象外。第一弾はプレビュー、以後は実ゲームごとに個別のオリジナル版として完成させる。カタログ525行は消さず、除外理由を残す。今回までに **62行** に公式・作者の確認記録があり、内訳は仕組み確認済みの別ID 43、作者が明記した同一ルールの別版1、ゲームとだけ確認2、内訳確認済みゲーム集5、非ゲーム確認11。**43** は仕組みがわかる現時点の有力な別ID数。候補全体の重複調査や権利判断が完了した総作品数ではなく、実プレイ済み・公開可・実装完了を示さない。

- [TinyJoypadの公式配布ページ](https://sites.google.com/view/arduino-collection/arduboy)に 3in1A〜E の子タイトル3件ずつが記載されるため、台帳に各子を追加した。うち7件は単品カタログに同じ系統名があるが、同一ビルドかは確認していない。5作品または15作品を機械的に全体へ加えない。Epic Mini Games は構成未確認。LATE は作者がゲームと呼ぶものの内蔵構成は不明。
- 卵タイマー、スピナー再現、電子書籍、擬似OS、電卓2種、ゲームパッド入力ツール、ピアノ、いたずら用鳴動機、作者自身が非ゲームとした作品を作者の説明で確認し、対象外に指定。アプリ欄にある Pocketchi はお世話ゲームなので対象候補のまま。作者の資料は台帳の `typeReview` に記録。

- [Prince of Arabia](https://github.com/Press-Play-On-Tape/PrinceOfArabia)（`Action/PrinceOfArabiaFX.hex`）：助走で跳躍距離を変え、ぶら下がりから登り直す、しゃがむなどの移動を使い分ける。 ラッシュ案：展示時計のぜんまいを取りに行く体操コース。助走と縁での立ち直りを使う。 注意：既存古典作品に寄せた原作と作者が説明。設定、人物、戦闘、マップ、音楽、服装は参照しない。
- [Undertow](https://github.com/bitb4nger/undertow)（`RPG/Undertow-FX.hex`）：地形で有利不利が変化し、各ユニットは1ターンに一つの行動を選ぶ。 ラッシュ案：3人の工作係が板・紐・道具を一手ずつ運び、風が来る前に橋を組む。 注意：作者が既存戦術RPGとの類似を明記。三すくみ、キャンペーン、人物、木版画調表現と戦場構図は再現しない。
- [Escape From Earth](https://github.com/jaychugstein/Escape-From-Earth)（`Action/EscapeFromEarth.hex`）：横へ進む機体を四分の一回転させ、何にも触れず終点まで通す。 ラッシュ案：長い額縁を90度ずつ回し、横向きや縦向きの搬入口をこすることなく通す。
- [Come On  Down](https://github.com/jaychugstein/Come-On-Down)（`Puzzle/ComeOnDown.hex`）：前の小ゲームの出力が次の遊びの入力になる連鎖型。 ラッシュ案：風で集めた葉の形が、次のパネル配置の道具になる二工程の理科工作。 注意：番組風セット・実在番組風の仕掛け、賭けや現金賞品なし。
- [Buck Off](https://github.com/jaychugstein/Buck-Off)（`Action/BuckOff.hex`）：画面に突然出た指定入力を素早く押し、間違いや遅れが重なると終わる。 ラッシュ案：揺れる図書棚を支える。短い方向の合図に合わせ、棚の揺れを逆向きに押して止める。
- [Puck the Duck](https://github.com/jaychugstein/Puck-The-Duck)（`Action/PuckTheDuck.hex`）：入口の列を決めてから 落下物が複数の反発仕掛けを通る。 ラッシュ案：角度が異なる三つの入り口から種を落とし、スプリングを一度だけ切り替えて指定の鉢へ入れる。 注意：番組風画面、賞金、ジャックポットや賭けを再現しない。
- [Piracy](https://github.com/BertVeer/Piracy)（`Puzzle/Piracy.hex`）：方向転換と速度の上下を別入力にして船を操る。 ラッシュ案：紙いかだの流れに対し向きと勢いを別操作し、二つの灯りの間に停泊する。
- [APara](https://github.com/leovt/APara)（`Arcade/APara.hex`）：左右に動き、落ちてくる対象を水面の前で受け止める。 ラッシュ案：三つの落下地点から、影と順番を読み、風で飛ぶ絵葉書を台車で回収。 注意：版元の既存ゲームに見えるデザインや、原作固有の人物・落下順は使わない。
- [Micro Checkers](https://github.com/Jezzamonn/MicroCheckers)（`Puzzle/MicroCheckers.hex`）：取りが可能なときは通常移動よりジャンプによる取りを優先する。 ラッシュ案：盤上の蛍に跳び越え可能な葉があれば点灯させる。初手で次の点灯ルートを残せるか判断。
- [Montana](https://github.com/FrankVanDeVen/Montana)（`Puzzle/Montana.hex`）：空き枠は左隣と同じ種類かつ次の番号でしか埋まらず、行頭には別条件がある。 ラッシュ案：植物の見本札を種類と成長段階で並べ、空き枠を動かしながら二本の系統をつなぐ。
- [Tackle Box](https://github.com/city41/tacklebox)（`Arcade/tacklebox.hex`）：水場には浅瀬と深場があり、昼夜と釣る種類を含む収集がある。 ラッシュ案：観測時間と水深のヒントに合わせて計測ブイの位置を選ぶ。釣りの素材・魚種・マップは独自化。
- [Tower Of Pain](https://github.com/franalvarez21/TowerOfPain)（`RPG/TowerOfPain.hex`）：遭遇相手に攻撃だけでなく見逃し・退避・会話が選べ、結果が次へ影響する。 ラッシュ案：森の使いの相手を観察し、話す・譲る・別道の三択から、時間と信頼を守る選択をする。
- [Hello Commander](https://github.com/felipemanga/HelloCommander)（`RPG/HelloCommander.hex`）：ターン制で地形が判断に影響し、ユニットの状態・喪失に継続性がある。 ラッシュ案：濡れる板を避け、移動できる小隊の残り手数で道具を運ぶ。危険な板では次の手を失う。
- [Creapawn](https://github.com/Revlis64/Creapawn)（`RPG/Creapawn.hex`）：作者の更新記録には、持ち駒の向きが次の攻撃方向を変えること、各ターンに行動点を回復することが記される。 ラッシュ案：方角を変えられる三つの反射鏡に共通の操作回数を使い、点灯の組み合わせを作る。 注意：更新記録から読み取れる挙動のみ。原版の汎用戦闘ルールは未確認。
- [Tiny Dungeon](https://github.com/Lorandil/TinyDungeon)（`RPG/TinyDungeon.hex`）：一人称の探索中に切替、箱、転送、視点の回転があり、遭遇時は進むか退くかを選ぶ。 ラッシュ案：からくり倉庫で床板の矢印に注意し、一人称の三つの角を進んで指定棚を見つける。 注意：作者は既存ダンジョン作品へのクローンと明記。地形、敵、美術、固有UIを再現しない。

## 第4調査：24企画と重複・移植の保留

第3調査から、作者説明で裏づけられた別IDとして **24件** を追加し、仕組みを確認した通常候補を43→67件に更新。ここでいう通常候補は開発案で、権利の確認・実プレイ・実装・公開を完了した数ではない。著名作品の再現と作者が明記したもの、既存ラッシュ案と近いもの、または操作の根拠が粗い8件は別枠にした。円周率閲覧とモールス練習の2件は作者説明で非ゲームと確認。作者・公式の何らかの確認記録があるのは計96カタログ行。525件は前回と同じ順で、ゲーム集の子・移植差を含めた全ユニーク数は未確定。

### 次の実装に勧める6案
逃げ穴を読む（Hollow Seeker）、乾いた畝への配分（Toyokumono）、帰り道を残す足場（Pawn Path）、片道門の部品回収（Maze Runner）、帯ごとの速度選択（Street Racer）、異形の緩衝材を詰める（Chie Magari Ita）。既存ラッシュとの重複・似た図柄を確認した上で、作品ごとの別エントリー、固有ルール、短い目標、縦横とキー・タッチの実測を付ける。

### 作者説明で仕組みを確認した24件
- [Chri-Bocchi Cat](https://github.com/obono/ArduboyWorks#products)（`Arcade/chribocchi.hex`）：左右位置を調整して、落ちる箱を繰り返し跳ね返す。 独自案：風船を三色の小さな受け皿で下から押し、空中の色輪に次々通す。
- [Helii](https://github.com/BHSPitMonkey/Helii-Arduboy)（`Action/Helii.hex`）：押すと浮上する単一入力で、上下の壁が迫る通路を抜ける。 独自案：空気で上下するシャボン玉で、開閉の時刻が異なる紙の門を通り抜ける。
- [The Social Distance Gamer](https://github.com/msanatan/TheSocialDistanceGame)（`Action/thesocialdistancegame.hex`）：方向入力でほかの移動体との接触を避ける時間を延ばす。 独自案：混雑した図書返却所で、行き交う棚ワゴンの進行方向を読んで空白を確保する。
- [Forest Trader](https://github.com/brian-smith-github/arduboy_forest_trader)（`Action/ForestTrader.hex`）：町ごとの売買・指定配送と、町の間の移動中に損傷を避ける操作が分かれる。 独自案：学園祭で欲しい材料が違う二つの出店を巡り、運ぶ順番と橋の通り方を選ぶ。
- [Maze Runner](https://github.com/FreezingSnail/Maze-Rider)（`Action/MazeRunner.hex`）：一方通行マスや階の移動を使って複数部品を回収する。 独自案：片道門を使い、違う高さに置かれた三枚の地図を集めて逃げ道をつなぐ。
- [Sub Hauler](https://github.com/FreezingSnail/sub-hauler/blob/main/docs/design.md)（`Action/SubhaulerFX.hex`）：現行版では外からの移動と停泊中の整備を分け、装備の条件で通れる水域が変わる。 独自案：水槽掃除ロボを停めてノズルを替え、狭い水路ごとに異なる道具で汚れを取る。
- [DownDraft](https://github.com/tonym128/downdraft)（`Action/DownDraft.hex`）：落下中に足場と危険を避け、一時減速などで難所を通過する。 独自案：紙ふぶきの箱を風で下ろし、減速の扇を一回だけ使って目印まで運ぶ。
- [Toyokumono](https://github.com/obono/ArduboyWorks#products)（`Action/toyokumono_v0.10.hex`）：雨雲を呼び、水を与えることが収穫につながる。 独自案：畝ごとに異なる湿り気の目安を見て、二つの雨粒を配分して育ち方を揃える。
- [Hollow Seeker](https://github.com/obono/ArduboyWorks#products)（`Arcade/hollowseeker.hex`）：前へ進みながら、迫る障害に押しつぶされないくぼみを探す。 独自案：回転する工作台にある切り欠きへ部品を退避させる。
- [Zoo Escape](https://github.com/ferjerez/ZooEscape)（`Action/ZooEscape.hex`）：障害の種類に応じ、跳ぶか走るかをタイミングで切り替える。 独自案：清掃ロボの折り畳みアームにはまたぎ、移動スポンジには加速で対応。
- [You Wont Survive](https://github.com/AstroAndre/YouWontSurvive)（`Arcade/YouWontSurvive.hex`）：上下だけで移動し、向こうから来る障害を一つ避けるごとに加点される。 独自案：上下二段の搬送路を切り替え、割れやすい模型を行き交う台車から避ける。
- [Chie Magari Ita](https://github.com/obono/ArduboyWorks#products)（`Puzzle/chiemagari.hex`）：異なる形の10片を互いに重ならないよう枠内に収める。 独自案：4つの緩衝材を回し、楽器箱の形に合わせて収める。
- [Xmas Tree](https://github.com/MrBlinky/Arduboy/tree/master/xmastree-minigame)（`Misc/xmastree.hex`）：大きな片を小さい片に重ねられない条件で、一片ずつ順に移していく。 独自案：実験用の入れ子容器を、底の広さが逆転しないよう三つの台で並び替える。
- [ArduGods](https://github.com/resetreboot/ardugods)（`Puzzle/ArduGods.hex`）：集めた支持が次の競争で使える力になる。 独自案：観客の拍手で工具が充電される実演会。小さな作業を先に見せるか、大きな作業に進むかを選ぶ。
- [Pawn Path](https://github.com/franalvarez21/PawnPath)（`Puzzle/PawnPath.hex`）：一回・二回で崩れる床と壊れない床があり、一部モードで盤面も生成される。 独自案：足場の残り回数を表示し、帰り道を一枚残して標本を二つ拾う。
- [SOS](https://github.com/ExpensiveNotes/ArduBoySOS)（`Puzzle/SOS.hex`）：二種の文字を置き分け、特定の三文字列を多く完成させる。 独自案：色の違う二種類のピンで、ラウンドごとに表示される三点模様を重ねて作る。
- [Banononsense](https://github.com/obono/ArduboyWorks#products)（`Puzzle/bananonsense_v0.02.hex`）：文字の中から指定の単語を探し当てる。 独自案：便箋に散らばる文字を順に指し、そのラウンド固有の合言葉を見つける。
- [Tiles](https://github.com/FrankVanDeVen/Tiles)（`Puzzle/Tiles.hex`）：手持ちの形を順に置いて縦横一列を消し、置けない場合の交換回数に上限がある。 独自案：机上のふせんを形ごとに貼り、列を完成して余白を作る。交換は一回だけ。
- [Curse of Astarok](https://github.com/Press-Play-On-Tape/The-Curse-Of-AstaroK)（`Puzzle/curse.hex`）：記号の組み合わせで使える能力が変わり、成果を持ち帰るかさらに難所へ進むかを選ぶ。 独自案：天気の記号を合わせ、発電をここで保存するか、次の強風でより多く集めるか選ぶ。
- [Knight Move](https://github.com/obono/ArduboyWorks#products)（`Puzzle/knightmove.hex`）：チェスのナイトの移動を使う、盤面上のアクションパズル。 独自案：固定のL字を描いて歩く測量ロボで、障害を飛び越えて三つの目印を点灯する。
- [Stairs Sweep](https://github.com/obono/ArduboyWorks#products)（`Puzzle/stairssweep.hex`）：通常の落下ブロックは横一列で消えるが、混じる敵は別のボールで処理する。 独自案：工作台のネジは行が埋まると片付き、磁石付きの異物だけ別レバーで吸い取る。
- [New Blocks on the Kid](https://github.com/bateske/NewBlocksOnTheKid)（`Puzzle/NBOTK.hex`）：ランダムな横位置から落ちる単独ブロックを左右に動かし、行完成を狙う。 独自案：一個ずつ落ちる板で線路をつくり、列の除去ではなく連続した通路を完成する。
- [Street Racer](https://github.com/marggines/Street-Racer)（`Racing/StreetRacer.hex`）：速度段階と走行帯で加点が異なり、停止すると点が減る。 独自案：仕分け帯ごとに許容速度が変わる床で、得点と安全を両方維持しながら巡回する。
- [ArduSoccer](https://github.com/jhhoward/ArduSoccer)（`Sports/ArduSoccer.hex`）：同じ二つのボタンが、所持時はパス・シュート、非所持時は選手交代・タックルになる。 独自案：2ボタンの気球中継。荷物ありは渡す・降ろす、なしは係交代・キャッチに文脈で変化。

### 仕組みの記述はあるが別計上を保留した8件
- [Lasers](https://github.com/obono/ArduboyWorks#products)（`Arcade/Lasers.hex`）：色を反転して同色の光を受ける。 独自案：風の向きに合う帆へ変更して、条件の合う送り風だけ通す。 作者が特定シューティング作品風と明記。二極の固有視覚、弾幕、得点方式の再現は保留。
- [Pipe Boy](https://github.com/Glitsch3n/arduboy-game-collection#pipe-boy)（`Action/PipeBoy.hex`）：液体が到達する前に接続片を置く。回転だけでなく、新しい片の追加が主な操作。 独自案：風が届くまでに旗を置き、進む枝を増やすか後回しにするか選ぶ。 既存Pipe Dreamを作者が参照。Waternetと同じ見た目・遊びにしない、別計上の前に操作差を確認。
- [ArduLO](https://github.com/jonthysell/ArduLO)（`Puzzle/ArduLO.hex`）：押した箇所周辺の灯りが反転し、全消灯を少手数で目指す。 独自案：選んだ係が向き合う旗だけ反転する小さな合図盤。 作者が既存パズルのクローンと明記。Lite Out・5x5も近いのでルール別に重複調査。
- [Term Twirl](https://github.com/justecorruptio/term_twirl)（`Puzzle/termtwirl.hex`）：文字を拾い直しながら並べ、できた語を確定する。 独自案：意味が合う仮名を決まったリズムで配置し、意味の合う短句を一つだけ作る。 作者が他作品のクローンと明記。辞書・出題・画面表現は使わない。
- [Single Ennead](https://github.com/justecorruptio/single_ennead)（`Puzzle/single_ennead.hex`）：配置したカードの数と隣接カードの数を比べて所有を切り替える。 独自案：方向ごとの風の強さで区画の向きを変える、カードや対戦を使わない独立パズル。 作者が他社RPG内ゲームのdemakeと明記。元盤面、カード、用語、獲得方式は利用しない。
- [Hex Pipe](https://github.com/justecorruptio/ardu_hex_pipe)（`Puzzle/HexPipe.hex`）：六角形の接続片を回転させ、場所を固定しながら全体を接続する。 独自案：導線の確認に使える留め具を一個だけ置く、独自の周回路パズル。 既存Hexapipesの特定モードの再現で、Waternet系とも近い。独立性が確認できるまで別計上しない。
- [SameGame](https://github.com/obono/ArduboyWorks#products)（`Arcade/Samegame.hex`）：同種で接しているブロックのまとまりを消す。 独自案：同じ記号の短い電線束を片づけると、別の通路が開く道具整理。 既存の定番ゲームの移植型。他候補と同じルールを何本も数えない。
- [Bone Shakers](https://github.com/jhhoward/BoneShakers)（`Racing/BoneShakers.hex`）：一輪車を走らせてコースを競うことまでを作者説明で確認。 独自案：ペダルよりバランスを優先する、傾きで木道を傷めず進む一輪練習。 作者が有名な既存レース作品を一部参考と明記。固有のコースと人物は不採用、操作詳細は未確認。
