# ミニゲームラッシュ：原題と旧枠の置き換え台帳

基準： [main `b86460732ca09ddeb4a44bdf98335599c1a20b50`](https://github.com/YIICTSC/math-rogue/tree/b86460732ca09ddeb4a44bdf98335599c1a20b50) の登録という意味で「現行」。この資料自体は機能変更・配信確認ではない。

## 既存10・実装予定3・追加候補2の命名

メイン表記は「原題を読める表記：学習ローグ版の副題」、副表示は「原作：原題 — 作者／学習ローグ向けアレンジ」。ENは “Based on [source title] by [author] · Learning Rogue adaptation”。原作者やArduboyの公式版／提携／公認と読める表記・ロゴは使わない。名称表は著作権表示・ライセンス全文・BSD非公認条件・別の商標確認の代替ではない。固定一次資料・対象コード・許諾・シリーズ別版の詳細は[許諾台帳](https://github.com/YIICTSC/math-rogue/blob/4fb8581717f7d6657716082c10915bfcedcbf031/docs/rush-arduboy-source-license-audit.md)。

| 区分 | 現在の保存／登録キー | 日本語 | かな | EN | 原題・作者副表示 |
| --- | --- | --- | --- | --- | --- |
| 現行 | `roof/hopper-spire-pilot` | ホッパー：学園の塔 | ほっぱー：がくえんの とう | Hopper: Academy Spire | Hopper — OBONO |
| 現行 | `gym/pocket-breakout-v` | ブレイクアウトV：魔法科ラリー | ぶれいくあうと ぶい：まほうか らりー | Breakout-V: Crystal Rally | Breakout-V — boochow（SebGoscikのArduBreakoutとは別作） |
| 現行 | `lab/pocket-hollow-seeker` | ホロウシーカー：標本回廊 | ほろうしーかー：ひょうほん かいろう | Hollow Seeker: Specimen Hall | Hollow Seeker — OBONO |
| 現行 | `roof/pocket-flappy-ball` | フラッピーボール：風渡り | ふらっぴーぼーる：かぜわたり | Flappy Ball: Spellwing | FlappyBall（別名 FloatyBall；カタログ Flappy Ball）— Chris Martinez、改変 Scott Allen |
| 現行 | `lab/pocket-waterline` | ウォーターネット：学ロ水路 | うぉーたーねっと：がくろ すいろ | Waternet: Academy Waterworks | Waternet — Willems Davy |
| 現行 | `yard/pocket-pawn-path` | ポーンパス：灯旗の小径 | ぽーんぱす：とうきの こみち | Pawn Path: Lantern Trails | Pawn Path — Fran J. Alvarez |
| 現行 | `yard/pocket-cloudgarden` | とよくもの：雨雲庭園 | とよくもの：あまぐも ていえん | Toyokumono: Cloud Garden | Toyokumono — OBONO |
| 現行 | `roof/pocket-rooftop-rescue` | ルーフトップレスキュー：屋上救助隊 | るーふとっぷ れすきゅー：おくじょう きゅうじょたい | Rooftop Rescue: Academy Airlift | Rooftop Rescue — Bert van’t Veer |
| 現行 | `yard/pocket-maze-rider` | メイズライダー：一輪車の迷路 | めいずらいだー：いちりんしゃの めいろ | Maze Rider: Unicycle Maze | Maze Rider（リポジトリ Maze-Rider、カタログ／フォーラム Maze Runner）— FreezingSnail |
| 現行 | `lab/pocket-joinery` | ちえまがりいた：組木ラボ | ちえまがりいた：くみき らぼ | Chie Magari Ita: Joinery Lab | Chie Magari Ita — OBONO |
| 実装中 | 未採番・既存名を変更しない | レーザーメイズ：光の温室 | れーざーめいず：ひかりの おんしつ | Laser Maze: Light in the Greenhouse | Laser Maze — Frank van de Ven（LaserTankとは別作） |
| 実装中 | 同上 | ピクロス：星座パネル | ぴくろす：せいざ ぱねる | PiCross: Constellation Panel | PiCross — Press Play On Tape（一般ジャンルや他製品との同一性・公式性を示さない） |
| 実装中 | 同上 | アルデュレーサー：学園タイムトライアル | あるでゅれーさー：がくえん たいむとらいある | ArduRacer: Academy Time Trial | ArduRacer — Tony Mamacos（FX版は同系統別配布） |
| 将来候補 | 未採番 | ポケットチ：ひな鳥の一日 | ぽけっとち：ひなどりの いちにち | Pocketchi: A Chick’s Day | Pocketchi — Fran J. Alvarez |
| 将来候補 | 未採番 | モンタナ：空席カード | もんたな：くうせき かーど | Montana: Open Slots | Montana（スケッチ見出し Montana 2）— Frank van de Ven |

## 最新決定：ジャンル別、新収録数に上限なし

旧章の世界観や各話を残す必要はない。新しい進行はジャンル別のステージ。下の現行258／旧248は**互換性の棚卸しだけ**で、収録の上限・目標・一対一の割当てにはしない。現行Pocket 525件は作品候補の母集団であり、ツール、利用許諾未確認、版違い・同ゲームの再配布、同名別作品を含む。適用可能な**個別の作者許諾を確認できた実ゲーム**を順次収録し、許諾待ち・派生元曖昧は保留、非ゲームは除外。同名だけでは統合せず、版違いだけでは新規作品と数えない。

| 新ジャンル群 | 現登録キーとの推奨対応 | ステージ代表課題（旧ボス枠の置換先候補） |
| --- | --- | --- |
| 反応・精密操作 | `gym/pocket-breakout-v`、`roof/pocket-flappy-ball`、`roof/pocket-rooftop-rescue` | 限定ショット達成、複数の風門を通過、救助の連続成功 |
| 回避・移動 | `roof/hopper-spire-pilot`、`lab/pocket-hollow-seeker` | 高さ目標、連続する閉鎖を生き残る |
| 経路・接続 | `lab/pocket-waterline`、`yard/pocket-pawn-path`、`yard/pocket-maze-rider`、Laser Maze（実装中） | 分岐のある水路、使い切り足場、複数のゴールへ送光 |
| 空間・論理 | `lab/pocket-joinery`、PiCross（実装中）、Montana（候補） | 全ピースを収める・行列を修復・制限手数で整理 |
| 育成・資源配分 | `yard/pocket-cloudgarden`、Pocketchi（候補） | 水不足を防ぎ複数の芽を育てる |
| レース・ハンドリング | ArduRacer（実装中） | チェックポイントを通過して規定タイム以内 |
| 未充足：観察・記憶・リズム・長考 | 既存8枠の旧IDを監査履歴に保全し、該当ジャンルの独立ソース確認を別タスクにする | 小ルールと代表課題を別に登録。タイトル名で分類せずプレイ上の判断で分類 |

各エントリーは `stableGameId` と `genreStageId` を別にする。現在のPocketキーとベスト、旧章スコア、発見キー、ミックス記録の読み込みを保持。旧章番号を新ジャンル番号として転用したり、既存の発見済みを unrelated な別作品に移したりしない。必要な場合は旧セーブの記録を読み取り専用に残し、新ジャンル進行は新しい版付き領域に記録する。旧IDは互換・履歴用であり、ユーザー向け旧世界観を維持する義務ではない。学習休憩はゲーム登録数に含めず維持。旧ボスの代わりはジャンル別の代表課題でよい。ジャンル展示と、ミックスの観察・記憶・タイミング・計画の選出タグは別のメタデータとして扱う。

## 旧版の棚卸し：旧248枠（別作品数ではない）

- [章登録](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/catalog.ts)／[実際の章定義](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/action/games.ts)：10章×（基本9＋追加14＋ボス1）＝240。通常の章プレイと図鑑／選択の旧枠。各章にはボスが1つあり、ボスもArduboyアレンジに置き換える。章で遊ぶのは1走8Rで、その章の240件全部を1回に出す意味ではない。
- [ミックス回転](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/rushRotation.ts)／[進行](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/engine.ts)：通常アクション230、独自の観察・記憶・タイミング・作戦8、現行のArduboy10、ボス10（通常と共有）＝258のユニークな有効登録。定数 `RUSH_ENTRIES` は非ボスだけ取り出すため248だが、別経路でボス10が出る。**残りの旧ゲーム248＝通常230＋共有ボス10＋ミックス専用8**。ロードマップ上の将来Arduboy元作品件数や許諾済み件数とは無関係。
- ミックスは1ブロック8R（通常アクション4、混合3、ボス1）。既存の分類で特殊枠は observation / memory / timing / planning、計4系統から1系統ずつ除く。現在のPocket作品は timing 3・planning 7に寄る。そのまま旧8枠を削除すると observation / memory が空き、回転が壊れる。新規版で各カテゴリを成立させ、先頭run限定・近接familyの回避・ボスのfamily避けは同等の制約または適用される新制約で試験する。
- 8R、通常／ミックス／図鑑の枠、学習休憩・学習結果は維持。旧世界観・章構成・各旧ゲームの勝敗条件はジャンル設計に合わせて変更可。学習問題は置換ゲームとして数えない。ボスの演出・回復・学習への切替とボスのゲーム内容は分離する。
- [現行ランタイム](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/engine.ts)のPocket完了ルートは `rush` 専用。[選択／描画](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/AfterSchoolRush.tsx)と[発見](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/discovery.ts)では通常の発見が `CATALOG` のキーで判定されるため、タイトルの更新やゲーム受け入れ先の追加だけで、通常・図鑑・ボスの対応が完了するわけではない。通常・図鑑・ボスの入力引継ぎ、勝敗、発見と再開を各入口で試す。
- [旧スコアキー](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/rules.ts)の `learning-rogue:after-school-rush:best:v1` と `learning-rogue:after-school-rush:story:v1`、[発見キー](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/discovery.ts) `learning-rogue-mini-rush-story-encounters-v1`、[Hopper個別](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/pocket/spire/spireEntry.ts) `learning-rogue:hopper-spire:v1`、[他Pocket共通](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/after-school-rush/pocket/licensedEntries.ts) `learning-rogue:licensed-pocket-wave:v1`、表の既存登録キーは維持。旧章順は旧記録を解釈するマッピングとしてのみ維持。旧形式から新しい内容に入口が変わっても保存IDは移さず、発見の意味とハイスコア比較が変わる場合は、旧記録を消さず区分する。
- 同じ `action-n`／`cross-n` は各章に存在し、必ず `chapter/id` で照合する。テニスと野球は選出上の同じ物理family（別ID）。特殊仕様は `gate/cross-2`（コース選択）、`roof/cross-4`（気球）、`classroom/cross-13`（ノート経路）、`lab/cross-13`（一筆軌跡）。全部を同一ゲームとして数え直さない。

### 旧ミックス専用8キー

- 観察：`gate/keyhole`、`gate/lost-name`
- 記憶：`classroom/after-class-roll`、`library/memory-cover`
- タイミング：`yard/high-five`、`lab/lens-focus`
- 計画：`gate/quiet-zone`、`music/bar-count`

### 旧240キーの全件索引

各行は接頭辞の章と `action-1…9`、`cross-1…14`、`action-10` を組み合わせる。章をまたぐ同じ番号は別ID。

- `gate`： 基本1–9＝閉門ダッシュ／なわのトンネル／チャイムをつかめ／門前のおつり／門柱のてっぺん／カバンのシーソー／通行証を追え／門の大きな荷物／合図の鈴。追加1–14＝校門ホームラン／門前ラリー／校門ドリブル／通学路アプローチ／GP・校門スタート／ダンジョンズ・門の盾／航路・門を越えて／RPG・門前の池／クラフト・石畳採掘／門前レシーブ／忘れ物スライド／鐘楼へのひと跳び／門番の反撃修行／帰宅便フック。ボス＝門番ミミック。
- `classroom`： 基本1–9＝机から机へ／消しゴムの雨／消しゴムシュート／プリント回収／そっと運ぶ花瓶／黒板クリーナー／教室を飛び出せ／飛んでくるノート／教室の的あて。追加1–14＝チョークの強打／教室ミニコート／机間ドリブル／廊下の一打／GP・机間スラローム／ダンジョンズ・黒板の盾／航路・机からフック／RPG・教室アクアリウム／クラフト・机の結晶／黒板前のアタック／窓ぎわコイン便／消しゴムのリターン／ノートを運ぶ橋／黒板鉱山。ボス＝黒板の大あらし。
- `store`： 基本1–9＝焼きたてキャッチ／おやつを届けて／おつり大回収／購買カート／大箱を動かせ／パンの空中キャッチ／フルーツシュート／暴れるミミック／棚の上まで。追加1–14＝パン屋のフルスイング／おやつ返球リレー／購買部カップ／パンかごアプローチ／GP・購買カート便／ダンジョンズ・おやつ防衛／航路・棚から棚へ／RPG・お昼の釣り便／クラフト・氷の倉庫／おやつのトス／小銭の大そうじ／閉店ドリブル／ラストオーダー便／釣れたらいただきます。ボス＝閉店前の大注文。
- `yard`： 基本1–9＝放課後ハードル／ボールの雨をよけて／校庭コインリレー／空き缶シュート／風の本タワー／草むらを追え／用具庫までダッシュ／みどりに駐車／ボールを輪へ。追加1–14＝校庭ホームラン競争／校庭センターラリー／サッカー・突破の一歩／ゴルフ・風の一打／GP・校庭サーキット／ダンジョンズ・砂の反撃／航路・校庭横断／RPG・校庭の釣り堀／クラフト・校庭採石場／バレー・校庭アタック／帰宅ダッシュ・連続段差／ドッジの回避リレー／サッカー・用具庫カップ／野球・風向き勝負。ボス＝つむじ風の通り道。
- `library`： 基本1–9＝本棚アスレチック／本をキャッチ／静かに運ぼう／しおりを追え／本の山をたおすな／図書ワゴン／ホコリ大そうじ／本のすき間／返却のリズム。追加1–14＝本棚のすき間打ち／しおりラリー／静かなドリブル／図書室アプローチ／GP・本の回廊／ダンジョンズ・古書の盾／航路・高い本棚へ／RPG・図鑑の魚／クラフト・石の書庫／本を落とすな／司書のキャッチ修行／図書館の月釣り／書庫の守り手／返却口のワンショット。ボス＝屋根まで本棚登り。
- `lab`： 基本1–9＝実験室の電撃／フラスコのバランス／結晶をねらえ／泡をキャッチ／試験管を運べ／実験グライダー／こぼれた液体／実験室のミミック／装置の上へ。追加1–14＝結晶スラッガー／実験ラリー／磁力ドリブル／実験室のホールイン／GP・実験コース／ダンジョンズ・結晶反射／航路・浮遊装置／RPG・水槽の大物／クラフト・結晶ラッシュ／実験室の反発ボール／泡の空中散歩／化石を掘り出せ／ロケットの航跡／電撃の切り返し。ボス＝暴走する回路盤。
- `gym`： 基本1–9＝バスケット・ワン／体育館ハードル／ドッジの特訓／リバウンドキャッチ／移動するまと／ボールを追いかけろ／マット運び／平均台の風／ホイッスルダッシュ。追加1–14＝野球・決めろ強打／テニス・二球ラリー／サッカー・体育館カップ／ゴルフ・インドアショット／GP・体育館ジムカーナ／ダンジョンズ・特訓の盾／航路・リング横断／RPG・遠征の釣り／クラフト・体育館の鉱脈／バレー・速攻アタック／バスケ・空中フィニッシュ／テニス・ロブの達人／野球・送りバント／バレー・つなぐ二球。ボス＝三列ターゲット決戦。
- `music`： 基本1–9＝左右の太鼓／音符のキャッチ／指揮者の合図／楽器は大事に／音符を追え／ステージを駆けろ／ゆれるマイクスタンド／ドラム缶ジャンプ／光のスポット。追加1–14＝音速バッティング／音符のリターン／ビートでドリブル／メロディーショット／GP・リズムレーン／ダンジョンズ・拍子の盾／航路・音のかけ橋／RPG・音楽室の釣り便／クラフト・音の原石／アンコールスパイク／合奏のビートラッシュ／演奏会のリバウンド／タクトの反撃／ステージの一振り。ボス＝消えかけの合奏。
- `roof`： 基本1–9＝屋上グライダー／屋根づたい／風見計のリズム／強風バランス／風の小包／アンテナの先へ／流れ星をキャッチ／空飛ぶ猫を追え／屋上のまと。追加1–14＝天空ホームラン／風のラリー／屋上ドリブル決戦／雲までアプローチ／GP・屋上スカイレーン／ダンジョンズ・風の反撃／航路・空渡りフック／RPG・屋上の星釣り／クラフト・空の結晶／空中レシーブ／雲間のフックリレー／帰宅ダッシュ・屋根の階段／風を読むナイスショット／星空グライド。ボス＝風見計の大暴走。
- `festival`： 基本1–9＝開幕ダッシュ／屋台カーを止めろ／景品をキャッチ／金色の紙ふぶき／おまつり太鼓／お祭りの大そうじ／看板のてっぺん／ミミック最終勝負／空へシュート。追加1–14＝文化祭ホームラン／テニス・お祭りラリー／サッカー・文化祭カップ／ゴルフ・屋台ホール／GP・文化祭グランプリ／ダンジョンズ・祭りの奥義／航路・灯りのかけ橋／RPG・お祭り釣り大会／クラフト・宝石屋台／バレー・文化祭マッチ／サバイバー・おばけ包囲網／バスケ・花火シュート／文化祭アンコール便／最後の星をつれ。ボス＝放課後の点灯式。
