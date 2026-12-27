# 学習ローグ フロンティア開発手帳

基点 6c71c46f。作業ブランチ frontier-quarter-renewal。ダンジョン探索の動作確認版を先行して main に統合し、その後も全体完成まで開発を続ける。前回ファイルを上書きする前にリモートの作業ブランチと最新 main を取得し、既存の作業と競合しないことを確認する。

## 設計調査と優先順位

[Caves of Qud](https://www.cavesofqud.com/) の固定地点と生成地形、歴史・勢力の相互作用、[Elin](https://store.steampowered.com/app/2135150/Elin/) の冒険・サバイバルと生産・住居づくりの往復を参考にする。独自の方向として、灯りを消耗して探索した場所の記録を拠点に持ち帰り、研究や交易で次の旅の条件を変える。

|現行判定|対象|扱い|
|---|---|---|
|維持|world.ts のシード生成と遺跡、delve.ts の消耗・遭遇、仲間の行動、セーブ、既存の学習・音声経路|新しい描画から既存アクションを呼び、消耗や報酬の二重処理を防ぐ|
|実装済み・拡張が必要|building.ts の家屋5段階と製作、factions.ts の評判と支援|住民の役割、在庫と稼働時間、他勢力への影響を追加|
|一部|world.ts の住民の生活時間、Town.tsx の広域移動、Delve.tsx の見取り図|オフスクリーン処理と連続した地点内移動を作る|
|未実装|全域の斜投影、屋根遮蔽、方向別の作業動作、自由建築、店舗への仕事の委任|衝突と表示を共通の配置データで管理|
|採用外|参考作品の固有設定、素材、過激な描写|既存の学習ローグの設定を守る|

## 初回の実装

- ART.md を制作基準にした。既存の顔絵、図鑑、技アイコンは再利用。正面通路の壁絵や戦闘演出用のイラストは斜めタイルに転用しない。屋内、街のパーツ、主人公方向別、作業・戦闘、NPC、季節、アイテムは新規制作が必要。
- ImageGenの原画 1254×1254 を透過WebPに変換。public/sprites/frontier-quarter/ruins.webp に床4、壁1、探索対象8、灯り1を収録。樹木と家は同梱の試作のみで実装数に含めない。QuarterSurvey.tsx の sprites が切り出し座標と表示幅・接地点。壁の向きと継ぎ目の再調整が必要。
- 地下探索→見取り図に QuarterSurvey を追加。既存の紙地図と操作を維持。ランタンは現在地を示す地図記号。未知のセルは周囲1マスまで表示し、未踏地点のイベントを隠す。壁は対象の前で透過。タップは経路照会のみ。安全側に倒して未解決の扉・罠・敵から先を表示しない。既存の撤退操作は有効。
- 状態は Adventure v5 のまま。school-adventure の8スロット・チェックサムに変更なし。カメラと目的地はマップを閉じると破棄。将来配置情報を永続化する際は旧データの退避と移行試験を先に行う。
- node scripts/test-school-trpg-adventure.mjs で144フロアの既存回帰とセーブ移行等を確認。CHROMIUM_PATH=/usr/bin/chromium SHOTS=docs/frontier-renewal node scripts/test-frontier-quarter.mjs で全81セル×4高度の投影往復、経路、霧、タッチ、拡大、復帰を検証。quarter-*.png は Chromium の固定マップによる実コンポーネントの撮影（390×844、844×390、1200×850）、ゲーム全体の実プレイ写真ではない。

## 次の作業

1. 実ゲームのタイトルから新規・旧セーブで地下へ入り、見取り図と操作、画面回転を再確認。未解除の罠から直前マスへ戻る場合とショートカットの扱いを delveDestination に合わせる。
2. ImageGenで既存主人公資料に基づく方向別スプライト、壁の両方向と角、床の接続を制作。探索本画面へ移して移動・衝突・追従・パン・ピンチを実装。移動は1歩ごとにエンジンに判断させ、遭遇・消耗・選択時に停止。自動で危険に踏み込まない。
3. 既存のワールド住所と新設する地点内座標を分け、街・森林・農園・屋内・戦闘へ展開。画面上部に状態と時間・位置、下部に文脈別操作を配置。その後、指示書4〜8期の制作・検証を継続。原画数の水増し禁止。全アセット台帳、環境作用、生活シミュレーション、経営、学習連携、長期プレイ、端末性能、指定16画面と10職の検証、CI、最終統合は未完。

初回ローカル検証は型チェック、英語監査、Web・サーバービルド成功。容量対策のため Web は pre/post と public の一括コピーを省いた。実際の配布物一式とリモートCIは別途確認する。

## 地下見取り図からの移動（bb9c755c の続き）

- 既存の plannedWalk と地図を同じ walkRoute 判定に統合。探索済みの行先を選び、経路を確認して移動する。12歩で区切り、各歩の中断判定は既存の地下移動処理を使う。未解除の罠から直前のマスへ退避できる。保存形式の変更なし。
- ホイール、ピンチ、ドラッグ、現在地復帰に対応。地図端はワールドの行と列で制限。ピンチ直後の操作を Chromium で再現して修正。
- node scripts/test-school-trpg-adventure.mjs と CHROMIUM_PATH=/usr/bin/chromium node scripts/test-frontier-quarter.mjs が通過。後者は画面3サイズの単体表示で確認ボタンまでを検証。実ゲームの縦画面で開いた地図は ingame-survey.png。ブラウザ通しテストの一時コピーで待機上限を160秒に延長し、既踏マスへの前進を一度だけ地図のタップと移動ボタンに置換。10→19 の保存位置一致とその後の通しプレイを確認。
- 次は地下探索本画面の方向別主人公・壁と接続床、地図移動後の遭遇・罠による中断の実プレイ検証。上記の街以降の課題も引き続き対象。
- ブラウザ並行時に型チェックが終了137、ブラウザ前進操作も時間切れ。直列再実行で型チェック、英語監査、Web（前回と同じ省容量構成）、server:build、上記ブラウザ検証が通過。

## 地下探索・斜め視点の試作

- 地下の見取り図 → 斜め視点で探索。方向転換・前進は従来の操作。既踏地点を押して移動、現在地で復帰、一人称で従来表示へ。戦闘は既存画面を使う。探索時のカメラは移動毎に再中心化し、地図より近くに寄せる。設定は一時的で保存形式は変更しない。
- frontier-quarter/m20.webp は既存 school-adventure/m20.webp を参照し ImageGen で生成。透過512角、256角×4、北東南西の順に右上・右下・左下・左上を向く。原点は足元、1マス、主人公の衝突判定に従う。試作1人の待機4方向のみ。フラスコを持つ手の一貫性と歩行差分が課題。その他の人物は本人の肖像を使う。
- 次は床の接続と壁の向き、未踏境界の表現、照明・仕掛け・現在地イベントの表示、移動間ズーム維持と補間、他の人物と歩行差分を整えてから主視点への移行を判断する。
- 4方向と戻る操作の単体テスト、Chromiumでの視点切替と縦横撮影（fieldp.png、fieldl.png）、戦闘と再読込の通し確認、型・英語監査、前回と同じ省容量Webビルド、サーバービルドを確認。

## 地下カメラ追従と足元の情報

同じ階では移動後も倍率を維持し、主人公の位置に再中心化。移動前のジェスチャーと経路選択は破棄する。方角の下に未解決の足元イベントを表示し、解除後は消去。node scripts/test-frontier-quarter.mjs で拡大後の移動、中心位置、罠の表示と解除を Chromium で検証。node scripts/test-school-trpg-adventure.mjs も144階とセーブ移行を含め通過。カメラ補間・壁の向き・接続床・歩行差分は未対応。今回の小変更後の全体ビルドと実機確認は未実施。

## 地下の壁と床の境界

- 既踏床の各辺を判定し、進入不可の隣接セルとの境界だけに既存ImageGen壁を方向別に配置。通れないセルの床は描かない。描画順を人物・イベントと統合し、手前の壁は経路や人物と重なると透過する。未踏の部屋の外周は出さない。
- test-frontier-quarter.mjs にマップ端・隣接する床・未踏の開口部・両向きの座標の検証を追加。144階テスト、Chromium通し確認（視点切替・撮影を追加した一時コピー）、型チェック、英語監査、Web（静的コピーとpre/postを除く）、server:build 通過。fieldp.png、fieldl.png 更新。
- 未実装は方位ごとの光源差、床材の接続差分、人物の歩行アニメ、移動補間など。次回は探索中の足場と仕掛けの区別を強化。

## 地下の地形タイル

- ImageGen 透過原画 exec-66d74392-4570-4018-8c96-8157df863f01 を frontier-quarter/ground.webp（768角、3列3行）に変換。左上から水たまり・薄氷・熱した床・湯気・菌糸・帯電床・燃える油・粘る樹脂・油膜。各1マス、地表中央基準、静止。効果は terrainAt の既存処理に従う。地図と地下斜め視点で既踏または道読みの正面に限定。未踏地の自動移動は解禁しない。
- terrain-fixture.png は実コンポーネントに9種を与えた試験用配置。SHOTS=/tmp node scripts/test-frontier-quarter.mjs で3画面幅と索敵範囲を検証。144階テスト・型・英語監査・省容量Web（静的一括コピーとpre/post除外）・server:build 通過。今回の実ゲーム通しと実機確認は未実施。次は地形の作用・残り時間の表示、歩行補間、未対応人物の専用素材。

## 地形を踏んだ場合の予測

既踏床・道読みで確認できる床を選ぶと、現時点の状態で踏んだ場合の主効果、HP損失、疲労、料理消費、防護、地形の変化が続く残りゲーム時間を表示する。遠方への移動途中で変化する状態や機器の放電数までは予測しない。地形判定の一部を fieldHazard と共通化。test-school-trpg-adventure.mjs で料理非消費、帯電床の濡れ有無、護り、期限、144階を検証。test-frontier-quarter.mjs で詳細表示確認。型・英語監査と前回同様の省容量Web・サーバービルド通過。実機、小画面での長文、ゲーム通しの再確認と歩行演出、主人公差分は残る。

## 主人公 f1 と地下の移動補間

- school-adventure/f1.webp を参照し ImageGen 原画 exec-94d4b3ad-ba2d-4a9f-9191-6ab92e654284 を生成。frontier-quarter/f1.webp は透過512角・各256角、m20と同じ北東南西の順、1マス人物層、足元基準。f1-field.png は検証用配置。方向による鞄の位置と足の差分は改善余地あり。
- 隣接移動の描画だけ190ms補間、移動中は地形レイヤーの逆変換でタップ判定。動きを減らす設定と非隣接移動では省略。SHOTS=/tmp node scripts/test-frontier-quarter.mjs、144階、型、英語監査、前回同様の省容量Web、server:build 通過。実機の連続入力、交互の足運び、残る38人、地点内探索の展開は未完。

## 方向別の主人公 10/40 人

- 元絵は school-adventure の同ID。ImageGen原画 exec-18962436（m1,f2,m2,f3）、exec-1d35c43d（m3,f4,m4,f5）を人物別の透過WebPへ。各512角、2×2北東南西、各256角、高さ224、足元240、1マス人物層。8人32方向を追加。待機画で手足の交互差分は未制作。持ち手や鞘の左右差は要調整。
- SHOTS=/tmp node scripts/test-frontier-quarter.mjs で10人の画像デコードと寸法、全40方向の参照、f20の肖像へのフォールバック、動作軽減を検証。actors.webp は検証用配置を撮影した一覧。144階回帰通過。今回は全体ビルド・実機は未確認。次はm5以降とf6以降。f20対応時はテストの代替表示対象を変更する。

## 方向別の主人公 18/40 人

- 元絵は school-adventure の同ID。ImageGen exec-a0cfa9bb（m5〜8）、exec-a9ddcec0（f6〜9）を人物別に透過調整・切り出し。各512角WebP、北東南西4方向、各256角、高さ224、足元240、人物層1マス。actors2.webp は今回の地下テスト配置。
- SHOTS=/tmp node scripts/test-frontier-quarter.mjs で全72方向の参照、画像デコード、追加した不透明画素数・足元位置の範囲検査を通過。node scripts/test-school-trpg-adventure.mjs も144階通過。全体ビルドと実機は今回未実施。m9〜19、f10〜20の22人、持ち手の左右確認、歩行の足差分が残る。

### 方向別立ち絵 第3組
school-adventure の m9〜12、f10〜13 の原画を参照。ImageGen 2シートを4方向に分割して足元を揃え、探索画面に登録。計26/40人。[Chromium 描画](actors3.webp)を確認。SHOTS=/tmp node scripts/test-frontier-quarter.mjs と node scripts/test-school-trpg-adventure.mjs が成功。次は m13〜19、f14〜20 と未登録時テスト対象の変更。動作差分、全体ビルド、実機検証は残る。

### 方向別立ち絵 第4組
school-adventure 原画 m13〜19、f14〜20 を参照し ImageGen 4シートから56コマを追加。f18〜20 は外周の白背景を除去。全40人の探索用立ち絵4方向が登録済み。[Chromium 描画](actors4.webp)。未登録の代替表示はテスト用 future で確認。SHOTS=/tmp node scripts/test-frontier-quarter.mjs と node scripts/test-school-trpg-adventure.mjs 成功。次は歩行中の動作差分と操作連携。左右での持ち物の整合、全体ビルド、実機検証は未完。

### 歩行の試作 m20
m20.webp を ImageGen に参照し 4方向×4コマを m20_walk.webp に格納。128px角、1歩190ms。移動時のみ立ち絵と交代し、動きの軽減時は停止。SHOTS=/tmp node scripts/test-frontier-quarter.mjs で Chromium の描画オフセット4点と終了時透過を確認。node scripts/test-school-trpg-adventure.mjs 成功。左右脚の交替が弱い箇所の再作画、他39人、実機、ビルドが残る。

### 歩行 f1・m1
各探索用立ち絵を ImageGen に参照し各16コマ追加。歩行画像のロード完了前は立ち絵を維持。交代でアニメーション解除。SHOTS=/tmp node scripts/test-frontier-quarter.mjs で2人の歩行と途中交代を確認、node scripts/test-school-trpg-adventure.mjs 成功。歩行3/40。足の交替が弱い点、回線遅延時の実機確認、残り37人、全体ビルドは未完。

### 歩行 f2・m2
各立ち絵を参照して ImageGen で4方向各4コマ追加。SHOTS=/tmp node scripts/test-frontier-quarter.mjs に f2_walk 配信保留中の一歩で立ち絵の不透明度と歩行画像の非表示を確認する試験を追加。配信後の歩行、交代、node scripts/test-school-trpg-adventure.mjs 成功。歩行5/40。次は f3・m3（テスト交代先を更新）、左右の足運びと装備位置の整合、実機と全体ビルド。

### 歩行 f3・m3
各探索立ち絵を ImageGen に参照し32コマを追加。SHOTS=/tmp node scripts/test-frontier-quarter.mjs は walkers とファイル一覧を照合し全登録者の歩行・途中交代と全112コマの不透明面積・足位置を検査。node scripts/test-school-trpg-adventure.mjs ともに成功。歩行7/40。次は f4・m4。左右脚の交替や装備の連続性は目視調整が必要。実機・全体ビルド未確認。

### 歩行 f4・m4
探索立ち絵から ImageGen で32コマを追加。SHOTS=/tmp node scripts/test-frontier-quarter.mjs で9人144コマ検査、通行可能な41→40→31→32→41の連続移動で表示行とアニメーション数を確認。node scripts/test-school-trpg-adventure.mjs 成功。次は f5・m5。左右の足運び、楽器の形、実機、全体ビルドは要確認。

### 歩行 f5・m5
各探索立ち絵を ImageGen に参照して32コマ追加。SHOTS=/tmp node scripts/test-frontier-quarter.mjs で m5_walk の404時に移動中の立ち絵が不透明なこと、復旧後の歩行、11人176コマと4方向切替を確認。node scripts/test-school-trpg-adventure.mjs 成功。次は f6・m6。足運びや持ち物の連続性、実機、全体ビルドは要確認。

### 歩行 f6・m6
探索立ち絵から ImageGen で32コマを追加。WALK_SHOTS=f6,m6 SHOTS=/tmp node scripts/test-frontier-quarter.mjs で指定者の移動110ms時点を4方向で保存可能にした。[Chromium 比較](stride6.webp)。13人208コマの検査と node scripts/test-school-trpg-adventure.mjs 成功。次は f7・m7。工具の左右や足運び、実機と全体ビルドは要確認。

### 歩行 f7
ImageGen で弓使い16コマ追加。m7 は利用上限で未生成。WALK_SHOTS=f7 SHOTS=/tmp node scripts/test-frontier-quarter.mjs で南東の20/70/120/165msを撮影。[比較](cycle7.webp)。14人224コマと node scripts/test-school-trpg-adventure.mjs 成功。次はm7、足運び調整、実機とビルド。

### ダンジョン探索の先行確認版
斜め視点を探索開始時の標準にした。隣接床をタップして「一歩進む」で未探索・遭遇・階段にも手動移動。罠・ルーンの退路制限と遠距離自動移動の危険回避は維持。戦闘は従来の戦闘画面。一人称へ切替後は地図から斜め視点へ戻れる。
[探索画面](delve.webp)。SHOTS=/tmp node scripts/test-frontier-delve.mjs で実コンポーネントと遷移処理を Chromium 390×844、844×390、1200×850 で入場・一歩・引き返し・地上帰還。node scripts/test-frontier-quarter.mjs と node scripts/test-school-trpg-adventure.mjs 成功。守護者・階段への移動で従来操作と状態を比較。型検査・英語監査・省容量Webビルド（静的一括コピーとpre/post除外）・server:build 成功。依存同期と大きなチャンクの警告あり。
全体は開発継続。歩行14/40、残りは方向別立ち絵で移動。次はm7。全編通し、実機、長時間、地域別素材と拠点は未完。

## 斜め視点の歩行 40/40
既存の方向別原画を参照してImageGenでm7〜19、f8〜20の26人を追加。4方向×4コマ、透過WebP。立ち絵と名簿を共通化。[6人のゲーム画面](walk40.webp)。
WALK_SHOTS=m7,f8,m12,f15,m19,f20 SHOTS=/tmp node scripts/test-frontier-quarter.mjs で全640コマの透過面積・接地、方向転換と交代を確認。前節のdelve、adventure、英語監査、省容量Web、serverビルドも成功。全コマの衣装細部や左右の足運びは目視精査の余地あり。次は探索画面で片手ズームを可能にする。

## 歩行版main 131a6eca の次
探索の現在地ボタン下に拡大・縮小を追加。横画面で右下の探索操作がタップを遮ったため位置修正。test-frontier-delve.mjs で3画面のタップ、倍率復帰と座標不変を検証。test-frontier-quarter.mjs 再通過。次は低い横画面と長い地形情報の重なり確認、地域別の描き分け。

## ダンジョンの十字移動と地域床
- 斜め視点で上下左右は地図の北南西東。タッチ、矢印、WASDは隣の通行可能な床に直接一歩移動し、向きも変更。罠・ルーンは退路だけ有効。一人称は旋回を維持。片手ズームを可変長の地形情報の下に配置し、568×320で右手前の床が自動探索ボタンに隠れる問題を修正。
- ImageGen 76a74daf-e6a4-4291-a9d9-24d34069ad08 から地域別の既知の通常床6種を切り出し、透過WebPに集約。未踏、経路、特殊地形を優先。壁はまだ共通。
- [操作画面](dpad.webp) SHOTS=/tmp node scripts/test-frontier-delve.mjs で568×320、390×844、844×390、1200×850の入場・ズーム・床選択・十字移動・キー復帰・一人称旋回・帰還を確認。
- [6地域の同じ配置での比較](regions.webp) REGION_SHOTS=/tmp node scripts/test-frontier-quarter.mjs で画像の四隅と中心、地図、罠、40人の歩行を検証。node scripts/test-school-trpg-adventure.mjs で144フロア・セーブ移行など成功。
- 次は地域別の壁と扉、入口から各遺跡の仕掛けを見つける導線、屋外・生活・建築。全仕様と実機・長時間検証は未完。
- 型検査・英語監査（実行時含む）・server:build成功。Webは静的一括コピーとpre/postを省略したViteビルド。OOM後にGOMEMLIMIT=510MiB GOMAXPROCS=1 NODE_OPTIONS=--max-old-space-size=4400で成功。既存の別ゲームCSS・チャンクサイズ・依存同期の警告あり。

## 探索の目印（検証待ち）
斜め視点・地図に既知の仕掛け、刻印、通電時の近道を表示。紙地図と同じ隣接範囲で選択時に名称を表示。GitHub経由で継続ブランチへ保存。判定関数のみV8で81マス×3状態を検証。実行環境が environment_startup_failed のためブラウザ、型、ビルド、CIは未確認。mainへは未反映。
次回は scripts/test-frontier-quarter.mjs（霧境界の検査を追加）とtest-frontier-delve.mjsを実行。実際の仕掛けの点灯前後、現在地、画面幅、未発見情報の非表示を検査してから統合。地域別の壁・扉は未着手。

## 回路の状態表示（継続ブランチのみ）
仕掛けの選択時・現在地に未調査、調査済、通電、遮断を区別する短い表示を追加。通電時は近道と同じ色。日本語・英語・ひらがなの表示関数36条件をV8で確認。scripts/test-frontier-quarter.mjs に状態切替と近道表示の検査を追加（模擬状態）。環境起動失敗が続き、ブラウザ、実回路の操作、型、監査、ビルド未実施。次回は前節と合わせて検証し、合格後mainへ統合する。

## 配線と短縮歩数
元地形で抜け道両端の迂回歩数から2歩を引いた値を通電プレビューに表示。8種類のコの字地形で計算確認。クラウド起動失敗のため継続ブランチ用GitHub Actionsを追加。[8e0dd934のCI](https://github.com/YIICTSC/math-rogue/actions/runs/52122301329)で4画面のChromium操作、霧境界・回路表示・40人歩行・144フロア・旧セーブ・型・英語監査・Web・サーバービルド成功。刻印・装置のセルにテスト用に移動し、読解・調査・通電・遮断はUIから操作。実機、画像目視、入口から装置までの通し探索は未検証。9869ba38を統合し再検証。次は地域別の壁と扉。

## 地域別の壁と階段扉
ImageGenによる専用透過PNG masonry.png（1448×1086、362角の4列3行、6地域×壁・階段扉）。隣接壁の向きと遮蔽を維持。発見済みの階段の上に扉を描く。画像読み込み中や失敗時は既存絵で操作可能。新しい開閉判定やセーブ項目なし。
[8cb37419 の検証](https://github.com/YIICTSC/math-rogue/actions/runs/52130560295)で6地域の描画要素・扉の表示と解除、4画面の操作、冒険回帰、Web・serverビルド成功。環境障害により実画面の目視と実機性能は未確認。次は接合部・遮蔽の撮影比較、屋外の斜め視点移行へ。

## 庭の立体建築・四方向の検品
50956b42 (CI 52137556545 成功) までに周辺の町と広域地図の切替、所有地での床・壁・土台・階段と試し歩きを追加。次に ImageGen の椅子・パン屋の看板を登録。混在シートは方向不一致で不採用。1種1枚の透過2×2で ↘ ↙ ↖ ↗、座面・紋章／補強板、パン／支柱で前後を確認。ID32,36から各4連番、方向は種類数に含めない。scripts/test-frontier-delve.mjs で回転・配置・回収を確認。次は非対称の樹木、屋外の任意・遭遇突入、足元の位置と重なりの撮影比較。1000種超は未達。
